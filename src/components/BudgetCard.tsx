import { AlertTriangle, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { Budget, CurrencyCode } from '../types/finance';
import { formatCurrency } from '../utils/formatters';
import { CategoryIcon } from './CategoryIcon';

interface BudgetCardProps {
  budget: Budget;
  spent: number;
  currency: CurrencyCode;
  onEdit: (budget: Budget) => void;
  onDelete: (budget: Budget) => void;
}

export function BudgetCard({
  budget,
  spent,
  currency,
  onEdit,
  onDelete,
}: BudgetCardProps) {
  const percentage = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;
  const clampedWidth = Math.min(100, Math.max(0, percentage));
  const remaining = budget.limit - spent;
  const isOver = remaining < 0;
  const isWarning = !isOver && percentage >= 75;

  const progressColor = isOver
    ? 'bg-red-500'
    : isWarning
    ? 'bg-amber-500'
    : 'bg-emerald-500';

  const statusTextColor = isOver
    ? 'text-red-600 dark:text-red-400'
    : isWarning
    ? 'text-amber-600 dark:text-amber-400'
    : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <CategoryIcon category={budget.category} />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-[#F8FAFC] truncate">
              {budget.category}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5">
              Limit {formatCurrency(budget.limit, currency)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(budget)}
            aria-label={`Edit ${budget.category} budget`}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1B211E] transition-colors cursor-pointer"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(budget)}
            aria-label={`Delete ${budget.category} budget`}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-2 text-xs mb-2">
          <span className="text-neutral-500 dark:text-neutral-400 tabular-nums">
            Spent{' '}
            <strong className="text-neutral-900 dark:text-[#F8FAFC] font-semibold">
              {formatCurrency(spent, currency)}
            </strong>
          </span>
          <span className={`font-semibold tabular-nums ${statusTextColor}`}>
            {percentage.toFixed(0)}%
          </span>
        </div>

        <div
          className="h-2.5 w-full rounded-full bg-neutral-100 dark:bg-[#1B211E] overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(percentage)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${budget.category} budget usage`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
            style={{ width: `${clampedWidth}%` }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          <span className={`inline-flex items-center gap-1 font-medium ${statusTextColor}`}>
            {isOver || isWarning ? (
              <AlertTriangle size={13} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={13} aria-hidden="true" />
            )}
            {isOver ? 'Budget Exceeded' : isWarning ? 'Approaching Limit' : 'On Track'}
          </span>
          <span className="text-neutral-600 dark:text-neutral-300 font-medium tabular-nums">
            {isOver
              ? `${formatCurrency(Math.abs(remaining), currency)} over`
              : `${formatCurrency(remaining, currency)} left`}
          </span>
        </div>
      </div>
    </div>
  );
}
