import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Globe,
  Languages,
  Lock,
  Monitor,
  Smartphone,
  Sparkles,
  Tablet,
  WifiOff,
} from 'lucide-react';
import { useEcoPlatform } from '../context/EcoPlatformContext.tsx';
import { ALL_MODE_IDS, MODE_METADATA, SUPPORTED_LANGUAGES } from '../i18n/translations.ts';
import type {
  AppVersionMode,
  DeviceViewMode,
  EcoModeId,
  EcoModeSelection,
} from '../types/eco.ts';

interface ModeSelectionGateProps {
  isLit: boolean;
  appVersion: AppVersionMode;
  deviceView: DeviceViewMode;
  onSelectAppVersion: (version: AppVersionMode) => void;
  onSelectDeviceView: (device: DeviceViewMode) => void;
  onConfirmStart: (selection: EcoModeSelection) => void;
}

const MODE_HIGHLIGHTS: Record<EcoModeId, string[]> = {
  student: ['NCERT Daily Science Quiz', 'Math Step Solver & 7-Day Plan'],
  family: ['Weekend Bonding & Routines', 'Budget & Health Insurance Guide'],
  worker: ['Healthy Daily Work Timetable', 'Stress Relief, Emails & Career'],
  gardener: ['Plant Doctor Photo Scan', 'Natural Fertilizers & Watering'],
  fitness: ['Personalized Workouts & Stamina', 'Daily Routine & Recovery'],
  knowledge: ['Interactive AQI & Google Maps', '3D Country Pollution Earth Globe'],
};

