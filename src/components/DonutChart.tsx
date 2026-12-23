import { useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CategorySlice } from '../hooks/useDashboardMetrics';
import { CurrencyCode } from '../types/finance';
import { formatCurrency } from '../utils/formatters';

type OverviewMode = 'expense' | 'income' | 'balance';

interface DonutChartProps {
  expenseData: CategorySlice[];
  incomeData: CategorySlice[];
  totalExpense: number;
  totalIncome: number;
  totalBalance: number;
  currency: CurrencyCode;
  periodLabel: string;
}

export function DonutChart({
  expenseData,
  incomeData,
  totalExpense,
  totalIncome,
  totalBalance,
  currency,
  periodLabel,
}: DonutChartProps) {
  const [mode, setMode] = useState<OverviewMode>('balance');

  const balanceSlices = useMemo<CategorySlice[]>(() => {
    if (totalIncome === 0 && totalExpense === 0) return [];
    const totalFlow = totalIncome + totalExpense;

    if (totalBalance >= 0 && totalIncome > 0) {
      const slices: CategorySlice[] = [];
      if (totalBalance > 0) {
        slices.push({
          category: 'Remaining Balance',
          amount: totalBalance,
          percentage: (totalBalance / totalIncome) * 100,
          color: '#22C55E',
        });
      }
      if (totalExpense > 0) {
        slices.push({
          category: 'Total Expense',
          amount: totalExpense,
          percentage: (totalExpense / totalIncome) * 100,
          color: '#EF4444',
        });
      }
      return slices;
    }

    const slices: CategorySlice[] = [];
    if (totalIncome > 0) {
      slices.push({
        category: 'Total Income',
        amount: totalIncome,
        percentage: totalFlow > 0 ? (totalIncome / totalFlow) * 100 : 0,
        color: '#22C55E',
      });
    }
    if (totalExpense > 0) {
      slices.push({
        category: 'Total Expense',
        amount: totalExpense,
        percentage: totalFlow > 0 ? (totalExpense / totalFlow) * 100 : 0,
        color: '#EF4444',
      });
    }
    return slices;
  }, [totalIncome, totalExpense, totalBalance]);

  const activeData =
    mode === 'expense'
      ? expenseData
      : mode === 'income'
      ? incomeData
      : balanceSlices;

  const centerAmount =
    mode === 'expense'
      ? totalExpense
      : mode === 'income'
      ? totalIncome
      : totalBalance;

  const centerLabel =
    mode === 'expense'
      ? 'Total Expense'
      : mode === 'income'
      ? 'Total Income'
      : 'Net Balance';

  const cardTitle =
    mode === 'expense'
      ? 'Expense Overview'
      : mode === 'income'
      ? 'Income Overview'
      : 'Balance Overview';

  const emptyMessage =
    mode === 'expense'
      ? 'No expense entries recorded for this period.'
      : mode === 'income'
      ? 'No income entries recorded for this period.'
      : 'No transactions recorded for this period.';

  return (
    <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5">
      {/* Header + Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC]">
            {cardTitle}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {periodLabel}
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-neutral-100 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26]"
          role="tablist"
          aria-label="Overview chart mode"
        >
          {(['balance', 'income', 'expense'] as OverviewMode[]).map((tab) => {
            const active = mode === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(tab)}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#232A26] text-neutral-900 dark:text-[#F8FAFC] shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {activeData.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-center px-4">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {emptyMessage}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          {/* Donut Visual */}
          <div className="sm:col-span-5 relative h-52 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeData}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={activeData.length > 1 ? 2 : 0}
                  stroke="none"
                  animationDuration={250}
                >
                  {activeData.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload as CategorySlice;
                    return (
                      <div className="rounded-xl bg-white dark:bg-[#1B211E] border border-neutral-200 dark:border-[#2A332E] px-3 py-2 shadow-lg text-xs">
                        <p className="font-semibold text-neutral-900 dark:text-[#F8FAFC]">
                          {item.category}
                        </p>
                        <p className="text-neutral-600 dark:text-neutral-300 tabular-nums mt-0.5">
                          {formatCurrency(item.amount, currency)} ({item.percentage.toFixed(1)}%)
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Total */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
              <span
                className={`text-sm sm:text-base font-bold tabular-nums leading-tight ${
                  mode === 'balance' && centerAmount < 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-neutral-900 dark:text-[#F8FAFC]'
                }`}
              >
                {formatCurrency(centerAmount, currency, {
                  compact: Math.abs(centerAmount) >= 1000000,
                })}
              </span>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                {centerLabel}
              </span>
            </div>
          </div>

          {/* Breakdown Legend */}
          <div className="sm:col-span-7 space-y-2.5 min-w-0">
            {mode === 'balance' ? (
              <>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#22C55E]"
                      aria-hidden="true"
                    />
                    <span className="text-neutral-700 dark:text-neutral-200 truncate">
                      Total Income
                    </span>
                  </div>
                  <span className="font-semibold text-emerald-600 dark:text-[#22C55E] tabular-nums shrink-0">
                    +{formatCurrency(totalIncome, currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#EF4444]"
                      aria-hidden="true"
                    />
                    <span className="text-neutral-700 dark:text-neutral-200 truncate">
                      Total Expense
                    </span>
                  </div>
                  <span className="font-semibold text-red-600 dark:text-[#EF4444] tabular-nums shrink-0">
                    -{formatCurrency(totalExpense, currency)}
                  </span>
                </div>

                <div className="pt-2 border-t border-neutral-100 dark:border-[#232A26] flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        totalBalance >= 0 ? 'bg-blue-500' : 'bg-red-500'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-neutral-900 dark:text-[#F8FAFC] truncate">
                      Net Balance
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    {totalIncome > 0 && (
                      <span
                        className={`text-xs ${
                          totalBalance < 0
                            ? 'text-red-500/90 dark:text-red-400/90'
                            : 'text-neutral-400 dark:text-neutral-500'
                        }`}
                      >
                        {totalBalance >= 0
                          ? `${Math.round((totalBalance / totalIncome) * 100)}% saved`
                          : `${Math.round((Math.abs(totalBalance) / totalIncome) * 100)}% over income`}
                      </span>
                    )}
                    <span
                      className={`font-bold ${
                        totalBalance >= 0
                          ? 'text-neutral-900 dark:text-[#F8FAFC]'
                          : 'text-red-600 dark:text-[#EF4444]'
                      }`}
                    >
                      {formatCurrency(totalBalance, currency)}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              activeData.slice(0, 6).map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="text-neutral-700 dark:text-neutral-200 truncate">
                      {item.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="text-xs text-neutral-400 dark:text-neutral-500">
                      {item.percentage.toFixed(0)}%
                    </span>
                    <span className="font-semibold text-neutral-900 dark:text-[#F8FAFC]">
                      {formatCurrency(item.amount, currency)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
