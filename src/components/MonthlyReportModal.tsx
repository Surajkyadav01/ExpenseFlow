import { Calendar, Download, FileText, Printer, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { getCurrentMonthKey } from '../services/financeService';
import { CURRENCIES } from '../utils/categories';
import { formatCurrency } from '../utils/formatters';
import {
  buildPrintableReportHtml,
  compileMonthlyReport,
  formatMonthLabel,
  getAvailableReportMonths,
} from '../utils/monthlyReport';

function formatStatementDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function MonthlyReportModal() {
  const { user } = useAuth();
  const {
    isReportModalOpen,
    closeReportModal,
    transactions,
    budgets,
    profile,
    showToast,
  } = useFinance();

  const availableMonths = useMemo(
    () => getAvailableReportMonths(transactions),
    [transactions]
  );

  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());

  useEffect(() => {
    if (isReportModalOpen) {
      setSelectedMonth(availableMonths[0] || getCurrentMonthKey());
    }
  }, [isReportModalOpen, availableMonths]);

  useEffect(() => {
    if (!isReportModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeReportModal();
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.setAttribute('data-report-open', 'true');
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.removeAttribute('data-report-open');
      document.body.style.overflow = '';
    };
  }, [isReportModalOpen, closeReportModal]);

  const effectiveProfile = useMemo(() => {
    const fallbackName =
      profile.name ||
      (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
      user?.email?.split('@')[0] ||
      'Account Holder';
    return {
      ...profile,
      name: fallbackName,
      email: profile.email || user?.email || '',
    };
  }, [profile, user]);

  const report = useMemo(
    () => compileMonthlyReport(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  if (!isReportModalOpen) return null;

  const currencyCfg = CURRENCIES[effectiveProfile.currency] || CURRENCIES.INR;
  const generatedDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHtml = () => {
    const html = buildPrintableReportHtml(report, effectiveProfile);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `expenseflow-report-${report.monthKey}.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${report.monthLabel} report`, 'success');
  };

  return (
    <div
      className="report-modal-overlay fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="monthly-report-modal-title"
    >
      {/* Backdrop */}
      <div
        className="no-print-on-report fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity"
        onClick={closeReportModal}
        aria-hidden="true"
      />

      {/* Modal Shell */}
      <div className="report-modal-container relative z-10 w-full sm:max-w-4xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh] flex flex-col rounded-2xl bg-neutral-100 dark:bg-[#0D100F] border border-neutral-200 dark:border-[#232A26] shadow-2xl overflow-hidden">
        {/* Top Action Toolbar (Hidden when printing) */}
        <div className="no-print-on-report shrink-0 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-6 py-3 sm:py-3.5 bg-white dark:bg-[#141816] border-b border-neutral-200 dark:border-[#232A26]">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-[#22C55E] flex items-center justify-center shrink-0">
                <FileText size={17} />
              </div>
              <div className="min-w-0">
                <h2
                  id="monthly-report-modal-title"
                  className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-[#F8FAFC] truncate"
                >
                  Monthly Financial Report
                </h2>
                <p className="hidden sm:block text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  Print, save as PDF, or download a standalone statement
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeReportModal}
              aria-label="Close monthly report"
              className="lg:hidden min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-[#1B211E] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <X size={18} />
            </button>
          </div>

          <div className="w-full lg:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 min-w-0">
            <div className="relative flex items-center col-span-2 sm:w-auto">
              <Calendar
                size={14}
                className="absolute left-3 text-emerald-600 dark:text-[#22C55E] pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="report-month-select" className="sr-only">
                Select report month
              </label>
              <select
                id="report-month-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full sm:w-auto h-10 pl-8 pr-3 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-xs sm:text-sm font-medium text-neutral-800 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer"
              >
                {availableMonths.map((monthKey) => (
                  <option key={monthKey} value={monthKey}>
                    {formatMonthLabel(monthKey)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="w-full sm:w-auto min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-[#232A26] bg-white dark:bg-[#1B211E] hover:bg-neutral-50 dark:hover:bg-[#232A26] text-xs sm:text-sm font-medium text-neutral-800 dark:text-[#F8FAFC] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Printer size={15} className="shrink-0" />
              <span>Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="w-full sm:w-auto min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Download size={15} className="shrink-0" />
              <span>Download</span>
            </button>

            <button
              type="button"
              onClick={closeReportModal}
              aria-label="Close monthly report"
              className="hidden lg:inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-[#1B211E] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Sheet Preview */}
        <div className="report-modal-scroll min-h-0 flex-1 overflow-y-auto p-3 sm:p-6">
          <article
            id="printable-monthly-report"
            className="mx-auto max-w-3xl bg-white text-neutral-900 border border-neutral-200 rounded-xl p-4 sm:p-9 shadow-sm space-y-6 sm:space-y-7"
          >
            {/* Statement Header */}
            <header className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b-2 border-neutral-900">
              <div>
                <p className="font-display text-xl font-bold tracking-tight text-neutral-900">
                  Expense<span className="text-emerald-600">Flow</span>
                </p>
                <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                  Monthly Financial Statement
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-display text-base sm:text-lg font-bold text-neutral-900">
                  {report.monthLabel}
                </p>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Generated {generatedDate}
                </p>
              </div>
            </header>

            {/* Account Metadata Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-neutral-200 text-xs text-neutral-600">
              <div>
                <span className="text-neutral-500">Account Holder: </span>
                <span className="font-semibold text-neutral-900">
                  {effectiveProfile.name}
                </span>
                {effectiveProfile.email && (
                  <span className="text-neutral-500"> · {effectiveProfile.email}</span>
                )}
              </div>
              <div className="tabular-nums">
                <span className="text-neutral-500">Currency: </span>
                <span className="font-semibold text-neutral-900">
                  {currencyCfg.code} ({currencyCfg.symbol})
                </span>
                <span className="text-neutral-400"> · </span>
                <span className="text-neutral-500">Transactions: </span>
                <span className="font-semibold text-neutral-900">
                  {report.transactionCount}
                </span>
              </div>
            </div>

            {/* 4 KPI Summary Strip */}
            <section
              aria-label="Monthly summary totals"
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 break-inside-avoid"
            >
              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3.5">
                <p className="text-xs font-medium text-neutral-500">Total Income</p>
                <p className="mt-1 text-base sm:text-lg font-bold text-emerald-700 tabular-nums">
                  +{formatCurrency(report.totalIncome, effectiveProfile.currency)}
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-500 tabular-nums">
                  {report.incomeCount} {report.incomeCount === 1 ? 'entry' : 'entries'}
                </p>
              </div>

              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3.5">
                <p className="text-xs font-medium text-neutral-500">Total Expenses</p>
                <p className="mt-1 text-base sm:text-lg font-bold text-red-600 tabular-nums">
                  -{formatCurrency(report.totalExpense, effectiveProfile.currency)}
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-500 tabular-nums">
                  {report.expenseCount} {report.expenseCount === 1 ? 'entry' : 'entries'}
                </p>
              </div>

              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3.5">
                <p className="text-xs font-medium text-neutral-500">Net Balance</p>
                <p
                  className={`mt-1 text-base sm:text-lg font-bold tabular-nums ${
                    report.netBalance < 0 ? 'text-red-600' : 'text-neutral-900'
                  }`}
                >
                  {report.netBalance > 0 ? '+' : ''}
                  {formatCurrency(report.netBalance, effectiveProfile.currency)}
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  {report.netBalance >= 0 ? 'Net surplus' : 'Net deficit'}
                </p>
              </div>

              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3.5">
                <p className="text-xs font-medium text-neutral-500">Savings Rate</p>
                <p className="mt-1 text-base sm:text-lg font-bold text-neutral-900 tabular-nums">
                  {report.savingsRate === null ? '—' : `${report.savingsRate}%`}
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  {report.savingsRate === null ? 'No income logged' : 'Of monthly income'}
                </p>
              </div>
            </section>

            {/* Income Breakdown */}
            <section className="break-inside-avoid">
              <h3 className="text-sm font-bold text-neutral-900 pb-2 mb-2 border-b border-neutral-200">
                Income Breakdown by Source
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-neutral-300 text-[11px] font-semibold text-neutral-500">
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 px-3 text-right">Entries</th>
                      <th className="py-2 px-3 text-right">Share</th>
                      <th className="py-2 pl-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {report.incomeBreakdown.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-5 text-center text-xs text-neutral-500"
                        >
                          No income recorded in {report.monthLabel}.
                        </td>
                      </tr>
                    ) : (
                      report.incomeBreakdown.map((row) => (
                        <tr key={row.category}>
                          <td className="py-2.5 pr-3 font-medium text-neutral-900">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: row.color }}
                                aria-hidden="true"
                              />
                              <span>{row.category}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right text-neutral-600 tabular-nums">
                            {row.count}
                          </td>
                          <td className="py-2.5 px-3 text-right text-neutral-600 tabular-nums">
                            {row.percentage}%
                          </td>
                          <td className="py-2.5 pl-3 text-right font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                            +{formatCurrency(row.amount, effectiveProfile.currency)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Expense Breakdown */}
            <section className="break-inside-avoid">
              <h3 className="text-sm font-bold text-neutral-900 pb-2 mb-2 border-b border-neutral-200">
                Expense Breakdown by Category
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-neutral-300 text-[11px] font-semibold text-neutral-500">
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 px-3 text-right">Entries</th>
                      <th className="py-2 px-3 text-right">Share</th>
                      <th className="py-2 px-3 text-right">Budget</th>
                      <th className="py-2 pl-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {report.expenseBreakdown.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-5 text-center text-xs text-neutral-500"
                        >
                          No expenses recorded in {report.monthLabel}.
                        </td>
                      </tr>
                    ) : (
                      report.expenseBreakdown.map((row) => (
                        <tr key={row.category}>
                          <td className="py-2.5 pr-3 font-medium text-neutral-900">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: row.color }}
                                aria-hidden="true"
                              />
                              <span>{row.category}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right text-neutral-600 tabular-nums">
                            {row.count}
                          </td>
                          <td className="py-2.5 px-3 text-right text-neutral-600 tabular-nums">
                            {row.percentage}%
                          </td>
                          <td className="py-2.5 px-3 text-right text-neutral-600 tabular-nums whitespace-nowrap">
                            {row.budgetLimit !== undefined
                              ? `${formatCurrency(row.budgetLimit, effectiveProfile.currency)} (${row.budgetUsedPct ?? 0}%)`
                              : '—'}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-semibold text-red-600 tabular-nums whitespace-nowrap">
                            -{formatCurrency(row.amount, effectiveProfile.currency)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Itemized Transactions Ledger */}
            <section>
              <h3 className="text-sm font-bold text-neutral-900 pb-2 mb-2 border-b border-neutral-200">
                Itemized Transactions ({report.transactionCount})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-neutral-300 text-[11px] font-semibold text-neutral-500">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 px-3">Description</th>
                      <th className="py-2 px-3">Category</th>
                      <th className="py-2 px-3">Method</th>
                      <th className="py-2 pl-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {report.transactions.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-6 text-center text-xs text-neutral-500"
                        >
                          No transactions recorded in {report.monthLabel}.
                        </td>
                      </tr>
                    ) : (
                      report.transactions.map((tx) => {
                        const isIncome = tx.type === 'income';
                        return (
                          <tr key={tx.id}>
                            <td className="py-2.5 pr-3 text-neutral-500 whitespace-nowrap tabular-nums">
                              {formatStatementDate(tx.date)}
                            </td>
                            <td className="py-2.5 px-3">
                              <p className="font-medium text-neutral-900">{tx.title}</p>
                              {tx.notes && (
                                <p className="text-[11px] text-neutral-500 mt-0.5">
                                  {tx.notes}
                                </p>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-neutral-700 whitespace-nowrap">
                              {tx.category}
                            </td>
                            <td className="py-2.5 px-3 text-neutral-500 whitespace-nowrap">
                              {tx.paymentMethod}
                            </td>
                            <td
                              className={`py-2.5 pl-3 text-right font-semibold tabular-nums whitespace-nowrap ${
                                isIncome ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {isIncome ? '+' : '-'}
                              {formatCurrency(tx.amount, effectiveProfile.currency)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Footer */}
            <footer className="pt-4 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
              <span>ExpenseFlow · Personal Financial Summary</span>
              <span>Statement period: {report.monthLabel}</span>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
