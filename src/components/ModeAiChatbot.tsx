import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Cpu,
  Globe,
  History,
  MapPin,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { useEcoPlatform } from '../context/EcoPlatformContext.tsx';
import { getLandAndAgricultureProfile } from '../data/landAgricultureData.ts';
import { MODE_METADATA, SUPPORTED_LANGUAGES } from '../i18n/translations.ts';
import {
  analyzeImageOfflineVisuals,
  compressImageFileToDataUrl,
  isSupportedImageFile,
} from '../services/imageAnalyzer.ts';
import {
  askModeOfflineAi,
  extractFitnessProfileFromText,
  extractPlaceFromQuery,
  extractStudentProfileFromText,
} from '../services/modeOfflineAi.ts';
import type {
  AppVersionMode,
  ChatImageAttachment,
  ChatMessage,
  EcoModeId,
  PlaceSearchResult,
} from '../types/eco.ts';
import type { HistorySelectionPayload } from './ConversationHistoryDrawer.tsx';

export interface RevisitedChatSelection extends HistorySelectionPayload {
  nonce: number;
}

export interface PrefilledAiPrompt {
  text: string;
  nonce: number;
}

interface ModeAiChatbotProps {
  activeMode: EcoModeId;
  appVersion: AppVersionMode;
  onSelectAppVersion: (v: AppVersionMode) => void;
  onOpenHistory?: () => void;
  onFocusMapPlace?: (place: PlaceSearchResult) => void;
  prefilledPrompt?: PrefilledAiPrompt | null;
  revisitedSelection?: RevisitedChatSelection | null;
  chatInputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

const MODE_SUGGESTED_QUESTIONS: Record<EcoModeId, string[]> = {
  student: [
    "Give me today's science quiz.",
    'Explain a mathematics problem.',
    'Make my seven-day revision plan.',
    'Give me notes for my chapter.',
    'Test my knowledge.',
  ],
  family: [
    'How can I spend a happy weekend with my family?',
    'How can I manage household expenses?',
    'Why is health insurance important?',
    'How can I improve family relationships?',
  ],
  worker: [
    'Create my daily work timetable.',
    'Help me complete my project.',
    'How can I manage workplace stress?',
    'Give me tips for career growth.',
  ],
  gardener: [
    'How can I improve soil fertility?',
    'Identify my plant problem.',
    'Suggest natural fertilizers.',
    'Create a watering schedule.',
  ],
  fitness: [
    'Create a beginner workout.',
    'Suggest exercises for my fitness goal.',
    'Make my daily fitness routine.',
    'How can I improve my stamina?',
  ],
  knowledge: [
    'What is the current AQI in my city?',
    'Explain PM2.5.',
    'Which places have cleaner air?',
    'Explain soil fertility.',
    'How can I reduce pollution?',
  ],
};

function buildModeProfileSummary(
  mode: EcoModeId,
  profiles: ReturnType<typeof useEcoPlatform>['state']['modeProfiles'],
): string | undefined {
  if (mode === 'student') {
    const p = profiles.student;
    const parts = [
      p.classLevel && `Class: ${p.classLevel}`,
      p.board && `Board: ${p.board}`,
      p.subjects && `Subjects: ${p.subjects}`,
      p.prepLevel && `Prep Level: ${p.prepLevel}`,
      p.difficulties && `Difficulties: ${p.difficulties}`,
      p.goals && `Goals: ${p.goals}`,
      p.dailyHours && `Daily Hours: ${p.dailyHours}`,
      p.examDate && `Exam Date: ${p.examDate}`,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' | ') : undefined;
  }

  if (mode === 'fitness') {
    const p = profiles.fitness;
    const parts = [
      p.ageRange && `Age: ${p.ageRange}`,
      p.goals && `Goals: ${p.goals}`,
      p.fitnessLevel && `Level: ${p.fitnessLevel}`,
      p.experience && `Experience: ${p.experience}`,
      p.availableTime && `Daily Time: ${p.availableTime}`,
      p.equipment && `Equipment: ${p.equipment}`,
      p.preferences && `Preferences: ${p.preferences}`,
      p.limitations && `Limitations: ${p.limitations}`,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' | ') : undefined;
  }

  return undefined;
}

function buildFollowUpSuggestionsForMessage(
  mode: EcoModeId,
  msg: ChatMessage,
): string[] {
  const firstLine = msg.content
    .replace(/[*#_`>•]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const topicSnippet =
    firstLine.length > 52 ? `${firstLine.slice(0, 49).trim()}...` : firstLine;

  if (mode === 'student') {
    return [
      `Give me 3 practice questions based on: "${topicSnippet}"`,
      `Explain "${topicSnippet}" step by step with a simple example.`,
      `Summarize "${topicSnippet}" into crisp bullet revision notes.`,
    ];
  }
  if (mode === 'family') {
    return [
      `Give practical weekend or home action steps for: "${topicSnippet}"`,
      `How can our whole family apply "${topicSnippet}" on a simple budget?`,
    ];
  }
  if (mode === 'worker') {
    return [
      `Turn "${topicSnippet}" into a clear prioritized action checklist.`,
      `Draft a short professional email or summary based on "${topicSnippet}"`,
    ];
  }
  if (mode === 'gardener') {
    return [
      `What natural soil or compost care steps support "${topicSnippet}"?`,
      `What signs should I inspect next week regarding "${topicSnippet}"?`,
    ];
  }
  if (mode === 'fitness') {
    return [
      `Give an easier progression and warm-up for: "${topicSnippet}"`,
      `Add recovery and hydration guidance for "${topicSnippet}"`,
    ];
  }
  return [
    `What practical local actions connect to: "${topicSnippet}"?`,
    `Compare this on the Knowledge Map and 3D Country Pollution Earth.`,
  ];
}

export function ModeAiChatbot({
  activeMode,
  appVersion,
  onSelectAppVersion,
  onOpenHistory,
  onFocusMapPlace,
  prefilledPrompt,
  revisitedSelection,
  chatInputRef,
}: ModeAiChatbotProps) {
  const {
    state,
    currentTelemetry,
    isBrowserOnline,
    isCloudAiActive,
    chatHistories,
    archivedHistories,
    setLanguage,
    updateModeProfile,
    appendChatMessages,
    clearModeChat,
  } = useEcoPlatform();

  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [attachment, setAttachment] = useState<ChatImageAttachment | null>(null);
  const [listening, setListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [revisitedFollowUps, setRevisitedFollowUps] = useState<string[] | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'info' | 'warning';
    text: string;
  } | null>(null);
  const [showProfileDrawer, setShowProfileDrawer] = useState(false);

  const listRef = useRef<HTMLDivElement | null>(null);
  const internalInputRef = useRef<HTMLTextAreaElement | null>(null);
  const inputTargetRef = chatInputRef ?? internalInputRef;
  const prevNetOnlineRef = useRef(isBrowserOnline);
  const skipNextBottomScrollRef = useRef(false);
  const activeModeRef = useRef<EcoModeId>(activeMode);
  const offlineTimerRef = useRef<number | null>(null);
  const recognitionRef = useRef<{ stop?: () => void; abort?: () => void } | null>(null);

  activeModeRef.current = activeMode;

  const messages = chatHistories[activeMode] ?? [];
  const meta = MODE_METADATA[activeMode];
  const suggestedQuestions = MODE_SUGGESTED_QUESTIONS[activeMode];
  const savedHistoryCount =
    messages.filter((m) => !m.id.startsWith('welcome-')).length +
    archivedHistories[activeMode].reduce(
      (sum, s) => sum + s.messages.filter((m) => !m.id.startsWith('welcome-')).length,
      0,
    );

  // Inform user cleanly whenever browser connectivity changes automatically
  useEffect(() => {
    if (prevNetOnlineRef.current !== isBrowserOnline) {
      prevNetOnlineRef.current = isBrowserOnline;
      if (!isBrowserOnline) {
        setStatusNotice({
          tone: 'info',
          text: 'Internet connection lost — automatically switched to Offline Knowledge Assistant.',
        });
      } else if (appVersion === 'online') {
        setStatusNotice({
          tone: 'info',
          text: 'Connection restored — Online AI (Gemini) is active again.',
        });
      }
    }
  }, [isBrowserOnline, appVersion]);

  // Clear stale notice, timers, voice, and revisited highlight when switching modes
  useEffect(() => {
    setStatusNotice(null);
    setAttachment(null);
    setThinking(false);
    setShowProfileDrawer(false);
    setHighlightedMsgId(null);
    setRevisitedFollowUps(null);
    if (offlineTimerRef.current !== null) {
      window.clearTimeout(offlineTimerRef.current);
      offlineTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop?.();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
      setListening(false);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cleanup errors
      }
      setSpeakingMsgId(null);
    }
  }, [activeMode]);

  // Cleanup timers, speech synthesis, and voice recognition on unmount
  useEffect(() => {
    return () => {
      if (offlineTimerRef.current !== null) {
        window.clearTimeout(offlineTimerRef.current);
      }
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // Ignore abort errors
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speechSynthesis errors
        }
      }
    };
  }, []);

