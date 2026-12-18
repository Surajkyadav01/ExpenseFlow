import { Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { Category, PaymentMethod, Transaction, TransactionType } from '../types/finance';
import {
  CURRENCIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../utils/categories';
import { toLocalDateTimeInputValue } from '../utils/formatters';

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

export function AddTransactionForm({
  initialTransaction,
  onSuccess,
  onCancel,
}: AddTransactionFormProps) {
  const { addTransaction, updateTransaction, profile } = useFinance();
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
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableCategories =
    type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  useEffect(() => {
    if (!availableCategories.includes(category as never)) {
      setCategory(availableCategories[0]);
    }
  }, [type, availableCategories, category]);

  const currencySymbol = CURRENCIES[profile.currency]?.symbol || '₹';

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const parsedAmount = Number(amount);

    if (!amount.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than zero.';
    }
    if (!title.trim()) {
      nextErrors.title = 'Transaction title is required.';
    } else if (title.trim().length < 2) {
      nextErrors.title = 'Title must be at least 2 characters.';
    }
    if (!category) {
      nextErrors.category = 'Please select a category.';
    }
    if (!date) {
      nextErrors.date = 'Date and time are required.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;

    const payload = {
      title: title.trim(),
      amount: Math.round(Number(amount) * 100) / 100,
      type,
      category,
      date: new Date(date).toISOString(),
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
        onSuccess();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-sm text-neutral-900 dark:text-[#F8FAFC] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors';

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
            onClick={() => setType('expense')}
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
            onClick={() => setType('income')}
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

      {/* Amount */}
      <div>
        <label
          htmlFor="tx-amount"
          className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
        >
          Amount ({profile.currency}) <span className="text-red-500">*</span>
        </label>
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
          placeholder={
            type === 'income' ? 'e.g. Monthly Salary, Freelance Project' : 'e.g. Grocery Shopping, Uber Ride'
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
          placeholder="Add any reference details or receipt note..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full p-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-sm text-neutral-900 dark:text-[#F8FAFC] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors resize-none"
        />
      </div>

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
