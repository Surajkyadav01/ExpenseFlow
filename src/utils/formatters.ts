import { CurrencyCode } from '../types/finance';
import { CURRENCIES } from './categories';

const numberFormatCache = new Map<string, Intl.NumberFormat>();

function getNumberFormatter(locale: string, showDecimals: boolean): Intl.NumberFormat {
  const key = `${locale}_${showDecimals ? 'dec' : 'int'}`;
  let formatter = numberFormatCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    });
    numberFormatCache.set(key, formatter);
  }
  return formatter;
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  options?: { compact?: boolean; showDecimals?: boolean }
): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.INR;
  const finite = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(finite * 100) / 100;
  const normalized = Object.is(rounded, -0) || Math.abs(rounded) < 0.005 ? 0 : rounded;
  const absAmount = Math.abs(normalized);
  const showDecimals = options?.showDecimals ?? absAmount % 1 !== 0;

  if (options?.compact && absAmount >= 100000) {
    if (currency === 'INR') {
      return `${normalized < 0 ? '-' : ''}${cfg.symbol}${(absAmount / 100000).toFixed(1)}L`;
    }
    return `${normalized < 0 ? '-' : ''}${cfg.symbol}${(absAmount / 1000).toFixed(1)}k`;
  }

  const formatted = getNumberFormatter(cfg.locale, showDecimals).format(absAmount);

  return `${normalized < 0 ? '-' : ''}${cfg.symbol}${formatted}`;
}

export function formatTime(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function isSameDay(a: Date, b: Date): boolean {
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatDateGroupLabel(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'Unknown date';
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(d, now)) return 'Today';
  if (isSameDay(d, yesterday)) return 'Yesterday';

  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeDateTime(isoDate: string): string {
  const label = formatDateGroupLabel(isoDate);
  const time = formatTime(isoDate);
  if (time === '—') return label;
  return `${label}, ${time}`;
}

export function toLocalDateTimeInputValue(isoDate?: string): string {
  const d = isoDate ? new Date(isoDate) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${safe.getFullYear()}-${pad(safe.getMonth() + 1)}-${pad(safe.getDate())}T${pad(
    safe.getHours()
  )}:${pad(safe.getMinutes())}`;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function getDateKey(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'unknown';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
