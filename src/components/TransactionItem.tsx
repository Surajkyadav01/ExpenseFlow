import { Pencil, Trash2 } from 'lucide-react';
import { CurrencyCode, Transaction } from '../types/finance';
import { formatCurrency, formatRelativeDateTime, formatTime } from '../utils/formatters';
import { CategoryIcon } from './CategoryIcon';

interface TransactionItemProps {
  transaction: Transaction;
  currency: CurrencyCode;
  showDateInSubtitle?: boolean;
  showActions?: boolean;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
}

export function TransactionItem({
  transaction,
  currency,
  showDateInSubtitle = false,
  showActions = false,
  onEdit,
  onDelete,
}: TransactionItemProps) {
  const isIncome = transaction.type === 'income';
  const amountPrefix = isIncome ? '+' : '-';
  const amountColor = isIncome
    ? 'text-emerald-600 dark:text-[#22C55E]'
    : 'text-red-600 dark:text-[#EF4444]';

  const subtitle = showDateInSubtitle
    ? `${formatRelativeDateTime(transaction.date)} · ${transaction.category}`
    : `${formatTime(transaction.date)} · ${transaction.category} · ${transaction.paymentMethod}`;

  return (
    <div className="group flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-neutral-50/70 dark:bg-[#1B211E]/75 hover:bg-neutral-100 dark:hover:bg-[#1B211E] transition-colors">
      <div className="flex items-center gap-3.5 min-w-0">
        <CategoryIcon category={transaction.category} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-neutral-900 dark:text-[#F8FAFC] truncate">
            {transaction.title}
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="text-right">
          <p className={`text-sm font-semibold tabular-nums ${amountColor}`}>
            {amountPrefix}
            {formatCurrency(transaction.amount, currency)}
          </p>
          {showActions && (
            <p className="text-[11px] text-neutral-400 dark:text-neutral-500 capitalize">
              {transaction.type}
            </p>
          )}
        </div>

        {showActions && (
          <div className="flex items-center gap-1 ml-1">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(transaction)}
                aria-label={`Edit ${transaction.title}`}
                title="Edit transaction"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-[#232A26] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <Pencil size={15} />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(transaction)}
                aria-label={`Delete ${transaction.title}`}
                title="Delete transaction"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
