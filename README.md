# ExpenseFlow — Personal Finance Tracker

ExpenseFlow is a responsive, mobile-first personal finance web application for tracking income, expenses, monthly category budgets, and cash flow analytics. Built with **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Supabase** (Authentication + PostgreSQL with Row-Level Security).

---

## Key Features

### 1. Authentication & Security
- **Email & Password Sign In / Sign Up**: Clean authentication screen (`AuthPage`) with inline validation, password visibility toggle, and loading states.
- **Session-Gated Access**: The dashboard and financial data remain hidden until the user signs in with an active Supabase session.
- **Profile Auto-Provisioning**: Sign-up passes `full_name` in user metadata so the Supabase database trigger populates the `profiles` table.
- **Row-Level Security (RLS)**: Every query and mutation for `profiles`, `transactions`, and `budgets` is strictly scoped to the authenticated user (`user_id = session.user.id`).

### 2. Financial Dashboard (`/`)
- **Period Selector**: Switch all dashboard metrics and charts between **This Month**, **Last Month**, **Last 3 Months**, and **All Time**.
- **Summary KPI Cards**:
  - **Total Balance** (`Total Income - Total Expense`) with percentage comparison vs. the previous period.
  - **Total Income** & **Total Expense** cards — clicking either card opens its dedicated detailed breakdown and full history page (`/income` or `/expense`).
- **Interactive Overview Donut Chart (`Balance | Income | Expense`)**:
  - Opens in **Balance Overview** by default (showing Net Balance, Total Income, Total Expense, and savings rate).
  - Switch tabs to inspect **Income Overview** by source or **Expense Overview** by category.
- **6-Month Cash Flow Analytics**:
  - Toggle between a **6-Month Income vs Expense Bar Chart** and a **Spending Trend Area Chart**.
- **Recent Transactions**: Displays the latest 5 entries for the active period with quick navigation to the full ledger.

### 3. Dedicated Income & Expense History Pages (`/income`, `/expense`)
- Accessible directly by clicking the **Total Income** or **Total Expense** cards on the Dashboard.
- **Summary Metrics**: Active period total, all-time total, top income source / top spending category, and average amount per entry.
- **Interactive Category Breakdown**: Click any category card or slice to filter the history list to that specific source or category.
- **Full History Controls**: Period selector, live search, category filter, sorting (`Newest`, `Oldest`, `Highest`, `Lowest`), and inline Edit / Delete actions.

### 4. Transactions Management (`/transactions`)
- **Search & Multi-Criteria Filtering**: Search by title, category, payment method, or notes; filter by type (`All`, `Income`, `Expense`), category, payment method (`UPI`, `Debit Card`, `Credit Card`, `Bank Transfer`, `Cash`), and date range (`All Dates`, `Today`, `Last 7 Days`, `This Month`, or custom start/end dates).
- **Date-Grouped Ledger**: Transactions are grouped into `Today`, `Yesterday`, and formatted calendar dates with daily net totals.
- **Full CRUD with Confirmation**: Create, edit, and delete transactions with confirmation dialogs before destructive actions.

### 5. Add & Edit Transactions (`/add` & Global Modal / Mobile Sheet)
- Dedicated `/add` route paired with a desktop **Month Snapshot** sidebar, plus a quick-entry **Modal** (desktop) / **Bottom Sheet** (mobile) accessible from anywhere via the header button or bottom navigation `+` CTA.
- Dynamic category lists for **Income** (`Salary`, `Freelance`, `Business`, `Investment`, `Other Income`) and **Expense** (`Food & Dining`, `Transportation`, `Shopping`, `Entertainment`, `Bills & Utilities`, `Healthcare`, `Education`, `Travel`, `Other Expenses`).

### 6. Monthly Budget Management (`/budget`)
- Set and edit monthly spending limits per expense category for the current month (`YYYY-MM`).
- Live progress bars dynamically calculated from the current month's expenses, with clear **On Track**, **Approaching Limit** (>= 75%), and **Budget Exceeded** (>= 100%) indicators.
- Notification tray automatically surfaces budget threshold alerts and recent activity.

### 7. Profile, Settings & Theme (`/settings`)
- **Light Mode & Dark Mode**: Defaults to **Light Mode** for first-time visitors, with instant theme toggling in both the header and Settings (persisted in `localStorage` without flash on load).
- **Profile & Currency**: Update your display name and primary currency (`INR ₹`, `USD $`, `EUR €`, `GBP £`) synced directly to Supabase `profiles`.
- **CSV Export**: Download your complete transaction history as a `.csv` file.
- **Logout**: Sign out cleanly from either the Settings page or the sidebar footer.

