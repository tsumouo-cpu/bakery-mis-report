import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  PackageX,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { useBakeryStore } from '../../store/useBakeryStore';
import {
  getExpiringBatches,
  getMaterialTotalStock,
  isBelowSafetyStock,
} from '../../utils/fifoInventory';
import { formatCurrency, formatQty, getTodayDateStr } from '../../utils/formatters';
import { EmptyState, MaterialCategoryBadge } from '../common/CommonUi';
import type { AdminTab } from './AdminLayout';

interface DashboardOverviewProps {
  onNavigateTab: (tab: AdminTab) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ onNavigateTab }) => {
  const {
    orders,
    materials,
    settings,
    adminRole,
    updateStoreSettings,
  } = useBakeryStore();

  const [leadDaysInput, setLeadDaysInput] = useState(String(settings.minLeadDays));
  const [dailyCapInput, setDailyCapInput] = useState(String(settings.dailyStoreCap));

  const today = getTodayDateStr();

  const lowStockMaterials = useMemo(
    () =>
      materials
        .filter((m) => isBelowSafetyStock(m))
        .map((m) => {
          const total = getMaterialTotalStock(m);
          return {
            material: m,
            total,
            deficit: Number((m.safetyStock - total).toFixed(2)),
          };
        })
        .sort((a, b) => b.deficit / (b.material.safetyStock || 1) - a.deficit / (a.material.safetyStock || 1)),
    [materials]
  );

  const expiringAlerts = useMemo(() => {
    const items: Array<{
      materialId: string;
      materialName: string;
      category: '食材' | '半成品' | '包材';
      unit: string;
      batchNo: string;
      qty: number;
      expiryDate: string;
      daysRemaining: number;
    }> = [];

    for (const m of materials) {
      const expiring = getExpiringBatches(m, 7, today);
      for (const b of expiring) {
        items.push({
          materialId: m.id,
          materialName: m.name,
          category: m.category,
          unit: m.baseUnit,
          batchNo: b.batchNo,
          qty: b.qty,
          expiryDate: b.expiryDate as string,
          daysRemaining: b.daysRemaining,
        });
      }
    }
    return items.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [materials, today]);

  const activeOrders = orders.filter((o) => o.status !== '已取消' && o.status !== '已完成');
  const confirmedOrProducing = orders.filter(
    (o) => o.status === '已確認' || o.status === '製作中'
  );
  const pendingRevenue = activeOrders.reduce((s, o) => s + o.totalAmount, 0);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const minLeadDays = Math.max(0, parseInt(leadDaysInput, 10) || 0);
    const dailyStoreCap = Math.max(1, parseInt(dailyCapInput, 10) || 50);
    updateStoreSettings({ minLeadDays, dailyStoreCap });
  };

  return (
    <div className="space-y-6">
      {/* Role context banner */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">目前營運視角：{adminRole}</p>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            {adminRole === '店長' && '全店營運總覽與缺料／效期風險控管'}
            {adminRole === '烘焙師' && '廚房備料排程、半成品生產與效期優先消耗提醒'}
            {adminRole === '門市人員' && '顧客取貨進度、進貨驗收與現場庫存狀態'}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onNavigateTab('prep')}
            className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            前往每日多階備料 <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onNavigateTab('orders')}
            className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
          >
            管理訂單看板
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">進行中預定訂單</span>
            <ClipboardList className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {activeOrders.length} 筆
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            含已確認/製作中 {confirmedOrProducing.length} 筆・金額 {formatCurrency(pendingRevenue)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">庫存品項健康度</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2 tabular-nums">
            {materials.length - lowStockMaterials.length} / {materials.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            達安全庫存標準之物料數（總計 {materials.length} 種）
          </p>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            lowStockMaterials.length > 0
              ? 'bg-rose-50/70 border-rose-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">低於安全庫存預警</span>
            <PackageX className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-rose-700 mt-2 tabular-nums">
            {lowStockMaterials.length} 項
          </p>
          <p className="text-xs text-rose-600/90 mt-1">建議立即安排採購或半成品生產</p>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            expiringAlerts.length > 0
              ? 'bg-amber-50/80 border-amber-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800">7 天內即將到期批號</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-800 mt-2 tabular-nums">
            {expiringAlerts.length} 批
          </p>
          <p className="text-xs text-amber-700/90 mt-1">依 FIFO 先進先出優先領用</p>
        </div>
      </div>

      {/* Prominent Alert Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alert Card */}
        <div className="bg-white rounded-2xl border border-rose-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 bg-rose-50/80 border-b border-rose-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-rose-900">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <h3 className="font-bold text-sm">缺料預警（低於安全庫存）</h3>
            </div>
            <button
              onClick={() => onNavigateTab('inventory')}
              className="text-xs font-semibold text-rose-700 hover:underline"
            >
              前往補貨 / 生產 →
            </button>
          </div>
          <div className="p-4 flex-1">
            {lowStockMaterials.length === 0 ? (
              <EmptyState
                title="目前無低於安全庫存之物料"
                description="所有食材、半成品與包材皆高於安全庫存水位。"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-500 border-b border-slate-100">
                      <th className="text-left py-2 font-medium">物料名稱</th>
                      <th className="text-left py-2 font-medium">類別</th>
                      <th className="text-right py-2 font-medium">目前庫存</th>
                      <th className="text-right py-2 font-medium">安全庫存</th>
                      <th className="text-right py-2 font-medium">短缺量</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lowStockMaterials.map(({ material, total, deficit }) => (
                      <tr key={material.id} className="hover:bg-rose-50/40">
                        <td className="py-2.5 font-medium text-slate-800">{material.name}</td>
                        <td className="py-2.5">
                          <MaterialCategoryBadge category={material.category} />
                        </td>
                        <td className="py-2.5 text-right font-semibold text-rose-600 tabular-nums">
                          {formatQty(total)} {material.baseUnit}
                        </td>
                        <td className="py-2.5 text-right text-slate-500 tabular-nums">
                          {formatQty(material.safetyStock)} {material.baseUnit}
                        </td>
                        <td className="py-2.5 text-right font-bold text-rose-700 tabular-nums">
                          -{formatQty(deficit)} {material.baseUnit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* 7-day Expiry Alert Card */}
        <div className="bg-white rounded-2xl border border-amber-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 bg-amber-50/80 border-b border-amber-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-950">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <h3 className="font-bold text-sm">即期預警（7 天內即將到期・FIFO 排序）</h3>
            </div>
            <button
              onClick={() => onNavigateTab('inventory')}
              className="text-xs font-semibold text-amber-800 hover:underline"
            >
              檢視批號明細 →
            </button>
          </div>
          <div className="p-4 flex-1">
            {expiringAlerts.length === 0 ? (
              <EmptyState
                title="未來 7 天內無即期批號"
                description="目前所有庫存批號有效期限皆充裕。"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-500 border-b border-slate-100">
                      <th className="text-left py-2 font-medium">物料 / 批號</th>
                      <th className="text-left py-2 font-medium">類別</th>
                      <th className="text-right py-2 font-medium">剩餘量</th>
                      <th className="text-right py-2 font-medium">有效期限</th>
                      <th className="text-right py-2 font-medium">倒數</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expiringAlerts.map((item) => (
                      <tr key={`${item.materialId}-${item.batchNo}`} className="hover:bg-amber-50/40">
                        <td className="py-2.5">
                          <p className="font-medium text-slate-800">{item.materialName}</p>
                          <p className="text-xs text-slate-500 tabular-nums">{item.batchNo}</p>
                        </td>
                        <td className="py-2.5">
                          <MaterialCategoryBadge category={item.category} />
                        </td>
                        <td className="py-2.5 text-right font-medium text-slate-800 tabular-nums">
                          {formatQty(item.qty)} {item.unit}
                        </td>
                        <td className="py-2.5 text-right text-slate-600 tabular-nums">
                          {item.expiryDate}
                        </td>
                        <td className="py-2.5 text-right">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                              item.daysRemaining <= 2
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {item.daysRemaining <= 0
                              ? `已過期 ${Math.abs(item.daysRemaining)} 天`
                              : `剩 ${item.daysRemaining} 天`}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Storefront Quota Settings */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-slate-600" />
            <h3 className="text-sm font-bold text-slate-900">前台接單檔期與限量控管設定</h3>
          </div>
          {adminRole !== '店長' && (
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
              僅店長權限可修改
            </span>
          )}
        </div>
        <form onSubmit={handleSaveSettings} className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">提前預定天數（天）</label>
            <input
              type="number"
              min={0}
              max={30}
              disabled={adminRole !== '店長'}
              value={leadDaysInput}
              onChange={(e) => setLeadDaysInput(e.target.value)}
              className="w-32 px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">每日全店接單上限（份）</label>
            <input
              type="number"
              min={1}
              max={500}
              disabled={adminRole !== '店長'}
              value={dailyCapInput}
              onChange={(e) => setDailyCapInput(e.target.value)}
              className="w-40 px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>
          {adminRole === '店長' && (
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
            >
              套用設定
            </button>
          )}
          <p className="text-xs text-slate-500">
            調整後前台可選取貨日與每日總餘額將即時同步更新。
          </p>
        </form>
      </div>
    </div>
  );
};
