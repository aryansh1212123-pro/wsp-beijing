import { Component, useCallback, useEffect, useRef, useState, type ErrorInfo, type ReactNode } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Globe2,
  History,
  Leaf,
  Mail,
  MapPin,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Navigation } from './components/Navigation.tsx';
import { LampScene } from './components/LampScene.tsx';
import { AmbientSoundscape } from './components/AmbientSoundscape.tsx';
import { OfflineIndicator } from './components/PWAControls.tsx';
import { DeviceViewportFrame } from './components/DeviceViewportFrame.tsx';
import { ModeSelectionGate } from './components/ModeSelectionGate.tsx';
import {
  ModeAiChatbot,
  type PrefilledAiPrompt,
  type RevisitedChatSelection,
} from './components/ModeAiChatbot.tsx';
import { AirQualityDashboard } from './components/AirQualityDashboard.tsx';
import { EarthScene } from './components/EarthScene.tsx';
import { ConversationHistoryDrawer } from './components/ConversationHistoryDrawer.tsx';
import { SettingsSection } from './components/SettingsSection.tsx';
import { EcoPlatformProvider, useEcoPlatform } from './context/EcoPlatformContext.tsx';
import { ALL_MODE_IDS, getUiStrings, MODE_METADATA } from './i18n/translations.ts';
import type {
  AppVersionMode,
  DeviceViewMode,
  EcoModeSelection,
  PageRoute,
  PlaceSearchResult,
} from './types/eco.ts';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ECO LUMEN Boundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 m-4 rounded-2xl border border-[#D4AF6A]/45 theme-surface bg-[var(--surface-elevated)] text-center space-y-3">
          <p className="font-display text-xl font-semibold">
            {this.props.fallbackTitle ?? 'Section recovered cleanly'}
          </p>
          <p className="text-xs opacity-75">
            A rendering hiccup occurred in this panel. Retry below.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#064E3B] text-[#F5F0E5] cursor-pointer"
          >
            Retry Panel
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const VALID_MODES = new Set<EcoModeSelection>(ALL_MODE_IDS);

function getInitialPage(): PageRoute {
  if (typeof window === 'undefined') return 'sanctuary';
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/air-map') || path.startsWith('/air-quality')) return 'air-map';
  if (path.startsWith('/earth')) return 'earth-globe';
  return 'sanctuary';
}

function routeToPath(page: PageRoute): string {
  if (page === 'air-map') return '/air-map';
  if (page === 'earth-globe') return '/earth';
  return '/';
}

function getInitialSearchParams() {
  if (typeof window === 'undefined') {
    return {
      isEmbedded: false,
      paramVersion: null as AppVersionMode | null,
      paramLit: null as boolean | null,
      modeConfirmed: false,
      paramMode: null as EcoModeSelection | null,
    };
  }
  const sp = new URLSearchParams(window.location.search);
  const embedded = sp.get('embedded') === '1';
  const v = sp.get('version');
  const paramVersion: AppVersionMode | null = v === 'online' || v === 'offline' ? v : null;
  const lit = sp.get('lit');
  const paramLit = lit === '1' ? true : lit === '0' ? false : null;
  const modeConfirmed = sp.get('modeConfirmed') === '1';
  const rawMode = sp.get('mode') as EcoModeSelection | null;
  const paramMode = rawMode && VALID_MODES.has(rawMode) ? rawMode : null;
  return { isEmbedded: embedded, paramVersion, paramLit, modeConfirmed, paramMode };
}

export default function App() {
  const initialParams = getInitialSearchParams();
  const [appVersion, setAppVersion] = useState<AppVersionMode>(() => {
    if (initialParams.paramVersion) return initialParams.paramVersion;
    try {
      const saved = window.localStorage.getItem('eco_lumen_version_v1');
      if (saved === 'online' || saved === 'offline') return saved;
    } catch {
      // Ignore storage read error
    }
    return typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online';
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('eco_lumen_version_v1', appVersion);
    } catch {
      // Ignore storage error
    }
  }, [appVersion]);

  return (
    <AppErrorBoundary fallbackTitle="ECO LUMEN Sanctuary">
      <EcoPlatformProvider appVersion={appVersion}>
        <EcoLumenShell
          initialParams={initialParams}
          appVersion={appVersion}
          setAppVersion={setAppVersion}
        />
      </EcoPlatformProvider>
    </AppErrorBoundary>
  );
}

