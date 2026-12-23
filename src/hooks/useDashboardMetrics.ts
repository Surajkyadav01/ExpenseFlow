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
    const startOfThisMonthMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const endOfThisMonthMs = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
    const startOfLastMonthMs = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
    const endOfLastMonthMs = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime();
    const startOfTwoMonthsAgoMs = new Date(now.getFullYear(), now.getMonth() - 2, 1).getTime();
    const endOfTwoMonthsAgoMs = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59, 999).getTime();
    const startOfPrev3MonthsMs = new Date(now.getFullYear(), now.getMonth() - 5, 1).getTime();
    const endOfPrev3MonthsMs = new Date(now.getFullYear(), now.getMonth() - 2, 0, 23, 59, 59, 999).getTime();

    const roundMoney = (val: number): number => {
      const r = Math.round(val * 100) / 100;
      return Object.is(r, -0) ? 0 : r;
    };

    let currentStart = -Infinity;
    let currentEnd = Infinity;
    let prevStart = -Infinity;
    let prevEnd = -Infinity;
    let comparisonLabel = 'from last month';

    if (period === 'this_month') {
      currentStart = startOfThisMonthMs;
      currentEnd = endOfThisMonthMs;
      prevStart = startOfLastMonthMs;
      prevEnd = endOfLastMonthMs;
      comparisonLabel = 'from last month';
    } else if (period === 'last_month') {
      currentStart = startOfLastMonthMs;
      currentEnd = endOfLastMonthMs;
      prevStart = startOfTwoMonthsAgoMs;
      prevEnd = endOfTwoMonthsAgoMs;
      comparisonLabel = 'from prior month';
    } else if (period === 'last_3_months') {
      currentStart = startOfTwoMonthsAgoMs;
      currentEnd = endOfThisMonthMs;
      prevStart = startOfPrev3MonthsMs;
      prevEnd = endOfPrev3MonthsMs;
      comparisonLabel = 'from prior 3 mos';
    } else {
      comparisonLabel = 'overall total';
    }

    // Prepare 6-month bucket descriptors once
    const monthBuckets = Array.from({ length: 6 }, (_, idx) => {
      const i = 5 - idx;
      const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
      return {
        month: mStart.toLocaleDateString('en-US', { month: 'short' }),
        startMs: mStart.getTime(),
        endMs: mEnd.getTime(),
        income: 0,
        expense: 0,
      };
    });
    const sixMonthStartMs = monthBuckets[0].startMs;
    const sixMonthEndMs = monthBuckets[5].endMs;

    let totalIncome = 0;
    let totalExpense = 0;
    let prevIncome = 0;
    let prevExpense = 0;
    let prevCount = 0;

    const expenseMap = new Map<string, number>();
    const incomeMap = new Map<string, number>();
    const currentTxsWithTime: Array<{ tx: Transaction; time: number }> = [];

    for (const tx of transactions) {
      const time = new Date(tx.date).getTime();
      if (Number.isNaN(time)) continue;
      const amount = Number.isFinite(tx.amount) ? tx.amount : 0;
      const isIncome = tx.type === 'income';

      if (time >= currentStart && time <= currentEnd) {
        currentTxsWithTime.push({ tx, time });
        if (isIncome) {
          totalIncome += amount;
          incomeMap.set(tx.category, (incomeMap.get(tx.category) || 0) + amount);
        } else {
          totalExpense += amount;
          expenseMap.set(tx.category, (expenseMap.get(tx.category) || 0) + amount);
        }
      }

      if (period !== 'all_time' && time >= prevStart && time <= prevEnd) {
        prevCount += 1;
        if (isIncome) prevIncome += amount;
        else prevExpense += amount;
      }

      if (time >= sixMonthStartMs && time <= sixMonthEndMs) {
        for (const bucket of monthBuckets) {
          if (time >= bucket.startMs && time <= bucket.endMs) {
            if (isIncome) bucket.income += amount;
            else bucket.expense += amount;
            break;
          }
        }
      }
    }

    totalIncome = roundMoney(totalIncome);
    totalExpense = roundMoney(totalExpense);
    prevIncome = roundMoney(prevIncome);
    prevExpense = roundMoney(prevExpense);
    const totalBalance = roundMoney(totalIncome - totalExpense);
    const prevBalance = roundMoney(prevIncome - prevExpense);

    const calcPctChange = (current: number, previous: number): number | null => {
      if (period === 'all_time' || prevCount === 0) return null;
      if (previous === 0) return current > 0 ? 100 : 0;
      return ((current - previous) / Math.abs(previous)) * 100;
    };

    const balanceChange = calcPctChange(totalBalance, prevBalance);
    const incomeChange = calcPctChange(totalIncome, prevIncome);
    const expenseChange = calcPctChange(totalExpense, prevExpense);

    const expenseBreakdown: CategorySlice[] = Array.from(expenseMap.entries())
      .map(([category, amount]) => {
        const cleanAmount = roundMoney(amount);
        return {
          category,
          amount: cleanAmount,
          percentage: totalExpense > 0 ? (cleanAmount / totalExpense) * 100 : 0,
          color: getCategoryMeta(category).color,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const incomeBreakdown: CategorySlice[] = Array.from(incomeMap.entries())
      .map(([category, amount]) => {
        const cleanAmount = roundMoney(amount);
        return {
          category,
          amount: cleanAmount,
          percentage: totalIncome > 0 ? (cleanAmount / totalIncome) * 100 : 0,
          color: getCategoryMeta(category).color,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const recentTransactions = currentTxsWithTime
      .sort((a, b) => b.time - a.time)
      .slice(0, 5)
      .map((item) => item.tx);

    const monthlySeries: MonthlyComparisonPoint[] = monthBuckets.map((b) => {
      const income = roundMoney(b.income);
      const expense = roundMoney(b.expense);
      return {
        month: b.month,
        income,
        expense,
        net: roundMoney(income - expense),
      };
    });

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
      transactionCount: currentTxsWithTime.length,
    };
  }, [transactions, period]);
}
