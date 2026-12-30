import React, { useEffect, useState } from 'react';
import {
  Boxes,
  ClipboardList,
  GitBranch,
  LayoutDashboard,
  Layers,
  LogOut,
  RotateCcw,
  UserCheck,
} from 'lucide-react';
import { useBakeryStore } from '../../store/useBakeryStore';
import type { AdminRole } from '../../types/bakery';
import { AdminLoginView } from './AdminLoginView';
import { BomManagerPanel } from './BomManagerPanel';
import { DashboardOverview } from './DashboardOverview';
import { InventoryPanel } from './InventoryPanel';
import { OrderBoard } from './OrderBoard';
import { PrepListPanel } from './PrepListPanel';

export type AdminTab = 'dashboard' | 'orders' | 'prep' | 'inventory' | 'bom';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: '營運預警儀表板', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'orders', label: '訂單看板與狀態', icon: <ClipboardList className="w-4 h-4" /> },
  { id: 'prep', label: '每日備料(多階展開)', icon: <GitBranch className="w-4 h-4" /> },
  { id: 'inventory', label: '原物料庫存與異動', icon: <Boxes className="w-4 h-4" /> },
  { id: 'bom', label: '雙層 BOM 配方管理', icon: <Layers className="w-4 h-4" /> },
];

const ROLES: AdminRole[] = ['店長', '烘焙師', '門市人員'];

export const AdminLayout: React.FC = () => {
  const { adminSession, logoutAdmin, adminRole, setAdminRole, resetAllData } = useBakeryStore();
  const [activeTab, setActiveTab] = useState<AdminTab>(() =>
    adminSession?.username === 'baker' ? 'prep' : 'dashboard'
  );

  useEffect(() => {
    if (adminSession?.username === 'baker') {
      setActiveTab('prep');
    } else if (adminSession?.username === 'admin') {
      setActiveTab('dashboard');
    }
  }, [adminSession?.username]);

  if (!adminSession) {
    return <AdminLoginView />;
  }

  const handleRoleSwitch = (role: AdminRole) => {
    setAdminRole(role);
    if (role === '烘焙師') setActiveTab('prep');
    else if (role === '門市人員') setActiveTab('orders');
    else setActiveTab('dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Admin Secondary Toolbar */}
      <div className="bg-white border-b border-slate-200 sticky top-14 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Module Tabs */}
          <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0 no-scrollbar">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Identity, Role Switcher, Reset & Logout */}
          <div className="flex flex-wrap items-center justify-between xl:justify-end gap-2">
            {adminSession.isManager ? (
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <span className="text-[11px] font-medium text-slate-500 pl-2 pr-1 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" /> 角色：
                </span>
                {ROLES.map((role) => (
                  <button
                    key={role}
                    onClick={() => handleRoleSwitch(role)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                      adminRole === role
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            ) : (
              <span className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-800 inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" />
                {adminSession.displayName}
              </span>
            )}

            {adminSession.isManager && (
              <button
                onClick={resetAllData}
                title="重置為初始 CSV 展示資料"
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">重置資料</span>
              </button>
            )}

            <button
              onClick={logoutAdmin}
              className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 inline-flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              登出
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && <DashboardOverview onNavigateTab={setActiveTab} />}
        {activeTab === 'orders' && <OrderBoard />}
        {activeTab === 'prep' && <PrepListPanel />}
        {activeTab === 'inventory' && <InventoryPanel />}
        {activeTab === 'bom' && <BomManagerPanel />}
      </main>
    </div>
  );
};
