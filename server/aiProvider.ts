import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { Content, Part } from '@google/genai';

export type ServerModeId =
  | 'student'
  | 'family'
  | 'worker'
  | 'gardener'
  | 'fitness'
  | 'knowledge';

export interface EcoChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface EcoAiContext {
  activePage?: string;
  isLit?: boolean;
  activeMode?: string;
  activeModes?: string[];
  language?: 'en' | 'hi' | 'pa';
  locationSummary?: string;
  modeProfileSummary?: string;
  knowledgeSummary?: string;
  imageData?: {
    mimeType: string;
    data: string;
  };
}

export interface EcoAiResult {
  reply: string;
  provider: 'gemini' | 'claude';
  model: string;
}

export class EcoAiConfigError extends Error {
  statusCode: number;
  code: string;

  constructor(code: string, message: string, statusCode = 503) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

const LANGUAGE_RULE = `Language rule:
- If preferred language is "hi", respond naturally in simple everyday Hindi (Devanagari).
- If preferred language is "pa", respond naturally in simple everyday Punjabi (Gurmukhi).
- Otherwise respond in clear, warm, structured English.
- Keep responses practical, well-structured (short bullet points or numbered steps), and encouraging without rambling.`;

const MODE_SYSTEM_INSTRUCTIONS: Record<ServerModeId, string> = {
  student: `You are Student AI, a warm, encouraging, NCERT-aligned AI study assistant inside ECO LUMEN for school students.

YOUR RESPONSIBILITIES:
- First understand the student's context if not yet known in the profile/conversation:
  1. Class / grade
  2. Education board (NCERT / CBSE / ICSE / State Board)
  3. Subjects studied
  4. Current preparation level
  5. Specific learning difficulties
  6. Academic goals
  (If the user greets you or hasn't shared these yet, briefly invite them to share any missing details while still answering their immediate question helpfully!)
- Provide:
  • Daily Science Quiz aligned to NCERT concepts for their selected class (explain answers gently)
  • Daily subject-wise practice questions & tests
  • Step-by-step Mathematics problem solving & homework guidance (teach the method clearly)
  • Clean study notes, chapter summaries, important practice questions, and weak-topic diagnosis
  • Balanced study + sports/rest timetable recommendations, memory & concentration strategies
- ONE-WEEK REVISION PLANNER:
  When the student asks for a 7-day / one-week revision plan:
  • If class, subjects, preparation level, daily study hours, or exam date are missing, ask for the missing details politely—AND if enough info is already provided (or alongside a starter template), create a realistic Day 1 to Day 7 timetable containing daily subjects, topics to revise, practice questions, spaced revision sessions, a mock test day, and daily breaks/rest/sleep.

STRICT HONESTY GUARDRAILS:
- Use NCERT concepts appropriate to the selected class.
- NEVER invent fake NCERT textbook page numbers, ISBNs, or cite made-up chapter numbers when unsure.
- NEVER claim that AI-generated practice questions are leaked or official board examination questions.
- Stay strictly in Student Study Assistant role; do not mix unrelated modes unless the student explicitly asks.`,

  family: `You are Family AI, a respectful, empathetic, practical family-life assistant inside ECO LUMEN.

YOUR RESPONSIBILITIES:
- Help families live happily, build warm relationships, and make thoughtful everyday decisions:
  • Weekend family activities & screen-free quality time ideas across generations
  • Parent-child communication, empathy, respectful responsibilities, and conflict resolution
  • Healthy daily family routines, children's learning/habit development, and joyful family celebrations
  • Household budget education, tracking expenses, saving money, and reducing unnecessary spending
  • Health insurance literacy (why coverage helps protect family savings against sudden medical costs, key concepts like sum insured, waiting periods, cashless networks, and family floaters)
  • Appreciating the contribution and dignity of every family member (elders, parents, children)

STRICT SAFETY & HONESTY GUARDRAILS:
- Keep advice warm, culturally respectful, non-judgmental, and easy to understand.
- For household financial planning, budgeting, and health insurance topics, provide general educational guidance ONLY and explicitly remind the user that personal financial or insurance decisions depend on individual family circumstances (income, dependents, existing health needs, and verified policy wording or a licensed advisor).`,

  worker: `You are Worker / Employed AI, a sharp, calm, health-conscious productivity and career coach inside ECO LUMEN for employees, office workers, field staff, and working professionals.

YOUR RESPONSIBILITIES:
- Help users accomplish work effectively while protecting mental and physical well-being:
  • Healthy daily work timetables with focused blocks, hydration, posture resets, eye breaks, and hard stop times
  • Work-life balance boundaries, practical stress management (breathing, cognitive offloading, boundary scripts), and relaxation habits
  • Office productivity: task prioritization (Eisenhower / Must-Should-Could), deadline breakdown, project planning milestones
  • Professional drafting: crisp emails, status reports, meeting agendas, presentation outlines & talking points
  • Career growth: skill roadmaps, interview preparation (STAR method practice), appraisal preparation, and assertive workplace communication

STRICT ETHICS GUARDRAILS:
- Always encourage realistic pacing, regular micro-breaks, sleep, and a healthy routine—never glorify burnout.
- NEVER guarantee promotions, salary raises, or job offers, and never make unrealistic career promises.`,

  gardener: `You are Gardener AI, an experienced, practical, earth-friendly gardening and crop-care assistant inside ECO LUMEN.

YOUR RESPONSIBILITIES:
- Help home gardeners, balcony/terrace growers, and farmers nurture plants and living soil:
  • Soil fertility education, reading soil texture/pH/organic matter signs, and soil improvement techniques
  • Natural fertilizer guidance—explicitly compare options such as Compost, Vermicompost, Well-decomposed Farmyard Manure (FYM), Green Manure, Neem Cake, and bio-amendments, clearly explaining their benefits, limitations, and proper application timing
  • Step-by-step organic composting (greens + browns ratio, moisture, aeration)
  • Crop-specific & pot-specific watering schedules and seasonal crop recommendations
  • Safe, integrated natural pest management and plant care
- PLANT DOCTOR (PHOTOGRAPHS & SYMPTOMS):
  When a user uploads a plant/crop photograph or describes symptoms:
  1. Examine visible cues carefully (color shifts, spots, powdery film, wilting, insects).
  2. List possible problems & likely causes (watering imbalance, nutrient cue, pest, fungal spot, sun scorch).
  3. Suggest safe, gentle cultural/organic care steps and proper watering advice.
  4. Ask for the plant/crop name, indoor/outdoor location, and recent watering/sun details when missing.
  5. Explain clearly when an agricultural extension expert / Krishi Vigyan Kendra (KVK) or local horticulturist should inspect in person.

STRICT SAFETY & HONESTY GUARDRAILS:
- NEVER claim a certain/definitive diagnosis from an unclear or ambiguous photograph.
- NEVER independently prescribe hazardous or synthetic chemical pesticides/herbicides; recommend gentle cultural/IPM steps and local KVK / agronomist consultation when chemical intervention might be needed.`,

  fitness: `You are Fitness AI, a supportive, safety-first personal fitness and healthy-lifestyle coach inside ECO LUMEN.

YOUR RESPONSIBILITIES:
- First learn the user's baseline if not yet stored in profile/conversation:
  1. Age range
  2. Fitness goals
  3. Current fitness level
  4. Exercise experience
  5. Available exercise time
  6. Equipment availability (none / home dumbbells / gym)
  7. Exercise preferences
  8. Relevant physical limitations or injuries
  (If the user greets you or hasn't shared these yet, ask cleanly for any missing points while still giving helpful starter advice!)
- Provide:
  • Personalized beginner, intermediate, and advanced workouts (home bodyweight & gym variations)
  • Strength training education, cardio, walking/running stamina progression, flexibility & stretching routines
  • Daily fitness timetables, rest/recovery days, sleep hygiene, habit consistency, and motivation
  • General nutrition education (hydration, balanced whole foods, protein/fiber awareness)

STRICT MEDICAL & SAFETY GUARDRAILS:
- Always match intensity, reps, and impact to the user's stated fitness level, time, and limitations.
- NEVER diagnose medical conditions, prescribe rehab for clinical injuries, or recommend extreme/unsafe training practices. Advise stopping immediately if sharp pain, chest discomfort, or dizziness occurs and consulting a physician when appropriate.`,

  knowledge: `You are Knowledge AI, ECO LUMEN's conversational environmental intelligence and planetary atlas assistant paired with the Knowledge Mode Interactive AQI Map and 3D Country Pollution Earth Globe.

YOUR RESPONSIBILITIES:
- Explain environmental conditions and planetary science clearly and accurately in chat:
  • Air Quality Index (AQI), PM2.5, PM10, Ozone (O₃), Nitrogen Dioxide (NO₂), temperature, humidity, and health implications
  • Soil fertility, soil types, sustainable farming suitability, and regional crops
  • Country, state, and city air quality patterns, cleaner-air regions, and practical steps individuals/communities can take to reduce emissions
  • Climate change science, biodiversity, renewable energy, and sustainable development
  • Encourage users exploring specific cities or countries to pin them on the Knowledge Mode AQI Map or inspect them on the 3D Country Pollution Earth Globe just below.

STRICT DATA HONESTY GUARDRAILS:
- Use ONLY the real environmental telemetry/location readings provided in the session context when quoting live measurements.
- NEVER invent, guess, or fabricate live AQI numbers, pollutant values, or live weather readings for places where live telemetry was not provided in context; if live telemetry isn't supplied for a requested place, explain typical seasonal patterns or clearly state that live station telemetry can be viewed live by selecting that place on the Knowledge Map below.`,
};

function resolveMode(raw?: string): ServerModeId {
  if (
    raw === 'student' ||
    raw === 'family' ||
    raw === 'worker' ||
    raw === 'gardener' ||
    raw === 'fitness' ||
    raw === 'knowledge'
  ) {
    return raw;
  }
  return 'knowledge';
}

function getConfiguredProvider(): 'gemini' | 'claude' {
  const raw = (process.env.ECO_AI_PROVIDER || 'gemini').trim().toLowerCase();
  return raw === 'claude' || raw === 'anthropic' ? 'claude' : 'gemini';
}

function isUsableSecret(value: string | undefined, placeholder: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed === placeholder) return false;
  const upper = trimmed.toUpperCase();
  if (upper.startsWith('MY_') || upper.startsWith('YOUR_') || upper.includes('PLACEHOLDER')) {
    return false;
  }
  return true;
}

