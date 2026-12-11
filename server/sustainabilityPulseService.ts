import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { EcoAiConfigError } from './aiProvider.ts';
import type {
  GroundingSource,
  SustainabilityHeadline,
  SustainabilityPulsePayload,
} from '../src/types/eco.ts';

const CACHE_TTL_MS = 15 * 60 * 1000;
const REFRESH_COOLDOWN_MS = 15 * 1000;

let cachedPayload: { data: SustainabilityPulsePayload; expiresAt: number; fetchedMs: number } | null =
  null;
let inFlightPromise: Promise<SustainabilityPulsePayload> | null = null;

interface RawNewsItem {
  title: string;
  headlineOnly: string;
  sourceTitle: string;
  url: string;
  pubDate: string;
  publishedLabel: string;
}

function isUsableSecret(value: string | undefined, placeholder: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed !== placeholder;
}

function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatPublishedLabel(pubDateRaw: string): string {
  if (!pubDateRaw) return 'Recent';
  const parsed = new Date(pubDateRaw);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function classifyError(err: unknown): EcoAiConfigError {
  if (err instanceof EcoAiConfigError) return err;
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new EcoAiConfigError(
      'RATE_LIMITED',
      'Sustainability Pulse has reached its current search quota. Please try again in a moment.',
      429,
    );
  }
  if (
    lower.includes('403') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('access_token_scope_insufficient')
  ) {
    return new EcoAiConfigError(
      'INVALID_API_KEY',
      'Please verify GEMINI_API_KEY in the Settings > Secrets panel to enable live search headlines.',
      403,
    );
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    return new EcoAiConfigError(
      'MODEL_NOT_FOUND',
      'The configured search model is unavailable right now. Please try again shortly.',
      502,
    );
  }

  return new EcoAiConfigError(
    'UPSTREAM_ERROR',
    'Unable to fetch the latest environmental headlines right now. Please try again shortly.',
    502,
  );
}

function extractJsonArrayText(raw: string): string {
  const fencedMatch = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const cleaned = (fencedMatch ? fencedMatch[1] : raw).trim();

  const objStart = cleaned.indexOf('{');
  const arrStart = cleaned.indexOf('[');

  if (objStart !== -1 && (arrStart === -1 || objStart < arrStart)) {
    const objEnd = cleaned.lastIndexOf('}');
    if (objEnd > objStart) return cleaned.slice(objStart, objEnd + 1);
  }
  if (arrStart !== -1) {
    const arrEnd = cleaned.lastIndexOf(']');
    if (arrEnd > arrStart) return cleaned.slice(arrStart, arrEnd + 1);
  }
  return cleaned;
}

function matchBestSource(
  itemTitle: string,
  sourceHint: string,
  sources: GroundingSource[],
  fallbackIdx: number,
): GroundingSource | null {
  if (sources.length === 0) return null;

  const hintLower = sourceHint.toLowerCase();
  const titleWords = itemTitle
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);

  let best: GroundingSource | null = null;
  let bestScore = 0;

  for (const src of sources) {
    const srcText = `${src.title} ${src.url}`.toLowerCase();
    let score = 0;
    if (hintLower && srcText.includes(hintLower)) score += 6;
    for (const word of titleWords) {
      if (srcText.includes(word)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = src;
    }
  }

  if (best && bestScore > 0) return best;
  return sources[fallbackIdx % sources.length] ?? null;
}

