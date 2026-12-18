import { RotateCcw } from 'lucide-react';
import { DateRangePreset, PaymentMethod, SortOrder } from '../types/finance';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS } from '../utils/categories';

interface FilterPanelProps {
  category: string;
  onCategoryChange: (cat: string) => void;
  paymentMethod: string;
  onPaymentMethodChange: (method: string) => void;
  dateRange: DateRangePreset;
  onDateRangeChange: (preset: DateRangePreset) => void;
  customStart: string;
  onCustomStartChange: (val: string) => void;
  customEnd: string;
  onCustomEndChange: (val: string) => void;
  sortOrder: SortOrder;
  onSortOrderChange: (sort: SortOrder) => void;
  onResetFilters: () => void;
}

const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export function FilterPanel({
  category,
  onCategoryChange,
  paymentMethod,
  onPaymentMethodChange,
  dateRange,
  onDateRangeChange,
  customStart,
  onCustomStartChange,
  customEnd,
  onCustomEndChange,
  sortOrder,
  onSortOrderChange,
  onResetFilters,
}: FilterPanelProps) {
  const selectClass =
    'w-full h-10 px-3 rounded-xl bg-neutral-50 dark:bg-[#1B211E] border border-neutral-200 dark:border-[#232A26] text-sm text-neutral-900 dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500';

  return (
    <div className="rounded-2xl bg-white dark:bg-[#141816] border border-neutral-200 dark:border-[#232A26] p-4 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className={selectClass}
          >
            <option value="all">All Categories</option>
            {ALL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-payment"
            className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
          >
            Payment Method
          </label>
          <select
            id="filter-payment"
            value={paymentMethod}
            onChange={(e) => onPaymentMethodChange(e.target.value as PaymentMethod | 'all')}
            className={selectClass}
          >
            <option value="all">All Methods</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-date"
            className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
          >
            Date Range
          </label>
          <select
            id="filter-date"
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value as DateRangePreset)}
            className={selectClass}
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="month">This Month</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-sort"
            className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
          >
            Sort By
          </label>
          <select
            id="filter-sort"
            value={sortOrder}
            onChange={(e) => onSortOrderChange(e.target.value as SortOrder)}
            className={selectClass}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="highest">Highest Amount</option>
            <option value="lowest">Lowest Amount</option>
          </select>
        </div>
      </div>

      {dateRange === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
          <div>
            <label
              htmlFor="custom-start-date"
              className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
            >
              From Date
            </label>
            <input
              id="custom-start-date"
              type="date"
              value={customStart}
              onChange={(e) => onCustomStartChange(e.target.value)}
              className={selectClass}
            />
          </div>
          <div>
            <label
              htmlFor="custom-end-date"
              className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5"
            >
              To Date
            </label>
            <input
              id="custom-end-date"
              type="date"
              value={customEnd}
              onChange={(e) => onCustomEndChange(e.target.value)}
              className={selectClass}
            />
          </div>
        </div>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#1B211E] transition-colors cursor-pointer"
        >
          <RotateCcw size={13} />
          <span>Reset Filters</span>
        </button>
      </div>
    </div>
  );
}
