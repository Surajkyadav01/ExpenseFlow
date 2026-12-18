import { Bell, Check, Menu, Plus, Wallet } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { getGreeting } from '../utils/formatters';

interface HeaderProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function Header({ isSidebarOpen, onToggleSidebar }: HeaderProps) {
  const { user } = useAuth();
  const {
    profile,
    notifications,
    unreadNotificationCount,
    markAllNotificationsRead,
    openAddTransactionModal,
  } = useFinance();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayName =
    profile.name ||
    (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
    user?.email?.split('@')[0] ||
    'User';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return `${getGreeting()}, ${displayName.split(' ')[0]}`;
      case '/transactions':
        return 'Transactions';
      case '/income':
        return 'Income History';
      case '/expense':
        return 'Expense History';
      case '/add':
        return 'Add Transaction';
      case '/budget':
        return 'Budget Management';
      case '/settings':
        return 'Profile & Settings';
      default:
        return 'ExpenseFlow';
    }
  };

  return (
    <header className="sticky top-0 z-30 h-14 lg:h-16 bg-[#F5F7F6]/90 dark:bg-[#090B0A]/90 backdrop-blur-md border-b border-neutral-200 dark:border-[#1E2421]">
      <div className="h-full w-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: Desktop sidebar toggle (when hidden) / Mobile brand / Page title */}
        <div className="flex items-center gap-3 min-w-0">
          {!isSidebarOpen && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Open sidebar menu"
              title="Open menu"
              className="hidden lg:inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-neutral-200 dark:border-[#232A26] bg-white dark:bg-[#141816] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#1B211E] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Menu size={18} />
            </button>
          )}
          <Link
            to="/"
            className="lg:hidden flex items-center gap-2 shrink-0"
            aria-label="ExpenseFlow home"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center text-white">
              <Wallet size={17} strokeWidth={2.2} />
            </div>
          </Link>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-neutral-900 dark:text-[#F8FAFC] truncate">
              {location.pathname === '/' ? (
                <>
                  <span className="lg:hidden">
                    Expense<span className="text-emerald-500">Flow</span>
                  </span>
                  <span className="hidden lg:inline">{getPageTitle()}</span>
                </>
              ) : (
                getPageTitle()
              )}
            </h1>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Desktop Quick Add Button */}
          {location.pathname !== '/add' && (
            <button
              type="button"
              onClick={openAddTransactionModal}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus size={16} strokeWidth={2.4} />
              <span>Add Transaction</span>
            </button>
          )}

          {/* PWA Install Button (hidden automatically if already installed or unsupported) */}
          <PWAInstallButton variant="compact" />

          {/* Theme Toggle */}
          <ThemeToggle variant="icon" />

          {/* Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-neutral-200 dark:border-[#232A26] bg-white dark:bg-[#141816] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#1B211E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Bell size={18} />
              {unreadNotificationCount > 0 && (
                <span className="absolute top-2 right-2 min-w-[16px] h-4 px-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotificationCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] shadow-2xl overflow-hidden z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-[#232A26]">
                  <span className="text-sm font-semibold text-neutral-900 dark:text-[#F8FAFC]">
                    Notifications
                  </span>
                  {unreadNotificationCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-[#22C55E] hover:underline cursor-pointer"
                    >
                      <Check size={13} />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-neutral-100 dark:divide-[#232A26]">
                  {notifications.length === 0 ? (
                    <div className="p-5 text-center text-xs text-neutral-500 dark:text-neutral-400">
                      You are all caught up.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-3.5 text-xs space-y-1 ${
                          n.read
                            ? 'opacity-70'
                            : 'bg-emerald-500/[0.03] dark:bg-emerald-500/[0.05]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-semibold ${
                              n.severity === 'danger'
                                ? 'text-red-600 dark:text-red-400'
                                : n.severity === 'warning'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-neutral-900 dark:text-[#F8FAFC]'
                            }`}
                          >
                            {n.title}
                          </span>
                          <span className="text-[11px] text-neutral-400 shrink-0">
                            {n.timestamp}
                          </span>
                        </div>
                        <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed">
                          {n.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Avatar Link */}
          <Link
            to="/settings"
            aria-label="Open profile and settings"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:opacity-90 transition-opacity"
          >
            <div className="w-9 h-9 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-[#22C55E] border border-emerald-500/30 font-display font-bold text-xs flex items-center justify-center">
              {initials || 'EF'}
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