  // Scroll to bottom on new messages unless navigating to a revisited history message
  useEffect(() => {
    if (skipNextBottomScrollRef.current) {
      skipNextBottomScrollRef.current = false;
      return;
    }
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length, thinking, activeMode]);

  // Re-populate focus & follow-up context when user selects a message from Conversation History drawer
  useEffect(() => {
    if (!revisitedSelection) return;
    const targetMsg = revisitedSelection.message;
    skipNextBottomScrollRef.current = true;
    setHighlightedMsgId(targetMsg.id);
    setRevisitedFollowUps(buildFollowUpSuggestionsForMessage(activeMode, targetMsg));

    if (targetMsg.role === 'user') {
      setInput(targetMsg.content);
    }

    const scrollTimer = window.setTimeout(() => {
      const container = listRef.current;
      if (!container) return;
      const safeId =
        typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
          ? CSS.escape(targetMsg.id)
          : targetMsg.id.replace(/["\\]/g, '\\$&');
      const targetEl = container.querySelector<HTMLElement>(
        `[data-chat-msg-id="${safeId}"]`,
      );
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (targetMsg.role === 'user') {
        inputTargetRef.current?.focus();
      }
    }, 80);

    return () => window.clearTimeout(scrollTimer);
  }, [revisitedSelection, activeMode, inputTargetRef]);

  // Insert prefilled question from Knowledge Map or 3D Earth without auto-sending
  useEffect(() => {
    if (!prefilledPrompt?.text) return;
    setInput(prefilledPrompt.text);
    window.requestAnimationFrame(() => {
      const el = inputTargetRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(prefilledPrompt.text.length, prefilledPrompt.text.length);
      }
    });
  }, [prefilledPrompt, inputTargetRef]);

  const speakReply = (msgId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (speakingMsgId === msgId) {
        window.speechSynthesis.cancel();
        setSpeakingMsgId(null);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const langSpec = SUPPORTED_LANGUAGES.find((l) => l.id === state.language);
      utter.lang = langSpec?.speechLocale ?? 'en-IN';
      utter.onend = () => setSpeakingMsgId(null);
      utter.onerror = () => setSpeakingMsgId(null);
      setSpeakingMsgId(msgId);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeakingMsgId(null);
    }
  };

  const toggleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    if (listening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // Ignore stop failure
      }
      recognitionRef.current = null;
      setListening(false);
      return;
    }

