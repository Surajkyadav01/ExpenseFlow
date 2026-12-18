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

const VALID_CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP'];

function normalizeCurrency(val?: string | null): CurrencyCode {
  if (val && VALID_CURRENCIES.includes(val as CurrencyCode)) {
    return val as CurrencyCode;
  }
  return 'INR';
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
    return { ...DEFAULT_NOTIFICATIONS, ...JSON.parse(raw) };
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
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    paymentMethod: row.payment_method,
    date: row.transaction_date,
    notes: row.notes ?? undefined,
  };
}

function mapBudgetRow(row: BudgetRow): Budget {
  return {
    id: row.id,
    category: row.category,
    limit: Number(row.monthly_limit),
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
      throw new Error(`Failed to load profile: ${error.message}`);
    }

    const fallbackName =
      (typeof user.user_metadata?.full_name === 'string' &&
        user.user_metadata.full_name.trim()) ||
      user.email?.split('@')[0] ||
      'User';

    return {
      name: data?.full_name?.trim() || fallbackName,
      email: data?.email || user.email || '',
      currency: normalizeCurrency(data?.currency),
      notifications: getStoredNotificationPrefs(user.id),
    };
  },

  async updateProfile(
    user: User,
    updates: { name: string; email: string; currency: CurrencyCode }
  ): Promise<void> {
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: updates.name,
      email: updates.email,
      currency: updates.currency,
    });

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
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
      throw new Error(`Failed to load transactions: ${error.message}`);
    }

    return ((data as TransactionRow[]) || []).map(mapTransactionRow);
  },

  async createTransaction(
    userId: string,
    tx: Omit<Transaction, 'id'>
  ): Promise<Transaction> {
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        type: tx.type,
        title: tx.title,
        amount: tx.amount,
        category: tx.category,
        payment_method: tx.paymentMethod,
        transaction_date: tx.date,
        notes: tx.notes || null,
      })
      .select(
        'id, user_id, type, title, amount, category, payment_method, transaction_date, notes'
      )
      .single<TransactionRow>();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to create transaction');
    }

    return mapTransactionRow(data);
  },

  async updateTransaction(
    userId: string,
    id: string,
    tx: Omit<Transaction, 'id'>
  ): Promise<Transaction> {
    const { data, error } = await supabase
      .from('transactions')
      .update({
        type: tx.type,
        title: tx.title,
        amount: tx.amount,
        category: tx.category,
        payment_method: tx.paymentMethod,
        transaction_date: tx.date,
        notes: tx.notes || null,
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select(
        'id, user_id, type, title, amount, category, payment_method, transaction_date, notes'
      )
      .single<TransactionRow>();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to update transaction');
    }

    return mapTransactionRow(data);
  },

  async deleteTransaction(userId: string, id: string): Promise<void> {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to delete transaction: ${error.message}`);
    }
  },

  async fetchBudgets(userId: string, month = getCurrentMonthKey()): Promise<Budget[]> {
    const { data, error } = await supabase
      .from('budgets')
      .select('id, user_id, category, monthly_limit, month')
      .eq('user_id', userId)
      .eq('month', month)
      .order('category', { ascending: true });

    if (error) {
      throw new Error(`Failed to load budgets: ${error.message}`);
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
    if (existingId) {
      const { data, error } = await supabase
        .from('budgets')
        .update({ category, monthly_limit: limit })
        .eq('id', existingId)
        .eq('user_id', userId)
        .select('id, user_id, category, monthly_limit, month')
        .single<BudgetRow>();

      if (error || !data) {
        throw new Error(error?.message || 'Failed to update budget');
      }
      return mapBudgetRow(data);
    }

    const { data, error } = await supabase
      .from('budgets')
      .insert({
        user_id: userId,
        category,
        monthly_limit: limit,
        month,
      })
      .select('id, user_id, category, monthly_limit, month')
      .single<BudgetRow>();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to create budget');
    }
    return mapBudgetRow(data);
  },

  async deleteBudget(userId: string, id: string): Promise<void> {
    const { error } = await supabase
      .from('budgets')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to delete budget: ${error.message}`);
    }
  },
};