export function ModeSelectionGate({
  isLit,
  appVersion,
  deviceView,
  onSelectAppVersion,
  onSelectDeviceView,
  onConfirmStart,
}: ModeSelectionGateProps) {
  const { state, setLanguage } = useEcoPlatform();
  const [selected, setSelected] = useState<EcoModeSelection | null>(null);

  const activeMeta = selected ? MODE_METADATA[selected] : null;

  const handleStart = () => {
    if (!selected) return;
    onConfirmStart(selected);
  };

  return (
    <div
      className={`min-h-screen w-full flex flex-col justify-between px-4 sm:px-8 py-6 md:py-10 transition-colors ${
        isLit
          ? 'bg-[#F5F0E5] text-[#071B18]'
          : 'bg-[#071B18] text-[#F5F0E5]'
      }`}
      role="main"
      aria-labelledby="mode-gate-heading"
    >
      <div className="max-w-[1180px] w-full mx-auto space-y-6">
        {/* Top Brand + Quick Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <p className="text-[11px] font-mono-tabular uppercase tracking-[0.2em] text-[#D4AF6A]">
              ECO LUMEN · Six Specialized AI Assistants
            </p>
            <h1
              id="mode-gate-heading"
              className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight mt-1 text-balance"
            >
              Select Your AI Mode to Begin
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Language Selector */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg border border-[var(--border-subtle)] theme-surface bg-[var(--surface-elevated)]"
              role="group"
              aria-label="Select language"
            >
              <Languages className="w-3.5 h-3.5 text-[#D4AF6A] ml-1.5 mr-0.5" />
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguage(lang.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    state.language === lang.id
                      ? 'bg-[#064E3B] text-[#F5F0E5]'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {lang.nativeLabel}
                </button>
              ))}
            </div>

            {/* Offline / Online Switcher */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg border border-[var(--border-subtle)] theme-surface bg-[var(--surface-elevated)]"
              role="group"
              aria-label="Select app version"
            >
              <button
                type="button"
                onClick={() => onSelectAppVersion('offline')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  appVersion === 'offline'
                    ? 'bg-[#064E3B] text-[#F5F0E5]'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <WifiOff className="w-3 h-3 text-[#D4AF6A]" />
                <span>Offline</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectAppVersion('online')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  appVersion === 'online'
                    ? 'bg-[#064E3B] text-[#F5F0E5]'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Globe className="w-3 h-3 text-[#D4AF6A]" />
                <span>Online</span>
              </button>
            </div>

            {/* Device View Selector */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg border border-[var(--border-subtle)] theme-surface bg-[var(--surface-elevated)]"
              role="group"
              aria-label="Select device view"
            >
              {(
                [
                  { id: 'computer', label: 'Computer', Icon: Monitor },
                  { id: 'tablet', label: 'iPad', Icon: Tablet },
                  { id: 'mobile', label: 'iPhone 17', Icon: Smartphone },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectDeviceView(id)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                    deviceView === id
                      ? 'bg-[#064E3B] text-[#F5F0E5]'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <Icon className="w-3 h-3 text-[#D4AF6A]" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm opacity-80 max-w-3xl leading-relaxed">
          Choose one of six personalized AI assistants below. Each mode keeps its own AI personality, suggested questions, voice &amp; photo support, and conversation history—ready both online and offline.
        </p>

        {/* 6 Specialized AI Mode Selection Cards (Balanced 3x2 Grid) */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          role="radiogroup"
          aria-label="Select ECO LUMEN AI mode"
        >
          {ALL_MODE_IDS.map((id) => {
            const meta = MODE_METADATA[id];
            const isSelected = selected === id;
            const highlights = MODE_HIGHLIGHTS[id];
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelected(id)}
                onDoubleClick={() => onConfirmStart(id)}
                className={`text-left rounded-2xl border p-5 transition-all cursor-pointer flex flex-col justify-between gap-3.5 min-h-[164px] focus-visible:outline-2 focus-visible:outline-[#D4AF6A] ${
                  isSelected
                    ? 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A] shadow-xl scale-[1.01]'
                    : 'theme-surface bg-[var(--surface-elevated)] border-[var(--border-subtle)] hover:border-[#D4AF6A]/70'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-3xl leading-none" aria-hidden="true">
                      {meta.iconEmoji}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#D4AF6A] border-[#D4AF6A] text-[#071B18]'
                          : 'border-current/25 opacity-60'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-semibold leading-tight">
                    {meta.title[state.language]}
                  </h2>
                  <p className="text-xs opacity-75">{meta.audience[state.language]}</p>
                </div>

                <p className="text-[11px] opacity-85 leading-snug pt-2.5 border-t border-current/15">
                  {highlights.join(' · ')}
                </p>
              </button>
            );
          })}
        </div>

        {/* Preview & Start Action Bar */}
        <div className="rounded-2xl border border-[var(--border-subtle)] theme-surface bg-[var(--surface-elevated)] p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {activeMeta ? (
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF6A]">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  Ready · {activeMeta.iconEmoji} {activeMeta.aiTitle[state.language]}
                </span>
              </div>
              <p className="text-xs sm:text-sm opacity-90 leading-relaxed">
                {activeMeta.summary[state.language]}
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-xs sm:text-sm opacity-80">
              <Lock className="w-4 h-4 text-[#D4AF6A] shrink-0" />
              <span>
                Select one of the six modes above (Student, Family, Worker / Employed, Gardener, Fitness, or Knowledge) to enter ECO LUMEN and open its dedicated AI assistant.
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={!activeMeta}
            onClick={handleStart}
            className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
              activeMeta
                ? 'bg-[#D4AF6A] text-[#071B18] hover:bg-[#E2C284] cursor-pointer shadow-lg'
                : 'bg-[var(--surface-canvas)] border border-[var(--border-subtle)] opacity-45 cursor-not-allowed'
            }`}
          >
            <span>
              {activeMeta
                ? `Open ${activeMeta.aiTitle[state.language]}`
                : 'Select a Mode to Start'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <p className="max-w-[1180px] w-full mx-auto pt-4 text-[11px] opacity-60">
        Your 3D Lamp sanctuary, separate AI conversation histories, and saved preferences stay stored locally. Switch between any of the 6 AI modes anytime.
      </p>
    </div>
  );
}
