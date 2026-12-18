import {
  LayoutDashboard,
  ListOrdered,
  LogOut,
  PanelLeftClose,
  PieChart,
  PlusCircle,
  Settings,
  Wallet,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', icon: ListOrdered, end: false },
  { to: '/add', label: 'Add Transaction', icon: PlusCircle, end: false },
  { to: '/budget', label: 'Budget', icon: PieChart, end: false },
  { to: '/settings', label: 'Profile & Settings', icon: Settings, end: false },
];

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const { profile, showToast } = useFinance();
  const { user, signOut } = useAuth();
  const displayName =
    profile.name ||
    (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
    user?.email?.split('@')[0] ||
    'User';
  const displayEmail = profile.email || user?.email || '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleLogout = async () => {
    const res = await signOut();
    if (res.error) {
      showToast(res.error, 'error');
    }
  };

  return (
    <aside
      className={`no-print-on-report hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#0D100F] border-r border-neutral-200 dark:border-[#1E2421] z-30 transition-transform duration-200 ease-out ${
        isOpen ? 'lg:translate-x-0' : 'lg:-translate-x-full'
      }`}
      aria-label="Primary sidebar navigation"
      aria-hidden={!isOpen}
    >
      {/* Brand + Collapse Toggle */}
      <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-neutral-200 dark:border-[#1E2421]">
        <div className="flex items-center gap-2.5 min-w-0 pl-1">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white shrink-0">
            <Wallet size={19} strokeWidth={2.2} />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-neutral-900 dark:text-[#F8FAFC] whitespace-nowrap truncate">
            Expense<span className="text-emerald-500">Flow</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-label="Hide sidebar menu"
          title="Hide menu"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-[#141816] hover:text-neutral-900 dark:hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <PanelLeftClose size={18} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-[#22C55E] font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-[#141816] hover:text-neutral-900 dark:hover:text-[#F8FAFC]'
              }`
            }
          >
            <Icon size={18} strokeWidth={2} className="shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-neutral-200 dark:border-[#1E2421] flex items-center gap-1.5">
        <NavLink
          to="/settings"
          className="flex-1 min-w-0 flex items-center gap-3 p-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-[#141816] transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-[#22C55E] font-display font-bold text-xs flex items-center justify-center shrink-0">
            {initials || 'EF'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-neutral-900 dark:text-[#F8FAFC] truncate">
              {displayName}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {displayEmail}
            </p>
          </div>
        </NavLink>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  );
}
