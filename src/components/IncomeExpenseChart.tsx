import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { MonthlyComparisonPoint } from '../hooks/useDashboardMetrics';
import { CurrencyCode } from '../types/finance';
import { formatCurrency } from '../utils/formatters';

interface IncomeExpenseChartProps {
  data: MonthlyComparisonPoint[];
  currency: CurrencyCode;
}

export function IncomeExpenseChart({ data, currency }: IncomeExpenseChartProps) {
  const [chartType, setChartType] = useState<'comparison' | 'trend'>('comparison');
  const { theme } = useTheme();

  const axisColor = theme === 'dark' ? '#9CA3AF' : '#6B7280';
  const gridColor = theme === 'dark' ? '#232A26' : '#E5E7EB';

  const formatYAxis = (value: number) => {
    if (value === 0) return '0';
    if (currency === 'INR') {
      if (value >= 100000) return `${(value / 100000).toFixed(1)}L`;
      if (value >= 1000) return `${Math.round(value / 1000)}k`;
      return String(value);
    }
    if (value >= 1000) return `${Math.round(value / 1000)}k`;
    return String(value);
  };

  const hasAnyData = data.some((d) => d.income > 0 || d.expense > 0);

  return (
    <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC]">
            Cash Flow Analytics
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Last 6 months overview
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-neutral-100 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26]"
          role="tablist"
          aria-label="Chart view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={chartType === 'comparison'}
            onClick={() => setChartType('comparison')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartType === 'comparison'
                ? 'bg-white dark:bg-[#232A26] text-neutral-900 dark:text-[#F8FAFC] shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Income vs Expense
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={chartType === 'trend'}
            onClick={() => setChartType('trend')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartType === 'trend'
                ? 'bg-white dark:bg-[#232A26] text-neutral-900 dark:text-[#F8FAFC] shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Spending Trend
          </button>
        </div>
      </div>

      {!hasAnyData ? (
        <div className="h-56 flex items-center justify-center text-center px-4">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Add your first income or expense transaction to visualize your 6-month cash flow.
          </p>
        </div>
      ) : (
      <div className="h-56 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'comparison' ? (
            <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: axisColor, fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: axisColor, fontSize: 11 }}
                tickFormatter={formatYAxis}
              />
              <Tooltip
                cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload.length) return null;
                  const point = payload[0].payload as MonthlyComparisonPoint;
                  return (
                    <div className="rounded-xl bg-white dark:bg-[#1B211E] border border-neutral-200 dark:border-[#2A332E] px-3 py-2.5 shadow-lg text-xs space-y-1">
                      <p className="font-semibold text-neutral-900 dark:text-[#F8FAFC]">{label}</p>
                      <p className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                        Income: {formatCurrency(point.income, currency)}
                      </p>
                      <p className="text-red-500 dark:text-red-400 tabular-nums">
                        Expense: {formatCurrency(point.expense, currency)}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="income" name="Income" fill="#22C55E" radius={[6, 6, 0, 0]} maxBarSize={24} animationDuration={250} />
              <Bar dataKey="expense" name="Expense" fill="#EF4444" radius={[6, 6, 0, 0]} maxBarSize={24} animationDuration={250} />
            </BarChart>
          ) : (
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="expenseTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22C55E" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: axisColor, fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: axisColor, fontSize: 11 }}
                tickFormatter={formatYAxis}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload.length) return null;
                  const point = payload[0].payload as MonthlyComparisonPoint;
                  return (
                    <div className="rounded-xl bg-white dark:bg-[#1B211E] border border-neutral-200 dark:border-[#2A332E] px-3 py-2.5 shadow-lg text-xs space-y-1">
                      <p className="font-semibold text-neutral-900 dark:text-[#F8FAFC]">{label}</p>
                      <p className="text-red-500 dark:text-red-400 tabular-nums">
                        Spending: {formatCurrency(point.expense, currency)}
                      </p>
                      <p className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                        Net Savings: {formatCurrency(point.net, currency)}
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="expense"
                stroke="#22C55E"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#expenseTrendGrad)"
                activeDot={{ r: 5, fill: '#22C55E' }}
                animationDuration={250}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
      )}

      {/* Legend */}
      {hasAnyData && (
      <div className="mt-3 flex items-center justify-end gap-5 text-xs text-neutral-500 dark:text-neutral-400">
        {chartType === 'comparison' ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]" aria-hidden="true" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]" aria-hidden="true" />
              Expense
            </span>
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" aria-hidden="true" />
            Monthly Spending Trajectory
          </span>
        )}
      </div>
      )}
    </div>
  );
}