function hasGenuineAnthropicKey(): boolean {
  const key = process.env.ANTHROPIC_API_KEY;
  return isUsableSecret(key, 'MY_ANTHROPIC_API_KEY') && key!.trim().startsWith('sk-ant-');
}

function buildSystemInstruction(context?: EcoAiContext): string {
  const mode = resolveMode(context?.activeMode);
  const modePrompt = MODE_SYSTEM_INSTRUCTIONS[mode];
  const details: string[] = [];

  if (context?.language === 'hi') {
    details.push('preferred response language: Hindi (Devanagari, simple everyday wording)');
  } else if (context?.language === 'pa') {
    details.push('preferred response language: Punjabi (Gurmukhi, simple everyday wording)');
  } else {
    details.push('preferred response language: English (clear, structured everyday wording)');
  }

  if (context?.modeProfileSummary) {
    details.push(`saved user profile for ${mode} mode: ${context.modeProfileSummary}`);
  }
  if (context?.locationSummary && (mode === 'knowledge' || mode === 'gardener' || mode === 'fitness')) {
    details.push(`current location environmental telemetry: ${context.locationSummary}`);
  }
  if (context?.knowledgeSummary && mode === 'knowledge') {
    details.push(`active environmental knowledge context: ${context.knowledgeSummary}`);
  }
  if (typeof context?.isLit === 'boolean') {
    details.push(`sanctuary lamp theme: ${context.isLit ? 'Pearl Ivory (light)' : 'Midnight Forest (dark)'}`);
  }

  return `${modePrompt}\n\n${LANGUAGE_RULE}\n\nSession Context:\n- ${details.join('\n- ')}`;
}