async function fetchWithGeminiSearchGrounding(apiKey: string): Promise<SustainabilityPulsePayload> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 15000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const today = new Date().toISOString().slice(0, 10);
  const prompt = `Using Google Search, find the latest top 3 real-world environmental, clean energy, climate policy, conservation, or sustainability news headlines showing measurable ecological progress as of ${today}.

Return ONLY a valid JSON object with a "headlines" array of exactly 3 items (no markdown commentary outside the JSON). Each item must use this exact schema:
{
  "headlines": [
    {
      "title": "Concise, factual headline (max 14 words)",
      "summary": "2 clear sentences summarizing what happened and why it advances planetary sustainability.",
      "category": "One of: Clean Energy, Conservation, Climate Policy, Ocean Restoration, Circular Economy, Air & Cities",
      "region": "Country or global region (e.g., Global, European Union, India, Brazil)",
      "publishedLabel": "Recency / date shown in search results (e.g., Nov 2026 or This week)",
      "impactMetric": "Short concrete metric or milestone from the story (e.g., 42 GW new solar capacity)",
      "sourceTitle": "Publisher or organization name"
    }
  ]
}`;

  const candidates: Array<{
    model: string;
    thinkingLevel?: ThinkingLevel;
    timeoutMs: number;
  }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 14000 },
    { model: 'gemini-3.1-flash-lite', timeoutMs: 12000 },
  ];

  let lastError: unknown = null;

  for (const candidate of candidates) {
    try {
      const response = await ai.models.generateContent({
        model: candidate.model,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          abortSignal: AbortSignal.timeout(candidate.timeoutMs),
          ...(candidate.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
            : {}),
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        throw new Error('Empty Google Search grounding response.');
      }

      const jsonText = extractJsonArrayText(rawText);
      const parsed = JSON.parse(jsonText) as { headlines?: unknown[] } | unknown[];
      const rawItems = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.headlines)
          ? parsed.headlines
          : [];

      if (rawItems.length === 0) {
        throw new Error('Parsed response did not contain any headlines.');
      }

      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const chunks = groundingMetadata?.groundingChunks ?? [];
      const seenUrls = new Set<string>();
      const groundingSources: GroundingSource[] = [];

      for (const chunk of chunks) {
        const safeUrl = sanitizeHttpUrl(chunk.web?.uri);
        if (!safeUrl || seenUrls.has(safeUrl)) continue;
        seenUrls.add(safeUrl);
        groundingSources.push({
          title:
            typeof chunk.web?.title === 'string' && chunk.web.title.trim().length > 0
              ? chunk.web.title.trim()
              : new URL(safeUrl).hostname.replace(/^www\./, ''),
          url: safeUrl,
        });
      }

      const searchQueries = Array.isArray(groundingMetadata?.webSearchQueries)
        ? groundingMetadata.webSearchQueries
            .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
            .slice(0, 4)
        : [];

      const headlines: SustainabilityHeadline[] = rawItems
        .slice(0, 3)
        .map((item, idx) => {
          const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          const title =
            typeof obj.title === 'string' && obj.title.trim()
              ? obj.title.trim()
              : 'Global Environmental Progress Update';
          const summary =
            typeof obj.summary === 'string' && obj.summary.trim() ? obj.summary.trim() : '';
          const category =
            typeof obj.category === 'string' && obj.category.trim()
              ? obj.category.trim()
              : 'Sustainability';
          const region =
            typeof obj.region === 'string' && obj.region.trim() ? obj.region.trim() : 'Global';
          const publishedLabel =
            typeof obj.publishedLabel === 'string' && obj.publishedLabel.trim()
              ? obj.publishedLabel.trim()
              : 'Recent';
          const impactMetric =
            typeof obj.impactMetric === 'string' && obj.impactMetric.trim()
              ? obj.impactMetric.trim()
              : '';
          const sourceHint =
            typeof obj.sourceTitle === 'string' && obj.sourceTitle.trim()
              ? obj.sourceTitle.trim()
              : '';

          const matchedSource = matchBestSource(title, sourceHint, groundingSources, idx);

          return {
            id: `pulse-${idx + 1}`,
            rank: idx + 1,
            title,
            summary,
            category,
            region,
            publishedLabel,
            impactMetric,
            sourceTitle: sourceHint || matchedSource?.title || 'Verified Web Source',
            sourceUrl: matchedSource?.url ?? null,
          };
        })
        .filter((h) => h.title.length > 0 && h.summary.length > 0);

      if (headlines.length === 0) {
        throw new Error('No complete headlines returned from Search grounding.');
      }

      return {
        headlines,
        groundingSources: groundingSources.slice(0, 8),
        searchQueries,
        fetchedAt: new Date().toISOString(),
        model: candidate.model,
        searchMode: 'gemini-grounding',
        cached: false,
      };
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[Sustainability Pulse] Grounding (${candidate.model}) failed:`, msg.slice(0, 180));
      const classified = classifyError(err);
      if (classified.code === 'INVALID_API_KEY') {
        throw classified;
      }
    }
  }

  throw classifyError(lastError);
}

async function fetchGoogleNewsSearchRss(): Promise<RawNewsItem[]> {
  const searchQuery =
    '("renewable energy" OR "clean energy" OR "reforestation" OR "wildlife conservation" OR "carbon capture") when:30d';
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(searchQuery)}&hl=en-US&gl=US&ceid=US:en`;

  const res = await fetch(rssUrl, {
    signal: AbortSignal.timeout(8000),
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; EcoLumen/1.0)',
    },
  });

  if (!res.ok) {
    throw new Error(`Google News search returned HTTP ${res.status}`);
  }

  const xml = await res.text();
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g);
  const parsed: RawNewsItem[] = [];
  const seenTitles = new Set<string>();

  for (const match of itemMatches) {
    const block = match[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
    const pubMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);

    const fullTitle = decodeXmlEntities(titleMatch?.[1] ?? '');
    const safeUrl = sanitizeHttpUrl(decodeXmlEntities(linkMatch?.[1] ?? ''));
    const pubDate = decodeXmlEntities(pubMatch?.[1] ?? '');
    let sourceTitle = decodeXmlEntities(sourceMatch?.[1] ?? '');
    let headlineOnly = fullTitle;

    // Google News item titles commonly end with " - Publisher"
    const sepIdx = fullTitle.lastIndexOf(' - ');
    if (sepIdx > 12) {
      const candidateHeadline = fullTitle.slice(0, sepIdx).trim();
      const candidateSource = fullTitle.slice(sepIdx + 3).trim();
      if (!sourceTitle) sourceTitle = candidateSource;
      headlineOnly = candidateHeadline;
    }

    if (!headlineOnly || !safeUrl) continue;
    const dedupKey = headlineOnly.toLowerCase().slice(0, 48);
    if (seenTitles.has(dedupKey)) continue;
    seenTitles.add(dedupKey);

    parsed.push({
      title: fullTitle,
      headlineOnly,
      sourceTitle: sourceTitle || 'Google News',
      url: safeUrl,
      pubDate,
      publishedLabel: formatPublishedLabel(pubDate),
    });

    if (parsed.length >= 10) break;
  }

  return parsed;
}

