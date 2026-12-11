import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { PRESET_CITIES } from '../data/ecoData.ts';
import { analyzeLocationWithLocalAi } from '../data/localAtlasData.ts';
import { ALL_MODE_IDS, MODE_METADATA } from '../i18n/translations.ts';
import type {
  AirQualityPayload,
  AppLanguage,
  AppVersionMode,
  ArchivedConversation,
  ChatMessage,
  EcoModeId,
  EcoModeSelection,
  ModeArchivedChatMap,
  ModeChatHistoryMap,
  ModeProfiles,
  StudentProgressData,
} from '../types/eco.ts';

const PLATFORM_STORAGE_KEY = 'eco_lumen_platform_v1';
const CHAT_STORAGE_KEY = 'eco_lumen_mode_chats_v2';
const ARCHIVED_CHATS_STORAGE_KEY = 'eco_lumen_archived_chats_v1';

export interface PlatformLocation {
  name: string;
  lat: number;
  lng: number;
}

export interface PersistedPlatformState {
  clientId: string;
  language: AppLanguage;
  activeModes: EcoModeId[];
  preferredMode: EcoModeId;
  modeScope: EcoModeSelection;
  notificationsEnabled: boolean;
  largeTextEnabled: boolean;
  selectedLocation: PlatformLocation;
  modeProfiles: ModeProfiles;
  // Preserved legacy user data fields so existing localStorage progress is never wiped
  studentProgress: StudentProgressData;
  farmerPlots?: unknown[];
  farmerTasks?: unknown[];
  familyAppliances?: unknown[];
  familyFoodLogs?: unknown[];
  familyWeeklyChallenges?: string[];
  workerRole?: string;
  workerChecklist?: string[];
  workerExposureDiary?: unknown[];
  workerEmergencyContact?: string;
  gardenerPlants?: unknown[];
  gardenerWaterLitersTotal?: number;
  commuterTrips?: unknown[];
  communityReports?: unknown[];
  communityCampaigns?: unknown[];
  joinedGroups?: string[];
  impactActivities?: unknown[];
  waterHistory?: unknown[];
  wasteLogs?: unknown[];
}

function getDefaultClientId(): string {
  return `eco-user-${Math.random().toString(36).slice(2, 10)}`;
}

const VALID_SIX_MODES = new Set<EcoModeId>(ALL_MODE_IDS);

function sanitizeModeId(raw: unknown): EcoModeId {
  if (typeof raw === 'string' && VALID_SIX_MODES.has(raw as EcoModeId)) {
    return raw as EcoModeId;
  }
  if (raw === 'farmer') return 'gardener';
  if (raw === 'commuter' || raw === 'community') return 'knowledge';
  return 'student';
}

const DEFAULT_MODE_PROFILES: ModeProfiles = {
  student: {},
  fitness: {},
  gardener: {},
  worker: {},
  family: {},
};

const DEFAULT_STATE: PersistedPlatformState = {
  clientId: getDefaultClientId(),
  language: 'en',
  activeModes: [...ALL_MODE_IDS],
  preferredMode: 'student',
  modeScope: 'student',
  notificationsEnabled: false,
  largeTextEnabled: false,
  selectedLocation: {
    name: `${PRESET_CITIES[0].name}, ${PRESET_CITIES[0].region}`,
    lat: PRESET_CITIES[0].lat,
    lng: PRESET_CITIES[0].lng,
  },
  modeProfiles: DEFAULT_MODE_PROFILES,
  studentProgress: {
    level: 'beginner',
    quizzesCompleted: 0,
    bestQuizScorePct: 0,
    experimentsCompleted: [],
    missionsCompletedToday: [],
    competitionsJoined: [],
    projects: [],
  },
};

