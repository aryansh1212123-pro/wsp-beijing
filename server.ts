import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { askEcoAi, EcoAiConfigError } from './server/aiProvider.ts';
import type { EcoChatTurn } from './server/aiProvider.ts';
import {
  fetchAirQualityForLocation,
  searchPlacesByName,
} from './server/airQualityService.ts';
import { getGlobalCountryPollution } from './server/globalPollutionService.ts';
import { getSustainabilityPulse } from './server/sustainabilityPulseService.ts';
import { computeCommuterRoutes, searchEnvironmentalHelp } from './server/mapsServices.ts';
import type { HelpServiceCategory } from './server/mapsServices.ts';
import {
  addCommunityReport,
  createCommunityCampaign,
  getCommunityState,
  getImpactSnapshot,
  joinCommunityCampaign,
  saveImpactSnapshot,
  updateCommunityReportStatus,
} from './server/ecoStore.ts';
import type { StoredReportStatus } from './server/ecoStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Lightweight in-memory rate limiter for AI chat endpoint
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string, maxPerMinute = 24): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(ip);
  if (!existing || now > existing.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (existing.count >= maxPerMinute) {
    return false;
  }
  existing.count += 1;
  return true;
}

const VALID_HELP_CATEGORIES = new Set<HelpServiceCategory>([
  'recycling_centre',
  'tree_nursery',
  'plant_clinic',
  'soil_lab',
  'water_lab',
  'composting_facility',
  'agri_centre',
  'environmental_ngo',
  'drinking_water',
  'volunteer_opportunity',
  'agri_support',
  'local_eco_org',
]);

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function extractSafeBase64Image(rawDataUrl?: unknown): {
  mimeType: string;
  base64: string;
  dataUrl: string;
} | null {
  if (typeof rawDataUrl !== 'string') return null;
  const trimmed = rawDataUrl.trim();
  const match = trimmed.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1];
  const base64 = match[2];
  if (!ALLOWED_IMAGE_MIME.has(mimeType)) return null;
  if (base64.length > 2_800_000) return null; // ~2MB limit
  return { mimeType, base64, dataUrl: trimmed };
}