    const SpeechRecCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => unknown;
          webkitSpeechRecognition?: new () => unknown;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      setStatusNotice({
        tone: 'warning',
        text: 'Voice input is not supported in this browser — you can type your question directly below.',
      });
      return;
    }

    try {
      const rec = new SpeechRecCtor() as {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
      const langSpec = SUPPORTED_LANGUAGES.find((l) => l.id === state.language);
      rec.lang = langSpec?.speechLocale ?? 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript;
        if (spoken) {
          setInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
          inputTargetRef.current?.focus();
        }
      };
      rec.onerror = () => {
        recognitionRef.current = null;
        setListening(false);
      };
      rec.onend = () => {
        recognitionRef.current = null;
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setStatusNotice({
        tone: 'warning',
        text: 'Microphone access could not be started — please type your question directly below.',
      });
    }
  };

  const handleImagePick = async (file: File | undefined) => {
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      setStatusNotice({
        tone: 'warning',
        text: 'Please upload a JPEG, PNG, or WebP photograph.',
      });
      return;
    }
    const { dataUrl, mimeType } = await compressImageFileToDataUrl(file, 900, 0.8);
    setAttachment({ name: file.name, mimeType, dataUrl });
    inputTargetRef.current?.focus();
  };

  // Suggested question interaction: insert into input bar ONLY (do NOT auto-send!)
  const handleSuggestedClick = (question: string) => {
    setInput(question);
    window.requestAnimationFrame(() => {
      const el = inputTargetRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(question.length, question.length);
      }
    });
  };

  const handleSend = useCallback(async () => {
    const trimmed = input.trim();
    const currentAttachment = attachment;
    if ((!trimmed && !currentAttachment) || thinking) return;

    const userText =
      trimmed ||
      (activeMode === 'gardener'
        ? `Please inspect this uploaded plant/crop photograph (${currentAttachment?.name}). What symptoms do you see and what safe care should I take?`
        : `Please analyze this uploaded photograph (${currentAttachment?.name}).`);

    // Capture lightweight conversational profile details locally for Student & Fitness
    if (activeMode === 'student') {
      const patch = extractStudentProfileFromText(userText);
      if (Object.keys(patch).length > 0) updateModeProfile('student', patch);
    } else if (activeMode === 'fitness') {
      const patch = extractFitnessProfileFromText(userText);
      if (Object.keys(patch).length > 0) updateModeProfile('fitness', patch);
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      modeContext: activeMode,
      imagePreviewUrl: currentAttachment?.dataUrl,
    };

    const nextHistory = [...messages, userMsg];
    appendChatMessages(activeMode, [userMsg]);
    setInput('');
    setAttachment(null);
    setStatusNotice(null);
    setThinking(true);

    let visualSummary: string | undefined;
    if (currentAttachment) {
      const domain = activeMode === 'gardener' ? 'plant' : 'waste';
      const vis = await analyzeImageOfflineVisuals(currentAttachment.dataUrl, domain);
      visualSummary = `${vis.headline}\n• ${vis.observations.join('\n• ')}\n• Suggested Safe Steps:\n  - ${vis.recommendedActions.join('\n  - ')}`;
    }

    const offlineResult = askModeOfflineAi(activeMode, userText, {
      language: state.language,
      profiles: state.modeProfiles,
      telemetry: currentTelemetry,
      visualSummary,
    });

    if (offlineResult.extractedStudentPatch && Object.keys(offlineResult.extractedStudentPatch).length > 0) {
      updateModeProfile('student', offlineResult.extractedStudentPatch);
    }
    if (offlineResult.extractedFitnessPatch && Object.keys(offlineResult.extractedFitnessPatch).length > 0) {
      updateModeProfile('fitness', offlineResult.extractedFitnessPatch);
    }

    const targetMode = activeMode;
    const resolvedMatchedPlace: PlaceSearchResult | undefined =
      targetMode === 'knowledge'
        ? offlineResult.matchedPlace ?? extractPlaceFromQuery(userText) ?? undefined
        : undefined;

    // 1. Offline Assistant path (explicit Offline Version or browser disconnected)
    if (!isCloudAiActive) {
      if (offlineTimerRef.current !== null) {
        window.clearTimeout(offlineTimerRef.current);
      }
      offlineTimerRef.current = window.setTimeout(() => {
        offlineTimerRef.current = null;
        const offlineMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: offlineResult.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          providerMeta: offlineResult.modelLabel,
          modeContext: targetMode,
          matchedPlace: resolvedMatchedPlace,
        };
        appendChatMessages(targetMode, [offlineMsg]);
        if (activeModeRef.current === targetMode) {
          setThinking(false);
        }
      }, 120);
      return;
    }

    // 2. Online AI path (Gemini server route)
    try {
      const apiMessages = nextHistory
        .filter((m) => !m.id.startsWith('welcome-'))
        .slice(-14)
        .map((m) => ({ role: m.role, content: m.content }));

      const land =
        targetMode === 'knowledge'
          ? getLandAndAgricultureProfile(
              currentTelemetry.lat,
              currentTelemetry.lng,
              currentTelemetry.locationName,
            )
          : null;

      const knowledgeSummary =
        targetMode === 'knowledge' && land
          ? `Reference Region: ${currentTelemetry.locationName} (${currentTelemetry.sourceLabel}). AQI ${currentTelemetry.aqi} (${currentTelemetry.category}), Pollution ${currentTelemetry.pollutionPct}%, PM2.5 ${currentTelemetry.pm25}, PM10 ${currentTelemetry.pm10}, O3 ${currentTelemetry.o3}, NO2 ${currentTelemetry.no2}, Temp ${currentTelemetry.temperatureC ?? 'N/A'}C, Humidity ${currentTelemetry.humidityPct ?? 'N/A'}%. Soil: ${land.soilType} (${land.fertilityScore}% ${land.fertilityLabel}), Crops: ${land.primaryCrops.join(', ')}.`
          : undefined;

      const res = await fetch('/api/eco-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          imageDataUrl: currentAttachment?.dataUrl,
          context: {
            activeMode,
            isLit: document.documentElement.classList.contains('dark') ? false : true,
            language: state.language,
            locationSummary:
              activeMode === 'knowledge' || activeMode === 'gardener' || activeMode === 'fitness'
                ? `${currentTelemetry.locationName} · AQI ${currentTelemetry.aqi} (${currentTelemetry.category}) · Temp ${currentTelemetry.temperatureC ?? 'N/A'}°C · Humidity ${currentTelemetry.humidityPct ?? 'N/A'}% (${currentTelemetry.sourceLabel})`
                : undefined,
            modeProfileSummary: buildModeProfileSummary(activeMode, state.modeProfiles),
            knowledgeSummary,
          },
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        reply?: string;
        provider?: string;
        model?: string;
        error?: string;
        message?: string;
      };

      if (!res.ok || !payload.reply) {
        const errMessage =
          payload.message || 'Online AI is temporarily unavailable right now.';
        setStatusNotice({
          tone: 'warning',
          text: `${errMessage} You can retry or switch to Offline Assistant below.`,
        });
        const errorMsg: ChatMessage = {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `Online AI could not respond (${payload.error || res.status}): ${errMessage}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          providerMeta: 'Online AI Error Notice',
          modeContext: targetMode,
        };
        appendChatMessages(targetMode, [errorMsg]);
        if (activeModeRef.current === targetMode) {
          setThinking(false);
        }
        return;
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: payload.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        providerMeta: payload.model ? `Online AI · ${payload.model}` : 'Online AI · Gemini',
        modeContext: targetMode,
        matchedPlace: resolvedMatchedPlace,
      };
      appendChatMessages(targetMode, [aiMsg]);
    } catch {
      // True network drop: fall back transparently to Offline Assistant
      if (activeModeRef.current === targetMode) {
        setStatusNotice({
          tone: 'info',
          text: 'Network unreachable — answered using Offline Knowledge Assistant instead.',
        });
      }
      const fallbackMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: offlineResult.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        providerMeta: offlineResult.modelLabel,
        modeContext: targetMode,
        matchedPlace: resolvedMatchedPlace,
      };
      appendChatMessages(targetMode, [fallbackMsg]);
    } finally {
      if (activeModeRef.current === targetMode) {
        setThinking(false);
      }
    }
  }, [
    activeMode,
    appendChatMessages,
    attachment,
    currentTelemetry,
    input,
    isCloudAiActive,
    messages,
    state.language,
    state.modeProfiles,
    thinking,
    updateModeProfile,
  ]);

  const studentProfile = state.modeProfiles.student;
  const fitnessProfile = state.modeProfiles.fitness;
  const hasProfileToggle = activeMode === 'student' || activeMode === 'fitness';

  return (
    <div
      className="theme-surface bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-3xl overflow-hidden shadow-xl flex flex-col"
      aria-label={`${meta.aiTitle[state.language]} chat workspace`}
    >
      {/* Top Chat Header: Selected Mode Identity + Connectivity Status + Language + Clear */}
      <div className="px-5 py-4 bg-[#064E3B] text-[#F5F0E5] border-b border-[#D4AF6A]/25 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-2xl leading-none" aria-hidden="true">
              {meta.iconEmoji}
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold leading-none tracking-tight">
              {meta.title[state.language]}
            </h3>
            <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-[#D4AF6A] text-[#071B18] font-semibold">
              {meta.aiTitle[state.language]}
            </span>
          </div>
          <p className="text-xs text-[#DCEFE5]/85">
            {meta.audience[state.language]}
            {activeMode === 'knowledge'
              ? ` · Map Focus: ${currentTelemetry.locationName} (AQI ${currentTelemetry.aqi} · ${currentTelemetry.pollutionPct}%)`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Active Online / Offline Indicator */}
          <button
            type="button"
            onClick={() => onSelectAppVersion(appVersion === 'online' ? 'offline' : 'online')}
            title="Toggle Online AI / Offline Assistant"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
              isCloudAiActive
                ? 'bg-[#071B18]/75 border-[#D4AF6A]/65 text-[#F5F0E5]'
                : 'bg-[#D4AF6A]/20 border-[#D4AF6A]/60 text-[#F5F0E5]'
            }`}
          >
            {isCloudAiActive ? (
              <>
                <Globe className="w-3.5 h-3.5 text-[#D4AF6A]" />
                <span>Online AI</span>
              </>
            ) : (
              <>
                {isBrowserOnline ? (
                  <Cpu className="w-3.5 h-3.5 text-[#D4AF6A]" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-[#D4AF6A]" />
                )}
                <span>Offline AI</span>
              </>
            )}
          </button>

          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              aria-label={`Open ${meta.title.en} conversation history`}
              title="Open Conversation History drawer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#071B18]/65 border border-[#D4AF6A]/45 hover:border-[#D4AF6A] text-[#F5F0E5] cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span>History</span>
              {savedHistoryCount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-[#D4AF6A] text-[#071B18] text-[10px] font-mono-tabular font-bold leading-tight">
                  {savedHistoryCount}
                </span>
              )}
            </button>
          )}

          {hasProfileToggle && (
            <button
              type="button"
              onClick={() => setShowProfileDrawer((p) => !p)}
              aria-expanded={showProfileDrawer}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#071B18]/65 border border-[#D4AF6A]/40 hover:border-[#D4AF6A] text-[#F5F0E5] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span>{activeMode === 'student' ? 'Study Profile' : 'Fitness Profile'}</span>
            </button>
          )}

          <select
            aria-label="Select AI conversation language"
            value={state.language}
            onChange={(e) => setLanguage(e.target.value as 'en' | 'hi' | 'pa')}
            className="px-2 py-1.5 rounded-lg bg-[#071B18]/75 border border-[#D4AF6A]/45 text-[11px] text-[#F5F0E5] cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nativeLabel}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setThinking(false);
              setAttachment(null);
              setStatusNotice(null);
              setHighlightedMsgId(null);
              setRevisitedFollowUps(null);
              clearModeChat(activeMode);
            }}
            aria-label={`Clear ${meta.title.en} conversation`}
            title="Save & clear conversation"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#071B18]/65 border border-white/15 hover:border-[#D4AF6A] text-[11px] text-[#F5F0E5] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#D4AF6A]" />
            <span className="hidden sm:inline">Clear Chat</span>
          </button>
        </div>
      </div>

      {/* Optional Lightweight Profile Strip (Student 6 Fields / Fitness 8 Fields) */}
      {showProfileDrawer && activeMode === 'student' && (
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          <input
            type="text"
            value={studentProfile.classLevel ?? ''}
            onChange={(e) => updateModeProfile('student', { classLevel: e.target.value })}
            placeholder="Class (e.g., Class 10)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={studentProfile.board ?? ''}
            onChange={(e) => updateModeProfile('student', { board: e.target.value })}
            placeholder="Board (e.g., CBSE / NCERT)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={studentProfile.subjects ?? ''}
            onChange={(e) => updateModeProfile('student', { subjects: e.target.value })}
            placeholder="Subjects (Math, Science...)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={studentProfile.prepLevel ?? ''}
            onChange={(e) => updateModeProfile('student', { prepLevel: e.target.value })}
            placeholder="Prep Level (Beginner / Strong)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={studentProfile.difficulties ?? ''}
            onChange={(e) => updateModeProfile('student', { difficulties: e.target.value })}
            placeholder="Difficulties (Trigonometry...)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={studentProfile.goals ?? ''}
            onChange={(e) => updateModeProfile('student', { goals: e.target.value })}
            placeholder="Goal (90% / Concept clarity)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between text-[11px] opacity-75 pt-1">
            <span>Saved automatically for Student AI quizzes, notes &amp; revision timetables.</span>
            <button
              type="button"
              onClick={() => setShowProfileDrawer(false)}
              className="inline-flex items-center gap-1 text-[#D4AF6A] font-semibold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Done</span>
            </button>
          </div>
        </div>
      )}

      {showProfileDrawer && activeMode === 'fitness' && (
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <input
            type="text"
            value={fitnessProfile.ageRange ?? ''}
            onChange={(e) => updateModeProfile('fitness', { ageRange: e.target.value })}
            placeholder="Age range (e.g., 22–30)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={fitnessProfile.goals ?? ''}
            onChange={(e) => updateModeProfile('fitness', { goals: e.target.value })}
            placeholder="Goal (Stamina / Strength)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={fitnessProfile.fitnessLevel ?? ''}
            onChange={(e) => updateModeProfile('fitness', { fitnessLevel: e.target.value })}
            placeholder="Level (Beginner / Interm.)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={fitnessProfile.experience ?? ''}
            onChange={(e) => updateModeProfile('fitness', { experience: e.target.value })}
            placeholder="Experience (New / 1 yr)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={fitnessProfile.availableTime ?? ''}
            onChange={(e) => updateModeProfile('fitness', { availableTime: e.target.value })}
            placeholder="Daily time (30 mins)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={fitnessProfile.equipment ?? ''}
            onChange={(e) => updateModeProfile('fitness', { equipment: e.target.value })}
            placeholder="Equipment (None / Gym)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={fitnessProfile.preferences ?? ''}
            onChange={(e) => updateModeProfile('fitness', { preferences: e.target.value })}
            placeholder="Preferences (Walking, Yoga)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <input
            type="text"
            value={fitnessProfile.limitations ?? ''}
            onChange={(e) => updateModeProfile('fitness', { limitations: e.target.value })}
            placeholder="Limitations (Knee / Back)"
            className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
          />
          <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between text-[11px] opacity-75 pt-1">
            <span>Saved automatically so Fitness AI tailors safe, level-matched exercises.</span>
            <button
              type="button"
              onClick={() => setShowProfileDrawer(false)}
              className="inline-flex items-center gap-1 text-[#D4AF6A] font-semibold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Done</span>
            </button>
          </div>
        </div>
      )}

      {/* Connectivity / API Notice Strip */}
      {statusNotice && (
        <div
          role="status"
          className={`px-5 py-2.5 text-xs flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] ${
            statusNotice.tone === 'warning'
              ? 'bg-amber-500/12 text-amber-300 dark:text-amber-200'
              : 'bg-[#D4AF6A]/12 text-[var(--text-primary)]'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-[#D4AF6A] shrink-0" />
            <span>{statusNotice.text}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {appVersion === 'online' && statusNotice.tone === 'warning' && (
              <button
                type="button"
                onClick={() => {
                  onSelectAppVersion('offline');
                  setStatusNotice(null);
                }}
                className="px-2.5 py-1 rounded bg-[#064E3B] text-[#F5F0E5] text-[11px] font-semibold cursor-pointer"
              >
                Use Offline AI
              </button>
            )}
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              aria-label="Dismiss notice"
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Conversation History Stream */}
      <div
        ref={listRef}
        className="h-[430px] sm:h-[470px] overflow-y-auto px-5 py-5 space-y-4 bg-[var(--surface-canvas)]/45"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isSpeaking = speakingMsgId === msg.id;
          const isHighlighted = highlightedMsgId === msg.id;

          return (
            <div
              key={msg.id}
              data-chat-msg-id={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap transition-all ${
                  isUser
                    ? 'bg-[#064E3B] text-[#F5F0E5] rounded-br-sm shadow-sm'
                    : 'theme-surface bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-bl-sm shadow-sm'
                } ${isHighlighted ? 'ring-2 ring-[#D4AF6A] shadow-[0_0_20px_rgba(212,175,106,0.28)]' : ''}`}
              >
                {msg.imagePreviewUrl && (
                  <img
                    src={msg.imagePreviewUrl}
                    alt="Uploaded photo"
                    className="w-full max-h-48 object-cover rounded-xl mb-2.5 border border-white/15"
                  />
                )}
                {msg.content}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 mt-1 px-1 text-[10px] opacity-75">
                <span>
                  {msg.timestamp}
                  {msg.providerMeta ? ` · ${msg.providerMeta}` : ''}
                </span>
                {!isUser && (
                  <button
                    type="button"
                    onClick={() => speakReply(msg.id, msg.content)}
                    aria-label={isSpeaking ? 'Stop speaking answer' : 'Listen to answer'}
                    className="inline-flex items-center gap-1 hover:text-[#D4AF6A] cursor-pointer font-semibold"
                  >
                    {isSpeaking ? (
                      <VolumeX className="w-3 h-3" />
                    ) : (
                      <Volume2 className="w-3 h-3" />
                    )}
                    <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                  </button>
                )}
                {!isUser &&
                  activeMode === 'knowledge' &&
                  msg.matchedPlace &&
                  onFocusMapPlace && (
                    <button
                      type="button"
                      onClick={() => onFocusMapPlace(msg.matchedPlace!)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B] cursor-pointer font-semibold"
                    >
                      <MapPin className="w-3 h-3 text-[#D4AF6A]" />
                      <span>Pin {msg.matchedPlace.name} on Knowledge Map</span>
                    </button>
                  )}
              </div>
            </div>
          );
        })}

        {thinking && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-bl-sm px-4 py-3 theme-surface bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center gap-2 text-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF6A] animate-bounce" />
              <span
                className="w-1.5 h-1.5 rounded-full bg-[#D4AF6A] animate-bounce"
                style={{ animationDelay: '120ms' }}
              />
              <span
                className="w-1.5 h-1.5 rounded-full bg-[#D4AF6A] animate-bounce"
                style={{ animationDelay: '240ms' }}
              />
              <span className="opacity-70 ml-1">
                {isCloudAiActive ? 'Gemini AI is thinking...' : 'Preparing offline answer...'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Follow-Up Suggestions (Revisited History Context + Mode Starter Questions) */}
      <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] space-y-2.5">
        {revisitedFollowUps && revisitedFollowUps.length > 0 && (
          <div className="p-2.5 rounded-xl bg-[#D4AF6A]/10 border border-[#D4AF6A]/45 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#D4AF6A]">
                <History className="w-3 h-3" />
                <span>Revisited Follow-up Suggestions — click to insert &amp; edit</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setRevisitedFollowUps(null);
                  setHighlightedMsgId(null);
                }}
                aria-label="Clear revisited follow-up suggestions"
                className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {revisitedFollowUps.map((fq) => (
                <button
                  key={fq}
                  type="button"
                  onClick={() => handleSuggestedClick(fq)}
                  className="text-[11px] text-left px-3 py-1.5 rounded-lg border border-[#D4AF6A]/45 bg-[var(--surface-canvas)] hover:border-[#D4AF6A] hover:bg-[#D4AF6A]/15 transition-colors cursor-pointer"
                >
                  {fq}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-[11px] opacity-75">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#D4AF6A]">
            <Sparkles className="w-3 h-3" />
            <span>Suggested Questions — click any to insert &amp; edit before sending</span>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {suggestedQuestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleSuggestedClick(q)}
              className="text-[11px] text-left px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 hover:border-[#D4AF6A] hover:bg-[#D4AF6A]/10 transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Pending Photo Preview (Plant Doctor / Visual Query) */}
      {attachment && (
        <div className="px-5 py-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 bg-[var(--surface-canvas)] text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={attachment.dataUrl}
              alt={attachment.name}
              className="w-10 h-10 rounded-lg object-cover border border-[#D4AF6A]/50 shrink-0"
            />
            <div className="min-w-0">
              <p className="truncate font-medium">{attachment.name}</p>
              <p className="text-[10px] opacity-70">
                {activeMode === 'gardener'
                  ? 'Ready for Plant Doctor visual inspection'
                  : 'Photo attached to your question'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            aria-label="Remove attached photo"
            className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Message Input Bar + Photo Upload + Voice Mic + Send Button */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="p-4 border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] flex items-end gap-2"
      >
        <label
          title={
            activeMode === 'gardener'
              ? 'Upload plant or crop photograph (Plant Doctor)'
              : 'Attach photograph'
          }
          className="p-2.5 rounded-xl border border-[var(--border-subtle)] hover:border-[#D4AF6A] cursor-pointer shrink-0 flex items-center justify-center"
        >
          <Camera className="w-4 h-4 text-[#D4AF6A]" />
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              void handleImagePick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>

        <button
          type="button"
          onClick={toggleVoiceInput}
          title="Voice input"
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          className={`p-2.5 rounded-xl border cursor-pointer shrink-0 ${
            listening
              ? 'bg-rose-600 text-white border-rose-500'
              : 'border-[var(--border-subtle)] hover:border-[#D4AF6A]'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#D4AF6A]" />}
        </button>

        <textarea
          ref={inputTargetRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          placeholder={`Message ${meta.aiTitle[state.language]}... (Click any question above to edit & send)`}
          aria-label={`Message ${meta.title.en}`}
          maxLength={2500}
          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm bg-[var(--surface-canvas)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A] resize-none max-h-32 leading-snug"
        />

        <button
          type="submit"
          disabled={thinking || (!input.trim() && !attachment)}
          aria-label={`Send message to ${meta.aiTitle.en}`}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B] disabled:opacity-45 transition-colors cursor-pointer shrink-0 text-xs font-semibold"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
