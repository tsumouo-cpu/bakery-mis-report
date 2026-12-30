import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Download,
  GitBranch,
  Layers,
} from 'lucide-react';
import { useBakeryStore } from '../../store/useBakeryStore';
import type { MaterialCategory, OrderStatus } from '../../types/bakery';
import {
  buildPrepCsvContent,
  calculateDailyPrepRequirements,
  type PrepExplosionMode,
} from '../../utils/bomExplosion';
import { addDays, formatQty, getTodayDateStr } from '../../utils/formatters';
import { EmptyState, MaterialCategoryBadge } from '../common/CommonUi';

type StatusScope = 'confirmed_and_producing' | 'confirmed_only' | 'include_pending';

export const PrepListPanel: React.FC = () => {
  const { orders, bomItems, subBomItems, materials, addToast } = useBakeryStore();

  const defaultDate = addDays(getTodayDateStr(), 2);
  const [pickupDate, setPickupDate] = useState(defaultDate);
  const [mode, setMode] = useState<PrepExplosionMode>('multi_level');
  const [statusScope, setStatusScope] = useState<StatusScope>('confirmed_and_producing');
  const [categoryFilter, setCategoryFilter] = useState<'全部' | MaterialCategory>('全部');
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);

  const includedStatuses: OrderStatus[] = useMemo(() => {
    if (statusScope === 'confirmed_only') return ['已確認'];
    if (statusScope === 'include_pending') return ['待付款', '已確認', '製作中'];
    return ['已確認', '製作中'];
  }, [statusScope]);

  // Quick date chips from existing non-cancelled orders
  const availableOrderDates = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      if (o.status === '已取消') continue;
      map.set(o.pickupDate, (map.get(o.pickupDate) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [orders]);

  const calcResult = useMemo(
    () =>
      calculateDailyPrepRequirements({
        orders,
        pickupDate,
        includedStatuses,
        bomItems,
        subBomItems,
        materials,
        mode,
      }),
    [orders, pickupDate, includedStatuses, bomItems, subBomItems, materials, mode]
  );

  const displayedRows = useMemo(() => {
    if (categoryFilter === '全部') return calcResult.rows;
    return calcResult.rows.filter((r) => r.materialCategory === categoryFilter);
  }, [calcResult.rows, categoryFilter]);

  const shortageCount = calcResult.rows.filter((r) => r.shortageQty > 0).length;

  const handleExportCsv = () => {
    if (displayedRows.length === 0) {
      addToast({ type: 'warning', title: '無備料資料可匯出' });
      return;
    }
    const csv = buildPrepCsvContent(pickupDate, mode, displayedRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `備料清單_${pickupDate}_${mode === 'multi_level' ? '多階展開' : '直接需求'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addToast({
      type: 'success',
      title: '已匯出當日備料清單 CSV',
      description: `檔名：備料清單_${pickupDate}_${mode === 'multi_level' ? '多階展開' : '直接需求'}.csv`,
    });
  };

  return (
    <div className="space-y-5">
      {/* Control Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              每日備料清單彙總（支援 Sub-BOM 多階遞迴展開）
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              系統自動彙總指定日期訂單品項；切換「多階展開」可將半成品（如 SB006 冷凍千層起酥皮 → SB005 千層派皮）依公式比例展開為基礎原物料。
            </p>
          </div>

          <button
            onClick={handleExportCsv}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-2 self-start xl:self-auto shadow-xs"
          >
            <Download className="w-4 h-4" />
            一鍵匯出當日備料清單 CSV
          </button>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
          {/* Pickup date + quick chips */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              1. 選擇備料取貨日期
            </label>
            <input
              type="date"
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {availableOrderDates.map(([d, cnt]) => (
                <button
                  key={d}
                  onClick={() => setPickupDate(d)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border tabular-nums ${
                    pickupDate === d
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {d} ({cnt}單)
                </button>
              ))}
            </div>
          </div>

          {/* Order Status Scope */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              2. 納入彙總的訂單狀態範圍
            </label>
            <div className="flex flex-col gap-1.5">
              {[
                {
                  id: 'confirmed_and_producing' as StatusScope,
                  label: '已確認 ＋ 製作中（預設）',
                },
                { id: 'confirmed_only' as StatusScope, label: '僅已確認（尚未開工）' },
                { id: 'include_pending' as StatusScope, label: '含待付款訂單（提前試算）' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs cursor-pointer ${
                    statusScope === opt.id
                      ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <input
                    type="radio"
                    name="statusScope"
                    checked={statusScope === opt.id}
                    onChange={() => setStatusScope(opt.id)}
                    className="sr-only"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          {/* Mode Toggle */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              3. BOM 展開計算模式
            </label>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => setMode('multi_level')}
                className={`p-3 rounded-xl border text-left transition ${
                  mode === 'multi_level'
                    ? 'bg-sky-50 border-sky-400 text-sky-950 ring-1 ring-sky-400'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <GitBranch className="w-4 h-4 text-sky-600" />
                  多階展開（含 Sub-BOM 遞迴計算）
                </div>
                <p className="text-[11px] opacity-80 mt-0.5">
                  半成品依 (需求用量 ÷ 標準產出量) × 子配方展開至基礎食材
                </p>
              </button>

              <button
                onClick={() => setMode('direct')}
                className={`p-3 rounded-xl border text-left transition ${
                  mode === 'direct'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Layers className="w-4 h-4" />
                  直接需求檢視（主商品單層 BOM）
                </div>
                <p className="text-[11px] opacity-80 mt-0.5">
                  直接列出需領用的半成品、食材與包材數量
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Cycle warning if any */}
      {calcResult.cycleWarnings.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>{calcResult.cycleWarnings.join('；')}</div>
        </div>
      )}

      {/* Summary & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['全部', '食材', '半成品', '包材'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 tabular-nums">
            符合訂單：<strong>{calcResult.matchedOrdersCount}</strong> 筆（共{' '}
            <strong>{calcResult.totalUnits}</strong> 份品項）
          </span>
          <span
            className={`px-3 py-1.5 rounded-xl border font-semibold tabular-nums ${
              shortageCount > 0
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {shortageCount > 0 ? `共有 ${shortageCount} 項原料庫存不足` : '全數原料庫存充足'}
          </span>
        </div>
      </div>

      {/* Table */}
      {displayedRows.length === 0 ? (
        <EmptyState
          title={`${pickupDate} 目前無符合條件的備料項目`}
          description="該日期尚未有已確認/製作中訂單，請選擇其他日期或調整狀態篩選範圍。"
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="w-8 px-3 py-3"></th>
                  <th className="text-left px-4 py-3 font-semibold">物料編號</th>
                  <th className="text-left px-4 py-3 font-semibold">類別</th>
                  <th className="text-left px-4 py-3 font-semibold">物料名稱</th>
                  <th className="text-right px-4 py-3 font-semibold">總需求量</th>
                  <th className="text-right px-4 py-3 font-semibold">目前可用庫存</th>
                  <th className="text-right px-4 py-3 font-semibold">缺口／狀態</th>
                  <th className="text-left px-4 py-3 font-semibold">展開來源（點擊展開）</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedRows.map((row) => {
                  const rowKey = `${row.materialCategory}-${row.materialName}-${row.unit}`;
                  const isExpanded = expandedRowKey === rowKey;
                  const hasShortage = row.shortageQty > 0;
                  const hasMultiStep = row.sources.some((s) => s.path.length > 1);

                  return (
                    <React.Fragment key={rowKey}>
                      <tr
                        onClick={() => setExpandedRowKey(isExpanded ? null : rowKey)}
                        className={`cursor-pointer transition ${
                          hasShortage ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-3 py-3 text-slate-400">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                          {row.materialId}
                        </td>
                        <td className="px-4 py-3">
                          <MaterialCategoryBadge category={row.materialCategory} />
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {row.materialName}
                          {hasMultiStep && mode === 'multi_level' && (
                            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-700 font-medium">
                              含子配方展開
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatQty(row.requiredQty)} {row.unit}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600 tabular-nums whitespace-nowrap">
                          {formatQty(row.currentStock)} {row.unit}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {hasShortage ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 tabular-nums">
                              缺 {formatQty(row.shortageQty)} {row.unit}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                              庫存充足
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                          {row.sources.length} 條來源路徑
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/90">
                          <td colSpan={8} className="px-10 py-3">
                            <p className="text-xs font-semibold text-slate-700 mb-2">
                              「{row.materialName}」需求計算溯源明細：
                            </p>
                            <div className="space-y-1.5">
                              {row.sources.map((src, idx) => (
                                <div
                                  key={idx}
                                  className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white px-3 py-2 rounded-xl border border-slate-200"
                                >
                                  <div className="flex flex-wrap items-center gap-1.5 text-slate-700">
                                    <span className="px-2 py-0.5 rounded bg-slate-100 font-medium tabular-nums">
                                      訂購 {src.productQty} 份
                                    </span>
                                    <span>{src.path.join(' → ')}</span>
                                  </div>
                                  <span className="font-bold text-slate-900 tabular-nums">
                                    + {formatQty(src.contributionQty)} {row.unit}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