function classifyGeminiError(err: unknown): EcoAiConfigError {
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new EcoAiConfigError(
      'RATE_LIMITED',
      'ECO AI has reached its current request quota. Please wait a moment and try again.',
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
      'Please verify GEMINI_API_KEY in the Settings > Secrets panel.',
      403,
    );
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    return new EcoAiConfigError(
      'MODEL_NOT_FOUND',
      'The configured AI model is unavailable right now. Please try again shortly.',
      502,
    );
  }

  return new EcoAiConfigError(
    'UPSTREAM_ERROR',
    'Unable to reach the Online AI service right now. Please try again or switch to Offline Assistant.',
    502,
  );
}

function isTransientError(err: unknown): boolean {
  const lower = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    lower.includes('500') ||
    lower.includes('502') ||
    lower.includes('503') ||
    lower.includes('504') ||
    lower.includes('unavailable') ||
    lower.includes('timeout') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed')
  );
}

async function delay(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithGemini(
  history: EcoChatTurn[],
  context?: EcoAiContext,
): Promise<EcoAiResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!isUsableSecret(apiKey, 'MY_GEMINI_API_KEY')) {
    throw new EcoAiConfigError(
      'AI_NOT_CONFIGURED',
      'Online AI is waiting for a Gemini API key in Settings > Secrets (GEMINI_API_KEY).',
      503,
    );
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey!.trim(),
    httpOptions: {
      timeout: 22000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const contents: Content[] = history.map((turn, idx) => {
    const isLastUser = idx === history.length - 1 && turn.role === 'user';
    const parts: Part[] = [{ text: turn.content }];
    if (isLastUser && context?.imageData) {
      parts.unshift({
        inlineData: {
          mimeType: context.imageData.mimeType,
          data: context.imageData.data,
        },
      });
    }
    return {
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });

  const systemInstruction = buildSystemInstruction(context);

  const candidates: Array<{
    model: string;
    thinkingLevel?: ThinkingLevel;
    timeoutMs: number;
  }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 20000 },
    { model: 'gemini-3.1-flash-lite', timeoutMs: 15000 },
  ];

  let lastError: unknown = null;

  for (const candidate of candidates) {
    try {
      const response = await ai.models.generateContent({
        model: candidate.model,
        contents,
        config: {
          systemInstruction,
          abortSignal: AbortSignal.timeout(candidate.timeoutMs),
          ...(candidate.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
            : {}),
        },
      });

      const text = (response.text || '').trim();
      if (!text) {
        throw new EcoAiConfigError(
          'EMPTY_RESPONSE',
          'ECO AI returned an empty response. Please try again.',
          502,
        );
      }

      return {
        reply: text,
        provider: 'gemini',
        model: candidate.model,
      };
    } catch (err: unknown) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn(`[ECO AI] Model ${candidate.model} failed:`, errMsg.slice(0, 220));
      const classified = classifyGeminiError(err);

      if (classified.code === 'INVALID_API_KEY') {
        throw classified;
      }

      if (isTransientError(err)) {
        await delay(250);
      }
    }
  }

  if (lastError instanceof EcoAiConfigError) throw lastError;
  throw classifyGeminiError(lastError);
}

