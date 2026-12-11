import { useState } from 'react';
import { Bell, Download, Globe, Languages, Moon, Shield, Sliders, Sun, Trash2, WifiOff } from 'lucide-react';
import { useEcoPlatform } from '../context/EcoPlatformContext.tsx';
import { ALL_MODE_IDS, getUiStrings, MODE_METADATA, SUPPORTED_LANGUAGES } from '../i18n/translations.ts';
import type { AppVersionMode } from '../types/eco.ts';

interface SettingsSectionProps {
  isLit: boolean;
  onToggleLight: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  appVersion: AppVersionMode;
  onSelectAppVersion: (v: AppVersionMode) => void;
}

export function SettingsSection({
  isLit,
  onToggleLight,
  reducedMotion,
  onToggleReducedMotion,
  appVersion,
  onSelectAppVersion,
}: SettingsSectionProps) {
  const {
    state,
    chatHistories,
    isBrowserOnline,
    setLanguage,
    setPreferredMode,
    setNotificationsEnabled,
    setLargeTextEnabled,
    resetPlatformPreferences,
  } = useEcoPlatform();
  const t = getUiStrings(state.language);
  const [confirmReset, setConfirmReset] = useState(false);

  const exportUserData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      preferencesAndProfiles: state,
      chatHistories,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eco-lumen-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalSavedMessages = ALL_MODE_IDS.reduce(
    (sum, id) => sum + (chatHistories[id]?.length ?? 0),
    0,
  );

  return (
    <section
      id="settings"
      className="scroll-mt-16 py-20 px-6 md:px-12 max-w-[1280px] mx-auto border-t border-[var(--border-subtle)]"
      aria-labelledby="settings-heading"
    >
      <div className="mb-8">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D4AF6A] mb-2">
          {t.settingsTag}
        </p>
        <h2 id="settings-heading" className="font-display text-3xl md:text-4xl font-semibold tracking-tight">
          {t.settingsTitle}
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Language & Active AI Mode */}
        <div className="p-6 rounded-2xl theme-surface bg-[var(--surface-elevated)] border border-[var(--border-subtle)] space-y-5">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF6A]">
              <Languages className="w-4 h-4" />
              <span>{t.languageLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguage(lang.id)}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    state.language === lang.id
                      ? 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A]'
                      : 'bg-[var(--surface-canvas)] border-[var(--border-subtle)] hover:border-[#D4AF6A]'
                  }`}
                >
                  {lang.nativeLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <p className="text-xs font-semibold text-[#D4AF6A]">Six Specialized AI Modes</p>
            <div className="space-y-1.5">
              {ALL_MODE_IDS.map((id) => {
                const meta = MODE_METADATA[id];
                const isPreferred = state.preferredMode === id;
                const msgCount = chatHistories[id]?.length ?? 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPreferredMode(id)}
                    className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isPreferred
                        ? 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A]'
                        : 'bg-[var(--surface-canvas)] border-[var(--border-subtle)] hover:border-[#D4AF6A]/65'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-left min-w-0">
                      <span>{meta.iconEmoji}</span>
                      <span className="font-semibold truncate">{meta.title[state.language]}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0 text-[10px]">
                      <span className="opacity-70 font-mono-tabular">{msgCount} msgs</span>
                      {isPreferred && (
                        <span className="px-2 py-0.5 rounded bg-[#D4AF6A] text-[#071B18] font-semibold">
                          Active
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 2. Theme, Offline/Online & Accessibility */}
        <div className="p-6 rounded-2xl theme-surface bg-[var(--surface-elevated)] border border-[var(--border-subtle)] space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF6A]">
            <Sliders className="w-4 h-4" />
            <span>Theme, Connectivity &amp; Accessibility</span>
          </div>

          <button
            type="button"
            onClick={onToggleLight}
            className="w-full p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] hover:border-[#D4AF6A] flex items-center justify-between text-xs cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {isLit ? <Sun className="w-4 h-4 text-[#D4AF6A]" /> : <Moon className="w-4 h-4 text-[#D4AF6A]" />}
              <span>Theme (Synced with 3D Lamp)</span>
            </span>
            <span className="font-semibold text-[#D4AF6A]">{isLit ? 'Pearl Ivory (Light)' : 'Midnight Forest (Dark)'}</span>
          </button>

          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSelectAppVersion('offline')}
                className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  appVersion === 'offline'
                    ? 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A]'
                    : 'bg-[var(--surface-canvas)] border-[var(--border-subtle)]'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5 text-[#D4AF6A]" />
                <span>{t.offlineLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectAppVersion('online')}
                className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  appVersion === 'online'
                    ? 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A]'
                    : 'bg-[var(--surface-canvas)] border-[var(--border-subtle)]'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-[#D4AF6A]" />
                <span>{t.onlineLabel}</span>
              </button>
            </div>
            <p className="text-[11px] opacity-70 px-1">
              Network status: {isBrowserOnline ? 'Connected (auto-switches if connection drops)' : 'Disconnected (Offline Knowledge Assistant active)'}
            </p>
          </div>

          <label className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] flex items-center justify-between text-xs cursor-pointer">
            <span>Large Readable Text (Accessibility)</span>
            <input
              type="checkbox"
              checked={state.largeTextEnabled}
              onChange={(e) => setLargeTextEnabled(e.target.checked)}
              className="accent-[#D4AF6A]"
            />
          </label>

          <label className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] flex items-center justify-between text-xs cursor-pointer">
            <span>Reduced Motion Animations</span>
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={onToggleReducedMotion}
              className="accent-[#D4AF6A]"
            />
          </label>

          <label className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] flex items-center justify-between text-xs cursor-pointer">
            <span className="flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span>Daily Reminders Preference</span>
            </span>
            <input
              type="checkbox"
              checked={state.notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="accent-[#D4AF6A]"
            />
          </label>
        </div>

        {/* 3. Privacy, Data Export & Storage Control */}
        <div className="p-6 rounded-2xl theme-surface bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF6A]">
              <Shield className="w-4 h-4" />
              <span>Privacy &amp; Conversation Storage</span>
            </div>
            <p className="text-xs opacity-85 leading-relaxed">
              Each of the six AI modes keeps its own separate chat history, study/fitness profile, and previously saved ECO LUMEN records privately inside your browser.
            </p>
            <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] text-[11px] font-mono-tabular space-y-1">
              <p>Saved AI Messages (All 6 Modes): {totalSavedMessages}</p>
              <p>Student Class: {state.modeProfiles.student.classLevel || 'Not set'}</p>
              <p>Fitness Level: {state.modeProfiles.fitness.fitnessLevel || 'Not set'}</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={exportUserData}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#D4AF6A]" />
              <span>Export Chats &amp; Profile (JSON)</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 text-xs font-medium cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset Preferences &amp; All Chats</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetPlatformPreferences();
                    setConfirmReset(false);
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 py-2 px-3 rounded-xl border border-[var(--border-subtle)] text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