### 8. Responsive Navigation
- **Desktop**: Full-width layout with a collapsible left **Sidebar** (toggleable open/closed from the top menu button) and a sticky top **Header**.
- **Mobile**: Compact sticky top bar and a fixed **Bottom Navigation** bar with a centered **Add Transaction (`+`)** action button.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 + TypeScript + Vite |
| Styling | Tailwind CSS v4 |
| Routing | React Router (`react-router-dom`) |
| Charts | Recharts |
| Icons | Lucide React |
| Backend / Auth / DB | Supabase (`@supabase/supabase-js`) |

---

## How the App Works

1. **Authentication Gate (`AuthContext` & `App.tsx`)**: On startup, the app checks `supabase.auth.getSession()` and subscribes to `onAuthStateChange`. Unauthenticated users see `AuthPage`; once signed in, the main `AppLayout` mounts.
2. **Data Fetching (`FinanceContext` & `financeService.ts`)**: Upon authentication, `FinanceProvider` fetches the user's `profiles` row, `transactions` list (ordered newest first), and current month `budgets` in parallel from Supabase.
3. **Dynamic Calculations (`useDashboardMetrics.ts`)**: All dashboard balances, period-over-period percentage deltas, category breakdowns, and 6-month cash flow series are computed dynamically from the live `transactions` state.
4. **Mutations**: Creating, editing, or deleting transactions, updating budgets, or saving profile/currency preferences writes directly to Supabase and updates local React state with toast feedback.

---

## Supabase Database Schema

This app expects the following tables in Supabase with Row-Level Security (RLS) enabled:

- **`profiles`**: `id` (uuid, PK referencing `auth.users`), `full_name` (text), `email` (text), `currency` (text)
- **`transactions`**: `id` (uuid, PK), `user_id` (uuid), `type` (`'income' | 'expense'`), `title` (text), `amount` (numeric), `category` (text), `payment_method` (text), `transaction_date` (timestamptz), `notes` (text, nullable)
- **`budgets`**: `id` (uuid, PK), `user_id` (uuid), `category` (text), `monthly_limit` (numeric), `month` (text, `'YYYY-MM'`)

---

## Project Structure

```text
src/
├── components/
│   ├── AddTransactionForm.tsx
│   ├── BudgetCard.tsx
│   ├── CategoryIcon.tsx
│   ├── ConfirmationDialog.tsx
│   ├── DonutChart.tsx
│   ├── EmptyState.tsx
│   ├── FilterPanel.tsx
│   ├── IncomeExpenseChart.tsx
│   ├── Modal.tsx
│   ├── SearchBar.tsx
│   ├── SummaryCard.tsx
│   ├── ThemeToggle.tsx
│   ├── ToastContainer.tsx
│   ├── TransactionItem.tsx
│   └── TransactionList.tsx
├── context/
│   ├── AuthContext.tsx
│   ├── FinanceContext.tsx
│   └── ThemeContext.tsx
├── hooks/
│   └── useDashboardMetrics.ts
├── layouts/
│   ├── AppLayout.tsx
│   ├── BottomNavigation.tsx
│   ├── Header.tsx
│   └── Sidebar.tsx
├── lib/
│   └── supabase.ts
├── pages/
│   ├── AddTransactionPage.tsx
│   ├── AuthPage.tsx
│   ├── BudgetPage.tsx
│   ├── DashboardPage.tsx
│   ├── SettingsPage.tsx
│   ├── TransactionsPage.tsx
│   └── TypeHistoryPage.tsx
├── services/
│   └── financeService.ts
├── types/
│   └── finance.ts
├── utils/
│   ├── categories.ts
│   └── formatters.ts
├── App.tsx
├── index.css
└── main.tsx
```

---

## Local Setup & Scripts

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables** (optional override for `src/lib/supabase.ts`):
   Create a `.env.local` file if you want to supply custom Supabase credentials:
   ```env
   VITE_SUPABASE_URL="your-supabase-project-url"
   VITE_SUPABASE_PUBLISHABLE_KEY="your-supabase-publishable-key"
   ```

3. **Start the development server** (runs on port `3000`):
   ```bash
   npm run dev
   ```

4. **Type-check & build for production**:
   ```bash
   npm run lint
   npm run build
   ```
