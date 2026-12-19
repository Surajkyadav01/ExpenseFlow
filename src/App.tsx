/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Loader2 } from 'lucide-react';
import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FinanceProvider } from './context/FinanceContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppLayout } from './layouts/AppLayout';
import { DashboardPage } from './pages/DashboardPage';

const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const TransactionsPage = lazy(() =>
  import('./pages/TransactionsPage').then((m) => ({ default: m.TransactionsPage }))
);
const TypeHistoryPage = lazy(() =>
  import('./pages/TypeHistoryPage').then((m) => ({ default: m.TypeHistoryPage }))
);
const AddTransactionPage = lazy(() =>
  import('./pages/AddTransactionPage').then((m) => ({ default: m.AddTransactionPage }))
);
const BudgetPage = lazy(() =>
  import('./pages/BudgetPage').then((m) => ({ default: m.BudgetPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function RouteFallback() {
  return (
    <div className="py-16 flex items-center justify-center text-neutral-500 dark:text-neutral-400">
      <Loader2 size={24} className="animate-spin text-emerald-500" />
    </div>
  );
}

function AuthenticatedRoutes() {
  const { session, authLoading, isPasswordRecovery } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F7F6] dark:bg-[#090B0A] text-neutral-600 dark:text-neutral-300 flex flex-col items-center justify-center gap-3">
        <Loader2 size={28} className="animate-spin text-emerald-500" />
        <p className="text-sm font-medium">Checking session...</p>
      </div>
    );
  }

  if (!session || isPasswordRecovery) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#F5F7F6] dark:bg-[#090B0A] flex items-center justify-center">
            <Loader2 size={28} className="animate-spin text-emerald-500" />
          </div>
        }
      >
        <AuthPage recoveryMode={isPasswordRecovery} />
      </Suspense>
    );
  }

  return (
    <FinanceProvider>
      <BrowserRouter>
        <AppLayout>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/income" element={<TypeHistoryPage key="income" type="income" />} />
              <Route path="/expense" element={<TypeHistoryPage key="expense" type="expense" />} />
              <Route path="/add" element={<AddTransactionPage />} />
              <Route path="/budget" element={<BudgetPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AppLayout>
      </BrowserRouter>
    </FinanceProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AuthenticatedRoutes />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
