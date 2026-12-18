/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Loader2 } from 'lucide-react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FinanceProvider } from './context/FinanceContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppLayout } from './layouts/AppLayout';
import { AddTransactionPage } from './pages/AddTransactionPage';
import { AuthPage } from './pages/AuthPage';
import { BudgetPage } from './pages/BudgetPage';
import { DashboardPage } from './pages/DashboardPage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { TypeHistoryPage } from './pages/TypeHistoryPage';

function AuthenticatedRoutes() {
  const { session, authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F7F6] dark:bg-[#090B0A] text-neutral-600 dark:text-neutral-300 flex flex-col items-center justify-center gap-3">
        <Loader2 size={28} className="animate-spin text-emerald-500" />
        <p className="text-sm font-medium">Checking session...</p>
      </div>
    );
  }

  if (!session) {
    return <AuthPage />;
  }

  return (
    <FinanceProvider>
      <BrowserRouter>
        <AppLayout>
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
        </AppLayout>
      </BrowserRouter>
    </FinanceProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AuthenticatedRoutes />
      </AuthProvider>
    </ThemeProvider>
  );
}
