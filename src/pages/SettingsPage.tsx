import {
  Download,
  FileText,
  Info,
  Loader2,
  LogOut,
  Save,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { CurrencyCode } from '../types/finance';
import { CURRENCIES } from '../utils/categories';
import { MAX_NAME_LENGTH, sanitizeCsvCell } from '../utils/security';

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const {
    profile,
    transactions,
    updateProfile,
    openReportModal,
    showToast,
  } = useFinance();

  const [name, setName] = useState(profile.name);
  const [savingProfile, setSavingProfile] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setName(profile.name);
  }, [profile.name]);

  const displayName =
    profile.name ||
    (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
    user?.email?.split('@')[0] ||
    'User';
  const displayEmail = profile.email || user?.email || '';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      showToast('Full name cannot be empty', 'error');
      return;
    }
    if (trimmedName.length > MAX_NAME_LENGTH) {
      showToast(`Full name must be under ${MAX_NAME_LENGTH} characters`, 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        name: trimmedName,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      const res = await signOut();
      if (res.error) {
        showToast(res.error, 'error');
      }
    } finally {
      setSigningOut(false);
    }
  };

  const handleExportCsv = () => {
    if (transactions.length === 0) {
      showToast('No transactions available to export', 'info');
      return;
    }

    const header = [
      'ID',
      'Date',
      'Title',
      'Type',
      'Category',
      'Amount',
      'Currency',
      'Payment Method',
      'Notes',
    ];
    const rows = transactions.map((t) => [
      sanitizeCsvCell(t.id),
      sanitizeCsvCell(t.date),
      sanitizeCsvCell(t.title),
      sanitizeCsvCell(t.type),
      sanitizeCsvCell(t.category),
      String(t.amount),
      sanitizeCsvCell(profile.currency),
      sanitizeCsvCell(t.paymentMethod),
      sanitizeCsvCell(t.notes || ''),
    ]);

    const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `expenseflow-transactions-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Transactions exported as CSV', 'success');
  };

  const toggleNotification = (key: keyof typeof profile.notifications) => {
    updateProfile({
      notifications: {
        ...profile.notifications,
        [key]: !profile.notifications[key],
      },
    });
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-sm text-neutral-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 space-y-6">
        {/* User Profile Section */}
        <section className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5 sm:p-6">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-[#22C55E] border border-emerald-500/30 font-display font-bold text-lg flex items-center justify-center shrink-0">
              {initials || 'EF'}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-[#F8FAFC] truncate">
                {displayName}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 truncate">
                {displayEmail}
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  maxLength={MAX_NAME_LENGTH}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
                >
                  Account Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={displayEmail}
                  disabled
                  className={`${inputClass} opacity-75 cursor-not-allowed`}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {savingProfile ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Save size={15} />
                )}
                <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Appearance & Currency */}
        <section className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC]">
            Display & Currency Preferences
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-neutral-100 dark:border-[#232A26]">
            <div>
              <p className="text-sm font-medium text-neutral-900 dark:text-[#F8FAFC]">
                Theme Mode
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Choose between Light Mode and Dark Mode
              </p>
            </div>
            <ThemeToggle variant="segmented" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div>
              <label
                htmlFor="currency-select"
                className="block text-sm font-medium text-neutral-900 dark:text-[#F8FAFC]"
              >
                Primary Currency
              </label>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Used across dashboard summaries, charts, and budgets
              </p>
            </div>
            <select
              id="currency-select"
              value={profile.currency}
              onChange={(e) =>
                updateProfile({ currency: e.target.value as CurrencyCode })
              }
              className="h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-sm font-medium text-neutral-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer"
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol}) — {c.name}
                </option>
              ))}
            </select>
          </div>
        </section>
      </div>

      <div className="lg:col-span-5 space-y-6">
        {/* Notification Preferences */}
        <section className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC]">
            Notification Preferences
          </h2>

          <div className="divide-y divide-neutral-100 dark:divide-[#232A26]">
            {[
              {
                key: 'budgetAlerts' as const,
                title: 'Budget Threshold Alerts',
                description:
                  'Show alerts in the notification tray when spending reaches 75% or exceeds limits',
              },
              {
                key: 'weeklySummary' as const,
                title: 'Weekly Spending Digest',
                description:
                  'Preference flag for weekly spending summary updates',
              },
              {
                key: 'largeTransactions' as const,
                title: 'Large Transaction Reminders',
                description:
                  'Highlight high-value expense entries in your activity feed',
              },
            ].map((item) => {
              const enabled = profile.notifications[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-900 dark:text-[#F8FAFC]">
                      {item.title}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={item.title}
                    onClick={() => toggleNotification(item.key)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      enabled ? 'bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Data Management & Account Sign Out */}
        <section className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div
              className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-[#1B211E] text-neutral-600 dark:text-neutral-300 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Info size={18} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-[#F8FAFC]">
                About ExpenseFlow
              </h2>
              <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
                Your transactions, monthly budgets, and profile preferences are synced securely to your personal Supabase account with row-level security.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-100 dark:border-[#232A26]">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={openReportModal}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-200 dark:border-[#232A26] bg-neutral-50 dark:bg-[#1B211E] hover:bg-neutral-100 dark:hover:bg-[#232A26] text-xs sm:text-sm font-medium text-neutral-800 dark:text-[#F8FAFC] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileText size={15} className="text-emerald-600 dark:text-[#22C55E]" />
                <span>Monthly Report</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-200 dark:border-[#232A26] bg-neutral-50 dark:bg-[#1B211E] hover:bg-neutral-100 dark:hover:bg-[#232A26] text-xs sm:text-sm font-medium text-neutral-800 dark:text-[#F8FAFC] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download size={15} />
                <span>Export CSV</span>
              </button>

              <PWAInstallButton />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-60 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              {signingOut ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <LogOut size={15} />
              )}
              <span>{signingOut ? 'Signing out...' : 'Log Out'}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
