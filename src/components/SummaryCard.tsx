import { ArrowDownRight, ArrowUpRight, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';
import { CurrencyCode } from '../types/finance';
import { formatCurrency } from '../utils/formatters';

interface SummaryCardProps {
  title: string;
  amount: number;
  currency: CurrencyCode;
  percentageChange: number | null;
  comparisonLabel: string;
  icon: React.ReactNode;
  variant: 'balance' | 'income' | 'expense';
  to?: string;
  actionHint?: string;
}

export function SummaryCard({
  title,
  amount,
  currency,
  percentageChange,
  comparisonLabel,
  icon,
  variant,
  to,
  actionHint,
}: SummaryCardProps) {
  const isPositiveChange = (percentageChange ?? 0) >= 0;

  // For expenses, an increase is red/warning, a decrease is emerald/favorable
  const trendColorClass =
    variant === 'expense'
      ? isPositiveChange
        ? 'text-red-500 dark:text-red-400'
        : 'text-emerald-600 dark:text-emerald-400'
      : isPositiveChange
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-red-500 dark:text-red-400';

  const iconWrapperClass =
    variant === 'income'
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
      : variant === 'expense'
      ? 'bg-red-500/15 text-red-600 dark:text-red-400'
      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';

  const formattedAmount = formatCurrency(amount, currency);
  const mobileAmountSizeClass =
    formattedAmount.length >= 12
      ? 'text-base sm:text-2xl lg:text-[28px]'
      : formattedAmount.length >= 9
      ? 'text-lg sm:text-2xl lg:text-[28px]'
      : 'text-xl sm:text-[28px]';

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs sm:text-sm font-medium text-neutral-500 dark:text-neutral-400 truncate">
          {title}
        </p>
        <div
          className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform ${
            to ? 'group-hover:scale-105' : ''
          } ${iconWrapperClass}`}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>

      <p
        className={`mt-1.5 sm:mt-2 ${mobileAmountSizeClass} font-bold tracking-tight leading-tight text-neutral-900 dark:text-[#F8FAFC] tabular-nums break-words`}
      >
        {formattedAmount}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 min-w-0">
          {percentageChange !== null ? (
            <>
              <span
                className={`inline-flex items-center gap-0.5 font-semibold tabular-nums shrink-0 ${trendColorClass}`}
              >
                {isPositiveChange ? (
                  variant === 'balance' ? <TrendingUp size={14} /> : <ArrowUpRight size={14} />
                ) : (
                  variant === 'balance' ? <TrendingDown size={14} /> : <ArrowDownRight size={14} />
                )}
                {isPositiveChange ? '+' : ''}
                {percentageChange.toFixed(1)}%
              </span>
              <span className="text-neutral-500 dark:text-neutral-400 truncate">
                {comparisonLabel}
              </span>
            </>
          ) : (
            <span className="text-neutral-500 dark:text-neutral-400 truncate">
              {comparisonLabel}
            </span>
          )}
        </div>

        {to && (
          <span
            className={`inline-flex items-center gap-0.5 font-semibold shrink-0 whitespace-nowrap ${
              variant === 'expense'
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-600 dark:text-[#22C55E]'
            }`}
          >
            <span className="hidden sm:inline">{actionHint || 'History'}</span>
            <ChevronRight
              size={14}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </span>
        )}
      </div>
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        aria-label={`${title}: ${formatCurrency(amount, currency)}. Open detailed history`}
        className="group block rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] hover:border-emerald-500/50 dark:hover:border-emerald-500/40 p-4 sm:p-5 transition-all hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
      >
        {content}
      </Link>
    );
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-4 sm:p-5 transition-colors">
      {content}
    </div>
  );
}
