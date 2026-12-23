import { Pause, Play, Plus, Receipt, Repeat, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { EmptyState } from '../components/EmptyState';
import { FilterPanel } from '../components/FilterPanel';
import { SearchBar } from '../components/SearchBar';
import { TransactionList } from '../components/TransactionList';
import { useFinance } from '../context/FinanceContext';
import { DateRangePreset, SortOrder, Transaction } from '../types/finance';
import { formatCurrency, isSameDay } from '../utils/formatters';

type TypeFilter = 'all' | 'income' | 'expense';

export function TransactionsPage() {
  const {
    transactions,
    recurringRules,
    profile,
    openAddTransactionModal,
    openEditTransactionModal,
    deleteTransaction,
    toggleRecurringRule,
    deleteRecurringRule,
  } = useFinance();

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showRecurring, setShowRecurring] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangePreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null);

  const activeFilterCount =
    (categoryFilter !== 'all' ? 1 : 0) +
    (paymentFilter !== 'all' ? 1 : 0) +
    (dateRange !== 'all' ? 1 : 0) +
    (sortOrder !== 'newest' ? 1 : 0);

  const resetFilters = () => {
    setTypeFilter('all');
    setSearchQuery('');
    setCategoryFilter('all');
    setPaymentFilter('all');
    setDateRange('all');
    setCustomStart('');
    setCustomEnd('');
    setSortOrder('newest');
  };

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const query = searchQuery.trim().toLowerCase();

    const filtered = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (paymentFilter !== 'all' && tx.paymentMethod !== paymentFilter) return false;

      if (query) {
        const hay = `${tx.title} ${tx.category} ${tx.paymentMethod} ${
          tx.notes || ''
        }`.toLowerCase();
        if (!hay.includes(query)) return false;
      }

      const txDate = new Date(tx.date);
      const txTime = txDate.getTime();
      if (dateRange !== 'all' && Number.isNaN(txTime)) return false;
      if (dateRange === 'today' && !isSameDay(txDate, now)) return false;
      if (dateRange === '7d' && txDate < sevenDaysAgo) return false;
      if (dateRange === 'month' && txDate < monthStart) return false;
      if (dateRange === 'custom') {
        if (customStart) {
          const start = new Date(`${customStart}T00:00:00`);
          if (!Number.isNaN(start.getTime()) && txDate < start) return false;
        }
        if (customEnd) {
          const end = new Date(`${customEnd}T23:59:59.999`);
          if (!Number.isNaN(end.getTime()) && txDate > end) return false;
        }
      }

      return true;
    });

    return filtered.sort((a, b) => {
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
      if (sortOrder === 'highest') {
        return b.amount - a.amount;
      }
      return a.amount - b.amount;
    });
  }, [
    transactions,
    typeFilter,
    searchQuery,
    categoryFilter,
    paymentFilter,
    dateRange,
    customStart,
    customEnd,
    sortOrder,
  ]);

  const useGroupedView = sortOrder === 'newest' || sortOrder === 'oldest';

  return (
    <div className="space-y-5">
      {/* Search + Recurring + Filter Toggle */}
      <div className="flex items-center gap-2">
        <SearchBar value={searchQuery} onChange={setSearchQuery} />

        <button
          type="button"
          onClick={() => setShowRecurring((prev) => !prev)}
          aria-expanded={showRecurring}
          className={`min-h-[44px] px-3 sm:px-3.5 rounded-xl border text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
            showRecurring
              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-[#22C55E]'
              : 'bg-white dark:bg-[#141816] border-neutral-200 dark:border-[#232A26] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-[#1B211E]'
          }`}
        >
          <Repeat size={15} />
          <span className="hidden sm:inline">Recurring</span>
          {recurringRules.length > 0 && (
            <span className="tabular-nums text-xs font-bold">
              ({recurringRules.filter((r) => r.active).length})
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowFilters((prev) => !prev)}
          aria-expanded={showFilters}
          className={`min-h-[44px] px-3 sm:px-3.5 rounded-xl border text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
            showFilters || activeFilterCount > 0
              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-[#22C55E]'
              : 'bg-white dark:bg-[#141816] border-neutral-200 dark:border-[#232A26] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-[#1B211E]'
          }`}
        >
          <SlidersHorizontal size={16} />
          <span className="hidden sm:inline">Filters</span>
          {activeFilterCount > 0 && (
            <span className="tabular-nums text-xs font-bold">
              ({activeFilterCount})
            </span>
          )}
        </button>
      </div>

      {/* Segmented Type Filter (All | Income | Expense) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="grid grid-cols-3 w-full sm:w-auto sm:min-w-[300px] p-1 rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26]"
          role="tablist"
          aria-label="Filter by transaction type"
        >
          {(['all', 'income', 'expense'] as TypeFilter[]).map((tab) => {
            const active = typeFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTypeFilter(tab)}
                className={`min-h-[38px] px-4 rounded-xl text-xs sm:text-sm font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
          Showing {filteredTransactions.length} of {transactions.length} entries
        </p>
      </div>

      {/* Expandable Recurring Monthly Schedules */}
      {showRecurring && (
        <section className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-[#F8FAFC]">
                Monthly Recurring Schedules
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Automatically logged each month on their scheduled day
              </p>
            </div>
            <button
              type="button"
              onClick={openAddTransactionModal}
              className="text-xs font-semibold text-emerald-600 dark:text-[#22C55E] hover:underline cursor-pointer whitespace-nowrap"
            >
              + Add New
            </button>
          </div>

          {recurringRules.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 py-3">
              No recurring schedules yet. Turn on &ldquo;Repeat every month&rdquo; when adding salary, rent, or subscriptions.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-[#232A26]">
              {recurringRules.map((rule) => (
                <div
                  key={rule.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        rule.active
                          ? 'text-neutral-900 dark:text-[#F8FAFC]'
                          : 'text-neutral-400 line-through'
                      }`}
                    >
                      {rule.title}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums truncate">
                      {rule.category} · Day {rule.dayOfMonth} every month ·{' '}
                      {rule.active ? 'Active' : 'Paused'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-xs sm:text-sm font-semibold tabular-nums mr-1 ${
                        rule.type === 'income'
                          ? 'text-emerald-600 dark:text-[#22C55E]'
                          : 'text-red-600 dark:text-[#EF4444]'
                      }`}
                    >
                      {rule.type === 'income' ? '+' : '-'}
                      {formatCurrency(rule.amount, profile.currency)}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleRecurringRule(rule.id)}
                      aria-label={rule.active ? `Pause ${rule.title}` : `Resume ${rule.title}`}
                      title={rule.active ? 'Pause' : 'Resume'}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1B211E] cursor-pointer"
                    >
                      {rule.active ? <Pause size={14} /> : <Play size={14} />}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteRecurringRule(rule.id)}
                      aria-label={`Delete recurring ${rule.title}`}
                      title="Delete schedule"
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-neutral-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Expandable Filter Panel */}
      {showFilters && (
        <div className="space-y-2">
          <FilterPanel
            category={categoryFilter}
            onCategoryChange={setCategoryFilter}
            paymentMethod={paymentFilter}
            onPaymentMethodChange={setPaymentFilter}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            customStart={customStart}
            onCustomStartChange={setCustomStart}
            customEnd={customEnd}
            onCustomEndChange={setCustomEnd}
            sortOrder={sortOrder}
            onSortOrderChange={setSortOrder}
            onResetFilters={resetFilters}
          />
          {dateRange === 'custom' &&
            customStart &&
            customEnd &&
            customStart > customEnd && (
              <p
                role="alert"
                className="text-xs font-medium text-amber-600 dark:text-amber-400 px-1"
              >
                Start date is after the end date. Adjust the custom range to see matching entries.
              </p>
            )}
        </div>
      )}

      {/* List or Empty State */}
      {filteredTransactions.length > 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-4 sm:p-5">
          <TransactionList
            transactions={filteredTransactions}
            currency={profile.currency}
            grouped={useGroupedView}
            showActions
            onEdit={openEditTransactionModal}
            onDelete={(tx) => setTxToDelete(tx)}
          />
        </div>
      ) : (
        <EmptyState
          icon={<Receipt size={22} />}
          title={
            transactions.length === 0
              ? 'No transactions yet'
              : 'No matching transactions'
          }
          description={
            transactions.length === 0
              ? 'Start tracking your finances by recording your first income or expense.'
              : 'Try adjusting your search query or clearing your active filters.'
          }
          actionLabel={
            transactions.length === 0 ? 'Add Transaction' : 'Reset Filters'
          }
          onAction={
            transactions.length === 0 ? openAddTransactionModal : resetFilters
          }
        />
      )}

      {/* Mobile Primary Add CTA matching reference */}
      <div className="sm:hidden pt-1">
        <button
          type="button"
          onClick={openAddTransactionModal}
          className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-colors cursor-pointer"
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(txToDelete)}
        onClose={() => setTxToDelete(null)}
        onConfirm={() => {
          if (txToDelete) deleteTransaction(txToDelete.id);
        }}
        title="Delete Transaction"
        message={
          txToDelete
            ? `Are you sure you want to delete "${txToDelete.title}"? This action will update your balance and charts immediately.`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