function EcoLumenShell({
  initialParams,
  appVersion,
  setAppVersion,
}: {
  initialParams: ReturnType<typeof getInitialSearchParams>;
  appVersion: AppVersionMode;
  setAppVersion: React.Dispatch<React.SetStateAction<AppVersionMode>>;
}) {
  const {
    state,
    chatHistories,
    archivedHistories,
    setPreferredMode,
    selectStartupMode,
    setSelectedLocation,
    restoreArchivedSession,
    deleteArchivedSession,
  } = useEcoPlatform();
  const t = getUiStrings(state.language);
  const isKnowledgeMode = state.preferredMode === 'knowledge';
  const [isEmbedded] = useState(initialParams.isEmbedded);
  const [hasStartedMode, setHasStartedMode] = useState<boolean>(
    () => initialParams.modeConfirmed || initialParams.isEmbedded,
  );
  const [isLit, setIsLit] = useState<boolean>(() => initialParams.paramLit ?? false);
  const [activePage, setActivePage] = useState<PageRoute>(() => getInitialPage());
  const [deviceView, setDeviceView] = useState<DeviceViewMode>('computer');
  const [deviceShortcutToast, setDeviceShortcutToast] = useState<string | null>(null);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [revisitedSelection, setRevisitedSelection] = useState<RevisitedChatSelection | null>(
    null,
  );
  const [mapFocusPlace, setMapFocusPlace] = useState<PlaceSearchResult | null>(null);
  const [prefilledAiPrompt, setPrefilledAiPrompt] = useState<PrefilledAiPrompt | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const chatInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (initialParams.paramMode) {
      selectStartupMode(initialParams.paramMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync Tailwind dark class with lamp illumination state
  useEffect(() => {
    document.documentElement.classList.toggle('dark', !isLit);
  }, [isLit]);

  const scrollToSection = useCallback(
    (id: string) => {
      if (id === 'home') {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [reducedMotion],
  );

  const focusAiChat = useCallback(() => {
    if (deviceView !== 'computer') {
      setDeviceView('computer');
    }
    scrollToSection('ai-modes');
    window.setTimeout(() => {
      chatInputRef.current?.focus();
    }, 360);
  }, [deviceView, scrollToSection]);

  // Keep /air-map and /earth routes exclusively active in Knowledge Mode; normalize otherwise
  useEffect(() => {
    const path = window.location.pathname.toLowerCase();
    if (!isKnowledgeMode) {
      if (path.startsWith('/air-map') || path.startsWith('/air-quality') || path.startsWith('/earth')) {
        window.history.replaceState({}, '', '/');
      }
      setActivePage('sanctuary');
      return;
    }
    if (hasStartedMode) {
      if (path.startsWith('/air-map') || path.startsWith('/air-quality')) {
        window.setTimeout(() => scrollToSection('air-quality'), 120);
      } else if (path.startsWith('/earth')) {
        window.setTimeout(() => scrollToSection('earth'), 120);
      }
    }
  }, [isKnowledgeMode, hasStartedMode, scrollToSection]);

  // Listen for browser Back / Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      if (!isKnowledgeMode) {
        setActivePage('sanctuary');
        scrollToSection('home');
        return;
      }
      const next = getInitialPage();
      setActivePage(next);
      if (next === 'air-map') scrollToSection('air-quality');
      else if (next === 'earth-globe') scrollToSection('earth');
      else scrollToSection('home');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isKnowledgeMode, scrollToSection]);

  const applyDeviceShortcut = useCallback((mode: DeviceViewMode) => {
    setDeviceView(mode);
    const labels: Record<DeviceViewMode, string> = {
      mobile: 'Mobile · iPhone 17 (Ctrl+1)',
      tablet: 'Tablet · iPad (Ctrl+2)',
      computer: 'Computer · Desktop (Ctrl+3)',
    };
    setDeviceShortcutToast(labels[mode]);
  }, []);

  useEffect(() => {
    if (!deviceShortcutToast) return;
    const timer = window.setTimeout(() => setDeviceShortcutToast(null), 1600);
    return () => window.clearTimeout(timer);
  }, [deviceShortcutToast]);

  // Global keyboard shortcuts: Ctrl+1/2/3 (and Alt+1/2/3) to switch Mobile / Tablet / Computer views
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.shiftKey) return;
      const hasCtrlOnly = e.ctrlKey && !e.altKey;
      const hasAltOnly = e.altKey && !e.ctrlKey;
      if (!hasCtrlOnly && !hasAltOnly) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      let nextMode: DeviceViewMode | null = null;
      if (e.code === 'Digit1' || e.code === 'Numpad1' || e.key === '1') {
        nextMode = 'mobile';
      } else if (e.code === 'Digit2' || e.code === 'Numpad2' || e.key === '2') {
        nextMode = 'tablet';
      } else if (e.code === 'Digit3' || e.code === 'Numpad3' || e.key === '3') {
        nextMode = 'computer';
      }
      if (!nextMode) return;

      e.preventDefault();
      if (isEmbedded && window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: 'eco-lumen:set-device-view', mode: nextMode },
          window.location.origin,
        );
      } else {
        applyDeviceShortcut(nextMode);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEmbedded, applyDeviceShortcut]);

  // Receive device view shortcut events forwarded from embedded iPhone 17 / iPad preview iframes
  useEffect(() => {
    if (isEmbedded) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: unknown; mode?: unknown } | null;
      if (!data || data.type !== 'eco-lumen:set-device-view') return;
      if (data.mode === 'mobile' || data.mode === 'tablet' || data.mode === 'computer') {
        applyDeviceShortcut(data.mode);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isEmbedded, applyDeviceShortcut]);

  const handlePageInView = useCallback(
    (page: PageRoute) => {
      const resolvedPage = isKnowledgeMode ? page : 'sanctuary';
      setActivePage(resolvedPage);
      const targetPath = routeToPath(resolvedPage);
      if (window.location.pathname !== targetPath) {
        window.history.replaceState({}, '', targetPath);
      }
    },
    [isKnowledgeMode],
  );

  const navigateTo = useCallback(
    (page: PageRoute, sectionId?: string) => {
      const resolvedPage = isKnowledgeMode ? page : 'sanctuary';
      const targetPath = routeToPath(resolvedPage);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      setActivePage(resolvedPage);

      const resolvedSection = sectionId ?? 'home';
      if (deviceView !== 'computer') {
        setDeviceView('computer');
        window.setTimeout(() => scrollToSection(resolvedSection), 80);
      } else {
        window.setTimeout(() => scrollToSection(resolvedSection), 40);
      }
    },
    [deviceView, isKnowledgeMode, scrollToSection],
  );

  const handleFocusMapPlace = useCallback(
    (place: PlaceSearchResult) => {
      setMapFocusPlace(place);
      const displayName =
        place.region && place.region !== 'Country' && place.region !== 'Global Country'
          ? `${place.name}, ${place.region}`
          : place.name;
      setSelectedLocation({ name: displayName, lat: place.lat, lng: place.lng });
      if (isKnowledgeMode) {
        navigateTo('air-map', 'air-quality');
      }
    },
    [isKnowledgeMode, navigateTo, setSelectedLocation],
  );

  const handleAskKnowledgeAi = useCallback(
    (promptText: string) => {
      setPrefilledAiPrompt({ text: promptText, nonce: Date.now() });
      focusAiChat();
    },
    [focusAiChat],
  );

  const activeModeMeta = MODE_METADATA[state.preferredMode];
  const aboutCardGlowClass = `about-luxury-card ${isLit ? 'about-luxury-card--lit' : ''} ${reducedMotion ? 'about-luxury-card--static' : ''}`;

  if (!hasStartedMode) {
    return (
      <ModeSelectionGate
        isLit={isLit}
        appVersion={appVersion}
        deviceView={deviceView}
        onSelectAppVersion={setAppVersion}
        onSelectDeviceView={setDeviceView}
        onConfirmStart={(choice) => {
          selectStartupMode(choice);
          setHasStartedMode(true);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col selection:bg-[#D4AF6A]/30">
      <Navigation
        isLit={isLit}
        activePage={activePage}
        deviceView={deviceView}
        appVersion={appVersion}
        isEmbedded={isEmbedded}
        onSelectDeviceView={setDeviceView}
        onSelectAppVersion={setAppVersion}
        onNavigate={navigateTo}
        onPageInView={handlePageInView}
        onOpenModeSelector={() => setHasStartedMode(false)}
        onOpenAi={focusAiChat}
      />

      {!isEmbedded && deviceShortcutToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-lg border border-[#D4AF6A]/65 bg-[#064E3B] text-[#F5F0E5] text-xs font-medium shadow-lg pointer-events-none"
        >
          {deviceShortcutToast}
        </div>
      )}

      {!isEmbedded && deviceView !== 'computer' ? (
        <DeviceViewportFrame
          deviceView={deviceView}
          appVersion={appVersion}
          isLit={isLit}
          activeModeSelection={state.preferredMode}
          onSelectDevice={setDeviceView}
        />
      ) : (
        <>
          <main className="flex-1">
            {/* =================================================================
                SECTION 1 · 3D PULL-CORD LAMP SANCTUARY (PRESERVED)
               ================================================================= */}
            <AppErrorBoundary fallbackTitle="3D Lamp Sanctuary">
              <LampScene
                isLit={isLit}
                onToggleLight={() => setIsLit((prev) => !prev)}
                onExploreClick={focusAiChat}
                reducedMotion={reducedMotion}
              />
            </AppErrorBoundary>

            {/* =================================================================
                SECTION 2 · PHILOSOPHY OF LIGHT (PRESERVED LUXURY GLOW CARDS)
               ================================================================= */}
            <section
              id="about"
              className="scroll-mt-16 py-20 px-6 md:px-12 max-w-[1280px] mx-auto"
              aria-labelledby="about-heading"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                <div className="lg:col-span-6 space-y-6">
                  <div>
                    <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D4AF6A] mb-3">
                      02 · The Philosophy of Light
                    </p>
                    <h2
                      id="about-heading"
                      className="font-display text-3xl md:text-5xl font-semibold tracking-tight leading-[1.08]"
                    >
                      A single deliberate pull transforms the entire horizon.
                    </h2>
                  </div>

                  <p className="text-sm md:text-base leading-relaxed opacity-85">
                    ECO LUMEN begins in stillness and shadow. Pulling the brass cord is a tactile pledge: clarity begins the moment you ask the right question and take practical action.
                  </p>

                  <p className="text-sm leading-relaxed opacity-80">
                    Choose any of the six specialized AI assistants below—Student, Family, Worker, Gardener, Fitness, or Knowledge—and converse seamlessly in English, हिन्दी, or ਪੰਜਾਬੀ, online or offline.
                  </p>

                  {/* Gateway Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <button
                      type="button"
                      onClick={focusAiChat}
                      style={{ '--glow-delay': '0ms' } as React.CSSProperties}
                      className={`text-left theme-surface ${aboutCardGlowClass} bg-[var(--surface-elevated)] border hover:border-[#D4AF6A] rounded-2xl p-5 cursor-pointer group`}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <MessageSquare className="w-4 h-4 text-[#D4AF6A]" />
                        <ArrowRight className="w-4 h-4 text-[#D4AF6A] transition-transform group-hover:translate-x-0.5" />
                      </div>
                      <h3 className="font-display text-xl font-semibold mb-1">
                        Open {activeModeMeta.aiTitle[state.language]}
                      </h3>
                      <p className="text-xs opacity-80 leading-relaxed">
                        Jump straight into your {activeModeMeta.title[state.language]} conversation with suggested prompts and voice/photo support.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        focusAiChat();
                        setHistoryDrawerOpen(true);
                      }}
                      style={{ '--glow-delay': '650ms' } as React.CSSProperties}
                      className={`text-left theme-surface ${aboutCardGlowClass} bg-[var(--surface-elevated)] border hover:border-[#D4AF6A] rounded-2xl p-5 cursor-pointer group`}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <History className="w-4 h-4 text-[#D4AF6A]" />
                        <ArrowRight className="w-4 h-4 text-[#D4AF6A] transition-transform group-hover:translate-x-0.5" />
                      </div>
                      <h3 className="font-display text-xl font-semibold mb-1">
                        Conversation History
                      </h3>
                      <p className="text-xs opacity-80 leading-relaxed">
                        Revisit saved prompts, previous insights, and AI-ready follow-ups for {activeModeMeta.title[state.language]}.
                      </p>
                    </button>

                    {isKnowledgeMode && (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateTo('air-map', 'air-quality')}
                          style={{ '--glow-delay': '900ms' } as React.CSSProperties}
                          className={`text-left theme-surface ${aboutCardGlowClass} bg-[var(--surface-elevated)] border hover:border-[#D4AF6A] rounded-2xl p-5 cursor-pointer group`}
                        >
                          <div className="flex items-center justify-between mb-2.5">
                            <MapPin className="w-4 h-4 text-[#D4AF6A]" />
                            <ArrowRight className="w-4 h-4 text-[#D4AF6A] transition-transform group-hover:translate-x-0.5" />
                          </div>
                          <h3 className="font-display text-xl font-semibold mb-1">
                            Eco AQI &amp; Google Map
                          </h3>
                          <p className="text-xs opacity-80 leading-relaxed">
                            Inspect live or offline city AQI, PM2.5/O₃/NO₂, weather &amp; regional soil fertility on the Knowledge Map.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => navigateTo('earth-globe', 'earth')}
                          style={{ '--glow-delay': '1150ms' } as React.CSSProperties}
                          className={`text-left theme-surface ${aboutCardGlowClass} bg-[var(--surface-elevated)] border hover:border-[#D4AF6A] rounded-2xl p-5 cursor-pointer group`}
                        >
                          <div className="flex items-center justify-between mb-2.5">
                            <Globe2 className="w-4 h-4 text-[#D4AF6A]" />
                            <ArrowRight className="w-4 h-4 text-[#D4AF6A] transition-transform group-hover:translate-x-0.5" />
                          </div>
                          <h3 className="font-display text-xl font-semibold mb-1">
                            3D Country Earth Globe
                          </h3>
                          <p className="text-xs opacity-80 leading-relaxed">
                            Spin the interactive 3D planet shaded by global country pollution tiers and climate hotspots.
                          </p>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-5">
                  <div
                    style={{ '--glow-delay': '320ms' } as React.CSSProperties}
                    className={`theme-surface ${aboutCardGlowClass} bg-[var(--surface-elevated)] border rounded-2xl p-7 md:p-8 space-y-4`}
                  >
                    <div className="flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-wider text-[#D4AF6A]">
                      <ShieldCheck className="w-4 h-4" />
                      <span>One Platform · Six Specialized AI Minds</span>
                    </div>
                    <p className="font-display text-2xl md:text-3xl font-semibold leading-snug">
                      Where calm craftsmanship meets everyday intelligence.
                    </p>
                    <p className="text-sm opacity-80 leading-relaxed">
                      No cluttered dashboards or fragmented calculators—simply pick a mode, insert or type your question, edit freely, and get tailored, honest guidance.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div
                      style={{ '--glow-delay': '950ms' } as React.CSSProperties}
                      className={`theme-surface ${aboutCardGlowClass} bg-[var(--surface-elevated)] border rounded-2xl p-5 space-y-2`}
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF6A]">
                        <Leaf className="w-4 h-4" />
                        <span>Separate Mode Memory</span>
                      </div>
                      <p className="text-xs opacity-80 leading-relaxed">
                        Each mode maintains its own AI persona, suggested questions, and persistent conversation history.
                      </p>
                    </div>

                    <div
                      style={{ '--glow-delay': '1350ms' } as React.CSSProperties}
                      className={`theme-surface ${aboutCardGlowClass} bg-[var(--surface-elevated)] border rounded-2xl p-5 space-y-2`}
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF6A]">
                        <Sparkles className="w-4 h-4" />
                        <span>Auto Online &amp; Offline</span>
                      </div>
                      <p className="text-xs opacity-80 leading-relaxed">
                        Connects to Gemini AI when online and automatically switches to the transparent Offline Knowledge Assistant when disconnected.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* =================================================================
                SECTION 3 · SIX SPECIALIZED AI MODES + DEDICATED CHAT WORKSPACE
               ================================================================= */}
            <section
              id="ai-modes"
              className="scroll-mt-16 py-20 px-6 md:px-12 max-w-[1280px] mx-auto border-t border-[var(--border-subtle)]"
              aria-labelledby="ai-modes-heading"
            >
              <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D4AF6A] mb-2">
                    {t.myModesTag}
                  </p>
                  <h2
                    id="ai-modes-heading"
                    className="font-display text-3xl md:text-5xl font-semibold tracking-tight"
                  >
                    {t.myModesTitle}
                  </h2>
                  <p className="text-sm opacity-80 mt-2 max-w-2xl">
                    {t.myModesSubtitle}
                  </p>
                </div>

                {(() => {
                  const currentMsgCount = chatHistories[state.preferredMode].filter(
                    (m) => !m.id.startsWith('welcome-'),
                  ).length;
                  const archivedMsgCount = archivedHistories[state.preferredMode].reduce(
                    (sum, s) => sum + s.messages.filter((m) => !m.id.startsWith('welcome-')).length,
                    0,
                  );
                  const totalSaved = currentMsgCount + archivedMsgCount;
                  return (
                    <button
                      type="button"
                      onClick={() => setHistoryDrawerOpen(true)}
                      aria-expanded={historyDrawerOpen}
                      aria-controls="conversation-history-drawer"
                      className="inline-flex items-center gap-2.5 self-start lg:self-auto px-4 py-2.5 rounded-xl border border-[#D4AF6A]/55 theme-surface bg-[var(--surface-elevated)] hover:border-[#D4AF6A] hover:bg-[#D4AF6A]/12 text-xs font-semibold transition-colors cursor-pointer shrink-0 shadow-sm"
                    >
                      <History className="w-4 h-4 text-[#D4AF6A]" />
                      <span>Conversation History</span>
                      <span className="px-2 py-0.5 rounded bg-[#064E3B] text-[#F5F0E5] font-mono-tabular text-[11px]">
                        {totalSaved}
                      </span>
                    </button>
                  );
                })()}
              </div>

              {/* Six Clearly Identifiable Mode-Selection Cards */}
              <div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mb-7"
                role="tablist"
                aria-label="Choose specialized AI assistant mode"
              >
                {ALL_MODE_IDS.map((modeId) => {
                  const meta = MODE_METADATA[modeId];
                  const isActive = state.preferredMode === modeId;
                  return (
                    <button
                      key={modeId}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setRevisitedSelection(null);
                        setPreferredMode(modeId);
                        window.setTimeout(() => chatInputRef.current?.focus(), 100);
                      }}
                      className={`text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isActive
                          ? 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A] shadow-lg'
                          : 'theme-surface bg-[var(--surface-elevated)] border-[var(--border-subtle)] hover:border-[#D4AF6A]/65'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl leading-none" aria-hidden="true">
                            {meta.iconEmoji}
                          </span>
                          <div>
                            <h3 className="font-display text-xl font-semibold leading-tight">
                              {meta.title[state.language]}
                            </h3>
                            <p className="text-[11px] opacity-75">{meta.audience[state.language]}</p>
                          </div>
                        </div>
                        {isActive && (
                          <span className="text-[10px] font-mono-tabular uppercase px-2 py-0.5 rounded bg-[#D4AF6A] text-[#071B18] font-semibold shrink-0">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] opacity-80 leading-relaxed line-clamp-2">
                        {meta.summary[state.language]}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Mode's Dedicated AI Chatbot Interface */}
              <AppErrorBoundary fallbackTitle="AI Chatbot Workspace">
                <ModeAiChatbot
                  activeMode={state.preferredMode}
                  appVersion={appVersion}
                  onSelectAppVersion={setAppVersion}
                  chatInputRef={chatInputRef}
                  onOpenHistory={() => setHistoryDrawerOpen(true)}
                  onFocusMapPlace={isKnowledgeMode ? handleFocusMapPlace : undefined}
                  prefilledPrompt={isKnowledgeMode ? prefilledAiPrompt : null}
                  revisitedSelection={revisitedSelection}
                />
              </AppErrorBoundary>
            </section>

            {/* =================================================================
                KNOWLEDGE MODE EXCLUSIVE · AQI GOOGLE MAP & 3D COUNTRY EARTH
               ================================================================= */}
            {isKnowledgeMode && (
              <>
                <AppErrorBoundary fallbackTitle="Knowledge Mode AQI & Google Maps Explorer">
                  <AirQualityDashboard
                    isLit={isLit}
                    appVersion={appVersion}
                    externalPlace={mapFocusPlace}
                    onAskAiAboutPlace={(placeName, aqi, pollutionPct) =>
                      handleAskKnowledgeAi(
                        `Give me a clear environmental breakdown for ${placeName} (current AQI ${aqi}, pollution load ${pollutionPct}%), including pollutant effects and protective steps.`,
                      )
                    }
                    onNavigateEarth={() => navigateTo('earth-globe', 'earth')}
                  />
                </AppErrorBoundary>

                <AppErrorBoundary fallbackTitle="Knowledge Mode 3D Country Pollution Earth">
                  <EarthScene
                    isLit={isLit}
                    reducedMotion={reducedMotion}
                    appVersion={appVersion}
                    selectedPlace={mapFocusPlace}
                    onSelectCountryOnMap={handleFocusMapPlace}
                    onAskAi={handleAskKnowledgeAi}
                  />
                </AppErrorBoundary>
              </>
            )}

            {/* =================================================================
                SECTION 4 · SETTINGS, CONNECTIVITY & ACCESSIBILITY
               ================================================================= */}
            <SettingsSection
              isLit={isLit}
              onToggleLight={() => setIsLit((prev) => !prev)}
              reducedMotion={reducedMotion}
              onToggleReducedMotion={() => setReducedMotion((prev) => !prev)}
              appVersion={appVersion}
              onSelectAppVersion={setAppVersion}
            />
          </main>

          {/* Footer */}
          <footer className="border-t border-[var(--border-subtle)] theme-surface bg-[var(--surface-elevated)] py-14 px-6 md:px-12">
            <div className="max-w-[1280px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-10">
              <div className="md:col-span-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  {isLit ? (
                    <Sun className="w-4 h-4 text-[#D4AF6A]" />
                  ) : (
                    <Moon className="w-4 h-4 text-[#D4AF6A]" />
                  )}
                  <span className="font-display text-2xl font-semibold tracking-wider">ECO LUMEN</span>
                </div>
                <p className="text-xs opacity-75 leading-relaxed max-w-sm">
                  One interactive 3D sanctuary with six specialized AI assistants for students, families, working professionals, gardeners, fitness seekers, and planetary knowledge.
                </p>
                <p className="text-xs opacity-70 flex items-center gap-2 pt-1">
                  <Mail className="w-3.5 h-3.5 text-[#D4AF6A]" />
                  <span>stewardship@ecolumen.earth</span>
                </p>
              </div>

              <div className="md:col-span-4 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D4AF6A]">
                  Modes &amp; Sanctuary
                </h3>
                <ul className="grid grid-cols-2 gap-y-2 text-xs opacity-80">
                  <li>
                    <a
                      href="/"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo('sanctuary', 'home');
                      }}
                      className="hover:text-[#D4AF6A]"
                    >
                      Lamp Sanctuary
                    </a>
                  </li>
                  <li>
                    <a
                      href="#ai-modes"
                      onClick={(e) => {
                        e.preventDefault();
                        focusAiChat();
                      }}
                      className="hover:text-[#D4AF6A]"
                    >
                      Six AI Modes
                    </a>
                  </li>
                  <li>
                    <a
                      href="#about"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo('sanctuary', 'about');
                      }}
                      className="hover:text-[#D4AF6A]"
                    >
                      Philosophy of Light
                    </a>
                  </li>
                  <li>
                    <a
                      href="#settings"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo('sanctuary', 'settings');
                      }}
                      className="hover:text-[#D4AF6A]"
                    >
                      Settings &amp; Storage
                    </a>
                  </li>
                  {isKnowledgeMode && (
                    <>
                      <li>
                        <a
                          href="/air-map"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateTo('air-map', 'air-quality');
                          }}
                          className="hover:text-[#D4AF6A]"
                        >
                          Eco Map &amp; AQI
                        </a>
                      </li>
                      <li>
                        <a
                          href="/earth"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateTo('earth-globe', 'earth');
                          }}
                          className="hover:text-[#D4AF6A]"
                        >
                          3D Country Earth
                        </a>
                      </li>
                    </>
                  )}
                </ul>
              </div>

              <div className="md:col-span-3 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D4AF6A]">
                  Accessibility &amp; Controls
                </h3>
                <AmbientSoundscape isLit={isLit} />
                <button
                  type="button"
                  onClick={() => setReducedMotion((prev) => !prev)}
                  aria-pressed={reducedMotion}
                  className="w-full px-3.5 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] hover:border-[#D4AF6A] text-left cursor-pointer"
                >
                  Reduced Motion: {reducedMotion ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('sanctuary', 'home')}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B] cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Return to 3D Lamp</span>
                </button>
              </div>
            </div>

            <div className="max-w-[1280px] mx-auto mt-10 pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] opacity-65">
              <p>
                ECO LUMEN · Six specialized AI assistants across Student, Family, Worker, Gardener, Fitness, and Knowledge modes.
              </p>
              <p>Theme: {isLit ? 'Pearl Ivory (Illuminated)' : 'Midnight Forest (Unlit)'}</p>
            </div>
          </footer>

          <OfflineIndicator />

          <ConversationHistoryDrawer
            isOpen={historyDrawerOpen}
            onClose={() => setHistoryDrawerOpen(false)}
            activeMode={state.preferredMode}
            language={state.language}
            currentMessages={chatHistories[state.preferredMode]}
            archivedSessions={archivedHistories[state.preferredMode]}
            reducedMotion={reducedMotion}
            onSelectMessage={(payload) => {
              if (payload.archivedSessionId) {
                restoreArchivedSession(state.preferredMode, payload.archivedSessionId);
              }
              setRevisitedSelection({ ...payload, nonce: Date.now() });
              setHistoryDrawerOpen(false);
            }}
            onRestoreSession={(archivedId) => {
              restoreArchivedSession(state.preferredMode, archivedId);
              setRevisitedSelection(null);
              setHistoryDrawerOpen(false);
            }}
            onDeleteArchivedSession={(archivedId) => {
              deleteArchivedSession(state.preferredMode, archivedId);
            }}
          />
        </>
      )}
    </div>
  );
}