async function fetchFromGoogleNewsWithGeminiSynthesis(
  apiKey: string | null,
): Promise<SustainabilityPulsePayload> {
  const rawItems = await fetchGoogleNewsSearchRss();
  if (rawItems.length === 0) {
    throw new EcoAiConfigError(
      'UPSTREAM_ERROR',
      'No environmental news results were returned from Google News Search.',
      502,
    );
  }

  // Use Gemini 3.1 Flash Lite to select & summarize the top 3 constructive ecological progress items
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          timeout: 15000,
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const numberedList = rawItems
        .map(
          (item, i) =>
            `${i}. "${item.headlineOnly}" | Source: ${item.sourceTitle} | Published: ${item.publishedLabel}`,
        )
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `From these live Google News environmental headlines, pick the 3 strongest stories showing real-world ecological, clean-energy, or conservation progress:\n\n${numberedList}\n\nReturn ONLY a JSON object with a "picks" array of 3 objects: { "index": number, "summary": "1-2 concise sentences about why this milestone advances sustainability without inventing unstated numbers", "category": "Clean Energy | Conservation | Climate Policy | Ocean Restoration | Circular Economy | Air & Cities", "region": "Country or Global", "impactMetric": "Brief 3-7 word focus phrase based strictly on the headline" }.`,
        config: {
          abortSignal: AbortSignal.timeout(12000),
        },
      });

      const jsonText = extractJsonArrayText((response.text || '{}').trim());
      const parsed = JSON.parse(jsonText) as {
        picks?: Array<{
          index?: number;
          summary?: string;
          category?: string;
          region?: string;
          impactMetric?: string;
        }>;
      };

      const validPicks = (parsed.picks ?? [])
        .filter(
          (p) =>
            typeof p.index === 'number' &&
            p.index >= 0 &&
            p.index < rawItems.length &&
            typeof p.summary === 'string' &&
            p.summary.trim().length > 0,
        )
        .slice(0, 3);

      if (validPicks.length >= 3) {
        const headlines: SustainabilityHeadline[] = validPicks.map((p, idx) => {
          const src = rawItems[p.index!];
          return {
            id: `pulse-${idx + 1}`,
            rank: idx + 1,
            title: src.headlineOnly,
            summary: p.summary!.trim(),
            category: p.category?.trim() || 'Sustainability',
            region: p.region?.trim() || 'Global',
            publishedLabel: src.publishedLabel,
            impactMetric: p.impactMetric?.trim() || '',
            sourceTitle: src.sourceTitle,
            sourceUrl: src.url,
          };
        });

        return {
          headlines,
          groundingSources: rawItems.slice(0, 6).map((item) => ({
            title: `${item.sourceTitle} — ${item.headlineOnly}`,
            url: item.url,
          })),
          searchQueries: ['renewable energy clean energy reforestation conservation'],
          fetchedAt: new Date().toISOString(),
          model: 'gemini-3.1-flash-lite',
          searchMode: 'google-news-search',
          cached: false,
        };
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[Sustainability Pulse] Synthesis fallback failed:', msg.slice(0, 180));
    }
  }

  // Direct structured Google News Search results fallback (100% live fetched items)
  const top3 = rawItems.slice(0, 3);
  const headlines: SustainabilityHeadline[] = top3.map((item, idx) => ({
    id: `pulse-${idx + 1}`,
    rank: idx + 1,
    title: item.headlineOnly,
    summary: `Published by ${item.sourceTitle} (${item.publishedLabel}). Open the verified source article below for full coverage of this sustainability development.`,
    category: 'Sustainability',
    region: 'Global',
    publishedLabel: item.publishedLabel,
    impactMetric: '',
    sourceTitle: item.sourceTitle,
    sourceUrl: item.url,
  }));

  return {
    headlines,
    groundingSources: rawItems.slice(0, 6).map((item) => ({
      title: `${item.sourceTitle} — ${item.headlineOnly}`,
      url: item.url,
    })),
    searchQueries: ['clean energy reforestation conservation'],
    fetchedAt: new Date().toISOString(),
    model: 'google-news-rss',
    searchMode: 'google-news-search',
    cached: false,
  };
}

