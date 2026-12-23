import { Download, Share, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'default';
}

export function PWAInstallButton({ variant = 'default' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuideModal(false);
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [showGuideModal]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (isIOS) {
      setShowGuideModal(true);
    }
  };

  if (!isInstallable && !isIOS) {
    return null;
  }

  const label = isInstallable ? 'Install App' : 'Add to Home';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        title={label}
        className={
          variant === 'compact'
            ? 'min-h-[40px] px-2.5 sm:px-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-[#22C55E] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500'
            : 'min-h-[42px] px-4 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-[#22C55E] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500'
        }
      >
        {isInstallable ? <Download size={15} /> : <Smartphone size={15} />}
        <span className={variant === 'compact' ? 'hidden sm:inline' : ''}>
          {label}
        </span>
      </button>

      {showGuideModal && (
        <div
          className="no-print-on-report fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowGuideModal(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3
                id="ios-install-title"
                className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC]"
              >
                Install on iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close instructions"
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#1B211E] cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed list-decimal pl-5">
              <li>
                Tap the <Share size={13} className="inline mx-0.5 text-emerald-600" />{' '}
                <strong>Share</strong> button in your Safari toolbar.
              </li>
              <li>
                Scroll down and select <strong>Add to Home Screen</strong>.
              </li>
              <li>
                Tap <strong>Add</strong> to launch ExpenseFlow like a native app.
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
