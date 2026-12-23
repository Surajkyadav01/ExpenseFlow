import { Loader2, Repeat, Sparkles } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { getCurrentMonthKey } from '../services/financeService';
import { Category, PaymentMethod, Transaction, TransactionType } from '../types/finance';
import {
  CURRENCIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../utils/categories';
import { formatCurrency, toLocalDateTimeInputValue } from '../utils/formatters';
import {
  MAX_AMOUNT,
  MAX_NOTES_LENGTH,
  MAX_TITLE_LENGTH,
  isFinitePositiveAmount,
} from '../utils/security';

interface AddTransactionFormProps {
  initialTransaction?: Transaction | null;
  onSuccess: () => void;
  onCancel: () => void;
}

interface FormErrors {
  amount?: string;
  title?: string;
  category?: string;
  date?: string;
}

interface QuickPreset {
  label: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: Category;
  paymentMethod: PaymentMethod;
}

const STARTER_PRESETS: QuickPreset[] = [
  {
    label: 'Tea / Coffee',
    title: 'Tea & Coffee',
    amount: 50,
    type: 'expense',
    category: 'Food & Dining',
    paymentMethod: 'UPI',
  },
  {
    label: 'Auto / Metro',
    title: 'Auto / Metro Fare',
    amount: 100,
    type: 'expense',
    category: 'Transportation',
    paymentMethod: 'UPI',
  },
  {
    label: 'Groceries',
    title: 'Daily Groceries',
    amount: 500,
    type: 'expense',
    category: 'Food & Dining',
    paymentMethod: 'UPI',
  },
];

const QUICK_AMOUNTS = [50, 100, 500, 1000];

export function AddTransactionForm({
  initialTransaction,
  onSuccess,
  onCancel,
}: AddTransactionFormProps) {
  const {
    transactions,
    addTransaction,
    updateTransaction,
    addRecurringRule,
    profile,
  } = useFinance();
  const isEditing = Boolean(initialTransaction);

  const [type, setType] = useState<TransactionType>(
    initialTransaction?.type || 'expense'
  );
  const [amount, setAmount] = useState<string>(
    initialTransaction ? String(initialTransaction.amount) : ''
  );
  const [title, setTitle] = useState<string>(initialTransaction?.title || '');
  const [category, setCategory] = useState<Category>(
    initialTransaction?.category || 'Food & Dining'
  );
  const [date, setDate] = useState<string>(
    toLocalDateTimeInputValue(initialTransaction?.date)
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialTransaction?.paymentMethod || 'UPI'
  );
  const [notes, setNotes] = useState<string>(initialTransaction?.notes || '');
  const [isRecurring, setIsRecurring] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableCategories =
    type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCategories =
      nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextCategories.includes(category as never)) {
      setCategory(nextCategories[0]);
    }
  };

  const currencySymbol = CURRENCIES[profile.currency]?.symbol || '₹';

  // Build 1-tap presets from user's recent unique transactions, padded with starter presets
  const quickPresets = useMemo<QuickPreset[]>(() => {
    if (isEditing) return [];
    const seen = new Set<string>();
    const list: QuickPreset[] = [];

    for (const tx of transactions) {
      const key = `${tx.type}_${tx.title.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        label: tx.title,
        title: tx.title,
        amount: tx.amount,
        type: tx.type,
        category: tx.category,
        paymentMethod: tx.paymentMethod,
      });
      if (list.length >= 4) break;
    }

    for (const starter of STARTER_PRESETS) {
      if (list.length >= 4) break;
      const key = `${starter.type}_${starter.title.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(starter);
      }
    }

    return list;
  }, [transactions, isEditing]);

  const applyPreset = (preset: QuickPreset) => {
    setType(preset.type);
    setTitle(preset.title);
    setAmount(String(preset.amount));
    setCategory(preset.category);
    setPaymentMethod(preset.paymentMethod);
    setErrors({});
  };

  const handleQuickAddAmount = (delta: number) => {
    const current = Number(amount);
    const next = (!amount.trim() || Number.isNaN(current) || current < 0 ? 0 : current) + delta;
    setAmount(String(Math.round(next * 100) / 100));
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const parsedAmount = Math.round(Number(amount) * 100) / 100;

    if (!amount.trim() || !isFinitePositiveAmount(parsedAmount)) {
      nextErrors.amount = `Enter a valid amount between 0.01 and ${MAX_AMOUNT.toLocaleString()}.`;
    }
    if (!title.trim()) {
      nextErrors.title = 'Transaction title is required.';
    } else if (title.trim().length < 2) {
      nextErrors.title = 'Title must be at least 2 characters.';
    } else if (title.trim().length > MAX_TITLE_LENGTH) {
      nextErrors.title = `Title must be ${MAX_TITLE_LENGTH} characters or less.`;
    }
    if (!category) {
      nextErrors.category = 'Please select a category.';
    }
    if (!date || Number.isNaN(new Date(date).getTime())) {
      nextErrors.date = 'Please enter a valid date and time.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;

    const parsedDate = new Date(date);
    const payload = {
      title: title.trim(),
      amount: Math.round(Number(amount) * 100) / 100,
      type,
      category,
      date: parsedDate.toISOString(),
      paymentMethod,
      notes: notes.trim() || undefined,
    };

    setIsSubmitting(true);
    try {
      const ok =
        isEditing && initialTransaction
          ? await updateTransaction(initialTransaction.id, payload)
          : await addTransaction(payload);
      if (ok) {
        if (!isEditing && isRecurring) {
          const parsedMonthKey = !Number.isNaN(parsedDate.getTime())
            ? `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}`
            : getCurrentMonthKey();
          addRecurringRule({
            type: payload.type,
            title: payload.title,
            amount: payload.amount,
            category: payload.category,
            paymentMethod: payload.paymentMethod,
            notes: payload.notes,
            dayOfMonth: parsedDate.getDate(),
            lastAppliedMonth: parsedMonthKey,
            active: true,
          });
        }
        onSuccess();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedDay = (() => {
    const d = new Date(date);
    return Number.isNaN(d.getTime()) ? new Date().getDate() : d.getDate();
  })();

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-sm text-neutral-900 dark:text-[#F8FAFC] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors';

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* 1-Tap Quick Presets */}
      {!isEditing && quickPresets.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
            <Sparkles size={12} className="text-emerald-500" aria-hidden="true" />
            <span>Quick Fill</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quickPresets.map((preset) => (
              <button
                key={`${preset.type}_${preset.title}`}
                type="button"
                onClick={() => applyPreset(preset)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-[#1B211E] hover:bg-emerald-500/12 border border-neutral-200 dark:border-[#232A26] hover:border-emerald-500/40 text-xs font-medium text-neutral-700 dark:text-neutral-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="truncate max-w-[120px]">{preset.label}</span>
                <span
                  className={`tabular-nums font-semibold ${
                    preset.type === 'income'
                      ? 'text-emerald-600 dark:text-[#22C55E]'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {formatCurrency(preset.amount, profile.currency)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Transaction Type Switch */}
      <div>
        <span className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
          Transaction Type
        </span>
        <div
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-neutral-100 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26]"
          role="group"
          aria-label="Transaction type"
        >
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              type === 'expense'
                ? 'bg-red-500 text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              type === 'income'
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Income
          </button>
        </div>
      </div>

      {/* Amount + 1-Tap Quick Amount Chips */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label
            htmlFor="tx-amount"
            className="block text-xs font-medium text-neutral-500 dark:text-neutral-400"
          >
            Amount ({profile.currency}) <span className="text-red-500">*</span>
          </label>
          {amount && (
            <button
              type="button"
              onClick={() => setAmount('')}
              className="text-[11px] font-medium text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-semibold text-neutral-500 dark:text-neutral-400 pointer-events-none">
            {currencySymbol}
          </span>
          <input
            id="tx-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            max={MAX_AMOUNT}
            placeholder="0.00"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
            }}
            className={`${inputClass} pl-9 text-base font-semibold tabular-nums ${
              errors.amount ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : ''
            }`}
          />
        </div>

        {!isEditing && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => handleQuickAddAmount(val)}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-[#1B211E] hover:bg-emerald-500/12 border border-neutral-200 dark:border-[#232A26] hover:border-emerald-500/40 text-xs font-semibold text-neutral-700 dark:text-neutral-200 tabular-nums transition-colors cursor-pointer whitespace-nowrap"
              >
                +{currencySymbol}
                {val.toLocaleString()}
              </button>
            ))}
          </div>
        )}

        {errors.amount && (
          <p className="mt-1 text-xs text-red-500 font-medium">{errors.amount}</p>
        )}
      </div>

      {/* Title */}
      <div>
        <label
          htmlFor="tx-title"
          className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
        >
          Transaction Title <span className="text-red-500">*</span>
        </label>
        <input
          id="tx-title"
          type="text"
          maxLength={MAX_TITLE_LENGTH}
          placeholder={
            type === 'income'
              ? 'e.g. Monthly Salary, Freelance Project'
              : 'e.g. Grocery Shopping, Uber Ride'
          }
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
          }}
          className={`${inputClass} ${
            errors.title ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : ''
          }`}
        />
        {errors.title && (
          <p className="mt-1 text-xs text-red-500 font-medium">{errors.title}</p>
        )}
      </div>

      {/* Category & Payment Method */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="tx-category"
            className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
          >
            Category <span className="text-red-500">*</span>
          </label>
          <select
            id="tx-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className={inputClass}
          >
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="tx-payment"
            className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
          >
            Payment Method
          </label>
          <select
            id="tx-payment"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            className={inputClass}
          >
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Date & Time */}
      <div>
        <label
          htmlFor="tx-date"
          className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
        >
          Date & Time <span className="text-red-500">*</span>
        </label>
        <input
          id="tx-date"
          type="datetime-local"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
          }}
          className={inputClass}
        />
        {errors.date && (
          <p className="mt-1 text-xs text-red-500 font-medium">{errors.date}</p>
        )}
      </div>

      {/* Optional Notes */}
      <div>
        <label
          htmlFor="tx-notes"
          className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
        >
          Notes (Optional)
        </label>
        <textarea
          id="tx-notes"
          rows={2}
          maxLength={MAX_NOTES_LENGTH}
          placeholder="Add any reference details or receipt note..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full p-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-sm text-neutral-900 dark:text-[#F8FAFC] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors resize-none"
        />
      </div>

      {/* Monthly Recurring Toggle */}
      {!isEditing && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Repeat
              size={16}
              className="text-emerald-600 dark:text-[#22C55E] shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-[#F8FAFC]">
                Repeat every month
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                Auto-log on day {selectedDay} of each month
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isRecurring}
            aria-label="Repeat transaction every month"
            onClick={() => setIsRecurring((prev) => !prev)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              isRecurring ? 'bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isRecurring ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-[#232A26] text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#1B211E] transition-colors cursor-pointer whitespace-nowrap"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          {isSubmitting && <Loader2 size={15} className="animate-spin" />}
          <span>
            {isSubmitting
              ? 'Saving...'
              : isEditing
              ? 'Save Changes'
              : 'Save Transaction'}
          </span>
        </button>
      </div>
    </form>
  );
}
