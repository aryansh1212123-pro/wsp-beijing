import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA.ts';

interface PWAInstallButtonProps {
  isLit?: boolean;
  fullWidth?: boolean;
}

export function PWAInstallButton({ isLit = false, fullWidth = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install ECO LUMEN app for offline use"
        className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          fullWidth ? 'w-full' : ''
        } ${
          isLit
            ? 'border-[#064E3B]/35 text-[#064E3B] hover:bg-[#064E3B]/10'
            : 'border-[#D4AF6A]/45 text-[#F5F0E5] hover:border-[#D4AF6A] hover:bg-[#D4AF6A]/12'
        }`}
      >
        <Download className="w-3.5 h-3.5 text-[#D4AF6A]" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install ECO LUMEN on iOS"
          className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            fullWidth ? 'w-full' : ''
          } ${
            isLit
              ? 'border-[#064E3B]/35 text-[#064E3B] hover:bg-[#064E3B]/10'
              : 'border-[#D4AF6A]/45 text-[#F5F0E5] hover:border-[#D4AF6A] hover:bg-[#D4AF6A]/12'
          }`}
        >
          <Share className="w-3.5 h-3.5 text-[#D4AF6A]" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl theme-surface bg-[var(--surface-elevated)] border border-[#D4AF6A]/40 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 id="ios-install-title" className="font-display text-xl font-semibold">
                  Install ECO LUMEN
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="p-1.5 rounded-lg hover:bg-[#D4AF6A]/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs leading-relaxed opacity-85">
                Add ECO LUMEN to your Home Screen to use the 3D Lamp Sanctuary, all six specialized AI modes, and offline knowledge guidance anytime:
              </p>
              <ol className="text-xs space-y-2 opacity-90 list-decimal list-inside">
                <li>
                  Tap the <strong>Share</strong> button in the Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B] cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#071B18]/95 text-[#F5F0E5] border border-[#D4AF6A]/55 shadow-xl text-xs font-medium"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0" />
      <span>Offline Mode · Cached &amp; local data active</span>
    </div>
  );
}
