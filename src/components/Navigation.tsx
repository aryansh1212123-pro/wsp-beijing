import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Globe,
  Menu,
  MessageSquare,
  Monitor,
  Smartphone,
  Tablet,
  WifiOff,
  X,
} from 'lucide-react';
import { useEcoPlatform } from '../context/EcoPlatformContext.tsx';
import { getUiStrings, MODE_METADATA } from '../i18n/translations.ts';
import { PWAInstallButton } from './PWAControls.tsx';
import type { AppVersionMode, DeviceViewMode, PageRoute } from '../types/eco.ts';

interface NavigationProps {
  isLit: boolean;
  activePage: PageRoute;
  deviceView: DeviceViewMode;
  appVersion: AppVersionMode;
  isEmbedded?: boolean;
  onSelectDeviceView: (mode: DeviceViewMode) => void;
  onSelectAppVersion: (version: AppVersionMode) => void;
  onNavigate: (page: PageRoute, sectionId?: string) => void;
  onPageInView?: (page: PageRoute) => void;
  onOpenAi: () => void;
  onOpenModeSelector?: () => void;
}

const DEVICE_OPTIONS: Array<{
  id: DeviceViewMode;
  label: string;
  deviceTag: string;
  shortcut: string;
  Icon: typeof Monitor;
}> = [
  { id: 'mobile', label: 'Mobile', deviceTag: 'iPhone 17', shortcut: 'Ctrl+1', Icon: Smartphone },
  { id: 'tablet', label: 'Tablet', deviceTag: 'iPad', shortcut: 'Ctrl+2', Icon: Tablet },
  { id: 'computer', label: 'Computer', deviceTag: 'Desktop', shortcut: 'Ctrl+3', Icon: Monitor },
];

const VERSION_OPTIONS: Array<{
  id: AppVersionMode;
  label: string;
  subtitle: string;
  Icon: typeof WifiOff;
}> = [
  {
    id: 'offline',
    label: 'Offline Version',
    subtitle: 'Offline Knowledge & Local Atlas',
    Icon: WifiOff,
  },
  {
    id: 'online',
    label: 'Online Version',
    subtitle: 'Gemini AI & Live Environmental Data',
    Icon: Globe,
  },
];

