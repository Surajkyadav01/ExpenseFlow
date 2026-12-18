export type TransactionType = 'income' | 'expense';

export type IncomeCategory =
  | 'Salary'
  | 'Freelance'
  | 'Business'
  | 'Investment'
  | 'Other Income';

export type ExpenseCategory =
  | 'Food & Dining'
  | 'Transportation'
  | 'Shopping'
  | 'Entertainment'
  | 'Bills & Utilities'
  | 'Healthcare'
  | 'Education'
  | 'Travel'
  | 'Other Expenses';

export type Category = IncomeCategory | ExpenseCategory;

export type PaymentMethod =
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Cash';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: Category;
  date: string; // ISO 8601 string
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface Budget {
  id: string;
  category: ExpenseCategory;
  limit: number;
  month?: string;
}

export interface NotificationPreferences {
  budgetAlerts: boolean;
  weeklySummary: boolean;
  largeTransactions: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  currency: CurrencyCode;
  notifications: NotificationPreferences;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'danger';
  read: boolean;
}

export type DateRangePreset = 'all' | 'today' | '7d' | 'month' | 'custom';
export type SortOrder = 'newest' | 'oldest' | 'highest' | 'lowest';
export type DashboardPeriod = 'this_month' | 'last_month' | 'last_3_months' | 'all_time';

export interface RecurringRule {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  category: Category;
  paymentMethod: PaymentMethod;
  notes?: string;
  dayOfMonth: number;
  lastAppliedMonth: string; // 'YYYY-MM'
  active: boolean;
}
