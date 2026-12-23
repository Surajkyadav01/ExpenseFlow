import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  financeService,
  getCurrentMonthKey,
  getStoredNotificationPrefs,
  saveStoredNotificationPrefs,
} from '../services/financeService';
import {
  AppNotification,
  Budget,
  ExpenseCategory,
  RecurringRule,
  Transaction,
  UserProfile,
} from '../types/finance';
import { formatCurrency } from '../utils/formatters';
import {
  isFinitePositiveAmount,
  isValidCategoryForType,
  isValidCurrency,
  isValidExpenseCategory,
  isValidIsoDate,
  isValidPaymentMethod,
  isValidTransactionType,
} from '../utils/security';
import { useAuth } from './AuthContext';

interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface FinanceContextValue {
  transactions: Transaction[];
  budgets: Budget[];
  profile: UserProfile;
  isLoadingData: boolean;
  dataError: string | null;
  notifications: AppNotification[];
  unreadNotificationCount: number;
  toasts: ToastMessage[];
  editingTransaction: Transaction | null;
  isTransactionModalOpen: boolean;
  isReportModalOpen: boolean;
  recurringRules: RecurringRule[];
  refreshData: () => Promise<void>;
  openAddTransactionModal: () => void;
  openEditTransactionModal: (transaction: Transaction) => void;
  closeTransactionModal: () => void;
  openReportModal: () => void;
  closeReportModal: () => void;
  addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<boolean>;
  updateTransaction: (id: string, updates: Omit<Transaction, 'id'>) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;
  addRecurringRule: (rule: Omit<RecurringRule, 'id'>) => void;
  toggleRecurringRule: (id: string) => void;
  deleteRecurringRule: (id: string) => void;
  saveBudget: (
    category: ExpenseCategory,
    limit: number,
    existingId?: string
  ) => Promise<boolean>;
  deleteBudget: (id: string) => Promise<boolean>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<boolean>;
  markAllNotificationsRead: () => void;
  dismissToast: (id: string) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const EMPTY_PROFILE: UserProfile = {
  name: '',
  email: '',
  currency: 'INR',
  notifications: {
    budgetAlerts: true,
    weeklySummary: true,
    largeTransactions: true,
  },
};

interface FinanceCachePayload {
  month: string;
  profile: UserProfile;
  transactions: Transaction[];
  budgets: Budget[];
}

function getFinanceCacheKey(userId: string): string {
  return `expenseflow_data_cache_v1_${userId}`;
}

function readFinanceCache(userId: string): FinanceCachePayload | null {
  try {
    const raw = localStorage.getItem(getFinanceCacheKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FinanceCachePayload>;
    if (
      !parsed ||
      typeof parsed.month !== 'string' ||
      !parsed.profile ||
      typeof parsed.profile !== 'object' ||
      !Array.isArray(parsed.transactions) ||
      !Array.isArray(parsed.budgets)
    ) {
      return null;
    }

    const rawProfile = parsed.profile as Partial<UserProfile>;
    const rawNotifs = rawProfile.notifications;
    const profile: UserProfile = {
      name: typeof rawProfile.name === 'string' ? rawProfile.name : '',
      email: typeof rawProfile.email === 'string' ? rawProfile.email : '',
      currency: isValidCurrency(rawProfile.currency) ? rawProfile.currency : 'INR',
      notifications: {
        budgetAlerts:
          typeof rawNotifs?.budgetAlerts === 'boolean'
            ? rawNotifs.budgetAlerts
            : true,
        weeklySummary:
          typeof rawNotifs?.weeklySummary === 'boolean'
            ? rawNotifs.weeklySummary
            : true,
        largeTransactions:
          typeof rawNotifs?.largeTransactions === 'boolean'
            ? rawNotifs.largeTransactions
            : true,
      },
    };

    const transactions = parsed.transactions.filter((item): item is Transaction => {
      if (!item || typeof item !== 'object') return false;
      const t = item as Partial<Transaction>;
      return (
        typeof t.id === 'string' &&
        typeof t.title === 'string' &&
        t.title.trim().length > 0 &&
        isValidTransactionType(t.type) &&
        isFinitePositiveAmount(Number(t.amount)) &&
        isValidCategoryForType(t.type, t.category) &&
        isValidPaymentMethod(t.paymentMethod) &&
        isValidIsoDate(t.date)
      );
    }).map((t) => ({ ...t, amount: Math.round(Number(t.amount) * 100) / 100 }));

    const budgets = parsed.budgets.filter((item): item is Budget => {
      if (!item || typeof item !== 'object') return false;
      const b = item as Partial<Budget>;
      return (
        typeof b.id === 'string' &&
        isValidExpenseCategory(b.category) &&
        isFinitePositiveAmount(Number(b.limit)) &&
        typeof b.month === 'string'
      );
    }).map((b) => ({ ...b, limit: Math.round(Number(b.limit) * 100) / 100 }));

    return {
      month: parsed.month,
      profile,
      transactions,
      budgets,
    };
  } catch {
    return null;
  }
}

function writeFinanceCache(userId: string, payload: FinanceCachePayload): void {
  try {
    localStorage.setItem(getFinanceCacheKey(userId), JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

function getRecurringKey(userId: string): string {
  return `expenseflow_recurring_v1_${userId}`;
}

function readRecurringRules(userId: string): RecurringRule[] {
  try {
    const raw = localStorage.getItem(getRecurringKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is RecurringRule => {
      if (!item || typeof item !== 'object') return false;
      const r = item as Partial<RecurringRule>;
      return (
        typeof r.id === 'string' &&
        isValidTransactionType(r.type) &&
        typeof r.title === 'string' &&
        r.title.trim().length > 0 &&
        isFinitePositiveAmount(Number(r.amount)) &&
        isValidCategoryForType(r.type, r.category) &&
        isValidPaymentMethod(r.paymentMethod) &&
        typeof r.dayOfMonth === 'number' &&
        Number.isInteger(r.dayOfMonth) &&
        r.dayOfMonth >= 1 &&
        r.dayOfMonth <= 31 &&
        typeof r.lastAppliedMonth === 'string' &&
        typeof r.active === 'boolean'
      );
    });
  } catch {
    return [];
  }
}

function writeRecurringRules(userId: string, rules: RecurringRule[]): void {
  try {
    localStorage.setItem(getRecurringKey(userId), JSON.stringify(rules));
  } catch {
    // ignore storage errors
  }
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [profile, setProfile] = useState<UserProfile>(EMPTY_PROFILE);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);

  const hydratedUserIdRef = useRef<string | null>(null);
  const appliedRecurringLockRef = useRef<Set<string>>(new Set());

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(async () => {
    if (!user) {
      hydratedUserIdRef.current = null;
      setTransactions([]);
      setBudgets([]);
      setProfile(EMPTY_PROFILE);
      setRecurringRules([]);
      setReadNotificationIds([]);
      setIsTransactionModalOpen(false);
      setEditingTransaction(null);
      setIsReportModalOpen(false);
      setDataError(null);
      setIsLoadingData(false);
      return;
    }

    const currentMonth = getCurrentMonthKey();
    setRecurringRules(readRecurringRules(user.id));
    const cached = readFinanceCache(user.id);
    const hasFreshMonthCache = Boolean(cached && cached.month === currentMonth);

    if (hasFreshMonthCache && cached) {
      setProfile(cached.profile);
      setTransactions(cached.transactions);
      setBudgets(cached.budgets);
      hydratedUserIdRef.current = user.id;
      setIsLoadingData(false);
    } else {
      setIsLoadingData(true);
    }

    setDataError(null);
    try {
      const [loadedProfile, loadedTransactions, loadedBudgets] = await Promise.all([
        financeService.fetchProfile(user),
        financeService.fetchTransactions(user.id),
        financeService.fetchBudgets(user.id, currentMonth),
      ]);

      // Auto-apply any active monthly recurring rules that are due this month
      const savedRules = readRecurringRules(user.id);
      const now = new Date();
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const dueRules = savedRules.filter(
        (rule) =>
          rule.active &&
          rule.lastAppliedMonth !== currentMonth &&
          now.getDate() >= Math.min(rule.dayOfMonth, daysInMonth) &&
          !appliedRecurringLockRef.current.has(`${user.id}_${currentMonth}_${rule.id}`)
      );

      let finalTransactions = loadedTransactions;
      if (dueRules.length > 0) {
        dueRules.forEach((r) =>
          appliedRecurringLockRef.current.add(`${user.id}_${currentMonth}_${r.id}`)
        );

        const createdEntries: Transaction[] = [];
        const updatedRuleIds = new Set<string>();

        for (const rule of dueRules) {
          try {
            const targetDay = Math.min(rule.dayOfMonth, daysInMonth);
            const entryDate = new Date(
              now.getFullYear(),
              now.getMonth(),
              targetDay,
              9,
              0,
              0
            ).toISOString();
            const created = await financeService.createTransaction(user.id, {
              title: rule.title,
              amount: rule.amount,
              type: rule.type,
              category: rule.category,
              date: entryDate,
              paymentMethod: rule.paymentMethod,
              notes: rule.notes
                ? `${rule.notes} (Monthly recurring)`
                : 'Monthly recurring entry',
            });
            createdEntries.push(created);
            updatedRuleIds.add(rule.id);
          } catch {
            appliedRecurringLockRef.current.delete(
              `${user.id}_${currentMonth}_${rule.id}`
            );
          }
        }

        if (createdEntries.length > 0) {
          finalTransactions = [...createdEntries, ...loadedTransactions];
          const nextRules = savedRules.map((r) =>
            updatedRuleIds.has(r.id) ? { ...r, lastAppliedMonth: currentMonth } : r
          );
          writeRecurringRules(user.id, nextRules);
          setRecurringRules(nextRules);
          showToast(
            `Logged ${createdEntries.length} recurring monthly ${
              createdEntries.length === 1 ? 'entry' : 'entries'
            }`,
            'info'
          );
        }
      }

      setProfile(loadedProfile);
      setTransactions(finalTransactions);
      setBudgets(loadedBudgets);
      hydratedUserIdRef.current = user.id;
      writeFinanceCache(user.id, {
        month: currentMonth,
        profile: loadedProfile,
        transactions: finalTransactions,
        budgets: loadedBudgets,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load your financial data.';
      setDataError(message);
    } finally {
      setIsLoadingData(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (!user || hydratedUserIdRef.current !== user.id) return;
    writeFinanceCache(user.id, {
      month: getCurrentMonthKey(),
      profile,
      transactions,
      budgets,
    });
  }, [user, profile, transactions, budgets]);

  const openAddTransactionModal = useCallback(() => {
    setEditingTransaction(null);
    setIsTransactionModalOpen(true);
  }, []);

  const openEditTransactionModal = useCallback((transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsTransactionModalOpen(true);
  }, []);

  const closeTransactionModal = useCallback(() => {
    setIsTransactionModalOpen(false);
    setEditingTransaction(null);
  }, []);

  const openReportModal = useCallback(() => {
    setIsReportModalOpen(true);
  }, []);

  const closeReportModal = useCallback(() => {
    setIsReportModalOpen(false);
  }, []);

  const addRecurringRule = useCallback(
    (rule: Omit<RecurringRule, 'id'>) => {
      if (!user) return;
      const newRule: RecurringRule = {
        ...rule,
        id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      setRecurringRules((prev) => {
        const next = [newRule, ...prev];
        writeRecurringRules(user.id, next);
        return next;
      });
    },
    [user]
  );

  const toggleRecurringRule = useCallback(
    (id: string) => {
      if (!user) return;
      setRecurringRules((prev) => {
        const next = prev.map((r) =>
          r.id === id ? { ...r, active: !r.active } : r
        );
        writeRecurringRules(user.id, next);
        return next;
      });
    },
    [user]
  );

  const deleteRecurringRule = useCallback(
    (id: string) => {
      if (!user) return;
      setRecurringRules((prev) => {
        const next = prev.filter((r) => r.id !== id);
        writeRecurringRules(user.id, next);
        return next;
      });
      showToast('Recurring schedule removed', 'info');
    },
    [user, showToast]
  );

  const addTransaction = useCallback(
    async (tx: Omit<Transaction, 'id'>): Promise<boolean> => {
      if (!user) {
        showToast('Please sign in to add transactions', 'error');
        return false;
      }
      try {
        const created = await financeService.createTransaction(user.id, tx);
        setTransactions((prev) => [created, ...prev]);
        showToast(
          `${tx.type === 'income' ? 'Income' : 'Expense'} "${tx.title}" saved`,
          'success'
        );
        return true;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to save transaction',
          'error'
        );
        return false;
      }
    },
    [user, showToast]
  );

  const updateTransaction = useCallback(
    async (id: string, updates: Omit<Transaction, 'id'>): Promise<boolean> => {
      if (!user) {
        showToast('Please sign in to update transactions', 'error');
        return false;
      }
      try {
        const updated = await financeService.updateTransaction(user.id, id, updates);
        setTransactions((prev) =>
          prev.map((item) => (item.id === id ? updated : item))
        );
        showToast(`Transaction "${updates.title}" updated`, 'success');
        return true;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to update transaction',
          'error'
        );
        return false;
      }
    },
    [user, showToast]
  );

  const deleteTransaction = useCallback(
    async (id: string): Promise<boolean> => {
      if (!user) {
        showToast('Please sign in to delete transactions', 'error');
        return false;
      }
      const target = transactions.find((t) => t.id === id);
      try {
        await financeService.deleteTransaction(user.id, id);
        setTransactions((prev) => prev.filter((t) => t.id !== id));
        if (target) {
          showToast(`Deleted "${target.title}"`, 'info');
        }
        return true;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to delete transaction',
          'error'
        );
        return false;
      }
    },
    [user, transactions, showToast]
  );

  const saveBudget = useCallback(
    async (
      category: ExpenseCategory,
      limit: number,
      existingId?: string
    ): Promise<boolean> => {
      if (!user) {
        showToast('Please sign in to manage budgets', 'error');
        return false;
      }
      try {
        const currentMonth = getCurrentMonthKey();
        const matchByCat = budgets.find(
          (b) => b.category === category && b.id !== existingId
        );
        const targetId = existingId || matchByCat?.id;
        const saved = await financeService.saveBudget(
          user.id,
          category,
          limit,
          currentMonth,
          targetId
        );

        setBudgets((prev) => {
          if (targetId) {
            return prev.map((b) => (b.id === targetId ? saved : b));
          }
          return [...prev, saved];
        });
        showToast(`Budget for ${category} saved`, 'success');
        return true;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to save budget',
          'error'
        );
        return false;
      }
    },
    [user, budgets, showToast]
  );

  const deleteBudget = useCallback(
    async (id: string): Promise<boolean> => {
      if (!user) {
        showToast('Please sign in to delete budgets', 'error');
        return false;
      }
      try {
        await financeService.deleteBudget(user.id, id);
        setBudgets((prev) => prev.filter((b) => b.id !== id));
        showToast('Budget category removed', 'info');
        return true;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to remove budget',
          'error'
        );
        return false;
      }
    },
    [user, showToast]
  );

  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>): Promise<boolean> => {
      if (!user) {
        showToast('Please sign in to update profile', 'error');
        return false;
      }
      const nextProfile: UserProfile = {
        ...profile,
        ...updates,
        notifications: updates.notifications ?? profile.notifications,
      };

      try {
        if (updates.notifications) {
          saveStoredNotificationPrefs(user.id, updates.notifications);
          setProfile((prev) => ({
            ...prev,
            notifications: updates.notifications!,
          }));
        }

        if (
          updates.name !== undefined ||
          updates.currency !== undefined
        ) {
          await financeService.updateProfile(user, {
            name: nextProfile.name,
            currency: nextProfile.currency,
          });
          setProfile({
            ...nextProfile,
            email: user.email || nextProfile.email,
            notifications: getStoredNotificationPrefs(user.id),
          });
        }

        showToast('Preferences updated', 'success');
        return true;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to update preferences',
          'error'
        );
        return false;
      }
    },
    [user, profile, showToast]
  );

  const notifications = useMemo<AppNotification[]>(() => {
    const now = new Date();
    const monthStartMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const monthEndMs = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999
    ).getTime();
    const currentExpenses = transactions.filter((t) => {
      if (t.type !== 'expense' || !Number.isFinite(t.amount)) return false;
      const ms = new Date(t.date).getTime();
      return !Number.isNaN(ms) && ms >= monthStartMs && ms <= monthEndMs;
    });

    const alerts: AppNotification[] = [];

    if (profile.notifications.budgetAlerts) {
      budgets.forEach((b) => {
        const spent =
          Math.round(
            currentExpenses
              .filter((t) => t.category === b.category)
              .reduce((sum, t) => sum + t.amount, 0) * 100
          ) / 100;
        const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;

        if (pct >= 100) {
          const id = `notif_over_${b.category}`;
          alerts.push({
            id,
            title: `${b.category} budget exceeded`,
            message: `Spent ${formatCurrency(spent, profile.currency)} of ${formatCurrency(
              b.limit,
              profile.currency
            )} (${Math.round(pct)}%).`,
            timestamp: 'This month',
            severity: 'danger',
            read: readNotificationIds.includes(id),
          });
        } else if (pct >= 75) {
          const id = `notif_warn_${b.category}`;
          const remaining = Math.round((b.limit - spent) * 100) / 100;
          alerts.push({
            id,
            title: `${b.category} nearing limit`,
            message: `${Math.round(pct)}% used (${formatCurrency(
              remaining,
              profile.currency
            )} remaining).`,
            timestamp: 'This month',
            severity: 'warning',
            read: readNotificationIds.includes(id),
          });
        }
      });
    }

    const latestTx = [...transactions]
      .filter((t) => !Number.isNaN(new Date(t.date).getTime()))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

    if (latestTx) {
      const id = `notif_latest_${latestTx.id}`;
      alerts.push({
        id,
        title: `Latest: ${latestTx.title}`,
        message: `${latestTx.type === 'income' ? '+' : '-'}${formatCurrency(
          latestTx.amount,
          profile.currency
        )} via ${latestTx.paymentMethod}`,
        timestamp: 'Recent activity',
        severity: 'info',
        read: readNotificationIds.includes(id),
      });
    }

    return alerts;
  }, [transactions, budgets, profile, readNotificationIds]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    setReadNotificationIds(notifications.map((n) => n.id));
  }, [notifications]);

  const contextValue = useMemo<FinanceContextValue>(
    () => ({
      transactions,
      budgets,
      profile,
      isLoadingData,
      dataError,
      notifications,
      unreadNotificationCount,
      toasts,
      editingTransaction,
      isTransactionModalOpen,
      isReportModalOpen,
      recurringRules,
      refreshData,
      openAddTransactionModal,
      openEditTransactionModal,
      closeTransactionModal,
      openReportModal,
      closeReportModal,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addRecurringRule,
      toggleRecurringRule,
      deleteRecurringRule,
      saveBudget,
      deleteBudget,
      updateProfile,
      markAllNotificationsRead,
      dismissToast,
      showToast,
    }),
    [
      transactions,
      budgets,
      profile,
      isLoadingData,
      dataError,
      notifications,
      unreadNotificationCount,
      toasts,
      editingTransaction,
      isTransactionModalOpen,
      isReportModalOpen,
      recurringRules,
      refreshData,
      openAddTransactionModal,
      openEditTransactionModal,
      closeTransactionModal,
      openReportModal,
      closeReportModal,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addRecurringRule,
      toggleRecurringRule,
      deleteRecurringRule,
      saveBudget,
      deleteBudget,
      updateProfile,
      markAllNotificationsRead,
      dismissToast,
      showToast,
    ]
  );

  return (
    <FinanceContext.Provider value={contextValue}>
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within a FinanceProvider');
  return ctx;
}