async function fetchLivePulse(): Promise<SustainabilityPulsePayload> {
  const rawKey = process.env.GEMINI_API_KEY;
  const usableKey = isUsableSecret(rawKey, 'MY_GEMINI_API_KEY') ? rawKey!.trim() : null;

  if (usableKey) {
    try {
      return await fetchWithGeminiSearchGrounding(usableKey);
    } catch (err: unknown) {
      if (err instanceof EcoAiConfigError && err.code === 'INVALID_API_KEY') {
        throw err;
      }
      // On free-tier Search Grounding quota exhaustion (429) or transient network errors,
      // seamlessly query live Google News Search RSS + Gemini synthesis.
      return await fetchFromGoogleNewsWithGeminiSynthesis(usableKey);
    }
  }

  return await fetchFromGoogleNewsWithGeminiSynthesis(null);
}

export async function getSustainabilityPulse(
  forceRefresh = false,
): Promise<SustainabilityPulsePayload> {
  const now = Date.now();

  if (cachedPayload) {
    const withinTtl = now < cachedPayload.expiresAt;
    const withinCooldown = now - cachedPayload.fetchedMs < REFRESH_COOLDOWN_MS;
    if ((!forceRefresh && withinTtl) || (forceRefresh && withinCooldown)) {
      return {
        ...cachedPayload.data,
        cached: true,
      };
    }
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = fetchLivePulse()
    .then((result) => {
      cachedPayload = {
        data: result,
        expiresAt: Date.now() + CACHE_TTL_MS,
        fetchedMs: Date.now(),
      };
      return result;
    })
    .finally(() => {
      inFlightPromise = null;
    });

  return inFlightPromise;
}
