import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Plus,
  Receipt,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CategoryIcon } from '../components/CategoryIcon';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { EmptyState } from '../components/EmptyState';
import { SearchBar } from '../components/SearchBar';
import { TransactionList } from '../components/TransactionList';
import { useFinance } from '../context/FinanceContext';
import {
  DashboardPeriod,
  SortOrder,
  Transaction,
  TransactionType,
} from '../types/finance';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getCategoryMeta,
} from '../utils/categories';
import { formatCurrency } from '../utils/formatters';

interface TypeHistoryPageProps {
  type: TransactionType;
}

const PERIOD_LABELS: Record<DashboardPeriod, string> = {
  this_month: 'This Month',
  last_month: 'Last Month',
  last_3_months: 'Last 3 Months',
  all_time: 'All Time',
};

function filterTransactionsByPeriod(
  txs: Transaction[],
  period: DashboardPeriod
): Transaction[] {
  if (period === 'all_time') return txs;

  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfThisMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
    23,
    59,
    59,
    999
  );
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    0,
    23,
    59,
    59,
    999
  );
  const startOf3MonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);

  return txs.filter((t) => {
    const d = new Date(t.date);
    if (Number.isNaN(d.getTime())) return false;
    if (period === 'this_month') return d >= startOfThisMonth && d <= endOfThisMonth;
    if (period === 'last_month') return d >= startOfLastMonth && d <= endOfLastMonth;
    if (period === 'last_3_months') return d >= startOf3MonthsAgo && d <= endOfThisMonth;
    return true;
  });
}

