import { useMemo } from 'react';
import { DashboardPeriod, Transaction } from '../types/finance';
import { getCategoryMeta } from '../utils/categories';

export interface CategorySlice {
  category: string;
  amount: number;
  percentage: number;
  color: string;
}

export interface MonthlyComparisonPoint {
  month: string;
  income: number;
  expense: number;
  net: number;
}

export function useDashboardMetrics(
  transactions: Transaction[],
  period: DashboardPeriod
) {
  return useMemo(() => {
    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    const startOf3MonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);

    const filterByRange = (txs: Transaction[], start?: Date, end?: Date) =>
      txs.filter((t) => {
        const d = new Date(t.date);
        if (start && d < start) return false;
        if (end && d > end) return false;
        return true;
      });

    let currentTxs: Transaction[] = transactions;
    let prevTxs: Transaction[] = [];
    let comparisonLabel = 'from last month';

    if (period === 'this_month') {
      currentTxs = filterByRange(transactions, startOfThisMonth);
      prevTxs = filterByRange(transactions, startOfLastMonth, endOfLastMonth);
      comparisonLabel = 'from last month';
    } else if (period === 'last_month') {
      const startOfTwoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const endOfTwoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59, 999);
      currentTxs = filterByRange(transactions, startOfLastMonth, endOfLastMonth);
      prevTxs = filterByRange(transactions, startOfTwoMonthsAgo, endOfTwoMonthsAgo);
      comparisonLabel = 'from prior month';
    } else if (period === 'last_3_months') {
      const startOfPrev3Months = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      const endOfPrev3Months = new Date(now.getFullYear(), now.getMonth() - 2, 0, 23, 59, 59, 999);
      currentTxs = filterByRange(transactions, startOf3MonthsAgo);
      prevTxs = filterByRange(transactions, startOfPrev3Months, endOfPrev3Months);
      comparisonLabel = 'from prior 3 mos';
    } else {
      currentTxs = transactions;
      prevTxs = [];
      comparisonLabel = 'overall total';
    }

    const sumByType = (txs: Transaction[], type: 'income' | 'expense') =>
      txs.filter((t) => t.type === type).reduce((acc, t) => acc + t.amount, 0);

    const totalIncome = sumByType(currentTxs, 'income');
    const totalExpense = sumByType(currentTxs, 'expense');
    const totalBalance = totalIncome - totalExpense;

    const prevIncome = sumByType(prevTxs, 'income');
    const prevExpense = sumByType(prevTxs, 'expense');
    const prevBalance = prevIncome - prevExpense;

    const calcPctChange = (current: number, previous: number): number | null => {
      if (period === 'all_time' || prevTxs.length === 0) return null;
      if (previous === 0) return current > 0 ? 100 : 0;
      return ((current - previous) / Math.abs(previous)) * 100;
    };

    const balanceChange = calcPctChange(totalBalance, prevBalance);
    const incomeChange = calcPctChange(totalIncome, prevIncome);
    const expenseChange = calcPctChange(totalExpense, prevExpense);

    // Expense breakdown by category
    const expenseMap = new Map<string, number>();
    currentTxs
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        expenseMap.set(t.category, (expenseMap.get(t.category) || 0) + t.amount);
      });

    const expenseBreakdown: CategorySlice[] = Array.from(expenseMap.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
        color: getCategoryMeta(category).color,
      }))
      .sort((a, b) => b.amount - a.amount);

    // Income breakdown by category
    const incomeMap = new Map<string, number>();
    currentTxs
      .filter((t) => t.type === 'income')
      .forEach((t) => {
        incomeMap.set(t.category, (incomeMap.get(t.category) || 0) + t.amount);
      });

    const incomeBreakdown: CategorySlice[] = Array.from(incomeMap.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalIncome > 0 ? (amount / totalIncome) * 100 : 0,
        color: getCategoryMeta(category).color,
      }))
      .sort((a, b) => b.amount - a.amount);

    // Recent transactions sorted newest first
    const recentTransactions = [...currentTxs]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);

    // Last 6 months Income vs Expense series
    const monthlySeries: MonthlyComparisonPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
      const mTxs = filterByRange(transactions, mStart, mEnd);
      const inc = sumByType(mTxs, 'income');
      const exp = sumByType(mTxs, 'expense');
      monthlySeries.push({
        month: mStart.toLocaleDateString('en-US', { month: 'short' }),
        income: inc,
        expense: exp,
        net: inc - exp,
      });
    }

    return {
      totalBalance,
      totalIncome,
      totalExpense,
      balanceChange,
      incomeChange,
      expenseChange,
      comparisonLabel,
      expenseBreakdown,
      incomeBreakdown,
      recentTransactions,
      monthlySeries,
      transactionCount: currentTxs.length,
    };
  }, [transactions, period]);
}
