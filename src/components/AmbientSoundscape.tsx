import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ecoAudio } from '../three/audioEngine.ts';
import { soundscapeEngine } from '../three/soundscapeEngine.ts';

interface AmbientSoundscapeProps {
  isLit: boolean;
}

const STORAGE_KEY = 'eco_lumen_soundscape_v1';

interface SoundscapePrefs {
  isMuted: boolean;
  volume: number;
}

function loadSoundscapePrefs(): SoundscapePrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { isMuted: false, volume: 0.42 };
    const parsed = JSON.parse(raw) as Partial<SoundscapePrefs>;
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(1, parsed.volume))
        : 0.42;
    const isMuted = typeof parsed.isMuted === 'boolean' ? parsed.isMuted : false;
    return { isMuted, volume };
  } catch {
    return { isMuted: false, volume: 0.42 };
  }
}

export function AmbientSoundscape({ isLit }: AmbientSoundscapeProps) {
  const [prefs, setPrefs] = useState<SoundscapePrefs>(() => loadSoundscapePrefs());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota restrictions
    }
  }, [prefs]);

  useEffect(() => {
    soundscapeEngine.syncState(isLit, prefs.isMuted, prefs.volume);
  }, [isLit, prefs.isMuted, prefs.volume]);

  useEffect(() => {
    return () => {
      soundscapeEngine.dispose();
    };
  }, []);

  const isPlaying = isLit && !prefs.isMuted && prefs.volume > 0.005;
  const volumePct = Math.round((prefs.isMuted ? 0 : prefs.volume) * 100);

  const toggleMute = () => {
    ecoAudio.unlock();
    setPrefs((prev) => {
      const nextMuted = !prev.isMuted;
      const nextVolume = !nextMuted && prev.volume <= 0.01 ? 0.42 : prev.volume;
      return { isMuted: nextMuted, volume: nextVolume };
    });
  };

  const handleVolumeChange = (nextPct: number) => {
    ecoAudio.unlock();
    const clamped = Math.max(0, Math.min(100, nextPct)) / 100;
    setPrefs({
      volume: clamped,
      isMuted: clamped <= 0.005,
    });
  };

  return (
    <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={!prefs.isMuted}
          aria-label={
            prefs.isMuted
              ? 'Unmute ambient nature soundscape'
              : 'Mute ambient nature soundscape'
          }
          className="inline-flex items-center gap-2 text-xs font-medium hover:text-[#D4AF6A] transition-colors cursor-pointer"
        >
          {prefs.isMuted || prefs.volume <= 0.005 ? (
            <VolumeX className="w-4 h-4 text-[#D4AF6A] shrink-0" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#D4AF6A] shrink-0" />
          )}
          <span>
            Soundscape: {prefs.isMuted || prefs.volume <= 0.005 ? 'Muted' : isLit ? 'Playing' : 'Armed'}
          </span>
        </button>

        <span className="font-mono-tabular text-[11px] opacity-75">{volumePct}%</span>
      </div>

      <div className="flex items-center gap-2.5">
        <label htmlFor="ambient-soundscape-volume" className="sr-only">
          Ambient nature soundscape volume
        </label>
        <input
          id="ambient-soundscape-volume"
          type="range"
          min={0}
          max={100}
          value={volumePct}
          onChange={(e) => handleVolumeChange(Number(e.target.value))}
          className="w-full accent-[#D4AF6A] cursor-pointer h-1.5"
        />
      </div>

      <p className="text-[11px] opacity-70 leading-snug">
        {isPlaying
          ? 'Forest wind · Soft water · Distant birds'
          : isLit
            ? 'Nature audio paused — slide or toggle to listen'
            : 'Forest wind, birds & water fade in when lamp lights'}
      </p>
    </div>
  );
}
