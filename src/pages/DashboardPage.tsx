import { ArrowDownLeft, ArrowUpRight, Calendar, FileText, Receipt, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { DonutChart } from '../components/DonutChart';
import { EmptyState } from '../components/EmptyState';
import { IncomeExpenseChart } from '../components/IncomeExpenseChart';
import { SummaryCard } from '../components/SummaryCard';
import { TransactionList } from '../components/TransactionList';
import { useFinance } from '../context/FinanceContext';
import { useDashboardMetrics } from '../hooks/useDashboardMetrics';
import { DashboardPeriod, Transaction } from '../types/finance';
import { getGreeting } from '../utils/formatters';

const PERIOD_LABELS: Record<DashboardPeriod, string> = {
  this_month: 'This Month',
  last_month: 'Last Month',
  last_3_months: 'Last 3 Months',
  all_time: 'All Time',
};

export function DashboardPage() {
  const {
    transactions,
    profile,
    openAddTransactionModal,
    openEditTransactionModal,
    deleteTransaction,
    openReportModal,
  } = useFinance();
  const [period, setPeriod] = useState<DashboardPeriod>('this_month');
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null);

  const metrics = useDashboardMetrics(transactions, period);
  const periodLabel = PERIOD_LABELS[period];

  return (
    <div className="space-y-6">
      {/* Context Bar: Mobile greeting + Period Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="lg:hidden text-sm font-semibold text-neutral-900 dark:text-[#F8FAFC]">
            {getGreeting()}, {profile.name ? profile.name.split(' ')[0] : 'there'}
          </p>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            Financial overview · {metrics.transactionCount}{' '}
            {metrics.transactionCount === 1 ? 'transaction' : 'transactions'} in{' '}
            {periodLabel.toLowerCase()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <Calendar size={15} className="text-neutral-400 shrink-0" aria-hidden="true" />
            <label htmlFor="dashboard-period" className="sr-only">
              Select reporting period
            </label>
            <select
              id="dashboard-period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as DashboardPeriod)}
              className="h-9 px-3 rounded-xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] text-xs sm:text-sm font-medium text-neutral-800 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer"
            >
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="last_3_months">Last 3 Months</option>
              <option value="all_time">All Time</option>
            </select>
          </div>

          <button
            type="button"
            onClick={openReportModal}
            className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] hover:bg-neutral-50 dark:hover:bg-[#1B211E] text-xs sm:text-sm font-medium text-neutral-800 dark:text-[#F8FAFC] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
          >
            <FileText size={15} className="text-emerald-600 dark:text-[#22C55E] shrink-0" />
            <span>Monthly Report</span>
          </button>
        </div>
      </div>

      {/* Financial Summary Cards: Mobile 1+2 layout, Desktop 3-column row */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
        <div className="col-span-2 lg:col-span-1">
          <SummaryCard
            title="Total Balance"
            amount={metrics.totalBalance}
            currency={profile.currency}
            percentageChange={metrics.balanceChange}
            comparisonLabel={metrics.comparisonLabel}
            icon={<Wallet size={20} />}
            variant="balance"
          />
        </div>

        <SummaryCard
          title="Total Income"
          amount={metrics.totalIncome}
          currency={profile.currency}
          percentageChange={metrics.incomeChange}
          comparisonLabel={metrics.comparisonLabel}
          icon={<ArrowDownLeft size={20} />}
          variant="income"
          to={`/income?period=${period}`}
          actionHint="View history"
        />

        <SummaryCard
          title="Total Expense"
          amount={metrics.totalExpense}
          currency={profile.currency}
          percentageChange={metrics.expenseChange}
          comparisonLabel={metrics.comparisonLabel}
          icon={<ArrowUpRight size={20} />}
          variant="expense"
          to={`/expense?period=${period}`}
          actionHint="View history"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <DonutChart
            expenseData={metrics.expenseBreakdown}
            incomeData={metrics.incomeBreakdown}
            totalExpense={metrics.totalExpense}
            totalIncome={metrics.totalIncome}
            totalBalance={metrics.totalBalance}
            currency={profile.currency}
            periodLabel={periodLabel}
          />
        </div>

        <div className="lg:col-span-7">
          <IncomeExpenseChart
            data={metrics.monthlySeries}
            currency={profile.currency}
          />
        </div>
      </div>

      {/* Recent Transactions */}
      <section className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC]">
              Recent Transactions
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Latest activity for {periodLabel.toLowerCase()}
            </p>
          </div>
          <Link
            to="/transactions"
            className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-[#22C55E] hover:underline whitespace-nowrap shrink-0"
          >
            View All
          </Link>
        </div>

        {metrics.recentTransactions.length > 0 ? (
          <TransactionList
            transactions={metrics.recentTransactions}
            currency={profile.currency}
            showActions
            onEdit={openEditTransactionModal}
            onDelete={(tx) => setTxToDelete(tx)}
          />
        ) : (
          <EmptyState
            icon={<Receipt size={22} />}
            title="No transactions in this period"
            description="Record an income or expense entry to see your recent financial activity here."
            actionLabel="Add Transaction"
            onAction={openAddTransactionModal}
          />
        )}
      </section>

      <ConfirmationDialog
        isOpen={Boolean(txToDelete)}
        onClose={() => setTxToDelete(null)}
        onConfirm={() => {
          if (txToDelete) deleteTransaction(txToDelete.id);
        }}
        title="Delete Transaction"
        message={
          txToDelete
            ? `Are you sure you want to delete "${txToDelete.title}"? This action will immediately update your balance and charts.`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
