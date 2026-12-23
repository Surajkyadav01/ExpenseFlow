import { getCurrentMonthKey } from '../services/financeService';
import { Budget, Transaction, UserProfile } from '../types/finance';
import { CURRENCIES, getCategoryMeta } from './categories';
import { formatCurrency } from './formatters';
import { isSafeHexColor } from './security';

export interface ReportCategoryRow {
  category: string;
  amount: number;
  count: number;
  percentage: number;
  color: string;
  budgetLimit?: number;
  budgetUsedPct?: number;
}

export interface CompiledMonthlyReport {
  monthKey: string;
  monthLabel: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  savingsRate: number | null;
  transactionCount: number;
  incomeCount: number;
  expenseCount: number;
  incomeBreakdown: ReportCategoryRow[];
  expenseBreakdown: ReportCategoryRow[];
  transactions: Transaction[];
}

export function getMonthKeyFromDate(dateInput: string | Date): string | null {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${month}`;
}

export function formatMonthLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const date = new Date(year, monthIndex, 1);
  if (Number.isNaN(date.getTime())) return monthKey;
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function getAvailableReportMonths(transactions: Transaction[]): string[] {
  const monthSet = new Set<string>([getCurrentMonthKey()]);
  for (const tx of transactions) {
    const key = getMonthKeyFromDate(tx.date);
    if (key) monthSet.add(key);
  }
  return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
}

export function compileMonthlyReport(
  transactions: Transaction[],
  budgets: Budget[],
  monthKey: string
): CompiledMonthlyReport {
  const currentMonth = getCurrentMonthKey();

  const monthTransactions = transactions
    .filter((tx) => getMonthKeyFromDate(tx.date) === monthKey)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  let totalIncome = 0;
  let totalExpense = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  const incomeMap = new Map<string, { amount: number; count: number }>();
  const expenseMap = new Map<string, { amount: number; count: number }>();

  for (const tx of monthTransactions) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
      incomeCount += 1;
      const existing = incomeMap.get(tx.category) ?? { amount: 0, count: 0 };
      incomeMap.set(tx.category, {
        amount: existing.amount + tx.amount,
        count: existing.count + 1,
      });
    } else {
      totalExpense += tx.amount;
      expenseCount += 1;
      const existing = expenseMap.get(tx.category) ?? { amount: 0, count: 0 };
      expenseMap.set(tx.category, {
        amount: existing.amount + tx.amount,
        count: existing.count + 1,
      });
    }
  }

  const roundMoney = (val: number): number => {
    const r = Math.round(val * 100) / 100;
    return Object.is(r, -0) ? 0 : r;
  };
  totalIncome = roundMoney(totalIncome);
  totalExpense = roundMoney(totalExpense);

  const incomeBreakdown: ReportCategoryRow[] = Array.from(incomeMap.entries())
    .map(([category, stats]) => {
      const amount = roundMoney(stats.amount);
      return {
        category,
        amount,
        count: stats.count,
        percentage: totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0,
        color: getCategoryMeta(category).color,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const expenseBreakdown: ReportCategoryRow[] = Array.from(expenseMap.entries())
    .map(([category, stats]) => {
      const amount = roundMoney(stats.amount);
      const matchedBudget = budgets.find(
        (b) =>
          b.category === category &&
          (b.month ? b.month === monthKey : monthKey === currentMonth)
      );
      const budgetLimit = matchedBudget ? matchedBudget.limit : undefined;
      const budgetUsedPct =
        budgetLimit && budgetLimit > 0
          ? Math.round((amount / budgetLimit) * 100)
          : undefined;

      return {
        category,
        amount,
        count: stats.count,
        percentage:
          totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
        color: getCategoryMeta(category).color,
        budgetLimit,
        budgetUsedPct,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const netBalance = roundMoney(totalIncome - totalExpense);
  const savingsRate =
    totalIncome > 0 ? Math.round((netBalance / totalIncome) * 100) : null;

  return {
    monthKey,
    monthLabel: formatMonthLabel(monthKey),
    totalIncome,
    totalExpense,
    netBalance,
    savingsRate,
    transactionCount: monthTransactions.length,
    incomeCount,
    expenseCount,
    incomeBreakdown,
    expenseBreakdown,
    transactions: monthTransactions,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatReportDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function buildPrintableReportHtml(
  report: CompiledMonthlyReport,
  profile: UserProfile
): string {
  const currency = profile.currency || 'INR';
  const currencyCfg = CURRENCIES[currency] || CURRENCIES.INR;
  const generatedAt = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const accountName = escapeHtml(profile.name || 'Account Holder');
  const accountEmail = escapeHtml(profile.email || '');
  const monthLabel = escapeHtml(report.monthLabel);

  const incomeRowsHtml =
    report.incomeBreakdown.length === 0
      ? `<tr><td colspan="4" class="empty-cell">No income recorded in ${monthLabel}.</td></tr>`
      : report.incomeBreakdown
          .map(
            (row) => `
            <tr>
              <td><span class="cat-dot" style="background:${isSafeHexColor(row.color)}"></span>${escapeHtml(row.category)}</td>
              <td class="num">${row.count}</td>
              <td class="num">${row.percentage}%</td>
              <td class="num pos">+${escapeHtml(formatCurrency(row.amount, currency))}</td>
            </tr>`
          )
          .join('');

  const expenseRowsHtml =
    report.expenseBreakdown.length === 0
      ? `<tr><td colspan="5" class="empty-cell">No expenses recorded in ${monthLabel}.</td></tr>`
      : report.expenseBreakdown
          .map((row) => {
            const budgetText =
              row.budgetLimit !== undefined
                ? `${escapeHtml(formatCurrency(row.budgetLimit, currency))} (${row.budgetUsedPct ?? 0}%)`
                : '—';
            return `
            <tr>
              <td><span class="cat-dot" style="background:${isSafeHexColor(row.color)}"></span>${escapeHtml(row.category)}</td>
              <td class="num">${row.count}</td>
              <td class="num">${row.percentage}%</td>
              <td class="num muted">${budgetText}</td>
              <td class="num neg">-${escapeHtml(formatCurrency(row.amount, currency))}</td>
            </tr>`;
          })
          .join('');

  const ledgerRowsHtml =
    report.transactions.length === 0
      ? `<tr><td colspan="5" class="empty-cell">No transactions recorded in ${monthLabel}.</td></tr>`
      : report.transactions
          .map((tx) => {
            const isIncome = tx.type === 'income';
            const signedAmount = `${isIncome ? '+' : '-'}${formatCurrency(tx.amount, currency)}`;
            const noteHtml = tx.notes
              ? `<div class="tx-note">${escapeHtml(tx.notes)}</div>`
              : '';
            return `
            <tr>
              <td class="nowrap muted">${escapeHtml(formatReportDate(tx.date))}</td>
              <td>
                <div class="tx-title">${escapeHtml(tx.title)}</div>
                ${noteHtml}
              </td>
              <td>${escapeHtml(tx.category)}</td>
              <td class="muted">${escapeHtml(tx.paymentMethod)}</td>
              <td class="num ${isIncome ? 'pos' : 'neg'}">${escapeHtml(signedAmount)}</td>
            </tr>`;
          })
          .join('');

  const savingsDisplay =
    report.savingsRate === null ? '—' : `${report.savingsRate}%`;
  const netPrefix = report.netBalance > 0 ? '+' : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none';" />
  <title>ExpenseFlow Monthly Report — ${monthLabel}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #111827;
      background: #f3f4f6;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      max-width: 820px;
      margin: 0 auto 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .toolbar-note {
      font-size: 13px;
      color: #4b5563;
    }
    .print-btn {
      appearance: none;
      border: 1px solid #059669;
      background: #059669;
      color: #ffffff;
      font-size: 13px;
      font-weight: 600;
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 36px 40px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      padding-bottom: 20px;
      border-bottom: 2px solid #111827;
    }
    .brand {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin: 0;
    }
    .brand span { color: #059669; }
    .report-title {
      font-size: 13px;
      color: #4b5563;
      margin-top: 2px;
    }
    .meta-right {
      text-align: right;
      font-size: 12px;
      color: #4b5563;
    }
    .meta-right strong {
      display: block;
      font-size: 15px;
      color: #111827;
      margin-bottom: 2px;
    }
    .account-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px 20px;
      padding: 12px 0;
      border-bottom: 1px solid #e5e7eb;
      font-size: 12px;
      color: #4b5563;
    }
    .account-bar strong { color: #111827; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin: 22px 0 28px;
      break-inside: avoid;
    }
    .kpi {
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 12px 14px;
      background: #fafafa;
    }
    .kpi-label {
      font-size: 11px;
      font-weight: 600;
      color: #6b7280;
      margin-bottom: 4px;
    }
    .kpi-val {
      font-size: 18px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: #111827;
    }
    .kpi-sub {
      font-size: 11px;
      color: #6b7280;
      margin-top: 2px;
    }
    h2 {
      font-size: 14px;
      font-weight: 700;
      color: #111827;
      margin: 24px 0 10px;
      padding-bottom: 6px;
      border-bottom: 1px solid #e5e7eb;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
      margin-bottom: 8px;
    }
    th {
      text-align: left;
      font-size: 11px;
      font-weight: 600;
      color: #6b7280;
      padding: 8px 8px;
      border-bottom: 1px solid #d1d5db;
    }
    td {
      padding: 8px 8px;
      border-bottom: 1px solid #f3f4f6;
      vertical-align: top;
    }
    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    th.num { text-align: right; }
    .nowrap { white-space: nowrap; }
    .muted { color: #6b7280; }
    .pos { color: #059669; font-weight: 600; }
    .neg { color: #dc2626; font-weight: 600; }
    .cat-dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 999px;
      margin-right: 7px;
      vertical-align: middle;
    }
    .tx-title { font-weight: 500; color: #111827; }
    .tx-note { font-size: 11px; color: #6b7280; margin-top: 1px; }
    .empty-cell { text-align: center; color: #6b7280; padding: 18px 8px; }
    .section-block { break-inside: avoid; }
    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #e5e7eb;
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #6b7280;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none; }
      .sheet { border: none; border-radius: 0; padding: 0; max-width: none; }
    }
    @media (max-width: 640px) {
      .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .sheet { padding: 20px; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span class="toolbar-note">ExpenseFlow Printable Monthly Statement · ${monthLabel}</span>
    <button type="button" class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>

  <main class="sheet">
    <div class="header">
      <div>
        <p class="brand">Expense<span>Flow</span></p>
        <div class="report-title">Monthly Financial Report</div>
      </div>
      <div class="meta-right">
        <strong>${monthLabel}</strong>
        <div>Generated ${escapeHtml(generatedAt)}</div>
      </div>
    </div>

    <div class="account-bar">
      <div>Account: <strong>${accountName}</strong>${accountEmail ? ` (${accountEmail})` : ''}</div>
      <div>Currency: <strong>${escapeHtml(currencyCfg.code)} (${escapeHtml(currencyCfg.symbol)})</strong> · Entries: <strong>${report.transactionCount}</strong></div>
    </div>

    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi-label">Total Income</div>
        <div class="kpi-val pos">+${escapeHtml(formatCurrency(report.totalIncome, currency))}</div>
        <div class="kpi-sub">${report.incomeCount} ${report.incomeCount === 1 ? 'entry' : 'entries'}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Total Expenses</div>
        <div class="kpi-val neg">-${escapeHtml(formatCurrency(report.totalExpense, currency))}</div>
        <div class="kpi-sub">${report.expenseCount} ${report.expenseCount === 1 ? 'entry' : 'entries'}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Net Balance</div>
        <div class="kpi-val">${escapeHtml(netPrefix + formatCurrency(report.netBalance, currency))}</div>
        <div class="kpi-sub">${report.netBalance >= 0 ? 'Net surplus' : 'Net deficit'}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Savings Rate</div>
        <div class="kpi-val">${escapeHtml(savingsDisplay)}</div>
        <div class="kpi-sub">${report.savingsRate === null ? 'No income logged' : 'Of monthly income'}</div>
      </div>
    </div>

    <div class="section-block">
      <h2>Income Breakdown by Source</h2>
      <table>
        <thead>
          <tr>
            <th>Category</th>
            <th class="num">Entries</th>
            <th class="num">Share</th>
            <th class="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${incomeRowsHtml}
        </tbody>
      </table>
    </div>

    <div class="section-block">
      <h2>Expense Breakdown by Category</h2>
      <table>
        <thead>
          <tr>
            <th>Category</th>
            <th class="num">Entries</th>
            <th class="num">Share</th>
            <th class="num">Monthly Budget</th>
            <th class="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${expenseRowsHtml}
        </tbody>
      </table>
    </div>

    <div>
      <h2>Itemized Transactions (${report.transactionCount})</h2>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Category</th>
            <th>Method</th>
            <th class="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${ledgerRowsHtml}
        </tbody>
      </table>
    </div>

    <div class="footer">
      <span>ExpenseFlow Personal Finance</span>
      <span>Statement for ${monthLabel}</span>
    </div>
  </main>
</body>
</html>`;
}
