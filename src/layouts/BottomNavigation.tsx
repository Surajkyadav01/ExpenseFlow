import { LayoutDashboard, ListOrdered, PieChart, Plus, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useFinance } from '../context/FinanceContext';

export function BottomNavigation() {
  const { openAddTransactionModal } = useFinance();

  return (
    <nav
      className="no-print-on-report lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0D100F]/95 backdrop-blur-md border-t border-neutral-200 dark:border-[#1E2421]"
      aria-label="Mobile bottom navigation"
    >
      <div className="grid grid-cols-5 items-center h-full max-w-md mx-auto px-1">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center h-full text-[11px] font-medium transition-colors ${
              isActive
                ? 'text-emerald-600 dark:text-[#22C55E]'
                : 'text-neutral-500 dark:text-neutral-400'
            }`
          }
        >
          <LayoutDashboard size={20} strokeWidth={2} />
          <span className="mt-1 leading-none whitespace-nowrap">Dashboard</span>
        </NavLink>

        <NavLink
          to="/transactions"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center h-full text-[11px] font-medium transition-colors ${
              isActive
                ? 'text-emerald-600 dark:text-[#22C55E]'
                : 'text-neutral-500 dark:text-neutral-400'
            }`
          }
        >
          <ListOrdered size={20} strokeWidth={2} />
          <span className="mt-1 leading-none whitespace-nowrap">Transactions</span>
        </NavLink>

        {/* Center Add Transaction CTA */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={openAddTransactionModal}
            aria-label="Add transaction"
            className="w-12 h-12 rounded-full bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#090B0A]"
          >
            <Plus size={24} strokeWidth={2.5} />
          </button>
        </div>

        <NavLink
          to="/budget"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center h-full text-[11px] font-medium transition-colors ${
              isActive
                ? 'text-emerald-600 dark:text-[#22C55E]'
                : 'text-neutral-500 dark:text-neutral-400'
            }`
          }
        >
          <PieChart size={20} strokeWidth={2} />
          <span className="mt-1 leading-none whitespace-nowrap">Budget</span>
        </NavLink>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center h-full text-[11px] font-medium transition-colors ${
              isActive
                ? 'text-emerald-600 dark:text-[#22C55E]'
                : 'text-neutral-500 dark:text-neutral-400'
            }`
          }
        >
          <User size={20} strokeWidth={2} />
          <span className="mt-1 leading-none whitespace-nowrap">Profile</span>
        </NavLink>
      </div>
    </nav>
  );
}
