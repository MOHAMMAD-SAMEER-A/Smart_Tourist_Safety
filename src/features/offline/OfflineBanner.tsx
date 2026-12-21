import { WifiOff, Radio } from 'lucide-react';
import { TRANSLATIONS } from '../../data/i18n';
import type { LanguageCode } from '../../types/safety';

export function OfflineBanner({
  browserOnline,
  simulatedOffline,
  language,
  onRestoreOnline,
}: {
  browserOnline: boolean;
  simulatedOffline: boolean;
  language: LanguageCode;
  onRestoreOnline?: () => void;
}) {
  if (browserOnline && !simulatedOffline) return null;
  const copy = TRANSLATIONS[language];

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-500/15 border-b border-amber-500/35 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 font-medium">
        {browserOnline ? (
          <Radio className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 animate-pulse" />
        ) : (
          <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        )}
        <span>
          {browserOnline ? 'Simulated Dead-Zone: ' : 'Device Offline: '}
          {copy.offlineBanner}
        </span>
      </div>
      {browserOnline && simulatedOffline && onRestoreOnline && (
        <button
          type="button"
          onClick={onRestoreOnline}
          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 font-semibold text-[11px] transition-colors"
        >
          Restore Signal
        </button>
      )}
    </div>
  );
}
