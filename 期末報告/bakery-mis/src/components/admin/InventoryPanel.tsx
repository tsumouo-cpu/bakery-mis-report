import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ChevronDown,
  ChevronRight,
  Factory,
  History,
  Package,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useBakeryStore } from '../../store/useBakeryStore';
import type { Material, MaterialCategory } from '../../types/bakery';
import {
  getExpiringBatches,
  getMaterialTotalStock,
  getNearestExpiryDate,
  getSortedFifoBatches,
  isBelowSafetyStock,
} from '../../utils/fifoInventory';
import { addDays, diffDays, formatQty, getTodayDateStr } from '../../utils/formatters';
import { EmptyState, MaterialCategoryBadge } from '../common/CommonUi';

type InventoryModalType = 'receive' | 'produce' | 'scrap' | 'adjust' | null;

export const InventoryPanel: React.FC = () => {
  const {
    materials,
    subBomItems,
    inventoryLogs,
    receiveStock,
    produceSemiFinished,
    scrapStock,
    adjustStock,
  } = useBakeryStore();

  const [subTab, setSubTab] = useState<'master' | 'logs'>('master');
  const [catFilter, setCatFilter] = useState<'全部' | MaterialCategory>('全部');
  const [alertFilter, setAlertFilter] = useState<'all' | 'low' | 'expiring'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedMatId, setExpandedMatId] = useState<string | null>(null);

  // Modal State
  const [activeModal, setActiveModal] = useState<InventoryModalType>(null);
  const [selectedMatId, setSelectedMatId] = useState<string>(materials[0]?.id ?? '');

  // Receive form
  const [usePurchaseUnit, setUsePurchaseUnit] = useState(false);
  const [receiveQty, setReceiveQty] = useState('1000');
  const [receiveBatchNo, setReceiveBatchNo] = useState('');
  const [receiveExpiry, setReceiveExpiry] = useState(addDays(getTodayDateStr(), 30));
  const [actionNote, setActionNote] = useState('');

  // Produce semi-finished form
  const subCodes = useMemo(() => {
    const map = new Map<string, { subCode: string; subName: string; stdYield: number; yieldUnit: string }>();
    for (const row of subBomItems) {
      if (!map.has(row.subCode)) {
        map.set(row.subCode, {
          subCode: row.subCode,
          subName: row.subName,
          stdYield: row.standardYield,
          yieldUnit: row.yieldUnit,
        });
      }
    }
    return Array.from(map.values());
  }, [subBomItems]);

  const [produceSubCode, setProduceSubCode] = useState(subCodes[0]?.subCode ?? 'SB001');
  const [produceBatches, setProduceBatches] = useState('1');
  const [produceBatchNo, setProduceBatchNo] = useState('');
  const [produceExpiry, setProduceExpiry] = useState(addDays(getTodayDateStr(), 5));

  // Scrap / Adjust form
  const [scrapBatchId, setScrapBatchId] = useState('');
  const [scrapQty, setScrapQty] = useState('100');
  const [adjustNewQty, setAdjustNewQty] = useState('0');

  const today = getTodayDateStr();

  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      if (catFilter !== '全部' && m.category !== catFilter) return false;
      if (alertFilter === 'low' && !isBelowSafetyStock(m)) return false;
      if (alertFilter === 'expiring' && getExpiringBatches(m, 7, today).length === 0) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        return m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q);
      }
      return true;
    });
  }, [materials, catFilter, alertFilter, searchQuery, today]);

  const openModalForMaterial = (type: InventoryModalType, mat?: Material) => {
    const target = mat ?? materials[0];
    if (target) {
      setSelectedMatId(target.id);
      setAdjustNewQty(String(getMaterialTotalStock(target)));
      setReceiveBatchNo(`LOT-${today.replace(/-/g, '').slice(2)}-${Math.floor(10 + Math.random() * 89)}`);
      setReceiveExpiry(target.category === '包材' ? '' : addDays(today, 30));
      setScrapBatchId('');
    }
    if (type === 'produce') {
      const code = mat?.category === '半成品' ? mat.code : subCodes[0]?.subCode ?? 'SB001';
      setProduceSubCode(code);
      setProduceBatchNo(`${code}-${today.replace(/-/g, '').slice(4)}`);
      setProduceExpiry(addDays(today, 5));
    }
    setActionNote('');
    setActiveModal(type);
  };

  const currentModalMaterial = materials.find((m) => m.id === selectedMatId);

  const handleReceiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentModalMaterial) return;
    const rawNum = parseFloat(receiveQty) || 0;
    const actualQty = usePurchaseUnit ? rawNum * currentModalMaterial.conversionRate : rawNum;
    if (actualQty <= 0) return;

    receiveStock({
      materialId: currentModalMaterial.id,
      qty: actualQty,
      batchNo: receiveBatchNo,
      expiryDate: receiveExpiry ? receiveExpiry : null,
      note: actionNote || (usePurchaseUnit ? `採購 ${rawNum} ${currentModalMaterial.purchaseUnit}` : '進貨入庫'),
    });
    setActiveModal(null);
  };

  const handleProduceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const batchesCount = parseFloat(produceBatches) || 0;
    if (batchesCount <= 0) return;
    const res = produceSemiFinished({
      subCode: produceSubCode,
      batchesCount,
      batchNo: produceBatchNo,
      expiryDate: produceExpiry,
      note: actionNote,
    });
    if (res.ok) setActiveModal(null);
  };

  const handleScrapSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentModalMaterial) return;
    const qty = parseFloat(scrapQty) || 0;
    if (qty <= 0) return;
    scrapStock({
      materialId: currentModalMaterial.id,
      qty,
      batchId: scrapBatchId || undefined,
      note: actionNote,
    });
    setActiveModal(null);
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentModalMaterial) return;
    const nextQty = parseFloat(adjustNewQty);
    if (Number.isNaN(nextQty) || nextQty < 0) return;
    adjustStock({
      materialId: currentModalMaterial.id,
      newTotalQty: nextQty,
      note: actionNote,
    });
    setActiveModal(null);
  };

  const selectedSubBomPreview = useMemo(() => {
    const rows = subBomItems.filter((s) => s.subCode === produceSubCode);
    const count = parseFloat(produceBatches) || 0;
    return rows.map((r) => {
      const req = Number((r.quantity * count).toFixed(2));
      const mat = materials.find(
        (m) => m.id === r.materialId || (m.name === r.materialName && m.category === r.materialCategory)
      );
      const avail = mat ? getMaterialTotalStock(mat) : 0;
      return { ...r, req, avail, enough: avail >= req };
    });
  }, [subBomItems, produceSubCode, produceBatches, materials]);

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab('master')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              subTab === 'master' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Package className="w-4 h-4" />
            原物料主檔（{materials.length} 種・FIFO 排序）
          </button>
          <button
            onClick={() => setSubTab('logs')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              subTab === 'logs' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            庫存異動歷程（{inventoryLogs.length} 筆）
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => openModalForMaterial('receive')}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" /> 進貨入庫
          </button>
          <button
            onClick={() => openModalForMaterial('produce')}
            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Factory className="w-3.5 h-3.5" /> 半成品生產入庫
          </button>
          <button
            onClick={() => openModalForMaterial('scrap')}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> 損耗報廢
          </button>
          <button
            onClick={() => openModalForMaterial('adjust')}
            className="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> 盤點調整
          </button>
        </div>
      </div>

      {subTab === 'master' ? (
        <>
          {/* Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['全部', '食材', '半成品', '包材'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    catFilter === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
              <span className="h-4 w-px bg-slate-300 mx-1 hidden sm:inline-block" />
              {[
                { id: 'all' as const, label: '全部狀態' },
                { id: 'low' as const, label: '低於安全庫存' },
                { id: 'expiring' as const, label: '7天內即期' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setAlertFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    alertFilter === f.id
                      ? 'bg-amber-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋物料名稱或編號..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-xs"
              />
            </div>
          </div>

          {filteredMaterials.length === 0 ? (
            <EmptyState
              title="找不到符合條件的原物料"
              description="請調整類別或警示篩選條件。"
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="w-8 px-3 py-3"></th>
                      <th className="text-left px-4 py-3 font-semibold">編號</th>
                      <th className="text-left px-4 py-3 font-semibold">類別</th>
                      <th className="text-left px-4 py-3 font-semibold">物料名稱</th>
                      <th className="text-right px-4 py-3 font-semibold">目前庫存</th>
                      <th className="text-right px-4 py-3 font-semibold">安全庫存</th>
                      <th className="text-left px-4 py-3 font-semibold">採購換算比例</th>
                      <th className="text-left px-4 py-3 font-semibold">最近效期 (FIFO)</th>
                      <th className="text-right px-4 py-3 font-semibold">快捷操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredMaterials.map((mat) => {
                      const total = getMaterialTotalStock(mat);
                      const low = total < mat.safetyStock;
                      const nearestExp = getNearestExpiryDate(mat);
                      const expDays = nearestExp ? diffDays(today, nearestExp) : null;
                      const expiringSoon = expDays !== null && expDays <= 7;
                      const isExpanded = expandedMatId === mat.id;
                      const sortedBatches = getSortedFifoBatches(mat.batches);

                      return (
                        <React.Fragment key={mat.id}>
                          <tr
                            onClick={() => setExpandedMatId(isExpanded ? null : mat.id)}
                            className={`cursor-pointer transition ${
                              low ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-slate-50'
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
                              {mat.code}
                            </td>
                            <td className="px-4 py-3">
                              <MaterialCategoryBadge category={mat.category} />
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-900">{mat.name}</td>
                            <td
                              className={`px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap ${
                                low ? 'text-rose-600' : 'text-emerald-700'
                              }`}
                            >
                              {formatQty(total)} {mat.baseUnit}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                              {formatQty(mat.safetyStock)} {mat.baseUnit}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                              1 {mat.purchaseUnit.split(' ')[0]} = {formatQty(mat.conversionRate)}{' '}
                              {mat.baseUnit}
                            </td>
                            <td className="px-4 py-3 text-xs whitespace-nowrap">
                              {nearestExp ? (
                                <span
                                  className={`px-2 py-0.5 rounded-full font-medium tabular-nums ${
                                    expiringSoon
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {nearestExp} ({expDays! <= 0 ? '已到期' : `剩${expDays}天`})
                                </span>
                              ) : (
                                <span className="text-slate-400">無效期管制</span>
                              )}
                            </td>
                            <td
                              className="px-4 py-3 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1.5">
                                {mat.category === '半成品' ? (
                                  <button
                                    onClick={() => openModalForMaterial('produce', mat)}
                                    className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-xs font-medium hover:bg-sky-100"
                                  >
                                    生產入庫
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => openModalForMaterial('receive', mat)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium hover:bg-emerald-100"
                                  >
                                    進貨
                                  </button>
                                )}
                                <button
                                  onClick={() => openModalForMaterial('adjust', mat)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
                                >
                                  盤點
                                </button>
                              </div>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-slate-50/90">
                              <td colSpan={9} className="px-10 py-3">
                                <p className="text-xs font-semibold text-slate-700 mb-2">
                                  FIFO 批號明細（依到期日由近至遠排序）：
                                </p>
                                {sortedBatches.length === 0 ? (
                                  <p className="text-xs text-slate-500">目前無庫存批號。</p>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                    {sortedBatches.map((b, idx) => (
                                      <div
                                        key={b.id}
                                        className="bg-white rounded-xl border border-slate-200 p-3 text-xs flex items-center justify-between"
                                      >
                                        <div>
                                          <p className="font-bold text-slate-800 tabular-nums">
                                            #{idx + 1} {b.batchNo}
                                          </p>
                                          <p className="text-slate-500 mt-0.5 tabular-nums">
                                            效期：{b.expiryDate ?? '無效期'} ・ 入庫：{b.receivedAt}
                                          </p>
                                        </div>
                                        <span className="font-bold text-slate-900 tabular-nums">
                                          {formatQty(b.qty)} {mat.baseUnit}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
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
        </>
      ) : (
        /* Inventory Logs */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {inventoryLogs.length === 0 ? (
            <EmptyState title="尚無庫存異動紀錄" description="執行進貨、生產或報廢後將顯示於此。" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">異動時間</th>
                    <th className="text-left px-4 py-3 font-semibold">異動類型</th>
                    <th className="text-left px-4 py-3 font-semibold">物料</th>
                    <th className="text-left px-4 py-3 font-semibold">批號 / 效期</th>
                    <th className="text-right px-4 py-3 font-semibold">異動量</th>
                    <th className="text-right px-4 py-3 font-semibold">異動前 → 後</th>
                    <th className="text-left px-4 py-3 font-semibold">操作角色 / 備註</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventoryLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            log.deltaQty >= 0
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {log.type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-900 mr-2">{log.materialName}</span>
                        <MaterialCategoryBadge category={log.materialCategory} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                        {log.batchNo} {log.expiryDate ? `/ ${log.expiryDate}` : ''}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap ${
                          log.deltaQty >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {log.deltaQty >= 0 ? '+' : ''}
                        {formatQty(log.deltaQty)} {log.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatQty(log.beforeQty)} → <strong>{formatQty(log.afterQty)}</strong>{' '}
                        {log.unit}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium mr-1.5">
                          {log.operatorRole}
                        </span>
                        {log.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Action Modals */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                {activeModal === 'receive' && '進貨入庫（含批號與效期）'}
                {activeModal === 'produce' && '半成品生產入庫（自動扣減子配方原料）'}
                {activeModal === 'scrap' && '損耗報廢登記'}
                {activeModal === 'adjust' && '盤點庫存調整'}
              </h3>
              <button
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === 'receive' && currentModalMaterial && (
              <form onSubmit={handleReceiveSubmit} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">選擇物料</label>
                  <select
                    value={selectedMatId}
                    onChange={(e) => setSelectedMatId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.category}] {m.name}（現有 {formatQty(getMaterialTotalStock(m))} {m.baseUnit}）
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={!usePurchaseUnit}
                      onChange={() => setUsePurchaseUnit(false)}
                    />
                    依最小單位（{currentModalMaterial.baseUnit}）
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={usePurchaseUnit}
                      onChange={() => setUsePurchaseUnit(true)}
                    />
                    依採購單位（{currentModalMaterial.purchaseUnit}）
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      入庫數量 ({usePurchaseUnit ? currentModalMaterial.purchaseUnit : currentModalMaterial.baseUnit})
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      required
                      value={receiveQty}
                      onChange={(e) => setReceiveQty(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                    />
                    {usePurchaseUnit && (
                      <p className="text-[11px] text-emerald-700 mt-1 tabular-nums">
                        自動換算 = {formatQty((parseFloat(receiveQty) || 0) * currentModalMaterial.conversionRate)}{' '}
                        {currentModalMaterial.baseUnit}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">進貨批號</label>
                    <input
                      type="text"
                      required
                      value={receiveBatchNo}
                      onChange={(e) => setReceiveBatchNo(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    有效期限（包材可留空）
                  </label>
                  <input
                    type="date"
                    value={receiveExpiry}
                    onChange={(e) => setReceiveExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">備註</label>
                  <input
                    type="text"
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    placeholder="例如：廠商進貨驗收合格"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    確認入庫
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'produce' && (
              <form onSubmit={handleProduceSubmit} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      選擇生產半成品
                    </label>
                    <select
                      value={produceSubCode}
                      onChange={(e) => setProduceSubCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    >
                      {subCodes.map((s) => (
                        <option key={s.subCode} value={s.subCode}>
                          {s.subCode} {s.subName} ({s.stdYield}
                          {s.yieldUnit}/批)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      生產批數（倍數）
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      required
                      value={produceBatches}
                      onChange={(e) => setProduceBatches(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                </div>

                {/* Live Sub-BOM Deduction Preview */}
                <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    將自動依 FIFO 扣除以下子配方原料：
                  </p>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {selectedSubBomPreview.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs py-1 border-b border-slate-200/70 last:border-0"
                      >
                        <span className="text-slate-700">
                          {item.materialName}
                          <span className="text-slate-400 ml-1 tabular-nums">
                            (庫存 {formatQty(item.avail)} {item.unit})
                          </span>
                        </span>
                        <span
                          className={`font-bold tabular-nums ${
                            item.enough ? 'text-slate-900' : 'text-rose-600'
                          }`}
                        >
                          -{formatQty(item.req)} {item.unit} {!item.enough && '(不足)'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      半成品新批號
                    </label>
                    <input
                      type="text"
                      required
                      value={produceBatchNo}
                      onChange={(e) => setProduceBatchNo(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      冷藏/冷凍效期
                    </label>
                    <input
                      type="date"
                      required
                      value={produceExpiry}
                      onChange={(e) => setProduceExpiry(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
                  >
                    確認生產並扣料入庫
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'scrap' && currentModalMaterial && (
              <form onSubmit={handleScrapSubmit} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">選擇物料</label>
                  <select
                    value={selectedMatId}
                    onChange={(e) => {
                      setSelectedMatId(e.target.value);
                      setScrapBatchId('');
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.category}] {m.name}（現有 {formatQty(getMaterialTotalStock(m))} {m.baseUnit}）
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    指定報廢批號（不選則依 FIFO 自動扣除）
                  </label>
                  <select
                    value={scrapBatchId}
                    onChange={(e) => setScrapBatchId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="">依 FIFO 最早到期批號自動扣除</option>
                    {getSortedFifoBatches(currentModalMaterial.batches).map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.batchNo}（餘 {formatQty(b.qty)} {currentModalMaterial.baseUnit}・效期{' '}
                        {b.expiryDate ?? '無'}）
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    報廢數量 ({currentModalMaterial.baseUnit})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={scrapQty}
                    onChange={(e) => setScrapQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">報廢原因</label>
                  <input
                    type="text"
                    required
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    placeholder="例如：過期報廢、烤焦損耗"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    確認報廢
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'adjust' && currentModalMaterial && (
              <form onSubmit={handleAdjustSubmit} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">選擇物料</label>
                  <select
                    value={selectedMatId}
                    onChange={(e) => {
                      const next = materials.find((m) => m.id === e.target.value);
                      setSelectedMatId(e.target.value);
                      if (next) setAdjustNewQty(String(getMaterialTotalStock(next)));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.category}] {m.name}（帳面 {formatQty(getMaterialTotalStock(m))} {m.baseUnit}）
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500 block">目前帳面庫存</span>
                    <span className="font-bold text-slate-900 text-sm tabular-nums">
                      {formatQty(getMaterialTotalStock(currentModalMaterial))}{' '}
                      {currentModalMaterial.baseUnit}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">盤盈 / 盤虧差額</span>
                    <span className="font-bold text-slate-900 text-sm tabular-nums">
                      {formatQty(
                        (parseFloat(adjustNewQty) || 0) -
                          getMaterialTotalStock(currentModalMaterial)
                      )}{' '}
                      {currentModalMaterial.baseUnit}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    實地盤點後總數量 ({currentModalMaterial.baseUnit})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={adjustNewQty}
                    onChange={(e) => setAdjustNewQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">盤點備註</label>
                  <input
                    type="text"
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    placeholder="例如：月底實地盤點校正"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    儲存盤點結果
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
