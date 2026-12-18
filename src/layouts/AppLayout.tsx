import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import React, { Suspense, lazy, useEffect, useState } from 'react';
import { AddTransactionForm } from '../components/AddTransactionForm';
import { FinBotWidget } from '../components/FinBotWidget';
import { Modal } from '../components/Modal';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { ToastContainer } from '../components/ToastContainer';

const MonthlyReportModal = lazy(() =>
  import('../components/MonthlyReportModal').then((m) => ({
    default: m.MonthlyReportModal,
  }))
);
import { useFinance } from '../context/FinanceContext';
import { BottomNavigation } from './BottomNavigation';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

const SIDEBAR_STORAGE_KEY = 'expenseflow_sidebar_open';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const {
    isLoadingData,
    dataError,
    refreshData,
    isTransactionModalOpen,
    isReportModalOpen,
    editingTransaction,
    closeTransactionModal,
  } = useFinance();

  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isSidebarOpen));
    } catch {
      // ignore storage errors
    }
  }, [isSidebarOpen]);

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

  return (
    <div className="min-h-screen bg-[#F5F7F6] dark:bg-[#090B0A] text-neutral-900 dark:text-[#F8FAFC] transition-colors">
      <Sidebar isOpen={isSidebarOpen} onToggle={toggleSidebar} />

      <div
        className={`no-print-on-report flex flex-col min-h-screen transition-[padding] duration-200 ease-out ${
          isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
        }`}
      >
        <Header isSidebarOpen={isSidebarOpen} onToggleSidebar={toggleSidebar} />

        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10">
          {dataError && (
            <div
              role="alert"
              className="mb-5 rounded-2xl bg-red-500/10 border border-red-500/25 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-600 dark:text-red-400"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertCircle size={18} className="shrink-0" />
                <span className="font-medium">{dataError}</span>
              </div>
              <button
                type="button"
                onClick={refreshData}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw size={13} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {isLoadingData ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-neutral-500 dark:text-neutral-400">
              <Loader2 size={28} className="animate-spin text-emerald-500" />
              <p className="text-sm font-medium">Loading your financial data...</p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <BottomNavigation />

      <Modal
        isOpen={isTransactionModalOpen}
        onClose={closeTransactionModal}
        title={editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
      >
        <AddTransactionForm
          initialTransaction={editingTransaction}
          onSuccess={closeTransactionModal}
          onCancel={closeTransactionModal}
        />
      </Modal>

      {isReportModalOpen && (
        <Suspense fallback={null}>
          <MonthlyReportModal />
        </Suspense>
      )}
      <FinBotWidget />
      <OfflineIndicator />
      <ToastContainer />
    </div>
  );
}
