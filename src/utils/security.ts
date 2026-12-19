import {
  Category,
  CurrencyCode,
  ExpenseCategory,
  PaymentMethod,
  TransactionType,
} from '../types/finance';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from './categories';

export const MAX_AMOUNT = 1_000_000_000;
export const MAX_TITLE_LENGTH = 100;
export const MAX_NOTES_LENGTH = 500;
export const MAX_NAME_LENGTH = 80;
export const MAX_CHAT_MESSAGE_LENGTH = 500;
export const MIN_SIGNUP_PASSWORD_LENGTH = 8;

const VALID_CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP'];
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length <= 254 && EMAIL_RE.test(trimmed);
}

export function isSafeHexColor(color: string): string {
  return HEX_COLOR_RE.test(color) ? color : '#64748B';
}

export function isValidCurrency(val: unknown): val is CurrencyCode {
  return typeof val === 'string' && VALID_CURRENCIES.includes(val as CurrencyCode);
}

export function isValidTransactionType(val: unknown): val is TransactionType {
  return val === 'income' || val === 'expense';
}

export function isValidCategoryForType(
  type: TransactionType,
  category: unknown
): category is Category {
  if (typeof category !== 'string') return false;
  return type === 'income'
    ? (INCOME_CATEGORIES as string[]).includes(category)
    : (EXPENSE_CATEGORIES as string[]).includes(category);
}

export function isValidExpenseCategory(category: unknown): category is ExpenseCategory {
  return (
    typeof category === 'string' &&
    (EXPENSE_CATEGORIES as string[]).includes(category)
  );
}

export function isValidPaymentMethod(method: unknown): method is PaymentMethod {
  return (
    typeof method === 'string' &&
    (PAYMENT_METHODS as string[]).includes(method)
  );
}

export function isFinitePositiveAmount(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= MAX_AMOUNT
  );
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime());
}

/**
 * Neutralizes spreadsheet formula injection characters before quoting a CSV cell.
 */
export function sanitizeCsvCell(value: string): string {
  const safe = String(value ?? '');
  const trimmedStart = safe.replace(/^[\u0000-\u001F\u0020]+/, '');
  const needsPrefix =
    /^[=+\-@\t\r]/.test(safe) || /^[=+\-@]/.test(trimmedStart);
  const neutralized = needsPrefix ? `'${safe}` : safe;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/**
 * Maps technical database/network errors into safe, user-facing messages
 * so internal schema or SQL details are not surfaced to the browser UI.
 */
export function getSafeErrorMessage(error: unknown, fallback: string): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : '';

  const lower = raw.toLowerCase();
  if (!raw) return fallback;
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Network error. Please check your internet connection and try again.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'You do not have permission to perform this action.';
  }
  if (lower.includes('jwt expired') || lower.includes('invalid jwt') || lower.includes('not authenticated')) {
    return 'Your session has expired. Please sign in again.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many requests right now. Please wait a moment and try again.';
  }
  if (lower.includes('duplicate key') || lower.includes('unique constraint')) {
    return 'This record already exists.';
  }
  if (
    lower.includes('relation ') ||
    lower.includes('column ') ||
    lower.includes('syntax error') ||
    lower.includes('postgres') ||
    lower.includes('pgrst')
  ) {
    return fallback;
  }
  return fallback;
}
