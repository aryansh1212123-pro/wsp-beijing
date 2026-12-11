import type { AppLanguage, EcoModeId } from '../types/eco.ts';

export interface LanguageOption {
  id: AppLanguage;
  label: string;
  nativeLabel: string;
  speechLocale: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { id: 'en', label: 'English', nativeLabel: 'English', speechLocale: 'en-IN' },
  { id: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLocale: 'hi-IN' },
  { id: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', speechLocale: 'pa-IN' },
];

export const ALL_MODE_IDS: EcoModeId[] = [
  'student',
  'family',
  'worker',
  'gardener',
  'fitness',
  'knowledge',
];

export const MODE_METADATA: Record<
  EcoModeId,
  {
    id: EcoModeId;
    iconEmoji: string;
    accentHex: string;
    title: Record<AppLanguage, string>;
    aiTitle: Record<AppLanguage, string>;
    audience: Record<AppLanguage, string>;
    summary: Record<AppLanguage, string>;
  }
> = {
  student: {
    id: 'student',
    iconEmoji: '🎓',
    accentHex: '#38BDF8',
    title: {
      en: 'Student Mode',
      hi: 'छात्र मोड',
      pa: 'ਵਿਦਿਆਰਥੀ ਮੋਡ',
    },
    aiTitle: {
      en: 'Student AI',
      hi: 'स्टूडेंट AI',
      pa: 'ਸਟੂਡੈਂਟ AI',
    },
    audience: {
      en: 'School Study Assistant & NCERT Tutor',
      hi: 'स्कूल अध्ययन सहायक और NCERT ट्यूटर',
      pa: 'ਸਕੂਲ ਪੜ੍ਹਾਈ ਸਹਾਇਕ ਅਤੇ NCERT ਟਿਊਟਰ',
    },
    summary: {
      en: 'Daily NCERT-based science quizzes, step-by-step math solver, chapter notes, homework help & 7-day revision plans.',
      hi: 'NCERT आधारित दैनिक विज्ञान क्विज़, गणित हल, अध्याय नोट्स, होमवर्क मदद और 7-दिवसीय रिवीजन योजना।',
      pa: 'NCERT ਅਧਾਰਤ ਰੋਜ਼ਾਨਾ ਵਿਗਿਆਨ ਕੁਇਜ਼, ਗਣਿਤ ਹੱਲ, ਅਧਿਆਇ ਨੋਟਸ, ਹੋਮਵਰਕ ਮਦਦ ਅਤੇ 7-ਦਿਨਾਂ ਦੀ ਰਿਵੀਜ਼ਨ ਯੋਜਨਾ।',
    },
  },
  family: {
    id: 'family',
    iconEmoji: '🏠',
    accentHex: '#34D399',
    title: {
      en: 'Family Mode',
      hi: 'परिवार मोड',
      pa: 'ਪਰਿਵਾਰ ਮੋਡ',
    },
    aiTitle: {
      en: 'Family AI',
      hi: 'फैमिली AI',
      pa: 'ਫੈਮਿਲੀ AI',
    },
    audience: {
      en: 'Family Harmony, Budgeting & Everyday Decisions',
      hi: 'पारिवारिक खुशहाली, बजट और दैनिक निर्णय',
      pa: 'ਪਰਿਵਾਰਕ ਖੁਸ਼ਹਾਲੀ, ਬਜਟ ਅਤੇ ਰੋਜ਼ਾਨਾ ਫੈਸਲੇ',
    },
    summary: {
      en: 'Weekend bonding ideas, parent-child communication, household budgeting, health insurance literacy & saving routines.',
      hi: 'सप्ताहांत परिवार समय, संवाद सुझाव, घरेलू बजट शिक्षा, स्वास्थ्य बीमा समझ और बचत की आदतें।',
      pa: 'ਵੀਕਐਂਡ ਪਰਿਵਾਰਕ ਸਮਾਂ, ਗੱਲਬਾਤ ਸੁਝਾਅ, ਘਰੇਲੂ ਬਜਟ ਸਿੱਖਿਆ, ਸਿਹਤ ਬੀਮਾ ਜਾਣਕਾਰੀ ਅਤੇ ਬੱਚਤ ਆਦਤਾਂ।',
    },
  },
  worker: {
    id: 'worker',
    iconEmoji: '👨‍💻',
    accentHex: '#F59E0B',
    title: {
      en: 'Worker / Employed Mode',
      hi: 'कर्मचारी / कार्य मोड',
      pa: 'ਕਰਮਚਾਰੀ / ਕੰਮ ਮੋਡ',
    },
    aiTitle: {
      en: 'Worker AI',
      hi: 'वर्कर AI',
      pa: 'ਵਰਕਰ AI',
    },
    audience: {
      en: 'Productivity, Work-Life Balance & Career Growth',
      hi: 'कार्य दक्षता, संतुलन और करियर विकास',
      pa: 'ਕੰਮ ਦੀ ਰਫ਼ਤਾਰ, ਸੰਤੁਲਨ ਅਤੇ ਕਰੀਅਰ ਵਿਕਾਸ',
    },
    summary: {
      en: 'Daily healthy work timetables, stress management, email/report drafting, task prioritization & interview preparation.',
      hi: 'स्वस्थ दैनिक कार्य समय-सारणी, तनाव प्रबंधन, ईमेल/रिपोर्ट लेखन, कार्य प्राथमिकता और इंटरव्यू तैयारी।',
      pa: 'ਸਿਹਤਮੰਦ ਰੋਜ਼ਾਨਾ ਸਮਾਂ-ਸਾਰਣੀ, ਤਣਾਅ ਪ੍ਰਬੰਧਨ, ਈਮੇਲ/ਰਿਪੋਰਟ ਲੇਖਣ, ਕੰਮ ਤਰਜੀਹ ਅਤੇ ਇੰਟਰਵਿਊ ਤਿਆਰੀ।',
    },
  },
  gardener: {
    id: 'gardener',
    iconEmoji: '🌱',
    accentHex: '#10B981',
    title: {
      en: 'Gardener Mode',
      hi: 'बागवानी मोड',
      pa: 'ਬਾਗਬਾਨੀ ਮੋਡ',
    },
    aiTitle: {
      en: 'Gardener AI',
      hi: 'गार्डनर AI',
      pa: 'ਗਾਰਡਨਰ AI',
    },
    audience: {
      en: 'Plant Doctor, Organic Soil & Crop Care',
      hi: 'पौधा डॉक्टर, जैविक मिट्टी और फसल देखभाल',
      pa: 'ਪੌਦਾ ਡਾਕਟਰ, ਜੈਵਿਕ ਮਿੱਟੀ ਅਤੇ ਫ਼ਸਲ ਸੰਭਾਲ',
    },
    summary: {
      en: 'Photo-based Plant Doctor checks, soil fertility & natural fertilizers, composting, watering schedules & seasonal crops.',
      hi: 'फोटो आधारित पौधा डॉक्टर जांच, मिट्टी की उर्वरता, प्राकृतिक खाद, कम्पोस्टिंग और सिंचाई समय-सारणी।',
      pa: 'ਫੋਟੋ ਅਧਾਰਤ ਪੌਦਾ ਡਾਕਟਰ ਜਾਂਚ, ਮਿੱਟੀ ਦੀ ਉਪਜਾਊ ਸ਼ਕਤੀ, ਕੁਦਰਤੀ ਖਾਦ, ਕੰਪੋਸਟਿੰਗ ਅਤੇ ਪਾਣੀ ਦਾ ਸਮਾਂ।',
    },
  },
  fitness: {
    id: 'fitness',
    iconEmoji: '💪',
    accentHex: '#F97316',
    title: {
      en: 'Fitness Mode',
      hi: 'फिटनेस मोड',
      pa: 'ਫਿਟਨੈੱਸ ਮੋਡ',
    },
    aiTitle: {
      en: 'Fitness AI',
      hi: 'फिटनेस AI',
      pa: 'ਫਿਟਨੈੱਸ AI',
    },
    audience: {
      en: 'Personalized Workouts & Healthy Lifestyle',
      hi: 'व्यक्तिगत व्यायाम और स्वस्थ जीवनशैली',
      pa: 'ਨਿੱਜੀ ਕਸਰਤ ਅਤੇ ਸਿਹਤਮੰਦ ਜੀਵਨ ਸ਼ੈਲੀ',
    },
    summary: {
      en: 'Tailored beginner-to-advanced home/gym workouts, stamina & cardio plans, stretching, recovery & nutrition habits.',
      hi: 'स्तर के अनुसार घर/जिम वर्कआउट, स्टैमिना व कार्डियो योजना, स्ट्रेचिंग, रिकवरी और पोषण आदतें।',
      pa: 'ਪੱਧਰ ਮੁਤਾਬਕ ਘਰ/ਜਿੰਮ ਵਰਕਆਊਟ, ਸਟੈਮਿਨਾ ਤੇ ਕਾਰਡੀਓ ਯੋਜਨਾ, ਸਟ੍ਰੈਚਿੰਗ, ਰਿਕਵਰੀ ਅਤੇ ਪੋਸ਼ਣ ਆਦਤਾਂ।',
    },
  },
  knowledge: {
    id: 'knowledge',
    iconEmoji: '🌍',
    accentHex: '#2DD4BF',
    title: {
      en: 'Knowledge Mode',
      hi: 'ज्ञान और पर्यावरण मोड',
      pa: 'ਗਿਆਨ ਅਤੇ ਵਾਤਾਵਰਣ ਮੋਡ',
    },
    aiTitle: {
      en: 'Knowledge AI',
      hi: 'नॉलेज AI',
      pa: 'ਨੌਲੇਜ AI',
    },
    audience: {
      en: 'AQI Map, 3D Country Earth & Climate AI',
      hi: 'AQI मानचित्र, 3D देश ग्लोब और जलवायु AI',
      pa: 'AQI ਨਕਸ਼ਾ, 3D ਦੇਸ਼ ਗਲੋਬ ਅਤੇ ਜਲਵਾਯੂ AI',
    },
    summary: {
      en: 'Interactive Google Maps AQI explorer, 3D Country Pollution Earth globe, PM2.5/O₃/NO₂ science, soil fertility & climate guidance.',
      hi: 'इंटरैक्टिव Google Maps AQI एक्सप्लोरर, 3D देश प्रदूषण ग्लोब, PM2.5/O₃/NO₂ विज्ञान, मिट्टी की उर्वरता और जलवायु मार्गदर्शन।',
      pa: 'ਇੰਟਰਐਕਟਿਵ Google Maps AQI ਖੋਜੀ, 3D ਦੇਸ਼ ਪ੍ਰਦੂਸ਼ਣ ਗਲੋਬ, PM2.5/O₃/NO₂ ਵਿਗਿਆਨ, ਮਿੱਟੀ ਦੀ ਉਪਜਾਊ ਸ਼ਕਤੀ ਅਤੇ ਜਲਵਾਯੂ ਮਦਦ।',
    },
  },
};

export interface UiStrings {
  navHome: string;
  navModes: string;
  navAi: string;
  navSettings: string;
  askEcoAi: string;
  myModesTag: string;
  myModesTitle: string;
  myModesSubtitle: string;
  settingsTag: string;
  settingsTitle: string;
  languageLabel: string;
  offlineLabel: string;
  onlineLabel: string;
}

const STRINGS: Record<AppLanguage, UiStrings> = {
  en: {
    navHome: 'Sanctuary',
    navModes: 'AI Modes',
    navAi: 'ECO AI',
    navSettings: 'Settings',
    askEcoAi: 'Open AI Chat',
    myModesTag: '03 · SIX SPECIALIZED AI ASSISTANTS',
    myModesTitle: 'Choose a Mode & Start Talking',
    myModesSubtitle:
      'Every mode opens its own dedicated AI assistant with tailored personality, suggested questions, separate conversation history, and offline fallback.',
    settingsTag: '04 · Preferences, Language & Connectivity',
    settingsTitle: 'ECO LUMEN Settings & Accessibility',
    languageLabel: 'Display & AI Language',
    offlineLabel: 'Offline',
    onlineLabel: 'Online',
  },
  hi: {
    navHome: 'सैंचुरी',
    navModes: 'AI मोड',
    navAi: 'इको AI',
    navSettings: 'सेटिंग्स',
    askEcoAi: 'AI चैट खोलें',
    myModesTag: '03 · छह विशेष AI सहायक',
    myModesTitle: 'अपना मोड चुनें और बात शुरू करें',
    myModesSubtitle:
      'हर मोड में अपनी विशेष AI समझ, सुझाए गए प्रश्न, अलग चैट इतिहास और ऑफलाइन सहायता उपलब्ध है।',
    settingsTag: '04 · भाषा, कनेक्टिविटी और सुगमता',
    settingsTitle: 'इको ल्यूमेन सेटिंग्स और सुगमता',
    languageLabel: 'ऐप और AI भाषा',
    offlineLabel: 'ऑफलाइन',
    onlineLabel: 'ऑनलाइन',
  },
  pa: {
    navHome: 'ਸੈਂਕਚੂਰੀ',
    navModes: 'AI ਮੋਡ',
    navAi: 'ਈਕੋ AI',
    navSettings: 'ਸੈਟਿੰਗਾਂ',
    askEcoAi: 'AI ਚੈਟ ਖੋਲ੍ਹੋ',
    myModesTag: '03 · ਛੇ ਵਿਸ਼ੇਸ਼ AI ਸਹਾਇਕ',
    myModesTitle: 'ਆਪਣਾ ਮੋਡ ਚੁਣੋ ਅਤੇ ਗੱਲ ਸ਼ੁਰੂ ਕਰੋ',
    myModesSubtitle:
      'ਹਰ ਮੋਡ ਵਿੱਚ ਆਪਣੀ ਵਿਸ਼ੇਸ਼ AI ਸਮਝ, ਸੁਝਾਏ ਗਏ ਸਵਾਲ, ਵੱਖਰਾ ਚੈਟ ਇਤਿਹਾਸ ਅਤੇ ਔਫਲਾਈਨ ਸਹਾਇਤਾ ਹੈ।',
    settingsTag: '04 · ਭਾਸ਼ਾ, ਕਨੈਕਟੀਵਿਟੀ ਅਤੇ ਸਹੂਲਤਾਂ',
    settingsTitle: 'ਈਕੋ ਲਿਊਮਨ ਸੈਟਿੰਗਾਂ ਅਤੇ ਸਹੂਲਤਾਂ',
    languageLabel: 'ਐਪ ਅਤੇ AI ਭਾਸ਼ਾ',
    offlineLabel: 'ਔਫਲਾਈਨ',
    onlineLabel: 'ਔਨਲਾਈਨ',
  },
};

export function getUiStrings(lang: AppLanguage): UiStrings {
  return STRINGS[lang] ?? STRINGS.en;
}