function loadInitialState(): PersistedPlatformState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(PLATFORM_STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedPlatformState> & {
      activeModes?: unknown[];
      preferredMode?: unknown;
      modeScope?: unknown;
    };

    const migratedPreferred = sanitizeModeId(parsed.preferredMode ?? parsed.modeScope);
    const migratedActive = Array.isArray(parsed.activeModes)
      ? Array.from(new Set(parsed.activeModes.map((m) => sanitizeModeId(m))))
      : [...ALL_MODE_IDS];
    const safeLang: AppLanguage =
      parsed.language === 'hi' || parsed.language === 'pa' ? parsed.language : 'en';

    return {
      ...DEFAULT_STATE,
      ...parsed,
      language: safeLang,
      preferredMode: migratedPreferred,
      modeScope: migratedPreferred,
      activeModes: migratedActive.length > 0 ? migratedActive : [...ALL_MODE_IDS],
      modeProfiles: {
        ...DEFAULT_MODE_PROFILES,
        ...(parsed.modeProfiles ?? {}),
        student: { ...DEFAULT_MODE_PROFILES.student, ...(parsed.modeProfiles?.student ?? {}) },
        fitness: { ...DEFAULT_MODE_PROFILES.fitness, ...(parsed.modeProfiles?.fitness ?? {}) },
        gardener: { ...DEFAULT_MODE_PROFILES.gardener, ...(parsed.modeProfiles?.gardener ?? {}) },
        worker: { ...DEFAULT_MODE_PROFILES.worker, ...(parsed.modeProfiles?.worker ?? {}) },
        family: { ...DEFAULT_MODE_PROFILES.family, ...(parsed.modeProfiles?.family ?? {}) },
      },
      studentProgress: {
        ...DEFAULT_STATE.studentProgress,
        ...(parsed.studentProgress ?? {}),
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function createModeWelcomeMessage(
  modeId: EcoModeId,
  language: AppLanguage,
  isCloudActive: boolean,
): ChatMessage {
  const modeTitle = MODE_METADATA[modeId].aiTitle[language];
  const greetings: Record<EcoModeId, Record<AppLanguage, string>> = {
    student: {
      en: `Hello! I am Student AI (${modeTitle}) 🎓 — your personal NCERT-aligned study partner.\n\nBefore we begin, please tell me about yourself (you can answer briefly in one message):\n1. Which class are you studying in?\n2. Which education board do you follow?\n3. Which subjects do you study?\n4. What is your current preparation level?\n5. What are your learning difficulties?\n6. What are your academic goals?\n\nOr pick any suggested question below—such as today's science quiz, a math problem, chapter notes, or a 7-day revision plan!`,
      hi: `नमस्ते! मैं स्टूडेंट AI (${modeTitle}) 🎓 हूँ — आपका व्यक्तिगत अध्ययन सहायक।\n\nशुरू करने से पहले कृपया अपने बारे में बताएं:\n1. आप किस कक्षा में पढ़ रहे हैं?\n2. आप किस शिक्षा बोर्ड से हैं (NCERT/CBSE/State)?\n3. आप कौन-कौन से विषय पढ़ते हैं?\n4. आपकी वर्तमान तैयारी का स्तर क्या है?\n5. आपको किन विषयों या टॉपिक्स में कठिनाई होती है?\n6. आपके शैक्षणिक लक्ष्य क्या हैं?\n\nया नीचे दिए किसी प्रश्न को चुनें—जैसे आज का विज्ञान क्विज़, गणित प्रश्न, नोट्स या 7-दिवसीय रिवीजन योजना!`,
      pa: `ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਸਟੂਡੈਂਟ AI (${modeTitle}) 🎓 ਹਾਂ — ਤੁਹਾਡਾ ਨਿੱਜੀ ਪੜ੍ਹਾਈ ਸਹਾਇਕ।\n\nਸ਼ੁਰੂ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਆਪਣੇ ਬਾਰੇ ਦੱਸੋ:\n1. ਤੁਸੀਂ ਕਿਹੜੀ ਜਮਾਤ ਵਿੱਚ ਪੜ੍ਹਦੇ ਹੋ?\n2. ਕਿਹੜਾ ਬੋਰਡ ਹੈ (NCERT/CBSE/PSEB)?\n3. ਕਿਹੜੇ ਵਿਸ਼ੇ ਪੜ੍ਹਦੇ ਹੋ?\n4. ਤੁਹਾਡੀ ਮੌਜੂਦਾ ਤਿਆਰੀ ਦਾ ਪੱਧਰ ਕੀ ਹੈ?\n5. ਪੜ੍ਹਾਈ ਵਿੱਚ ਕੀ ਮੁਸ਼ਕਲਾਂ ਆਉਂਦੀਆਂ ਹਨ?\n6. ਤੁਹਾਡੇ ਅਕਾਦਮਿਕ ਟੀਚੇ ਕੀ ਹਨ?\n\nਜਾਂ ਹੇਠਾਂ ਦਿੱਤੇ ਸੁਝਾਏ ਸਵਾਲਾਂ ਵਿੱਚੋਂ ਕੋਈ ਵੀ ਚੁਣੋ!`,
    },
    family: {
      en: `Welcome to Family AI (${modeTitle}) 🏠 — here to help families live happily, nurture healthy relationships, and make calm everyday decisions.\n\nAsk me about weekend family activities, parent-child communication, household budgeting, saving money, why health insurance matters, or healthy family routines.`,
      hi: `फैमिली AI (${modeTitle}) 🏠 में आपका स्वागत है — परिवार में खुशियाँ, बेहतर रिश्ते और समझदारी भरे दैनिक निर्णय लेने के लिए आपका साथी।\n\nआप सप्ताहांत की पारिवारिक गतिविधियों, संवाद, घरेलू बजट, बचत, स्वास्थ्य बीमा के महत्व या स्वस्थ दिनचर्या के बारे में पूछ सकते हैं।`,
      pa: `ਫੈਮਿਲੀ AI (${modeTitle}) 🏠 ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ — ਖੁਸ਼ਹਾਲ ਪਰਿਵਾਰ, ਵਧੀਆ ਰਿਸ਼ਤਿਆਂ ਅਤੇ ਘਰੇਲੂ ਫੈਸਲਿਆਂ ਵਿੱਚ ਮਦਦ ਲਈ।\n\nਤੁਸੀਂ ਵੀਕਐਂਡ ਪਰਿਵਾਰਕ ਸਮਾਂ, ਘਰੇਲੂ ਬਜਟ, ਬੱਚਤ, ਸਿਹਤ ਬੀਮੇ ਦੀ ਮਹੱਤਤਾ ਜਾਂ ਸਿਹਤਮੰਦ ਰੁਟੀਨ ਬਾਰੇ ਪੁੱਛ ਸਕਦੇ ਹੋ।`,
    },
    worker: {
      en: `Hello! I am Worker / Employed AI (${modeTitle}) 👨‍💻 — built to help working professionals stay productive, balanced, and growing steadily.\n\nAsk me to create your daily healthy work timetable, draft an email or report, break down a project, manage workplace stress, or prepare for interviews and skill growth.`,
      hi: `नमस्ते! मैं वर्कर / कर्मचारी AI (${modeTitle}) 👨‍💻 हूँ — कार्यदक्षता बढ़ाने, तनाव कम करने और करियर में आगे बढ़ने के लिए आपका सहायक।\n\nमुझसे दैनिक स्वस्थ कार्य समय-सारणी, ईमेल/रिपोर्ट ड्राफ्टिंग, प्रोजेक्ट योजना, तनाव प्रबंधन या इंटरव्यू तैयारी के बारे में पूछें।`,
      pa: `ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਵਰਕਰ AI (${modeTitle}) 👨‍💻 ਹਾਂ — ਕੰਮ ਦੀ ਰਫ਼ਤਾਰ, ਸੰਤੁਲਨ ਅਤੇ ਕਰੀਅਰ ਵਿਕਾਸ ਵਿੱਚ ਮਦਦ ਕਰਨ ਲਈ।\n\nਤੁਸੀਂ ਰੋਜ਼ਾਨਾ ਸਿਹਤਮੰਦ ਸਮਾਂ-ਸਾਰਣੀ, ਈਮੇਲ/ਰਿਪੋਰਟ ਲੇਖਣ, ਤਣਾਅ ਪ੍ਰਬੰਧਨ ਜਾਂ ਇੰਟਰਵਿਊ ਤਿਆਰੀ ਬਾਰੇ ਪੁੱਛ ਸਕਦੇ ਹੋ।`,
    },
    gardener: {
      en: `Welcome to Gardener AI (${modeTitle}) 🌱 — your Plant Doctor and natural soil & crop companion.\n\nYou can upload a photograph of any plant or crop leaf using the camera button, or ask about soil fertility, natural fertilizers (compost, vermicompost, FYM, green manure), watering schedules, and seasonal growing tips.`,
      hi: `गार्डनर AI (${modeTitle}) 🌱 में आपका स्वागत है — आपका पौधा डॉक्टर और जैविक मिट्टी-बागवानी सहायक।\n\nआप कैमरा बटन से किसी भी पौधे या फसल की फोटो अपलोड कर सकते हैं, या मिट्टी की उर्वरता, प्राकृतिक खाद (कम्पोस्ट, वर्मीकम्पोस्ट, गोबर खाद, हरी खाद) और सिंचाई के समय के बारे में पूछ सकते हैं।`,
      pa: `ਗਾਰਡਨਰ AI (${modeTitle}) 🌱 ਵਿੱਚ ਸੁਆਗਤ ਹੈ — ਤੁਹਾਡਾ ਪੌਦਾ ਡਾਕਟਰ ਅਤੇ ਕੁਦਰਤੀ ਮਿੱਟੀ-ਬਾਗਬਾਨੀ ਸਹਾਇਕ।\n\nਤੁਸੀਂ ਕੈਮਰਾ ਬਟਨ ਰਾਹੀਂ ਪੌਦੇ ਜਾਂ ਫ਼ਸਲ ਦੀ ਫੋਟੋ ਭੇਜ ਸਕਦੇ ਹੋ, ਜਾਂ ਮਿੱਟੀ ਦੀ ਉਪਜਾਊ ਸ਼ਕਤੀ, ਕੁਦਰਤੀ ਖਾਦ ਅਤੇ ਪਾਣੀ ਦੇ ਸ਼ਡਿਊਲ ਬਾਰੇ ਪੁੱਛ ਸਕਦੇ ਹੋ।`,
    },
    fitness: {
      en: `Hey there! I am Fitness AI (${modeTitle}) 💪 — your personalized workout and healthy-lifestyle coach.\n\nFirst, share a quick snapshot so I can tailor safe exercises for you:\n1. Age range\n2. Fitness goals\n3. Current fitness level\n4. Exercise experience\n5. Available daily time\n6. Equipment (none / home / gym)\n7. Exercise preferences\n8. Any physical limitations or joint pain\n\nOr pick a starter question below for a beginner routine, stamina plan, or daily fitness timetable!`,
      hi: `नमस्ते! मैं फिटनेस AI (${modeTitle}) 💪 हूँ — आपका व्यक्तिगत व्यायाम और स्वस्थ जीवनशैली कोच।\n\nसही और सुरक्षित व्यायाम बताने के लिए कृपया पहले अपने बारे में बताएं:\n1. आयु वर्ग\n2. फिटनेस लक्ष्य\n3. वर्तमान फिटनेस स्तर\n4. व्यायाम का अनुभव\n5. प्रतिदिन उपलब्ध समय\n6. उपकरण (कोई नहीं / घर / जिम)\n7. पसंदीदा व्यायाम\n8. कोई शारीरिक सीमा या दर्द\n\nया नीचे दिए गए सुझावों में से चुनें!`,
      pa: `ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਫਿਟਨੈੱਸ AI (${modeTitle}) 💪 ਹਾਂ — ਤੁਹਾਡਾ ਨਿੱਜੀ ਕਸਰਤ ਅਤੇ ਸਿਹਤਮੰਦ ਜੀਵਨ ਸ਼ੈਲੀ ਕੋਚ।\n\nਸਹੀ ਕਸਰਤ ਦੱਸਣ ਲਈ ਪਹਿਲਾਂ ਆਪਣੇ ਬਾਰੇ ਦੱਸੋ:\n1. ਉਮਰ ਵਰਗ\n2. ਫਿਟਨੈੱਸ ਟੀਚੇ\n3. ਮੌਜੂਦਾ ਫਿਟਨੈੱਸ ਪੱਧਰ\n4. ਕਸਰਤ ਦਾ ਤਜਰਬਾ\n5. ਰੋਜ਼ਾਨਾ ਉਪਲਬਧ ਸਮਾਂ\n6. ਸਾਧਨ (ਬਿਨਾਂ ਸਾਮਾਨ / ਘਰ / ਜਿੰਮ)\n7. ਪਸੰਦੀਦਾ ਕਸਰਤ\n8. ਕੋਈ ਸਰੀਰਕ ਸੀਮਾ ਜਾਂ ਦਰਦ\n\nਜਾਂ ਹੇਠਾਂ ਦਿੱਤੇ ਸੁਝਾਵਾਂ ਵਿੱਚੋਂ ਚੁਣੋ!`,
    },
    knowledge: {
      en: `Welcome to Knowledge AI (${modeTitle}) 🌍 — your environmental intelligence hub with Knowledge AI, the Interactive AQI & Google Maps Explorer, and the 3D Country Pollution Earth Globe below.\n\nAsk me anything about Air Quality Index (AQI), PM2.5, PM10, Ozone (O₃), Nitrogen Dioxide (NO₂), city or country pollution levels, soil fertility, or climate actions—and pin any mentioned place directly onto the map!`,
      hi: `नॉलेज AI (${modeTitle}) 🌍 में आपका स्वागत है — आपका पर्यावरण ज्ञान केंद्र जिसमें नीचे इंटरैक्टिव AQI मानचित्र और 3D देश प्रदूषण ग्लोब भी उपलब्ध हैं।\n\nमुझसे किसी भी शहर या देश के AQI, PM2.5, PM10, O₃, NO₂, स्वच्छ हवा वाले क्षेत्रों, मिट्टी की उर्वरता या जलवायु समाधानों के बारे में पूछें।`,
      pa: `ਨੌਲੇਜ AI (${modeTitle}) 🌍 ਵਿੱਚ ਸੁਆਗਤ ਹੈ — ਤੁਹਾਡਾ ਵਾਤਾਵਰਣ ਗਿਆਨ ਕੇਂਦਰ ਜਿਸ ਵਿੱਚ ਹੇਠਾਂ ਇੰਟਰਐਕਟਿਵ AQI ਨਕਸ਼ਾ ਅਤੇ 3D ਦੇਸ਼ ਪ੍ਰਦੂਸ਼ਣ ਗਲੋਬ ਵੀ ਸ਼ਾਮਲ ਹਨ।\n\nਮੇਰੇ ਤੋਂ ਕਿਸੇ ਵੀ ਸ਼ਹਿਰ ਜਾਂ ਦੇਸ਼ ਦੇ AQI, PM2.5, PM10, O₃, NO₂, ਸਾਫ਼ ਹਵਾ ਵਾਲੇ ਇਲਾਕਿਆਂ ਜਾਂ ਮਿੱਟੀ ਦੀ ਉਪਜਾਊ ਸ਼ਕਤੀ ਬਾਰੇ ਪੁੱਛੋ।`,
    },
  };

  return {
    id: `welcome-${modeId}`,
    role: 'assistant',
    content: greetings[modeId][language] ?? greetings[modeId].en,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    providerMeta: isCloudActive
      ? 'Online AI Ready (Gemini)'
      : 'Offline Knowledge Assistant',
    modeContext: modeId,
  };
}

function buildDefaultChatHistories(
  language: AppLanguage,
  isCloudActive: boolean,
): ModeChatHistoryMap {
  return {
    student: [createModeWelcomeMessage('student', language, isCloudActive)],
    family: [createModeWelcomeMessage('family', language, isCloudActive)],
    worker: [createModeWelcomeMessage('worker', language, isCloudActive)],
    gardener: [createModeWelcomeMessage('gardener', language, isCloudActive)],
    fitness: [createModeWelcomeMessage('fitness', language, isCloudActive)],
    knowledge: [createModeWelcomeMessage('knowledge', language, isCloudActive)],
  };
}

function isValidChatMessage(m: unknown): m is ChatMessage {
  return Boolean(
    m &&
      typeof m === 'object' &&
      typeof (m as ChatMessage).id === 'string' &&
      ((m as ChatMessage).role === 'user' || (m as ChatMessage).role === 'assistant') &&
      typeof (m as ChatMessage).content === 'string',
  );
}

function loadInitialChats(language: AppLanguage, isCloudActive: boolean): ModeChatHistoryMap {
  const defaults = buildDefaultChatHistories(language, isCloudActive);
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ModeChatHistoryMap>;
    const result = { ...defaults };
    for (const id of ALL_MODE_IDS) {
      const list = parsed[id];
      if (Array.isArray(list)) {
        const clean = list.filter(isValidChatMessage).slice(-40);
        if (clean.length > 0) {
          result[id] = clean;
        }
      }
    }
    return result;
  } catch {
    return defaults;
  }
}

function buildEmptyArchivedChats(): ModeArchivedChatMap {
  return {
    student: [],
    family: [],
    worker: [],
    gardener: [],
    fitness: [],
    knowledge: [],
  };
}

function loadInitialArchivedChats(): ModeArchivedChatMap {
  const empty = buildEmptyArchivedChats();
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(ARCHIVED_CHATS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<ModeArchivedChatMap>;
    const result = { ...empty };
    for (const id of ALL_MODE_IDS) {
      const list = parsed[id];
      if (Array.isArray(list)) {
        result[id] = list
          .slice(0, 15)
          .filter(
            (item): item is ArchivedConversation =>
              Boolean(item && typeof item.id === 'string' && Array.isArray(item.messages)),
          )
          .map((item) => ({
            ...item,
            messages: item.messages.filter(isValidChatMessage),
          }))
          .filter((item) => item.messages.length > 0);
      }
    }
    return result;
  } catch {
    return empty;
  }
}

function deriveArchiveTitle(messages: ChatMessage[], fallbackLabel: string): string {
  const firstUser = messages.find((m) => m.role === 'user' && !m.id.startsWith('welcome-'));
  const firstAssistant = messages.find((m) => m.role === 'assistant' && !m.id.startsWith('welcome-'));
  const source = (firstUser?.content ?? firstAssistant?.content ?? fallbackLabel).replace(/\s+/g, ' ').trim();
  return source.length > 72 ? `${source.slice(0, 69)}...` : source;
}

interface EcoPlatformContextValue {
  state: PersistedPlatformState;
  currentTelemetry: AirQualityPayload;
  appVersion: AppVersionMode;
  isBrowserOnline: boolean;
  isCloudAiActive: boolean;
  chatHistories: ModeChatHistoryMap;
  archivedHistories: ModeArchivedChatMap;
  setLanguage: (lang: AppLanguage) => void;
  setPreferredMode: (mode: EcoModeId) => void;
  selectStartupMode: (choice: EcoModeSelection) => void;
  setSelectedLocation: (loc: PlatformLocation) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setLargeTextEnabled: (enabled: boolean) => void;
  updateModeProfile: <K extends keyof ModeProfiles>(
    mode: K,
    patch: Partial<ModeProfiles[K]>,
  ) => void;
  appendChatMessages: (mode: EcoModeId, msgs: ChatMessage[]) => void;
  clearModeChat: (mode: EcoModeId) => void;
  restoreArchivedSession: (mode: EcoModeId, archivedId: string) => void;
  deleteArchivedSession: (mode: EcoModeId, archivedId: string) => void;
  resetPlatformPreferences: () => void;
}

const EcoPlatformContext = createContext<EcoPlatformContextValue | null>(null);

export function EcoPlatformProvider({
  children,
  appVersion,
  externalLocation,
}: {
  children: ReactNode;
  appVersion: AppVersionMode;
  externalLocation?: PlatformLocation | null;
}) {
  const [state, setState] = useState<PersistedPlatformState>(() => loadInitialState());
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const isCloudAiActive = appVersion === 'online' && isBrowserOnline;

  const [chatHistories, setChatHistories] = useState<ModeChatHistoryMap>(() =>
    loadInitialChats(state.language, isCloudAiActive),
  );
  const [archivedHistories, setArchivedHistories] = useState<ModeArchivedChatMap>(() =>
    loadInitialArchivedChats(),
  );

  const [currentTelemetry, setCurrentTelemetry] = useState<AirQualityPayload>(() =>
    analyzeLocationWithLocalAi(
      state.selectedLocation.lat,
      state.selectedLocation.lng,
      state.selectedLocation.name,
    ),
  );

  // Automatic network detection for seamless online <-> offline AI switching
  useEffect(() => {
    const handleOnline = () => setIsBrowserOnline(true);
    const handleOffline = () => setIsBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (externalLocation) {
      setState((prev) => ({ ...prev, selectedLocation: externalLocation }));
    }
  }, [externalLocation]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues cleanly
    }
  }, [state]);

  useEffect(() => {
    try {
      const compact: Partial<ModeChatHistoryMap> = {};
      for (const id of ALL_MODE_IDS) {
        compact[id] = chatHistories[id].slice(-36).map((m) => ({
          ...m,
          imagePreviewUrl: undefined,
        }));
      }
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [chatHistories]);

  useEffect(() => {
    try {
      const compact: Partial<ModeArchivedChatMap> = {};
      for (const id of ALL_MODE_IDS) {
        compact[id] = archivedHistories[id].slice(0, 15).map((session) => ({
          ...session,
          messages: session.messages.slice(-36).map((m) => ({
            ...m,
            imagePreviewUrl: undefined,
          })),
        }));
      }
      window.localStorage.setItem(ARCHIVED_CHATS_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [archivedHistories]);

  // Refresh untouched welcome messages if user changes language or connectivity state
  useEffect(() => {
    setChatHistories((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const id of ALL_MODE_IDS) {
        const list = prev[id];
        if (list.length === 1 && list[0].id.startsWith('welcome-')) {
          next[id] = [createModeWelcomeMessage(id, state.language, isCloudAiActive)];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [state.language, isCloudAiActive]);

  useEffect(() => {
    document.documentElement.style.fontSize = state.largeTextEnabled ? '17px' : '';
  }, [state.largeTextEnabled]);

  useEffect(() => {
    let cancelled = false;
    const { lat, lng, name } = state.selectedLocation;
    if (!isCloudAiActive) {
      setCurrentTelemetry(analyzeLocationWithLocalAi(lat, lng, name));
      return;
    }
    const fetchLive = async () => {
      try {
        const params = new URLSearchParams({ lat: String(lat), lng: String(lng), city: name });
        const res = await fetch(`/api/air-quality?${params.toString()}`);
        if (!res.ok) throw new Error('Live unavailable');
        const json = (await res.json()) as AirQualityPayload;
        if (!cancelled) setCurrentTelemetry(json);
      } catch {
        if (!cancelled) setCurrentTelemetry(analyzeLocationWithLocalAi(lat, lng, name));
      }
    };
    void fetchLive();
    return () => {
      cancelled = true;
    };
  }, [state.selectedLocation, isCloudAiActive]);

  const setLanguage = useCallback((language: AppLanguage) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const setPreferredMode = useCallback((mode: EcoModeId) => {
    setState((prev) => ({
      ...prev,
      preferredMode: mode,
      modeScope: mode,
      activeModes: prev.activeModes.includes(mode) ? prev.activeModes : [...prev.activeModes, mode],
    }));
  }, []);

  const selectStartupMode = useCallback((choice: EcoModeSelection) => {
    setState((prev) => ({
      ...prev,
      modeScope: choice,
      preferredMode: choice,
      activeModes: [...ALL_MODE_IDS],
    }));
  }, []);

  const setSelectedLocation = useCallback((selectedLocation: PlatformLocation) => {
    setState((prev) => ({ ...prev, selectedLocation }));
  }, []);

  const setNotificationsEnabled = useCallback((notificationsEnabled: boolean) => {
    setState((prev) => ({ ...prev, notificationsEnabled }));
  }, []);

  const setLargeTextEnabled = useCallback((largeTextEnabled: boolean) => {
    setState((prev) => ({ ...prev, largeTextEnabled }));
  }, []);

  const updateModeProfile = useCallback(
    <K extends keyof ModeProfiles>(mode: K, patch: Partial<ModeProfiles[K]>) => {
      setState((prev) => ({
        ...prev,
        modeProfiles: {
          ...prev.modeProfiles,
          [mode]: {
            ...prev.modeProfiles[mode],
            ...patch,
          },
        },
      }));
    },
    [],
  );

  const appendChatMessages = useCallback((mode: EcoModeId, msgs: ChatMessage[]) => {
    setChatHistories((prev) => ({
      ...prev,
      [mode]: [...prev[mode], ...msgs].slice(-48),
    }));
  }, []);

  const clearModeChat = useCallback(
    (mode: EcoModeId) => {
      const currentList = chatHistories[mode];
      const hasConversation = currentList.some((m) => !m.id.startsWith('welcome-'));
      if (hasConversation) {
        const snapshot: ArchivedConversation = {
          id: `arch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          savedAt: new Date().toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          title: deriveArchiveTitle(currentList, MODE_METADATA[mode].title[state.language]),
          messages: currentList.map((m) => ({ ...m, imagePreviewUrl: undefined })),
        };
        setArchivedHistories((prevArch) => ({
          ...prevArch,
          [mode]: [snapshot, ...prevArch[mode]].slice(0, 15),
        }));
      }
      setChatHistories((prev) => ({
        ...prev,
        [mode]: [createModeWelcomeMessage(mode, state.language, isCloudAiActive)],
      }));
    },
    [chatHistories, state.language, isCloudAiActive],
  );

  const restoreArchivedSession = useCallback(
    (mode: EcoModeId, archivedId: string) => {
      const target = archivedHistories[mode].find((s) => s.id === archivedId);
      if (!target || target.messages.length === 0) return;

      const currentList = chatHistories[mode];
      const hasActiveConversation = currentList.some((m) => !m.id.startsWith('welcome-'));

      setArchivedHistories((prevArch) => {
        const remaining = prevArch[mode].filter((s) => s.id !== archivedId);
        if (!hasActiveConversation) {
          return { ...prevArch, [mode]: remaining };
        }
        const currentSnapshot: ArchivedConversation = {
          id: `arch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          savedAt: new Date().toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          title: deriveArchiveTitle(currentList, MODE_METADATA[mode].title[state.language]),
          messages: currentList.map((m) => ({ ...m, imagePreviewUrl: undefined })),
        };
        return {
          ...prevArch,
          [mode]: [currentSnapshot, ...remaining].slice(0, 15),
        };
      });

      setChatHistories((prev) => ({
        ...prev,
        [mode]: target.messages,
      }));
    },
    [archivedHistories, chatHistories, state.language],
  );

  const deleteArchivedSession = useCallback((mode: EcoModeId, archivedId: string) => {
    setArchivedHistories((prev) => ({
      ...prev,
      [mode]: prev[mode].filter((s) => s.id !== archivedId),
    }));
  }, []);

  const resetPlatformPreferences = useCallback(() => {
    setState({
      ...DEFAULT_STATE,
      clientId: getDefaultClientId(),
    });
    setChatHistories(buildDefaultChatHistories('en', isCloudAiActive));
    setArchivedHistories(buildEmptyArchivedChats());
  }, [isCloudAiActive]);

  return (
    <EcoPlatformContext.Provider
      value={{
        state,
        currentTelemetry,
        appVersion,
        isBrowserOnline,
        isCloudAiActive,
        chatHistories,
        archivedHistories,
        setLanguage,
        setPreferredMode,
        selectStartupMode,
        setSelectedLocation,
        setNotificationsEnabled,
        setLargeTextEnabled,
        updateModeProfile,
        appendChatMessages,
        clearModeChat,
        restoreArchivedSession,
        deleteArchivedSession,
        resetPlatformPreferences,
      }}
    >
      {children}
    </EcoPlatformContext.Provider>
  );
}

export function useEcoPlatform(): EcoPlatformContextValue {
  const ctx = useContext(EcoPlatformContext);
  if (!ctx) {
    throw new Error('useEcoPlatform must be used within EcoPlatformProvider');
  }
  return ctx;
}
