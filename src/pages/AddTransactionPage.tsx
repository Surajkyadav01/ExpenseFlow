import { useNavigate } from 'react-router-dom';
import { AddTransactionForm } from '../components/AddTransactionForm';
import { TransactionList } from '../components/TransactionList';
import { useFinance } from '../context/FinanceContext';
import { useDashboardMetrics } from '../hooks/useDashboardMetrics';
import { formatCurrency } from '../utils/formatters';

export function AddTransactionPage() {
  const navigate = useNavigate();
  const { transactions, profile } = useFinance();
  const metrics = useDashboardMetrics(transactions, 'this_month');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5 sm:p-7">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-[#F8FAFC]">
            Record New Entry
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Add an income or expense transaction to update your dashboard and budgets immediately.
          </p>
        </div>

        <AddTransactionForm
          onSuccess={() => navigate('/transactions')}
          onCancel={() => navigate(-1)}
        />
      </div>

      <aside className="lg:col-span-5 space-y-6">
        <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC] mb-4">
            This Month Snapshot
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E]">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Balance</p>
              <p className="mt-1 text-base sm:text-base font-bold text-neutral-900 dark:text-[#F8FAFC] tabular-nums break-words">
                {formatCurrency(metrics.totalBalance, profile.currency)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E]">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Income</p>
              <p className="mt-1 text-sm sm:text-base font-bold text-emerald-600 dark:text-[#22C55E] tabular-nums break-words">
                {formatCurrency(metrics.totalIncome, profile.currency)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E]">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Expense</p>
              <p className="mt-1 text-sm sm:text-base font-bold text-red-600 dark:text-[#EF4444] tabular-nums break-words">
                {formatCurrency(metrics.totalExpense, profile.currency)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC] mb-3.5">
            Latest Entries
          </h2>
          {metrics.recentTransactions.length > 0 ? (
            <TransactionList
              transactions={metrics.recentTransactions.slice(0, 4)}
              currency={profile.currency}
            />
          ) : (
            <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4">
              No transactions recorded this month yet.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
