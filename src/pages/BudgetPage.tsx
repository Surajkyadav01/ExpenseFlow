import { AlertTriangle, CheckCircle2, Loader2, PieChart, Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { BudgetCard } from '../components/BudgetCard';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import { Budget, ExpenseCategory } from '../types/finance';
import { CURRENCIES, EXPENSE_CATEGORIES } from '../utils/categories';
import { formatCurrency } from '../utils/formatters';
import { MAX_AMOUNT, isFinitePositiveAmount } from '../utils/security';

export function BudgetPage() {
  const { transactions, budgets, profile, saveBudget, deleteBudget } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory>('Food & Dining');
  const [limitInput, setLimitInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [budgetToDelete, setBudgetToDelete] = useState<Budget | null>(null);

  const currentMonthSpentByCategory = useMemo(() => {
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
    const map = new Map<string, number>();

    transactions
      .filter((t) => {
        if (t.type !== 'expense') return false;
        const ms = new Date(t.date).getTime();
        return !Number.isNaN(ms) && ms >= monthStartMs && ms <= monthEndMs;
      })
      .forEach((t) => {
        const next = Math.round(((map.get(t.category) || 0) + t.amount) * 100) / 100;
        map.set(t.category, next);
      });

    return map;
  }, [transactions]);

  const totalBudget = useMemo(
    () => Math.round(budgets.reduce((sum, b) => sum + b.limit, 0) * 100) / 100,
    [budgets]
  );

  // Total spent across budgeted categories vs total monthly spent
  const totalBudgetedSpent = useMemo(
    () =>
      Math.round(
        budgets.reduce(
          (sum, b) => sum + (currentMonthSpentByCategory.get(b.category) || 0),
          0
        ) * 100
      ) / 100,
    [budgets, currentMonthSpentByCategory]
  );

  const totalMonthExpenses = useMemo(
    () =>
      Math.round(
        Array.from(currentMonthSpentByCategory.values()).reduce(
          (sum, val) => sum + val,
          0
        ) * 100
      ) / 100,
    [currentMonthSpentByCategory]
  );

  const remainingTotal = Math.round((totalBudget - totalBudgetedSpent) * 100) / 100;
  const overallPct = totalBudget > 0 ? (totalBudgetedSpent / totalBudget) * 100 : 0;
  const isOverTotal = remainingTotal < 0;
  const isWarnTotal = !isOverTotal && overallPct >= 75;

  const openAddModal = () => {
    setEditingBudget(null);
    const unusedCategory =
      EXPENSE_CATEGORIES.find((cat) => !budgets.some((b) => b.category === cat)) ||
      EXPENSE_CATEGORIES[0];
    setSelectedCategory(unusedCategory);
    setLimitInput('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (budget: Budget) => {
    setEditingBudget(budget);
    setSelectedCategory(budget.category);
    setLimitInput(String(budget.limit));
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    const parsed = Math.round(Number(limitInput) * 100) / 100;
    if (!limitInput.trim() || !isFinitePositiveAmount(parsed)) {
      setFormError(`Please enter a valid limit between 0.01 and ${MAX_AMOUNT.toLocaleString()}.`);
      return;
    }
    setIsSaving(true);
    try {
      const ok = await saveBudget(
        selectedCategory,
        Math.round(parsed * 100) / 100,
        editingBudget?.id
      );
      if (ok) {
        setIsModalOpen(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const currencySymbol = CURRENCIES[profile.currency]?.symbol || '₹';

  return (
    <div className="space-y-6">
      {/* Top Overview Card */}
      <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-[#F8FAFC]">
              Monthly Budget Summary
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
              Current month spending tracked across {budgets.length} budgeted{' '}
              {budgets.length === 1 ? 'category' : 'categories'}
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus size={16} strokeWidth={2.4} />
            <span>Add Budget</span>
          </button>
        </div>

        {/* Summary Numbers */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1B211E]">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Total Monthly Budget
            </p>
            <p className="mt-1.5 text-xl sm:text-2xl font-bold text-neutral-900 dark:text-[#F8FAFC] tabular-nums">
              {formatCurrency(totalBudget, profile.currency)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1B211E]">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Total Spent (Budgeted)
            </p>
            <p className="mt-1.5 text-xl sm:text-2xl font-bold text-neutral-900 dark:text-[#F8FAFC] tabular-nums">
              {formatCurrency(totalBudgetedSpent, profile.currency)}
            </p>
            {totalMonthExpenses > totalBudgetedSpent && (
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                All expenses: {formatCurrency(totalMonthExpenses, profile.currency)}
              </p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1B211E]">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {isOverTotal ? 'Over Budget' : 'Remaining Budget'}
            </p>
            <p
              className={`mt-1.5 text-xl sm:text-2xl font-bold tabular-nums ${
                isOverTotal
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-[#22C55E]'
              }`}
            >
              {formatCurrency(Math.abs(remainingTotal), profile.currency)}
            </p>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-2">
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                isOverTotal
                  ? 'text-red-600 dark:text-red-400'
                  : isWarnTotal
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-[#22C55E]'
              }`}
            >
              {isOverTotal || isWarnTotal ? (
                <AlertTriangle size={14} aria-hidden="true" />
              ) : (
                <CheckCircle2 size={14} aria-hidden="true" />
              )}
              {isOverTotal
                ? 'Overall budget exceeded'
                : isWarnTotal
                ? 'Approaching overall monthly limit'
                : 'Overall spending is within budget'}
            </span>
            <span className="font-semibold text-neutral-700 dark:text-neutral-300 tabular-nums">
              {overallPct.toFixed(1)}% used
            </span>
          </div>

          <div
            className="h-3 w-full rounded-full bg-neutral-100 dark:bg-[#1B211E] overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.round(overallPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall monthly budget usage"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isOverTotal
                  ? 'bg-red-500'
                  : isWarnTotal
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, overallPct))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Budgets Grid */}
      {budgets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {budgets.map((budget) => (
            <BudgetCard
              key={budget.id}
              budget={budget}
              spent={currentMonthSpentByCategory.get(budget.category) || 0}
              currency={profile.currency}
              onEdit={openEditModal}
              onDelete={(b) => setBudgetToDelete(b)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<PieChart size={22} />}
          title="No category budgets configured"
          description="Set monthly spending limits for your key categories to track progress and receive threshold alerts."
          actionLabel="Create First Budget"
          onAction={openAddModal}
        />
      )}

      {/* Add / Edit Budget Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingBudget ? 'Edit Category Budget' : 'Add Category Budget'}
        maxWidthClass="sm:max-w-md"
      >
        <form onSubmit={handleSaveBudget} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="budget-category"
              className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
            >
              Expense Category
            </label>
            <select
              id="budget-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as ExpenseCategory)}
              className="w-full h-11 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-sm text-neutral-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="budget-limit"
              className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
            >
              Monthly Limit ({profile.currency})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-semibold text-neutral-500 dark:text-neutral-400 pointer-events-none">
                {currencySymbol}
              </span>
              <input
                id="budget-limit"
                type="number"
                inputMode="decimal"
                min="1"
                max={MAX_AMOUNT}
                step="100"
                placeholder="5000"
                value={limitInput}
                onChange={(e) => {
                  setLimitInput(e.target.value);
                  if (formError) setFormError(null);
                }}
                className="w-full h-11 pl-9 pr-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-base font-semibold tabular-nums text-neutral-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
              />
            </div>
            {formError && (
              <p className="mt-1 text-xs text-red-500 font-medium">{formError}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-200 dark:border-[#232A26] text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#1B211E] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              {isSaving && <Loader2 size={15} className="animate-spin" />}
              <span>{isSaving ? 'Saving...' : 'Save Budget'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Budget Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(budgetToDelete)}
        onClose={() => setBudgetToDelete(null)}
        onConfirm={() => {
          if (budgetToDelete) deleteBudget(budgetToDelete.id);
        }}
        title="Remove Category Budget"
        message={
          budgetToDelete
            ? `Remove the monthly budget limit for ${budgetToDelete.category}? Your recorded transactions will remain intact.`
            : ''
        }
        confirmLabel="Remove"
      />
    </div>
  );
}
