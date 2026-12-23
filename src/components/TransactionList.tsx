import { CurrencyCode, Transaction } from '../types/finance';
import { formatCurrency, formatDateGroupLabel, getDateKey } from '../utils/formatters';
import { TransactionItem } from './TransactionItem';

interface TransactionListProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  grouped?: boolean;
  showActions?: boolean;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
}

export function TransactionList({
  transactions,
  currency,
  grouped = false,
  showActions = false,
  onEdit,
  onDelete,
}: TransactionListProps) {
  if (!grouped) {
    return (
      <div className="space-y-2.5">
        {transactions.map((tx) => (
          <TransactionItem
            key={tx.id}
            transaction={tx}
            currency={currency}
            showDateInSubtitle
            showActions={showActions}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    );
  }

  // Group transactions by calendar day
  const groups = new Map<
    string,
    { label: string; items: Transaction[]; netTotal: number }
  >();

  transactions.forEach((tx) => {
    const key = getDateKey(tx.date);
    const existing = groups.get(key);
    const delta = tx.type === 'income' ? tx.amount : -tx.amount;
    if (existing) {
      existing.items.push(tx);
      existing.netTotal = Math.round((existing.netTotal + delta) * 100) / 100;
    } else {
      groups.set(key, {
        label: formatDateGroupLabel(tx.date),
        items: [tx],
        netTotal: Math.round(delta * 100) / 100,
      });
    }
  });

  return (
    <div className="space-y-6">
      {Array.from(groups.entries()).map(([key, group]) => {
        const roundedNet = Math.abs(group.netTotal) < 0.005 ? 0 : group.netTotal;
        const isNetPositive = roundedNet >= 0;
        const netColor = isNetPositive
          ? 'text-emerald-600 dark:text-[#22C55E]'
          : 'text-red-600 dark:text-[#EF4444]';

        return (
          <section key={key} aria-label={group.label}>
            <div className="flex items-center justify-between px-1 mb-2.5">
              <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                {group.label}
              </h3>
              <span className={`text-xs font-semibold tabular-nums ${netColor}`}>
                {isNetPositive ? '+' : '-'}
                {formatCurrency(Math.abs(roundedNet), currency)}
              </span>
            </div>

            <div className="space-y-2">
              {group.items.map((tx) => (
                <TransactionItem
                  key={tx.id}
                  transaction={tx}
                  currency={currency}
                  showActions={showActions}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