export function Navigation({
  isLit,
  activePage,
  deviceView,
  appVersion,
  isEmbedded = false,
  onSelectDeviceView,
  onSelectAppVersion,
  onNavigate,
  onPageInView,
  onOpenAi,
  onOpenModeSelector,
}: NavigationProps) {
  const { state } = useEcoPlatform();
  const t = getUiStrings(state.language);

  const [activeSection, setActiveSection] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [deviceMenuOpen, setDeviceMenuOpen] = useState(false);
  const [versionMenuOpen, setVersionMenuOpen] = useState(false);
  const leftControlsRef = useRef<HTMLDivElement | null>(null);

  const activeModeMeta = MODE_METADATA[state.preferredMode];

  const isKnowledgeMode = state.preferredMode === 'knowledge';

  const navItems: Array<{
    key: string;
    label: string;
    page: PageRoute;
    sectionId: string;
  }> = isKnowledgeMode
    ? [
        { key: 'sanctuary', label: t.navHome, page: 'sanctuary', sectionId: 'home' },
        { key: 'about', label: 'Philosophy', page: 'sanctuary', sectionId: 'about' },
        { key: 'modes', label: t.navModes, page: 'sanctuary', sectionId: 'ai-modes' },
        { key: 'air-map', label: 'Eco Map', page: 'air-map', sectionId: 'air-quality' },
        { key: 'earth-globe', label: '3D Earth', page: 'earth-globe', sectionId: 'earth' },
        { key: 'settings', label: t.navSettings, page: 'sanctuary', sectionId: 'settings' },
      ]
    : [
        { key: 'sanctuary', label: t.navHome, page: 'sanctuary', sectionId: 'home' },
        { key: 'about', label: 'Philosophy', page: 'sanctuary', sectionId: 'about' },
        { key: 'modes', label: t.navModes, page: 'sanctuary', sectionId: 'ai-modes' },
        { key: 'settings', label: t.navSettings, page: 'sanctuary', sectionId: 'settings' },
      ];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (leftControlsRef.current && !leftControlsRef.current.contains(e.target as Node)) {
        setDeviceMenuOpen(false);
        setVersionMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDeviceMenuOpen(false);
        setVersionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    const sectionIds = isKnowledgeMode
      ? ['home', 'about', 'ai-modes', 'air-quality', 'earth', 'settings']
      : ['home', 'about', 'ai-modes', 'settings'];
    const observer = new IntersectionObserver(
      (entries) => {
        let topEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!topEntry || entry.intersectionRatio > topEntry.intersectionRatio) {
              topEntry = entry;
            }
          }
        }
        if (topEntry) {
          const targetId = topEntry.target.id;
          setActiveSection(targetId);
          if (isKnowledgeMode && targetId === 'air-quality') {
            onPageInView?.('air-map');
          } else if (isKnowledgeMode && targetId === 'earth') {
            onPageInView?.('earth-globe');
          } else {
            onPageInView?.('sanctuary');
          }
        }
      },
      { rootMargin: '-30% 0px -48% 0px', threshold: [0.05, 0.2, 0.4] },
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [onPageInView, isKnowledgeMode]);

  const handleNavClick = (item: (typeof navItems)[number]) => {
    setMobileOpen(false);
    setActiveSection(item.sectionId);
    onNavigate(item.page, item.sectionId);
  };

  const isItemActive = (item: (typeof navItems)[number]): boolean => {
    if (activeSection === 'air-quality') return item.key === 'air-map';
    if (activeSection === 'earth') return item.key === 'earth-globe';
    if (activeSection === 'ai-modes') return item.key === 'modes';
    if (activeSection === 'about') return item.key === 'about';
    if (activeSection === 'settings') return item.key === 'settings';
    if (activeSection === 'home') return item.key === 'sanctuary';
    return item.page === activePage;
  };

  const currentDevice =
    DEVICE_OPTIONS.find((d) => d.id === deviceView) ?? DEVICE_OPTIONS[2];
  const ActiveDeviceIcon = currentDevice.Icon;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 border-b transition-colors duration-700 ${
        isLit
          ? 'bg-[#F5F0E5]/95 border-[#064E3B]/15 text-[#071B18]'
          : 'bg-[#071B18]/92 border-[#D4AF6A]/18 text-[#F5F0E5]'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Top-Left Side: Device View + Online/Offline Version + Brand */}
        <div ref={leftControlsRef} className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {!isEmbedded && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setDeviceMenuOpen((prev) => !prev);
                  setVersionMenuOpen(false);
                }}
                aria-expanded={deviceMenuOpen}
                aria-label="Switch device view"
                title="Switch device view (Ctrl+1 Mobile · Ctrl+2 Tablet · Ctrl+3 Computer)"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  deviceMenuOpen || deviceView !== 'computer'
                    ? 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A]/65'
                    : 'border-[var(--border-subtle)] hover:border-[#D4AF6A]'
                }`}
              >
                <ActiveDeviceIcon className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0" />
                <span className="hidden sm:inline">{currentDevice.deviceTag}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {deviceMenuOpen && (
                <div
                  role="menu"
                  aria-label="Device view options"
                  className="absolute left-0 mt-2 w-64 rounded-xl border border-[var(--border-subtle)] theme-surface bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-2xl p-1.5 z-50"
                >
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF6A]">
                    Device View
                  </p>
                  <div className="space-y-1">
                    {DEVICE_OPTIONS.map((opt) => {
                      const OptIcon = opt.Icon;
                      const active = deviceView === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onSelectDeviceView(opt.id);
                            setDeviceMenuOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active ? 'bg-[#064E3B] text-[#F5F0E5]' : 'hover:bg-[#D4AF6A]/15'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <OptIcon className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0" />
                            <span className="truncate">
                              <span className="font-semibold">{opt.label}</span>
                              <span className="opacity-75"> · {opt.deviceTag}</span>
                            </span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            <kbd className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded border border-current/20 opacity-75">
                              {opt.shortcut}
                            </kbd>
                            {active && <Check className="w-3.5 h-3.5 text-[#D4AF6A]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="px-2.5 pt-1.5 pb-1 mt-1 border-t border-[var(--border-subtle)] text-[10px] opacity-65">
                    Shortcuts: Ctrl+1/2/3 (or Alt+1/2/3)
                  </p>
                </div>
              )}
            </div>
          )}

          {/* App Version (Offline Version / Online Version) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setVersionMenuOpen((prev) => !prev);
                setDeviceMenuOpen(false);
              }}
              aria-expanded={versionMenuOpen}
              aria-label="Switch Offline or Online version"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                appVersion === 'offline'
                  ? 'border-[#D4AF6A]/55 bg-[#D4AF6A]/12'
                  : 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A]/55'
              }`}
            >
              {appVersion === 'offline' ? (
                <WifiOff className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0" />
              ) : (
                <Globe className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0" />
              )}
              <span className="hidden sm:inline">
                {appVersion === 'offline' ? t.offlineLabel : t.onlineLabel}
              </span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {versionMenuOpen && (
              <div
                role="menu"
                aria-label="Application version options"
                className="absolute left-0 mt-2 w-64 rounded-xl border border-[var(--border-subtle)] theme-surface bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-2xl p-1.5 z-50"
              >
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF6A]">
                  AI &amp; Data Version
                </p>
                <div className="space-y-1">
                  {VERSION_OPTIONS.map((opt) => {
                    const OptIcon = opt.Icon;
                    const active = appVersion === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSelectAppVersion(opt.id);
                          setVersionMenuOpen(false);
                        }}
                        className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active ? 'bg-[#064E3B] text-[#F5F0E5]' : 'hover:bg-[#D4AF6A]/15'
                        }`}
                      >
                        <span className="flex items-start gap-2.5 min-w-0">
                          <OptIcon className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0 mt-0.5" />
                          <span className="min-w-0">
                            <span className="block font-semibold">{opt.label}</span>
                            <span className="block text-[10px] opacity-75 truncate">
                              {opt.subtitle}
                            </span>
                          </span>
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              onNavigate('sanctuary', 'home');
            }}
            className="font-display text-lg sm:text-xl lg:text-2xl font-semibold tracking-wider whitespace-nowrap shrink-0 ml-1 focus-visible:outline-2 focus-visible:outline-[#D4AF6A]"
          >
            ECO LUMEN
          </a>
        </div>

        {/* Center Navigation Links */}
        <nav
          className="hidden lg:flex items-center gap-6 text-xs font-medium tracking-wide"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <a
                key={item.key}
                href={`/#${item.sectionId}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? isLit
                      ? 'text-[#064E3B] font-semibold'
                      : 'text-[#D4AF6A] font-semibold'
                    : 'opacity-78 hover:opacity-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#D4AF6A]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right: Active Mode Quick Switcher + Install + Jump to Active AI Chat */}
        <div className="flex items-center gap-2 shrink-0">
          {!isEmbedded && onOpenModeSelector && (
            <button
              type="button"
              onClick={onOpenModeSelector}
              title="Open startup mode selection screen"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-[var(--border-subtle)] hover:border-[#D4AF6A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span aria-hidden="true">{activeModeMeta.iconEmoji}</span>
              <span className="max-w-[120px] truncate">{activeModeMeta.title[state.language]}</span>
            </button>
          )}
          <div className="hidden xl:block">
            <PWAInstallButton isLit={isLit} />
          </div>
          <button
            type="button"
            onClick={onOpenAi}
            className={`hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isLit
                ? 'bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B]'
                : 'bg-[#D4AF6A] text-[#071B18] hover:bg-[#E2C284]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{activeModeMeta.aiTitle[state.language]}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden p-2 rounded-lg border border-[var(--border-subtle)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div
          className={`lg:hidden border-t px-5 py-4 space-y-2 ${
            isLit
              ? 'bg-[#F5F0E5] border-[#064E3B]/15 text-[#071B18]'
              : 'bg-[#071B18] border-[#D4AF6A]/18 text-[#F5F0E5]'
          }`}
        >
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item)}
              className={`block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium hover:bg-[#D4AF6A]/15 cursor-pointer ${
                isItemActive(item) ? 'text-[#D4AF6A] font-semibold' : ''
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-1 space-y-2">
            {!isEmbedded && onOpenModeSelector && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenModeSelector();
                }}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-medium border border-[var(--border-subtle)] hover:border-[#D4AF6A] cursor-pointer text-left flex items-center justify-between"
              >
                <span>
                  {activeModeMeta.iconEmoji} {activeModeMeta.title[state.language]}
                </span>
                <span className="text-xs text-[#D4AF6A]">Switch</span>
              </button>
            )}
            <PWAInstallButton isLit={isLit} fullWidth />
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAi();
              }}
              className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold bg-[#064E3B] text-[#F5F0E5] cursor-pointer"
            >
              Open {activeModeMeta.aiTitle[state.language]}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
