import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  showLabelOnMobile?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  showLabelOnMobile = false,
}) => {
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
        aria-label="Install Diamond Cupid Kitchen app for offline campus access"
        className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3 py-2 text-xs font-bold text-[#065F46] bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#A7F3D0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          showLabelOnMobile ? 'w-full' : ''
        }`}
      >
        <Download className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
        <span className={showLabelOnMobile ? 'inline' : 'hidden sm:inline'}>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="How to install Diamond Cupid Kitchen on iOS"
          className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3 py-2 text-xs font-bold text-[#065F46] bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#A7F3D0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            showLabelOnMobile ? 'w-full' : ''
          }`}
        >
          <Smartphone className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
          <span className={showLabelOnMobile ? 'inline' : 'hidden sm:inline'}>Save App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/60 p-4 text-[#18181B]">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
              className="w-full max-w-sm rounded-2xl bg-white border border-[#DCE4DF] p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <h3
                  id="ios-install-title"
                  className="font-display text-lg font-bold uppercase tracking-wide text-[#18181B]"
                >
                  Save App on iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close instructions"
                  className="p-1 text-[#52525B] hover:text-[#18181B] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <p className="text-sm text-[#52525B] leading-relaxed">
                Keep our hot noodle menu handy even when campus data signal is weak:
              </p>
              <ol className="mt-3 space-y-2 text-xs text-[#18181B] bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl p-3.5 list-decimal list-inside">
                <li>
                  Tap the <strong>Share</strong> icon in your Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="pop-btn mt-4 w-full rounded-xl bg-[#047857] hover:bg-[#065F46] py-2.5 text-xs font-display font-bold uppercase tracking-wider text-white cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 z-50 max-w-[calc(100vw-8.75rem)] flex items-center gap-2 rounded-xl bg-[#064E3B] border-2 border-[#F59E0B] px-3 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" aria-hidden="true" />
      <span className="truncate sm:whitespace-normal">Offline — Viewing cached menu</span>
    </div>
  );
};