export function TypeHistoryPage({ type }: TypeHistoryPageProps) {
  const {
    transactions,
    profile,
    openAddTransactionModal,
    openEditTransactionModal,
    deleteTransaction,
  } = useFinance();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialPeriodParam = searchParams.get('period') as DashboardPeriod | null;
  const validPeriod: DashboardPeriod =
    initialPeriodParam &&
    ['this_month', 'last_month', 'last_3_months', 'all_time'].includes(
      initialPeriodParam
    )
      ? initialPeriodParam
      : 'this_month';

  const [period, setPeriod] = useState<DashboardPeriod>(validPeriod);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null);

  const isIncome = type === 'income';
  const categoriesForType = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handlePeriodChange = (next: DashboardPeriod) => {
    setPeriod(next);
    setSearchParams({ period: next }, { replace: true });
  };

  // All transactions of this type
  const allOfType = useMemo(
    () => transactions.filter((t) => t.type === type),
    [transactions, type]
  );

  // Period-filtered transactions of this type
  const periodTxs = useMemo(
    () => filterTransactionsByPeriod(allOfType, period),
    [allOfType, period]
  );

  // Summary metrics
  const allTimeTotal = useMemo(
    () => Math.round(allOfType.reduce((sum, t) => sum + (Number.isFinite(t.amount) ? t.amount : 0), 0) * 100) / 100,
    [allOfType]
  );

  const periodTotal = useMemo(
    () => Math.round(periodTxs.reduce((sum, t) => sum + (Number.isFinite(t.amount) ? t.amount : 0), 0) * 100) / 100,
    [periodTxs]
  );

  const averageAmount =
    periodTxs.length > 0 ? Math.round((periodTotal / periodTxs.length) * 100) / 100 : 0;

  // Category / Source breakdown for selected period
  const breakdown = useMemo(() => {
    const map = new Map<string, { amount: number; count: number }>();
    periodTxs.forEach((t) => {
      if (!Number.isFinite(t.amount)) return;
      const prev = map.get(t.category) || { amount: 0, count: 0 };
      map.set(t.category, {
        amount: Math.round((prev.amount + t.amount) * 100) / 100,
        count: prev.count + 1,
      });
    });

    return Array.from(map.entries())
      .map(([category, info]) => ({
        category,
        amount: info.amount,
        count: info.count,
        percentage: periodTotal > 0 ? (info.amount / periodTotal) * 100 : 0,
        color: getCategoryMeta(category).color,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodTxs, periodTotal]);

  const topCategory = breakdown[0] || null;

  // Filtered & sorted list for history display
  const visibleHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = periodTxs.filter((t) => {
      if (selectedCategory !== 'all' && t.category !== selectedCategory) return false;
      if (q) {
        const hay = `${t.title} ${t.category} ${t.paymentMethod} ${
          t.notes || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'newest') {
        const tb = new Date(b.date).getTime();
        const ta = new Date(a.date).getTime();
        return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
      }
      if (sortOrder === 'oldest') {
        const ta = new Date(a.date).getTime();
        const tb = new Date(b.date).getTime();
        return (Number.isNaN(ta) ? 0 : ta) - (Number.isNaN(tb) ? 0 : tb);
      }
      if (sortOrder === 'highest') return b.amount - a.amount;
      return a.amount - b.amount;
    });
  }, [periodTxs, selectedCategory, searchQuery, sortOrder]);

  const useGrouped = sortOrder === 'newest' || sortOrder === 'oldest';
  const accentText = isIncome
    ? 'text-emerald-600 dark:text-[#22C55E]'
    : 'text-red-600 dark:text-[#EF4444]';
  const iconBadgeClass = isIncome
    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
    : 'bg-red-500/15 text-red-600 dark:text-red-400';

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] text-xs sm:text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-[#1B211E] inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
            <span>Back</span>
          </Link>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-[#F8FAFC] truncate">
              {isIncome ? 'Total Income Breakdown & History' : 'Total Expense Breakdown & History'}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {isIncome
                ? 'Where your income came from and complete deposit records'
                : 'Where your money was spent and complete expense records'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <Calendar size={15} className="text-neutral-400 shrink-0" aria-hidden="true" />
            <label htmlFor="type-history-period" className="sr-only">
              Select time period
            </label>
            <select
              id="type-history-period"
              value={period}
              onChange={(e) => handlePeriodChange(e.target.value as DashboardPeriod)}
              className="h-10 px-3 rounded-xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] text-xs sm:text-sm font-medium text-neutral-800 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer"
            >
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="last_3_months">Last 3 Months</option>
              <option value="all_time">All Time</option>
            </select>
          </div>

          <Link
            to={isIncome ? `/expense?period=${period}` : `/income?period=${period}`}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] text-xs sm:text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-[#1B211E] transition-colors whitespace-nowrap"
          >
            {isIncome ? 'View Expenses' : 'View Income'}
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 truncate">
              {PERIOD_LABELS[period]} {isIncome ? 'Income' : 'Expense'}
            </p>
            <div
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBadgeClass}`}
              aria-hidden="true"
            >
              {isIncome ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
            </div>
          </div>
          <p className={`mt-1.5 sm:mt-2 text-base sm:text-2xl font-bold leading-tight tabular-nums break-words ${accentText}`}>
            {formatCurrency(periodTotal, profile.currency)}
          </p>
          <p className="mt-2.5 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {periodTxs.length} {periodTxs.length === 1 ? 'transaction' : 'transactions'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-4 sm:p-5">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 truncate">
            All-Time {isIncome ? 'Income' : 'Expense'}
          </p>
          <p className="mt-2 text-base sm:text-2xl font-bold leading-tight text-neutral-900 dark:text-[#F8FAFC] tabular-nums break-words">
            {formatCurrency(allTimeTotal, profile.currency)}
          </p>
          <p className="mt-2.5 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {allOfType.length} total records
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-4 sm:p-5">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 truncate">
            {isIncome ? 'Top Income Source' : 'Top Spending Category'}
          </p>
          <p className="mt-2 text-base sm:text-lg font-bold text-neutral-900 dark:text-[#F8FAFC] truncate">
            {topCategory ? topCategory.category : '—'}
          </p>
          <p className="mt-2.5 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {topCategory
              ? `${formatCurrency(topCategory.amount, profile.currency)} (${topCategory.percentage.toFixed(0)}%)`
              : 'No data in period'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-4 sm:p-5">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 truncate">
            Average Per Entry
          </p>
          <p className="mt-2 text-base sm:text-2xl font-bold leading-tight text-neutral-900 dark:text-[#F8FAFC] tabular-nums break-words">
            {formatCurrency(averageAmount, profile.currency)}
          </p>
          <p className="mt-2.5 text-xs text-neutral-500 dark:text-neutral-400">
            {breakdown.length} active {breakdown.length === 1 ? 'category' : 'categories'}
          </p>
        </div>
      </div>

      {/* Main Content Split: Category Breakdown + Full History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Source / Category Breakdown */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC]">
                {isIncome ? 'Income by Source' : 'Expenses by Category'}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Tap a category to filter the history list
              </p>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-semibold text-emerald-600 dark:text-[#22C55E] hover:underline cursor-pointer shrink-0"
              >
                Show All
              </button>
            )}
          </div>

          {breakdown.length > 0 ? (
            <>
              <div className="relative h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {breakdown.map((entry) => (
                        <Cell key={entry.category} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const item = payload[0].payload as (typeof breakdown)[number];
                        return (
                          <div className="rounded-xl bg-white dark:bg-[#1B211E] border border-neutral-200 dark:border-[#2A332E] px-3 py-2 shadow-lg text-xs">
                            <p className="font-semibold text-neutral-900 dark:text-[#F8FAFC]">
                              {item.category}
                            </p>
                            <p className="text-neutral-600 dark:text-neutral-300 tabular-nums mt-0.5">
                              {formatCurrency(item.amount, profile.currency)} ({item.percentage.toFixed(1)}%)
                            </p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                  <span className="text-sm sm:text-base font-bold text-neutral-900 dark:text-[#F8FAFC] tabular-nums">
                    {formatCurrency(periodTotal, profile.currency, {
                      compact: periodTotal >= 1000000,
                    })}
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {PERIOD_LABELS[period]}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {breakdown.map((item) => {
                  const isSelected = selectedCategory === item.category;
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(isSelected ? 'all' : item.category)
                      }
                      className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : 'bg-neutral-50/80 dark:bg-[#1B211E]/75 border-transparent hover:bg-neutral-100 dark:hover:bg-[#1B211E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CategoryIcon category={item.category} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-neutral-900 dark:text-[#F8FAFC] truncate">
                              {item.category}
                            </p>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                              {item.count} {item.count === 1 ? 'entry' : 'entries'} ·{' '}
                              {item.percentage.toFixed(1)}%
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-neutral-900 dark:text-[#F8FAFC] tabular-nums shrink-0">
                          {formatCurrency(item.amount, profile.currency)}
                        </span>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full rounded-full bg-neutral-200 dark:bg-[#232A26] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, item.percentage)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
              No {type} entries recorded in {PERIOD_LABELS[period].toLowerCase()}.
            </p>
          )}
        </section>

        {/* Right: Complete Transaction History */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC]">
                {isIncome ? 'Complete Income History' : 'Complete Expense History'}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5">
                Showing {visibleHistory.length} of {periodTxs.length} entries
              </p>
            </div>

            <button
              type="button"
              onClick={openAddTransactionModal}
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Plus size={15} strokeWidth={2.4} />
              <span>{isIncome ? 'Add Income' : 'Add Expense'}</span>
            </button>
          </div>

          {/* Search, Category & Sort Controls */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={
                isIncome
                  ? 'Search salary, freelance, payment method...'
                  : 'Search merchant, category, payment method...'
              }
            />

            <div className="grid grid-cols-2 sm:flex gap-2.5 shrink-0">
              <select
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-11 px-3 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-xs sm:text-sm text-neutral-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                <option value="all">All Categories</option>
                {categoriesForType.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort transactions"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="h-11 px-3 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-xs sm:text-sm text-neutral-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="highest">Highest</option>
                <option value="lowest">Lowest</option>
              </select>
            </div>
          </div>

          {visibleHistory.length > 0 ? (
            <TransactionList
              transactions={visibleHistory}
              currency={profile.currency}
              grouped={useGrouped}
              showActions
              onEdit={openEditTransactionModal}
              onDelete={(tx) => setTxToDelete(tx)}
            />
          ) : (
            <EmptyState
              icon={<Receipt size={22} />}
              title={`No ${type} entries found`}
              description={
                periodTxs.length === 0
                  ? `You have not recorded any ${type} transactions for ${PERIOD_LABELS[
                      period
                    ].toLowerCase()}.`
                  : 'Try clearing your search or switching category filters.'
              }
              actionLabel={
                periodTxs.length === 0 ? 'Add Transaction' : 'Clear Filters'
              }
              onAction={
                periodTxs.length === 0
                  ? openAddTransactionModal
                  : () => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }
              }
            />
          )}
        </section>
      </div>

      <ConfirmationDialog
        isOpen={Boolean(txToDelete)}
        onClose={() => setTxToDelete(null)}
        onConfirm={() => {
          if (txToDelete) deleteTransaction(txToDelete.id);
        }}
        title="Delete Transaction"
        message={
          txToDelete
            ? `Are you sure you want to delete "${txToDelete.title}"? Your totals and charts will update immediately.`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
