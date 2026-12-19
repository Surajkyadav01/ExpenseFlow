import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  Budget,
  Category,
  CurrencyCode,
  ExpenseCategory,
  NotificationPreferences,
  PaymentMethod,
  Transaction,
  TransactionType,
  UserProfile,
} from '../types/finance';
import {
  MAX_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_TITLE_LENGTH,
  getSafeErrorMessage,
  isFinitePositiveAmount,
  isValidCategoryForType,
  isValidCurrency,
  isValidExpenseCategory,
  isValidIsoDate,
  isValidPaymentMethod,
  isValidTransactionType,
} from '../utils/security';

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  currency: string | null;
}

interface TransactionRow {
  id: string;
  user_id: string;
  type: TransactionType;
  title: string;
  amount: number | string;
  category: Category;
  payment_method: PaymentMethod;
  transaction_date: string;
  notes: string | null;
}

interface BudgetRow {
  id: string;
  user_id: string;
  category: ExpenseCategory;
  monthly_limit: number | string;
  month: string;
}

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  budgetAlerts: true,
  weeklySummary: true,
  largeTransactions: true,
};

function normalizeCurrency(val?: string | null): CurrencyCode {
  return isValidCurrency(val) ? val : 'INR';
}

function validateTransactionInput(tx: Omit<Transaction, 'id'>): Omit<Transaction, 'id'> {
  if (!isValidTransactionType(tx.type)) {
    throw new Error('Invalid transaction type.');
  }
  const title = typeof tx.title === 'string' ? tx.title.trim() : '';
  if (title.length < 2 || title.length > MAX_TITLE_LENGTH) {
    throw new Error(`Title must be between 2 and ${MAX_TITLE_LENGTH} characters.`);
  }
  const amount = Math.round(Number(tx.amount) * 100) / 100;
  if (!isFinitePositiveAmount(amount)) {
    throw new Error('Enter a valid positive amount.');
  }
  if (!isValidCategoryForType(tx.type, tx.category)) {
    throw new Error('Please select a valid category.');
  }
  if (!isValidPaymentMethod(tx.paymentMethod)) {
    throw new Error('Please select a valid payment method.');
  }
  if (!isValidIsoDate(tx.date)) {
    throw new Error('Please provide a valid date and time.');
  }
  const notes =
    typeof tx.notes === 'string' && tx.notes.trim()
      ? tx.notes.trim().slice(0, MAX_NOTES_LENGTH)
      : undefined;

  return {
    type: tx.type,
    title,
    amount,
    category: tx.category,
    paymentMethod: tx.paymentMethod,
    date: new Date(tx.date).toISOString(),
    notes,
  };
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${month}`;
}

export function getStoredNotificationPrefs(userId: string): NotificationPreferences {
  try {
    const raw = localStorage.getItem(`expenseflow_notif_prefs_${userId}`);
    if (!raw) return { ...DEFAULT_NOTIFICATIONS };
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences> | null;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_NOTIFICATIONS };
    }
    return {
      budgetAlerts:
        typeof parsed.budgetAlerts === 'boolean'
          ? parsed.budgetAlerts
          : DEFAULT_NOTIFICATIONS.budgetAlerts,
      weeklySummary:
        typeof parsed.weeklySummary === 'boolean'
          ? parsed.weeklySummary
          : DEFAULT_NOTIFICATIONS.weeklySummary,
      largeTransactions:
        typeof parsed.largeTransactions === 'boolean'
          ? parsed.largeTransactions
          : DEFAULT_NOTIFICATIONS.largeTransactions,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATIONS };
  }
}

export function saveStoredNotificationPrefs(
  userId: string,
  prefs: NotificationPreferences
): void {
  try {
    localStorage.setItem(`expenseflow_notif_prefs_${userId}`, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function mapTransactionRow(row: TransactionRow): Transaction {
  const parsedAmount = Number(row.amount);
  return {
    id: row.id,
    type: isValidTransactionType(row.type) ? row.type : 'expense',
    title: typeof row.title === 'string' ? row.title : 'Untitled',
    amount: Number.isFinite(parsedAmount) ? parsedAmount : 0,
    category: row.category,
    paymentMethod: isValidPaymentMethod(row.payment_method)
      ? row.payment_method
      : 'UPI',
    date: row.transaction_date,
    notes: row.notes ?? undefined,
  };
}

function mapBudgetRow(row: BudgetRow): Budget {
  const parsedLimit = Number(row.monthly_limit);
  return {
    id: row.id,
    category: row.category,
    limit: Number.isFinite(parsedLimit) && parsedLimit >= 0 ? parsedLimit : 0,
    month: row.month,
  };
}

export const financeService = {
  async fetchProfile(user: User): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, currency')
      .eq('id', user.id)
      .maybeSingle<ProfileRow>();

    if (error) {
      throw new Error(getSafeErrorMessage(error, 'Failed to load profile. Please try again.'));
    }

    const fallbackName =
      (typeof user.user_metadata?.full_name === 'string' &&
        user.user_metadata.full_name.trim()) ||
      user.email?.split('@')[0] ||
      'User';

    return {
      name: data?.full_name?.trim() || fallbackName,
      email: user.email || data?.email || '',
      currency: normalizeCurrency(data?.currency),
      notifications: getStoredNotificationPrefs(user.id),
    };
  },

  async updateProfile(
    user: User,
    updates: { name: string; currency: CurrencyCode }
  ): Promise<void> {
    const cleanName = typeof updates.name === 'string' ? updates.name.trim() : '';
    if (!cleanName || cleanName.length > MAX_NAME_LENGTH) {
      throw new Error(`Full name must be between 1 and ${MAX_NAME_LENGTH} characters.`);
    }
    const currency = normalizeCurrency(updates.currency);

    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: cleanName,
      email: user.email || '',
      currency,
    });

    if (error) {
      throw new Error(getSafeErrorMessage(error, 'Failed to update profile. Please try again.'));
    }
  },

  async fetchTransactions(userId: string): Promise<Transaction[]> {
    const { data, error } = await supabase
      .from('transactions')
      .select(
        'id, user_id, type, title, amount, category, payment_method, transaction_date, notes'
      )
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false });

    if (error) {
      throw new Error(
        getSafeErrorMessage(error, 'Failed to load transactions. Please try again.')
      );
    }

    return ((data as TransactionRow[]) || []).map(mapTransactionRow);
  },

  async createTransaction(
    userId: string,
    tx: Omit<Transaction, 'id'>
  ): Promise<Transaction> {
    const clean = validateTransactionInput(tx);
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        type: clean.type,
        title: clean.title,
        amount: clean.amount,
        category: clean.category,
        payment_method: clean.paymentMethod,
        transaction_date: clean.date,
        notes: clean.notes || null,
      })
      .select(
        'id, user_id, type, title, amount, category, payment_method, transaction_date, notes'
      )
      .single<TransactionRow>();

    if (error || !data) {
      throw new Error(
        getSafeErrorMessage(error, 'Failed to save transaction. Please try again.')
      );
    }

    return mapTransactionRow(data);
  },

  async updateTransaction(
    userId: string,
    id: string,
    tx: Omit<Transaction, 'id'>
  ): Promise<Transaction> {
    if (!id || typeof id !== 'string') {
      throw new Error('Invalid transaction identifier.');
    }
    const clean = validateTransactionInput(tx);
    const { data, error } = await supabase
      .from('transactions')
      .update({
        type: clean.type,
        title: clean.title,
        amount: clean.amount,
        category: clean.category,
        payment_method: clean.paymentMethod,
        transaction_date: clean.date,
        notes: clean.notes || null,
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select(
        'id, user_id, type, title, amount, category, payment_method, transaction_date, notes'
      )
      .single<TransactionRow>();

    if (error || !data) {
      throw new Error(
        getSafeErrorMessage(error, 'Failed to update transaction. Please try again.')
      );
    }

    return mapTransactionRow(data);
  },

  async deleteTransaction(userId: string, id: string): Promise<void> {
    if (!id || typeof id !== 'string') {
      throw new Error('Invalid transaction identifier.');
    }
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      throw new Error(
        getSafeErrorMessage(error, 'Failed to delete transaction. Please try again.')
      );
    }
  },

  async fetchBudgets(userId: string, month = getCurrentMonthKey()): Promise<Budget[]> {
    const validMonth = /^\d{4}-\d{2}$/.test(month) ? month : getCurrentMonthKey();
    const { data, error } = await supabase
      .from('budgets')
      .select('id, user_id, category, monthly_limit, month')
      .eq('user_id', userId)
      .eq('month', validMonth)
      .order('category', { ascending: true });

    if (error) {
      throw new Error(
        getSafeErrorMessage(error, 'Failed to load budgets. Please try again.')
      );
    }

    return ((data as BudgetRow[]) || []).map(mapBudgetRow);
  },

  async saveBudget(
    userId: string,
    category: ExpenseCategory,
    limit: number,
    month: string,
    existingId?: string
  ): Promise<Budget> {
    if (!isValidExpenseCategory(category)) {
      throw new Error('Please select a valid expense category.');
    }
    const cleanLimit = Math.round(Number(limit) * 100) / 100;
    if (!isFinitePositiveAmount(cleanLimit)) {
      throw new Error('Please enter a valid positive budget limit.');
    }
    const validMonth = /^\d{4}-\d{2}$/.test(month) ? month : getCurrentMonthKey();

    if (existingId) {
      const { data, error } = await supabase
        .from('budgets')
        .update({ category, monthly_limit: cleanLimit })
        .eq('id', existingId)
        .eq('user_id', userId)
        .select('id, user_id, category, monthly_limit, month')
        .single<BudgetRow>();

      if (error || !data) {
        throw new Error(
          getSafeErrorMessage(error, 'Failed to update budget. Please try again.')
        );
      }
      return mapBudgetRow(data);
    }

    const { data, error } = await supabase
      .from('budgets')
      .insert({
        user_id: userId,
        category,
        monthly_limit: cleanLimit,
        month: validMonth,
      })
      .select('id, user_id, category, monthly_limit, month')
      .single<BudgetRow>();

    if (error || !data) {
      throw new Error(
        getSafeErrorMessage(error, 'Failed to create budget. Please try again.')
      );
    }
    return mapBudgetRow(data);
  },

  async deleteBudget(userId: string, id: string): Promise<void> {
    if (!id || typeof id !== 'string') {
      throw new Error('Invalid budget identifier.');
    }
    const { error } = await supabase
      .from('budgets')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      throw new Error(
        getSafeErrorMessage(error, 'Failed to delete budget. Please try again.')
      );
    }
  },
};
