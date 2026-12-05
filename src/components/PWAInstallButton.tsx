import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!canInstall && !isIOS) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => (isIOS ? setShowIOSGuide(true) : void promptInstall())}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#0D1322] text-xs font-medium text-[#F5E6B8] hover:border-[#D4AF37]/80 hover:bg-[#131C32] transition whitespace-nowrap shrink-0 cursor-pointer"
        title="Installeer ScentLab als standalone studio-app"
      >
        <Download className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
        <span>Installeer App</span>
      </button>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4">
          <div className="optical-instrument max-w-sm w-full rounded-2xl p-6 text-[#D7E2EA]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Installeer ScentLab op iOS
                </h3>
                <p className="mt-1 text-xs text-[#9FB2C9]">
                  Gebruik ScentLab offline als standalone studio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 rounded-lg text-[#9FB2C9] hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Sluit instructie"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-2.5 text-sm text-[#CFD8E3]">
              <li className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-[#D4AF37] w-5 shrink-0">01</span>
                <span className="inline-flex items-center gap-1.5 flex-wrap">
                  Tik op het
                  <Share className="w-4 h-4 text-[#BAE6FD] inline shrink-0" />
                  <strong>Deel-icoon</strong> onderin Safari.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-[#D4AF37] w-5 shrink-0">02</span>
                <span>
                  Kies <strong>Zet op beginscherm</strong>.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-[#D4AF37] w-5 shrink-0">03</span>
                <span>
                  Tik rechtsboven op <strong>Voeg toe</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 py-2.5 text-xs font-medium text-white transition cursor-pointer"
            >
              Begrepen
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-[#0D1322]/95 px-3.5 py-2 text-xs text-amber-200 shadow-2xl"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      <span>Offline modus — lokale catalogus &amp; chemiedata actief</span>
    </div>
  );
}