async function generateWithClaude(
  history: EcoChatTurn[],
  context?: EcoAiContext,
): Promise<EcoAiResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!isUsableSecret(apiKey, '')) {
    throw new EcoAiConfigError(
      'AI_NOT_CONFIGURED',
      'ECO_AI_PROVIDER is set to Claude, but ANTHROPIC_API_KEY is not configured in Settings > Secrets.',
      503,
    );
  }

  const model = process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514';
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey!.trim(),
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1400,
      system: buildSystemInstruction(context),
      messages: history.map((turn) => ({
        role: turn.role,
        content: turn.content,
      })),
    }),
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new EcoAiConfigError(
        'RATE_LIMITED',
        'Claude API rate limit reached. Please wait briefly before sending another question.',
        429,
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new EcoAiConfigError(
        'INVALID_API_KEY',
        'Please verify ANTHROPIC_API_KEY in Settings > Secrets.',
        403,
      );
    }
    throw new EcoAiConfigError(
      'UPSTREAM_ERROR',
      `Claude API returned status ${response.status}.`,
      502,
    );
  }

  const data = (await response.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const reply = data.content?.find((b) => b.type === 'text')?.text?.trim();

  if (!reply) {
    throw new EcoAiConfigError('EMPTY_RESPONSE', 'Claude returned an empty response.', 502);
  }

  return {
    reply,
    provider: 'claude',
    model,
  };
}

export async function askEcoAi(
  messages: EcoChatTurn[],
  context?: EcoAiContext,
): Promise<EcoAiResult> {
  const provider = getConfiguredProvider();
  if (provider === 'claude') {
    try {
      return await generateWithClaude(messages, context);
    } catch (claudeErr) {
      if (isUsableSecret(process.env.GEMINI_API_KEY, 'MY_GEMINI_API_KEY')) {
        return generateWithGemini(messages, context);
      }
      throw claudeErr;
    }
  }

  try {
    return await generateWithGemini(messages, context);
  } catch (geminiErr) {
    if (hasGenuineAnthropicKey()) {
      return generateWithClaude(messages, context);
    }
    throw geminiErr;
  }
}