async function createApp() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '3.2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'eco-lumen' });
  });

  app.get('/api/maps-config', (_req, res) => {
    const hasClientKey = Boolean(
      process.env.VITE_GOOGLE_MAPS_API_KEY && process.env.VITE_GOOGLE_MAPS_API_KEY.trim().length > 0,
    );
    const hasServerKey = Boolean(
      (process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '').trim().length > 0,
    );
    res.json({ hasClientKey, hasServerKey });
  });

  app.post('/api/eco-ai', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'Too many requests. Please pause for a few seconds before asking ECO AI again.',
      });
      return;
    }

    const body = req.body as {
      messages?: unknown;
      imageDataUrl?: unknown;
      context?: {
        activePage?: unknown;
        isLit?: unknown;
        activeMode?: unknown;
        activeModes?: unknown;
        language?: unknown;
        locationSummary?: unknown;
        modeProfileSummary?: unknown;
        knowledgeSummary?: unknown;
        imageDataUrl?: unknown;
      };
    };
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Please provide a valid messages array.',
      });
      return;
    }

    const sanitized: EcoChatTurn[] = [];
    for (const item of body.messages.slice(-16)) {
      if (!item || typeof item !== 'object') continue;
      const role = (item as { role?: unknown }).role;
      const content = (item as { content?: unknown }).content;
      if ((role === 'user' || role === 'assistant') && typeof content === 'string') {
        const trimmed = content.trim().slice(0, 3500);
        if (trimmed.length > 0) {
          sanitized.push({ role, content: trimmed });
        }
      }
    }

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Conversation must end with a non-empty user message.',
      });
      return;
    }

    const parsedImage = extractSafeBase64Image(body.imageDataUrl ?? body.context?.imageDataUrl);
    const langRaw = body.context?.language;
    const safeLang = langRaw === 'hi' || langRaw === 'pa' ? langRaw : 'en';

    const safeContext = body.context
      ? {
          activePage:
            typeof body.context.activePage === 'string'
              ? body.context.activePage.slice(0, 40)
              : undefined,
          isLit: typeof body.context.isLit === 'boolean' ? body.context.isLit : undefined,
          activeMode:
            typeof body.context.activeMode === 'string'
              ? body.context.activeMode.slice(0, 40)
              : undefined,
          activeModes: Array.isArray(body.context.activeModes)
            ? body.context.activeModes
                .filter((m): m is string => typeof m === 'string')
                .slice(0, 6)
                .map((m) => m.slice(0, 30))
            : undefined,
          language: safeLang as 'en' | 'hi' | 'pa',
          locationSummary:
            typeof body.context.locationSummary === 'string'
              ? body.context.locationSummary.slice(0, 360)
              : undefined,
          modeProfileSummary:
            typeof body.context.modeProfileSummary === 'string'
              ? body.context.modeProfileSummary.slice(0, 500)
              : undefined,
          knowledgeSummary:
            typeof body.context.knowledgeSummary === 'string'
              ? body.context.knowledgeSummary.slice(0, 600)
              : undefined,
          imageData: parsedImage
            ? { mimeType: parsedImage.mimeType, data: parsedImage.base64 }
            : undefined,
        }
      : undefined;

    try {
      const result = await askEcoAi(sanitized, safeContext);
      res.json(result);
    } catch (err: unknown) {
      if (err instanceof EcoAiConfigError) {
        res.status(err.statusCode).json({
          error: err.code,
          message: err.message,
        });
        return;
      }
      res.status(500).json({
        error: 'SERVER_ERROR',
        message: 'Unexpected error while processing ECO AI request.',
      });
    }
  });

  app.get('/api/air-quality', async (req, res) => {
    const latRaw = Number(req.query.lat);
    const lngRaw = Number(req.query.lng);
    const cityRaw = typeof req.query.city === 'string' ? req.query.city.trim().slice(0, 80) : '';

    if (
      !Number.isFinite(latRaw) ||
      !Number.isFinite(lngRaw) ||
      latRaw < -90 ||
      latRaw > 90 ||
      lngRaw < -180 ||
      lngRaw > 180
    ) {
      res.status(400).json({
        error: 'INVALID_COORDINATES',
        message: 'Valid latitude (-90 to 90) and longitude (-180 to 180) are required.',
      });
      return;
    }

    const locationName = cityRaw || `${latRaw.toFixed(2)}°, ${lngRaw.toFixed(2)}°`;
    const payload = await fetchAirQualityForLocation(latRaw, lngRaw, locationName);
    res.json(payload);
  });

  app.get('/api/search-places', async (req, res) => {
    const queryRaw = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    if (queryRaw.length < 2) {
      res.json({ results: [] });
      return;
    }
    try {
      const results = await searchPlacesByName(queryRaw);
      res.json({ results });
    } catch {
      res.status(502).json({ error: 'SEARCH_UNAVAILABLE', results: [] });
    }
  });

  app.get('/api/global-pollution', async (_req, res) => {
    try {
      const data = await getGlobalCountryPollution();
      res.json(data);
    } catch {
      res.status(502).json({ error: 'GLOBAL_POLLUTION_UNAVAILABLE', countries: [] });
    }
  });

  app.get('/api/sustainability-pulse', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    if (forceRefresh && !checkRateLimit(clientIp, 12)) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'Too many refresh requests. Please pause briefly before checking again.',
      });
      return;
    }

    try {
      const payload = await getSustainabilityPulse(forceRefresh);
      res.json(payload);
    } catch (err: unknown) {
      if (err instanceof EcoAiConfigError) {
        res.status(err.statusCode).json({
          error: err.code,
          message: err.message,
        });
        return;
      }
      res.status(500).json({
        error: 'PULSE_ERROR',
        message: 'Unexpected error while loading environmental news headlines.',
      });
    }
  });

  // Part 7: Find Environmental Help (Google Places API New / Overpass / Verified Portals)
  const handleFindHelp = async (req: express.Request, res: express.Response) => {
    const src = (req.method === 'GET' ? req.query : req.body) as Record<string, unknown>;
    const lat = Number(src?.lat);
    const lng = Number(src?.lng);
    const category = src?.category as HelpServiceCategory;
    const queryRaw = src?.query ?? src?.locationName;

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180 ||
      !VALID_HELP_CATEGORIES.has(category)
    ) {
      res.status(400).json({ error: 'INVALID_REQUEST', message: 'Valid coordinates and category are required.' });
      return;
    }

    try {
      const query = typeof queryRaw === 'string' ? queryRaw.slice(0, 80) : undefined;
      const result = await searchEnvironmentalHelp({ lat, lng, category, query });
      res.json({
        ...result,
        source: result.sourceLabel,
        note: result.notice,
      });
    } catch {
      res.status(502).json({ error: 'DIRECTORY_UNAVAILABLE', results: [] });
    }
  };

  app.get('/api/find-help', handleFindHelp);
  app.post('/api/find-help', handleFindHelp);

  // Mode 6: Commuter Cleaner Route Comparison (Google Routes API v2 + Station AQI)
  app.post('/api/commuter-routes', async (req, res) => {
    const body = req.body as {
      originLat?: unknown;
      originLng?: unknown;
      destLat?: unknown;
      destLng?: unknown;
      originName?: unknown;
      destName?: unknown;
      origin?: { lat?: unknown; lng?: unknown; label?: unknown };
      destination?: { lat?: unknown; lng?: unknown; label?: unknown };
    };
    const originLat = Number(body?.originLat ?? body?.origin?.lat);
    const originLng = Number(body?.originLng ?? body?.origin?.lng);
    const destLat = Number(body?.destLat ?? body?.destination?.lat);
    const destLng = Number(body?.destLng ?? body?.destination?.lng);
    const rawOriginName = body?.originName ?? body?.origin?.label;
    const rawDestName = body?.destName ?? body?.destination?.label;

    if (
      !Number.isFinite(originLat) ||
      !Number.isFinite(originLng) ||
      !Number.isFinite(destLat) ||
      !Number.isFinite(destLng) ||
      originLat < -90 ||
      originLat > 90 ||
      destLat < -90 ||
      destLat > 90 ||
      originLng < -180 ||
      originLng > 180 ||
      destLng < -180 ||
      destLng > 180
    ) {
      res.status(400).json({ error: 'INVALID_COORDINATES', message: 'Valid origin and destination coordinates are required.' });
      return;
    }

    try {
      const data = await computeCommuterRoutes({
        originLat,
        originLng,
        destLat,
        destLng,
        originName: typeof rawOriginName === 'string' ? rawOriginName.slice(0, 80) : 'Origin',
        destName: typeof rawDestName === 'string' ? rawDestName.slice(0, 80) : 'Destination',
      });
      res.json({
        ...data,
        routes: data.options,
        transparencyNote: data.aqiTransparencyNote,
      });
    } catch {
      res.status(502).json({ error: 'ROUTES_UNAVAILABLE', options: [], routes: [] });
    }
  });

  // Mode 7: Persistent Community Reporting & Campaigns
  app.get('/api/community/state', (_req, res) => {
    res.json(getCommunityState());
  });

  app.post('/api/community/reports', (req, res) => {
    const body = req.body as {
      category?: unknown;
      title?: unknown;
      description?: unknown;
      locationName?: unknown;
      lat?: unknown;
      lng?: unknown;
      dateIso?: unknown;
      photoDataUrl?: unknown;
      reporterMode?: unknown;
    };
    const category = typeof body.category === 'string' ? body.category.trim().slice(0, 60) : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 1200) : '';
    const locationName =
      typeof body.locationName === 'string' ? body.locationName.trim().slice(0, 120) : '';
    const lat = Number(body.lat);
    const lng = Number(body.lng);

    if (!category || !title || !description || !locationName || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      res.status(400).json({ error: 'INVALID_REPORT', message: 'Please complete required report fields.' });
      return;
    }

    const safeImg = extractSafeBase64Image(body.photoDataUrl);
    const created = addCommunityReport({
      category,
      title,
      description,
      locationName,
      lat,
      lng,
      dateIso:
        typeof body.dateIso === 'string' && body.dateIso.length <= 40
          ? body.dateIso
          : new Date().toISOString().slice(0, 10),
      photoDataUrl: safeImg?.dataUrl,
      reporterMode: typeof body.reporterMode === 'string' ? body.reporterMode.slice(0, 30) : 'community',
    });
    res.status(201).json({ report: created });
  });

  app.patch('/api/community/reports/:id/status', (req, res) => {
    const id = req.params.id.slice(0, 60);
    const body = req.body as { status?: unknown; note?: unknown };
    const status = body.status as StoredReportStatus;
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 240) : undefined;
    const updated = updateCommunityReportStatus(id, status, note);
    if (!updated) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Report not found or invalid status.' });
      return;
    }
    res.json({ report: updated });
  });

  app.post('/api/community/campaigns', (req, res) => {
    const body = req.body as {
      type?: unknown;
      title?: unknown;
      locationName?: unknown;
      dateLabel?: unknown;
      targetCount?: unknown;
      unitLabel?: unknown;
      description?: unknown;
    };
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const locationName =
      typeof body.locationName === 'string' ? body.locationName.trim().slice(0, 120) : '';
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 600) : '';
    const typeRaw = body.type;
    const validTypes = ['Tree Plantation', 'Community Cleaning', 'Public Awareness', 'Competition'] as const;
    const type = validTypes.includes(typeRaw as (typeof validTypes)[number])
      ? (typeRaw as (typeof validTypes)[number])
      : 'Tree Plantation';

    if (!title || !locationName || !description) {
      res.status(400).json({ error: 'INVALID_CAMPAIGN', message: 'Campaign title, location, and description required.' });
      return;
    }

    const campaign = createCommunityCampaign({
      type,
      title,
      locationName,
      dateLabel:
        typeof body.dateLabel === 'string' && body.dateLabel.trim()
          ? body.dateLabel.trim().slice(0, 60)
          : 'Community Scheduled',
      targetCount: Math.max(1, Math.min(100_000, Number(body.targetCount) || 50)),
      currentCount: 0,
      unitLabel:
        typeof body.unitLabel === 'string' && body.unitLabel.trim()
          ? body.unitLabel.trim().slice(0, 40)
          : 'actions',
      description,
    });
    res.status(201).json({ campaign });
  });

  app.post('/api/community/campaigns/:id/join', (req, res) => {
    const id = req.params.id.slice(0, 60);
    const inc = Number((req.body as { increment?: unknown })?.increment) || 1;
    const updated = joinCommunityCampaign(id, Math.min(100, Math.max(0, inc)));
    if (!updated) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Campaign not found.' });
      return;
    }
    res.json({ campaign: updated });
  });

  // Part 8: Personal Impact Sync
  app.get('/api/impact-sync', (req, res) => {
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId.slice(0, 64) : '';
    if (!clientId) {
      res.status(400).json({ error: 'INVALID_CLIENT_ID' });
      return;
    }
    res.json({ snapshot: getImpactSnapshot(clientId) });
  });

  app.post('/api/impact-sync', (req, res) => {
    const body = req.body as {
      clientId?: unknown;
      totalActivities?: unknown;
      totalTreesPlanted?: unknown;
      totalWaterSavedLiters?: unknown;
      totalWasteReducedKg?: unknown;
      totalCo2eSavedKg?: unknown;
    };
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim().slice(0, 64) : '';
    if (!clientId) {
      res.status(400).json({ error: 'INVALID_CLIENT_ID' });
      return;
    }
    const saved = saveImpactSnapshot({
      clientId,
      updatedAt: new Date().toISOString(),
      totalActivities: Math.max(0, Number(body.totalActivities) || 0),
      totalTreesPlanted: Math.max(0, Number(body.totalTreesPlanted) || 0),
      totalWaterSavedLiters: Math.max(0, Number(body.totalWaterSavedLiters) || 0),
      totalWasteReducedKg: Math.max(0, Number(body.totalWasteReducedKg) || 0),
      totalCo2eSavedKg: Math.max(0, Number(body.totalCo2eSavedKg) || 0),
    });
    res.json({ snapshot: saved });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ECO LUMEN server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start ECO LUMEN server:', err);
  process.exit(1);
});
