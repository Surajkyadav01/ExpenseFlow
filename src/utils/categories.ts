import { CurrencyCode, CurrencyConfig, ExpenseCategory, IncomeCategory, PaymentMethod } from '../types/finance';

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN' },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB' },
};

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salary',
  'Freelance',
  'Business',
  'Investment',
  'Other Income',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Bills & Utilities',
  'Healthcare',
  'Education',
  'Travel',
  'Other Expenses',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Cash',
];

export interface CategoryMeta {
  color: string;
  bgClass: string;
  textClass: string;
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  // Expense categories - distinct accessible palette inspired by screenshot
  'Food & Dining': {
    color: '#22C55E',
    bgClass: 'bg-emerald-500/15 dark:bg-emerald-500/20',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  },
  Transportation: {
    color: '#3B82F6',
    bgClass: 'bg-blue-500/15 dark:bg-blue-500/20',
    textClass: 'text-blue-600 dark:text-blue-400',
  },
  Shopping: {
    color: '#A855F7',
    bgClass: 'bg-purple-500/15 dark:bg-purple-500/20',
    textClass: 'text-purple-600 dark:text-purple-400',
  },
  Entertainment: {
    color: '#F59E0B',
    bgClass: 'bg-amber-500/15 dark:bg-amber-500/20',
    textClass: 'text-amber-600 dark:text-amber-400',
  },
  'Bills & Utilities': {
    color: '#EF4444',
    bgClass: 'bg-red-500/15 dark:bg-red-500/20',
    textClass: 'text-red-600 dark:text-red-400',
  },
  Healthcare: {
    color: '#06B6D4',
    bgClass: 'bg-cyan-500/15 dark:bg-cyan-500/20',
    textClass: 'text-cyan-600 dark:text-cyan-400',
  },
  Education: {
    color: '#6366F1',
    bgClass: 'bg-indigo-500/15 dark:bg-indigo-500/20',
    textClass: 'text-indigo-600 dark:text-indigo-400',
  },
  Travel: {
    color: '#EC4899',
    bgClass: 'bg-pink-500/15 dark:bg-pink-500/20',
    textClass: 'text-pink-600 dark:text-pink-400',
  },
  'Other Expenses': {
    color: '#64748B',
    bgClass: 'bg-slate-500/15 dark:bg-slate-500/20',
    textClass: 'text-slate-600 dark:text-slate-400',
  },
  // Income categories
  Salary: {
    color: '#22C55E',
    bgClass: 'bg-emerald-500/15 dark:bg-emerald-500/20',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  },
  Freelance: {
    color: '#10B981',
    bgClass: 'bg-teal-500/15 dark:bg-teal-500/20',
    textClass: 'text-teal-600 dark:text-teal-400',
  },
  Business: {
    color: '#14B8A6',
    bgClass: 'bg-teal-500/15 dark:bg-teal-500/20',
    textClass: 'text-teal-600 dark:text-teal-400',
  },
  Investment: {
    color: '#0EA5E9',
    bgClass: 'bg-sky-500/15 dark:bg-sky-500/20',
    textClass: 'text-sky-600 dark:text-sky-400',
  },
  'Other Income': {
    color: '#22C55E',
    bgClass: 'bg-emerald-500/15 dark:bg-emerald-500/20',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  },
};

export function getCategoryMeta(category: string): CategoryMeta {
  return (
    CATEGORY_META[category] ?? {
      color: '#64748B',
      bgClass: 'bg-slate-500/15 dark:bg-slate-500/20',
      textClass: 'text-slate-600 dark:text-slate-400',
    }
  );
}
