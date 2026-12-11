import { Monitor, Smartphone, Tablet } from 'lucide-react';
import type { AppVersionMode, DeviceViewMode, EcoModeSelection } from '../types/eco.ts';

interface DeviceViewportFrameProps {
  deviceView: Exclude<DeviceViewMode, 'computer'>;
  appVersion: AppVersionMode;
  isLit: boolean;
  activeModeSelection: EcoModeSelection;
  onSelectDevice: (mode: DeviceViewMode) => void;
}

export function DeviceViewportFrame({
  deviceView,
  appVersion,
  isLit,
  activeModeSelection,
  onSelectDevice,
}: DeviceViewportFrameProps) {
  const isMobile = deviceView === 'mobile';
  const frameWidth = isMobile ? 402 : 820;
  const frameHeight = isMobile ? 844 : 1040;
  const deviceLabel = isMobile ? 'iPhone 17' : 'iPad';
  const iframeSrc = `/?embedded=1&version=${encodeURIComponent(appVersion)}&lit=${isLit ? '1' : '0'}&modeConfirmed=1&mode=${encodeURIComponent(activeModeSelection)}`;

  return (
    <div className="pt-20 pb-12 px-4 md:px-8 min-h-screen flex flex-col items-center justify-start gap-4">
      {/* Subtle Preview Control Strip */}
      <div className="w-full max-w-[900px] flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] theme-surface bg-[var(--surface-elevated)] text-xs">
        <div className="flex items-center gap-2.5">
          {isMobile ? (
            <Smartphone className="w-4 h-4 text-[#D4AF6A]" />
          ) : (
            <Tablet className="w-4 h-4 text-[#D4AF6A]" />
          )}
          <span className="font-semibold">{deviceLabel} Viewport</span>
          <span className="font-mono-tabular opacity-70">
            {frameWidth} × {frameHeight}px · {appVersion === 'offline' ? 'Offline Version' : 'Online Version'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDevice('mobile')}
            title="Mobile · iPhone 17 (Ctrl+1)"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
              isMobile
                ? 'bg-[#064E3B] text-[#F5F0E5]'
                : 'border border-[var(--border-subtle)] hover:border-[#D4AF6A]'
            }`}
          >
            <span>iPhone 17</span>
            <kbd className="hidden sm:inline font-mono-tabular text-[9px] opacity-70">Ctrl+1</kbd>
          </button>
          <button
            type="button"
            onClick={() => onSelectDevice('tablet')}
            title="Tablet · iPad (Ctrl+2)"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
              !isMobile
                ? 'bg-[#064E3B] text-[#F5F0E5]'
                : 'border border-[var(--border-subtle)] hover:border-[#D4AF6A]'
            }`}
          >
            <span>iPad</span>
            <kbd className="hidden sm:inline font-mono-tabular text-[9px] opacity-70">Ctrl+2</kbd>
          </button>
          <button
            type="button"
            onClick={() => onSelectDevice('computer')}
            title="Computer · Desktop (Ctrl+3)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border border-[var(--border-subtle)] hover:border-[#D4AF6A] cursor-pointer"
          >
            <Monitor className="w-3 h-3 text-[#D4AF6A]" />
            <span>Computer</span>
            <kbd className="hidden sm:inline font-mono-tabular text-[9px] opacity-70">Ctrl+3</kbd>
          </button>
        </div>
      </div>

      {/* Hardware Device Shell */}
      <div className="w-full flex justify-center overflow-x-auto pb-4">
        <div
          className={`relative shrink-0 bg-[#0B1110] border-[3px] border-[#D4AF6A]/45 shadow-2xl flex flex-col items-center ${
            isMobile ? 'rounded-[46px] p-3' : 'rounded-[32px] p-3.5'
          }`}
          style={{
            width: `min(100%, ${frameWidth + (isMobile ? 24 : 28)}px)`,
          }}
        >
          {/* Top Hardware Detail: iPhone 17 Dynamic Island vs iPad Camera Bezel */}
          {isMobile ? (
            <div className="w-full flex items-center justify-center pb-2.5 pt-1">
              <div className="w-24 h-5 rounded-full bg-black border border-white/10 flex items-center justify-end px-2">
                <span className="w-2 h-2 rounded-full bg-[#142C46] ring-1 ring-white/15" />
              </div>
            </div>
          ) : (
            <div className="w-full flex items-center justify-center pb-2 pt-0.5">
              <span className="w-2 h-2 rounded-full bg-[#1C2A27] border border-white/10" />
            </div>
          )}

          {/* Embedded True-Responsive App Viewport */}
          <div
            className={`w-full overflow-hidden bg-[#071B18] border border-white/10 ${
              isMobile ? 'rounded-[32px]' : 'rounded-[20px]'
            }`}
            style={{
              height: isMobile ? 'min(76vh, 780px)' : 'min(78vh, 920px)',
            }}
          >
            <iframe
              key={iframeSrc}
              src={iframeSrc}
              title={`ECO LUMEN ${deviceLabel} device preview`}
              className="w-full h-full border-0 block"
            />
          </div>

          {/* Bottom Home Gesture Bar */}
          <div className="w-full flex justify-center pt-2.5 pb-0.5">
            <div className="w-28 h-1 rounded-full bg-white/30" />
          </div>
        </div>
      </div>
    </div>
  );
}
