import React from 'react';
import { Croissant, LayoutDashboard, Lock, Store } from 'lucide-react';
import { AdminLayout } from './components/admin/AdminLayout';
import { ToastContainer } from './components/common/CommonUi';
import { StorefrontView } from './components/storefront/StorefrontView';
import { BakeryProvider, useBakeryStore } from './store/useBakeryStore';

const AppShell: React.FC = () => {
  const { appSide, setAppSide, adminSession, toasts, dismissToast, orders } = useBakeryStore();

  const pendingOrdersCount = orders.filter(
    (o) => o.status === '待付款' || o.status === '已確認' || o.status === '製作中'
  ).length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Global Top Switcher Bar */}
      <header
        className={`sticky top-0 z-40 h-14 border-b transition-colors ${
          appSide === 'storefront'
            ? 'bg-cream-50/95 backdrop-blur border-caramel-500/15 text-caramel-800'
            : 'bg-slate-900 border-slate-800 text-white'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                appSide === 'storefront'
                  ? 'bg-caramel-600 text-white'
                  : 'bg-amber-500 text-slate-950'
              }`}
            >
              <Croissant className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight">麥香手作工坊 MIS</span>
              <span className="hidden sm:inline text-xs opacity-70 ml-2">
                {appSide === 'storefront' ? '顧客線上預定端' : '營運與原物料管理後台'}
              </span>
            </div>
          </div>

          {/* Dual Side Switcher */}
          <div
            className={`inline-flex p-1 rounded-xl ${
              appSide === 'storefront' ? 'bg-cream-200/80' : 'bg-slate-800'
            }`}
          >
            <button
              onClick={() => setAppSide('storefront')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                appSide === 'storefront'
                  ? 'bg-white text-caramel-800 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              前台：顧客預定
            </button>
            <button
              onClick={() => setAppSide('admin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                appSide === 'admin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-caramel-700 hover:text-caramel-900'
              }`}
            >
              {adminSession ? (
                <LayoutDashboard className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              後台：營運管理
              {adminSession && pendingOrdersCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                    appSide === 'admin'
                      ? 'bg-slate-900 text-white'
                      : 'bg-caramel-600 text-white'
                  }`}
                >
                  {pendingOrdersCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Active Side */}
      <div className="flex-1">
        {appSide === 'storefront' ? <StorefrontView /> : <AdminLayout />}
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export function App() {
  return (
    <BakeryProvider>
      <AppShell />
    </BakeryProvider>
  );
}

export default App;
