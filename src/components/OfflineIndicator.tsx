import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print-on-report fixed bottom-20 left-4 lg:bottom-6 lg:left-6 z-40 rounded-xl bg-amber-600 text-white px-3.5 py-2 shadow-lg inline-flex items-center gap-2 text-xs font-semibold"
    >
      <WifiOff size={14} className="shrink-0" />
      <span>Offline mode — showing cached data</span>
    </div>
  );
}
