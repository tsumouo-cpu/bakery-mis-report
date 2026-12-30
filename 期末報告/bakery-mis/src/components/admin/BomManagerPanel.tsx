import React, { useMemo, useState } from 'react';
import { GitBranch, Layers, Plus, Save, Trash2 } from 'lucide-react';
import { useBakeryStore } from '../../store/useBakeryStore';
import type { MaterialCategory } from '../../types/bakery';
import { formatQty } from '../../utils/formatters';
import { MaterialCategoryBadge } from '../common/CommonUi';

export const BomManagerPanel: React.FC = () => {
  const {
    products,
    materials,
    bomItems,
    subBomItems,
    addBomItem,
    updateBomItem,
    deleteBomItem,
    addSubBomItem,
    updateSubBomItem,
    deleteSubBomItem,
    updateSubBomYield,
  } = useBakeryStore();

  const [layerTab, setLayerTab] = useState<'main' | 'sub'>('main');
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id ?? 'BK001');
  const [selectedSubCode, setSelectedSubCode] = useState<string>('SB001');

  // New Main BOM row form
  const [newCat, setNewCat] = useState<MaterialCategory>('食材');
  const [newMatName, setNewMatName] = useState('');
  const [newQty, setNewQty] = useState('10');
  const [newUnit, setNewUnit] = useState('g');
  const [newNote, setNewNote] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState('');
  const [editNote, setEditNote] = useState('');

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const productBomRows = useMemo(
    () => bomItems.filter((b) => b.productId === selectedProductId),
    [bomItems, selectedProductId]
  );

  const subGroups = useMemo(() => {
    const map = new Map<
      string,
      { subCode: string; subName: string; standardYield: number; yieldUnit: string; count: number }
    >();
    for (const row of subBomItems) {
      const existing = map.get(row.subCode);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(row.subCode, {
          subCode: row.subCode,
          subName: row.subName,
          standardYield: row.standardYield,
          yieldUnit: row.yieldUnit,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [subBomItems]);

  const selectedSubGroup = subGroups.find((g) => g.subCode === selectedSubCode);
  const currentSubRows = useMemo(
    () => subBomItems.filter((s) => s.subCode === selectedSubCode),
    [subBomItems, selectedSubCode]
  );

  const [yieldInput, setYieldInput] = useState('');

  const materialOptionsByCat = useMemo(
    () => materials.filter((m) => m.category === newCat),
    [materials, newCat]
  );

  const handleAddMainBom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !newMatName.trim()) return;
    const q = parseFloat(newQty);
    if (Number.isNaN(q) || q <= 0) return;
    addBomItem({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      materialCategory: newCat,
      materialName: newMatName.trim(),
      note: newNote.trim(),
      quantity: q,
      unit: newUnit.trim() || 'g',
    });
    setNewMatName('');
    setNewNote('');
  };

  const handleAddSubBom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubGroup || !newMatName.trim()) return;
    const q = parseFloat(newQty);
    if (Number.isNaN(q) || q <= 0) return;
    const res = addSubBomItem({
      subCode: selectedSubGroup.subCode,
      subName: selectedSubGroup.subName,
      standardYield: selectedSubGroup.standardYield,
      yieldUnit: selectedSubGroup.yieldUnit,
      materialCategory: newCat,
      materialName: newMatName.trim(),
      quantity: q,
      unit: newUnit.trim() || 'g',
      note: newNote.trim(),
    });
    if (res.ok) {
      setNewMatName('');
      setNewNote('');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setLayerTab('main');
              setEditingId(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              layerTab === 'main' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Layers className="w-4 h-4" />
            主商品 BOM 表（{products.length} 品項 / {bomItems.length} 筆明細）
          </button>
          <button
            onClick={() => {
              setLayerTab('sub');
              setEditingId(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              layerTab === 'sub' ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <GitBranch className="w-4 h-4" />
            半成品子配方 Sub-BOM（{subGroups.length} 項 / {subBomItems.length} 筆明細）
          </button>
        </div>
        <p className="text-xs text-slate-500">
          修改配方後將即時同步影響「每日備料多階展開」計算結果
        </p>
      </div>

      {layerTab === 'main' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Product List */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-3 max-h-[680px] overflow-y-auto space-y-1">
            {products.map((p) => {
              const count = bomItems.filter((b) => b.productId === p.id).length;
              const active = p.id === selectedProductId;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedProductId(p.id);
                    setEditingId(null);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between text-xs transition ${
                    active ? 'bg-slate-900 text-white' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="truncate pr-2">
                    <span className="font-mono opacity-75 mr-1.5">{p.id}</span>
                    <span className="font-semibold">{p.name}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {count} 筆
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Main BOM Detail Table */}
          <div className="lg:col-span-8 space-y-4">
            {selectedProduct && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {selectedProduct.id} ・ {selectedProduct.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{selectedProduct.name}</h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    單份標準配方（共 {productBomRows.length} 項物料）
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50/70 border-b border-slate-200 text-xs text-slate-500">
                      <tr>
                        <th className="text-left px-4 py-2.5 font-semibold">品項編號</th>
                        <th className="text-left px-4 py-2.5 font-semibold">物料類別</th>
                        <th className="text-left px-4 py-2.5 font-semibold">物料名稱</th>
                        <th className="text-left px-4 py-2.5 font-semibold">備註</th>
                        <th className="text-right px-4 py-2.5 font-semibold">用量</th>
                        <th className="text-left px-4 py-2.5 font-semibold">單位</th>
                        <th className="text-right px-4 py-2.5 font-semibold">編輯</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {productBomRows.map((row) => {
                        const isEdit = editingId === row.id;
                        return (
                          <tr key={row.id} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 text-xs text-slate-500 tabular-nums">
                              {row.productId}
                            </td>
                            <td className="px-4 py-2.5">
                              <MaterialCategoryBadge category={row.materialCategory} />
                            </td>
                            <td className="px-4 py-2.5 font-medium text-slate-900">
                              {row.materialName}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-slate-500">
                              {isEdit ? (
                                <input
                                  type="text"
                                  value={editNote}
                                  onChange={(e) => setEditNote(e.target.value)}
                                  className="px-2 py-1 rounded border border-slate-300 w-24 text-xs"
                                />
                              ) : (
                                row.note || '-'
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right font-bold text-slate-900 tabular-nums">
                              {isEdit ? (
                                <input
                                  type="number"
                                  step="any"
                                  value={editQty}
                                  onChange={(e) => setEditQty(e.target.value)}
                                  className="px-2 py-1 rounded border border-slate-300 w-20 text-right text-xs tabular-nums"
                                />
                              ) : (
                                formatQty(row.quantity)
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-slate-600">{row.unit}</td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              {isEdit ? (
                                <button
                                  onClick={() => {
                                    const q = parseFloat(editQty);
                                    if (!Number.isNaN(q) && q > 0) {
                                      updateBomItem(row.id, { quantity: q, note: editNote });
                                    }
                                    setEditingId(null);
                                  }}
                                  className="px-2 py-1 rounded bg-emerald-600 text-white text-xs font-medium inline-flex items-center gap-1 mr-1"
                                >
                                  <Save className="w-3 h-3" /> 儲存
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    setEditingId(row.id);
                                    setEditQty(String(row.quantity));
                                    setEditNote(row.note);
                                  }}
                                  className="text-xs text-slate-600 hover:text-slate-900 mr-2 font-medium"
                                >
                                  修改
                                </button>
                              )}
                              <button
                                onClick={() => deleteBomItem(row.id)}
                                className="text-rose-500 hover:text-rose-700 p-1"
                                title="刪除明細"
                              >
                                <Trash2 className="w-3.5 h-3.5 inline" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Add BOM Row Form */}
                <form
                  onSubmit={handleAddMainBom}
                  className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-end gap-2"
                >
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">類別</label>
                    <select
                      value={newCat}
                      onChange={(e) => setNewCat(e.target.value as MaterialCategory)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="食材">食材</option>
                      <option value="半成品">半成品</option>
                      <option value="包材">包材</option>
                    </select>
                  </div>
                  <div className="flex-1 min-w-[150px]">
                    <label className="block text-[11px] text-slate-500 mb-1">物料名稱</label>
                    <input
                      list="bom-mat-options"
                      value={newMatName}
                      onChange={(e) => {
                        setNewMatName(e.target.value);
                        const match = materialOptionsByCat.find((m) => m.name === e.target.value);
                        if (match) setNewUnit(match.baseUnit);
                      }}
                      placeholder="選擇或輸入物料名稱"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                    <datalist id="bom-mat-options">
                      {materialOptionsByCat.map((m) => (
                        <option key={m.id} value={m.name} />
                      ))}
                    </datalist>
                  </div>
                  <div className="w-20">
                    <label className="block text-[11px] text-slate-500 mb-1">用量</label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={newQty}
                      onChange={(e) => setNewQty(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white tabular-nums"
                    />
                  </div>
                  <div className="w-16">
                    <label className="block text-[11px] text-slate-500 mb-1">單位</label>
                    <input
                      type="text"
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                  <div className="w-28">
                    <label className="block text-[11px] text-slate-500 mb-1">備註</label>
                    <input
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="如：內餡"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> 新增明細
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Sub-BOM Layer */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-3 space-y-1.5">
            {subGroups.map((g) => {
              const active = g.subCode === selectedSubCode;
              return (
                <button
                  key={g.subCode}
                  onClick={() => {
                    setSelectedSubCode(g.subCode);
                    setYieldInput(String(g.standardYield));
                    setEditingId(null);
                  }}
                  className={`w-full text-left px-3 py-3 rounded-xl flex items-center justify-between text-xs transition ${
                    active ? 'bg-sky-700 text-white' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div>
                    <span className="font-mono opacity-80 mr-1.5">{g.subCode}</span>
                    <span className="font-bold">{g.subName}</span>
                    <p className={`text-[11px] mt-0.5 tabular-nums ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                      標準產出：{formatQty(g.standardYield)} {g.yieldUnit}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {g.count} 筆
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8">
            {selectedSubGroup && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 bg-sky-50 border-b border-sky-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-sky-700 font-semibold tabular-nums">
                      {selectedSubGroup.subCode} ・ 半成品子配方 Sub-BOM
                    </span>
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedSubGroup.subName}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-600">標準產出量：</span>
                    <input
                      type="number"
                      step="any"
                      value={yieldInput || selectedSubGroup.standardYield}
                      onChange={(e) => setYieldInput(e.target.value)}
                      className="w-20 px-2 py-1 rounded-lg border border-sky-300 bg-white text-right font-bold tabular-nums"
                    />
                    <span className="text-slate-600">{selectedSubGroup.yieldUnit}</span>
                    <button
                      onClick={() => {
                        const y = parseFloat(yieldInput);
                        if (!Number.isNaN(y) && y > 0) {
                          updateSubBomYield(selectedSubGroup.subCode, y);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-sky-700 text-white font-semibold hover:bg-sky-800"
                    >
                      更新產出
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                      <tr>
                        <th className="text-left px-4 py-2.5 font-semibold">半成品編號</th>
                        <th className="text-left px-4 py-2.5 font-semibold">物料類別</th>
                        <th className="text-left px-4 py-2.5 font-semibold">物料名稱</th>
                        <th className="text-right px-4 py-2.5 font-semibold">用量</th>
                        <th className="text-left px-4 py-2.5 font-semibold">單位</th>
                        <th className="text-left px-4 py-2.5 font-semibold">備註</th>
                        <th className="text-right px-4 py-2.5 font-semibold">編輯</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {currentSubRows.map((row) => {
                        const isEdit = editingId === row.id;
                        return (
                          <tr key={row.id} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 text-xs text-slate-500 tabular-nums">
                              {row.subCode}
                            </td>
                            <td className="px-4 py-2.5">
                              <MaterialCategoryBadge category={row.materialCategory} />
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-slate-900">
                              {row.materialName}
                            </td>
                            <td className="px-4 py-2.5 text-right font-bold text-slate-900 tabular-nums">
                              {isEdit ? (
                                <input
                                  type="number"
                                  step="any"
                                  value={editQty}
                                  onChange={(e) => setEditQty(e.target.value)}
                                  className="px-2 py-1 rounded border border-slate-300 w-20 text-right text-xs tabular-nums"
                                />
                              ) : (
                                formatQty(row.quantity)
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-slate-600">{row.unit}</td>
                            <td className="px-4 py-2.5 text-xs text-slate-500">
                              {isEdit ? (
                                <input
                                  type="text"
                                  value={editNote}
                                  onChange={(e) => setEditNote(e.target.value)}
                                  className="px-2 py-1 rounded border border-slate-300 w-24 text-xs"
                                />
                              ) : (
                                row.note || '-'
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              {isEdit ? (
                                <button
                                  onClick={() => {
                                    const q = parseFloat(editQty);
                                    if (!Number.isNaN(q) && q > 0) {
                                      updateSubBomItem(row.id, { quantity: q, note: editNote });
                                    }
                                    setEditingId(null);
                                  }}
                                  className="px-2 py-1 rounded bg-emerald-600 text-white text-xs font-medium inline-flex items-center gap-1 mr-1"
                                >
                                  <Save className="w-3 h-3" /> 儲存
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    setEditingId(row.id);
                                    setEditQty(String(row.quantity));
                                    setEditNote(row.note);
                                  }}
                                  className="text-xs text-slate-600 hover:text-slate-900 mr-2 font-medium"
                                >
                                  修改
                                </button>
                              )}
                              <button
                                onClick={() => deleteSubBomItem(row.id)}
                                className="text-rose-500 hover:text-rose-700 p-1"
                                title="刪除子配方明細"
                              >
                                <Trash2 className="w-3.5 h-3.5 inline" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Add Sub-BOM Row Form */}
                <form
                  onSubmit={handleAddSubBom}
                  className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-end gap-2"
                >
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">類別</label>
                    <select
                      value={newCat}
                      onChange={(e) => setNewCat(e.target.value as MaterialCategory)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="食材">食材</option>
                      <option value="半成品">半成品</option>
                    </select>
                  </div>
                  <div className="flex-1 min-w-[150px]">
                    <label className="block text-[11px] text-slate-500 mb-1">子原料名稱</label>
                    <input
                      list="subbom-mat-options"
                      value={newMatName}
                      onChange={(e) => {
                        setNewMatName(e.target.value);
                        const match = materialOptionsByCat.find((m) => m.name === e.target.value);
                        if (match) setNewUnit(match.baseUnit);
                      }}
                      placeholder="選擇或輸入原料名稱"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                    <datalist id="subbom-mat-options">
                      {materialOptionsByCat.map((m) => (
                        <option key={m.id} value={m.name} />
                      ))}
                    </datalist>
                  </div>
                  <div className="w-20">
                    <label className="block text-[11px] text-slate-500 mb-1">用量</label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={newQty}
                      onChange={(e) => setNewQty(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white tabular-nums"
                    />
                  </div>
                  <div className="w-16">
                    <label className="block text-[11px] text-slate-500 mb-1">單位</label>
                    <input
                      type="text"
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                  <div className="w-28">
                    <label className="block text-[11px] text-slate-500 mb-1">備註</label>
                    <input
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="如：冰水"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> 新增子配方
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
