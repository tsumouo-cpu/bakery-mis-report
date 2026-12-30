import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { buildSeedDataset, INITIAL_STORE_SETTINGS } from '../data/seedData';
import type {
  AdminRole,
  AdminSession,
  AppSide,
  BomItem,
  DeliveryMethod,
  InventoryLog,
  Material,
  MaterialCategory,
  Order,
  OrderItem,
  OrderStatus,
  PickupSlot,
  Product,
  StoreSettings,
  SubBomItem,
  ToastMessage,
} from '../types/bakery';
import { wouldCreateSubBomCycle } from '../utils/bomExplosion';
import { deductBatchesFifo, getMaterialTotalStock, getSortedFifoBatches } from '../utils/fifoInventory';
import { formatNowTimestamp, formatQty, getTodayDateStr } from '../utils/formatters';

const STORAGE_KEY = 'bakery_mis_state_v1';
const SESSION_KEY = 'bakery_admin_session_v1';

function loadAdminSession(): AdminSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    if (parsed && (parsed.username === 'admin' || parsed.username === 'baker')) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

interface PersistedState {
  products: Product[];
  materials: Material[];
  bomItems: BomItem[];
  subBomItems: SubBomItem[];
  orders: Order[];
  inventoryLogs: InventoryLog[];
  settings: StoreSettings;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.materials)) {
        const nextSettings =
          parsed.settings && parsed.settings.dailyStoreCap < 200
            ? { ...parsed.settings, dailyStoreCap: 200 }
            : parsed.settings ?? INITIAL_STORE_SETTINGS;
        return {
          ...parsed,
          settings: nextSettings,
          products: parsed.products.map((p) => ({
            ...p,
            imageUrl: p.imageUrl || `/images/${p.id}.jpg`,
          })),
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  const seed = buildSeedDataset(getTodayDateStr());
  return {
    ...seed,
    settings: INITIAL_STORE_SETTINGS,
  };
}

interface PlaceOrderPayload {
  pickupDate: string;
  pickupSlot: PickupSlot;
  deliveryMethod: DeliveryMethod;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  note: string;
  items: OrderItem[];
}

interface BakeryContextValue {
  appSide: AppSide;
  setAppSide: (side: AppSide) => void;
  adminSession: AdminSession | null;
  loginAdmin: (username: string, password: string) => { ok: boolean; error?: string };
  logoutAdmin: () => void;
  adminRole: AdminRole;
  setAdminRole: (role: AdminRole) => void;
  products: Product[];
  materials: Material[];
  bomItems: BomItem[];
  subBomItems: SubBomItem[];
  orders: Order[];
  inventoryLogs: InventoryLog[];
  settings: StoreSettings;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  // Storefront actions
  placeOrder: (payload: PlaceOrderPayload) => { ok: boolean; orderNo?: string; error?: string };
  getDateBookedCount: (pickupDate: string, productId?: string) => number;
  // Admin order actions
  updateOrderStatus: (orderNo: string, nextStatus: OrderStatus) => void;
  // Inventory actions
  receiveStock: (params: {
    materialId: string;
    qty: number;
    batchNo: string;
    expiryDate: string | null;
    note: string;
  }) => void;
  produceSemiFinished: (params: {
    subCode: string;
    batchesCount: number;
    batchNo: string;
    expiryDate: string;
    note: string;
  }) => { ok: boolean; error?: string };
  scrapStock: (params: {
    materialId: string;
    qty: number;
    batchId?: string;
    note: string;
  }) => void;
  adjustStock: (params: {
    materialId: string;
    newTotalQty: number;
    note: string;
  }) => void;
  // BOM actions
  addBomItem: (item: Omit<BomItem, 'id' | 'materialId'>) => void;
  updateBomItem: (id: string, patch: Partial<Pick<BomItem, 'quantity' | 'note' | 'unit'>>) => void;
  deleteBomItem: (id: string) => void;
  // Sub-BOM actions
  addSubBomItem: (item: Omit<SubBomItem, 'id' | 'materialId'>) => { ok: boolean; error?: string };
  updateSubBomItem: (id: string, patch: Partial<Pick<SubBomItem, 'quantity' | 'note' | 'unit'>>) => void;
  deleteSubBomItem: (id: string) => void;
  updateSubBomYield: (subCode: string, standardYield: number) => void;
  // Settings & reset
  updateStoreSettings: (patch: Partial<StoreSettings>) => void;
  resetAllData: () => void;
}

const BakeryContext = createContext<BakeryContextValue | null>(null);

export const BakeryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appSide, setAppSide] = useState<AppSide>('storefront');
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() => loadAdminSession());
  const [adminRole, setAdminRole] = useState<AdminRole>(
    () => loadAdminSession()?.defaultRole ?? '店長'
  );
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      if (adminSession) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(adminSession));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [adminSession]);

  const loginAdmin = (usernameInput: string, passwordInput: string) => {
    const u = usernameInput.trim().toLowerCase();
    const p = passwordInput.trim();

    if (u === 'admin' && p === '1234') {
      const session: AdminSession = {
        username: 'admin',
        displayName: '管理員 (admin)',
        defaultRole: '店長',
        isManager: true,
        loginAt: formatNowTimestamp(),
      };
      setAdminSession(session);
      setAdminRole('店長');
      addToast({ type: 'success', title: '登入成功', description: '歡迎回來，系統管理員' });
      return { ok: true };
    }

    if (u === 'baker' && p === '1234') {
      const session: AdminSession = {
        username: 'baker',
        displayName: '烘焙師 (baker)',
        defaultRole: '烘焙師',
        isManager: false,
        loginAt: formatNowTimestamp(),
      };
      setAdminSession(session);
      setAdminRole('烘焙師');
      addToast({ type: 'success', title: '登入成功', description: '歡迎回來，烘焙師傅' });
      return { ok: true };
    }

    return { ok: false, error: '帳號或密碼錯誤，請確認後再試。' };
  };

  const logoutAdmin = () => {
    setAdminSession(null);
    addToast({ type: 'info', title: '已登出後台系統' });
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const getDateBookedCount = (pickupDate: string, productId?: string) => {
    return state.orders
      .filter((o) => o.pickupDate === pickupDate && o.status !== '已取消')
      .reduce((sum, order) => {
        if (!productId) {
          return sum + order.items.reduce((s, it) => s + it.quantity, 0);
        }
        const found = order.items.find((it) => it.productId === productId);
        return sum + (found ? found.quantity : 0);
      }, 0);
  };

  const placeOrder = (payload: PlaceOrderPayload) => {
    if (payload.items.length === 0) {
      return { ok: false, error: '購物車目前是空的，請先加入商品。' };
    }

    const totalNewUnits = payload.items.reduce((s, i) => s + i.quantity, 0);
    const existingDayUnits = getDateBookedCount(payload.pickupDate);
    if (existingDayUnits + totalNewUnits > state.settings.dailyStoreCap) {
      const remaining = Math.max(0, state.settings.dailyStoreCap - existingDayUnits);
      return {
        ok: false,
        error: `${payload.pickupDate} 全店接單上限為 ${state.settings.dailyStoreCap} 份，目前僅剩 ${remaining} 份可訂購。`,
      };
    }

    // Check per-product daily limit
    for (const item of payload.items) {
      const prod = state.products.find((p) => p.id === item.productId);
      if (prod) {
        const booked = getDateBookedCount(payload.pickupDate, prod.id);
        if (booked + item.quantity > prod.dailyLimit) {
          return {
            ok: false,
            error: `「${prod.name}」在 ${payload.pickupDate} 每日限量 ${prod.dailyLimit} 份，目前僅剩 ${Math.max(
              0,
              prod.dailyLimit - booked
            )} 份。`,
          };
        }
      }
    }

    const dateCompact = payload.pickupDate.replace(/-/g, '');
    const sameDayOrders = state.orders.filter((o) => o.orderNo.includes(dateCompact));
    const seq = String(sameDayOrders.length + 1).padStart(3, '0');
    const orderNo = `ORD-${dateCompact}-${seq}`;
    const totalAmount = payload.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);

    const newOrder: Order = {
      orderNo,
      createdAt: formatNowTimestamp(),
      pickupDate: payload.pickupDate,
      pickupSlot: payload.pickupSlot,
      deliveryMethod: payload.deliveryMethod,
      customerName: payload.customerName.trim(),
      customerPhone: payload.customerPhone.trim(),
      customerAddress: payload.customerAddress?.trim(),
      note: payload.note.trim(),
      items: payload.items,
      totalAmount,
      status: '待付款',
    };

    setState((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
    }));

    addToast({
      type: 'success',
      title: `預定送出成功！單號 ${orderNo}`,
      description: '訂單已同步寫入後台營運系統。',
    });

    return { ok: true, orderNo };
  };

  const updateOrderStatus = (orderNo: string, nextStatus: OrderStatus) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.orderNo === orderNo ? { ...o, status: nextStatus } : o)),
    }));
    addToast({
      type: 'success',
      title: `訂單 ${orderNo} 狀態已更新`,
      description: `目前狀態變更為「${nextStatus}」`,
    });
  };

  const receiveStock: BakeryContextValue['receiveStock'] = ({
    materialId,
    qty,
    batchNo,
    expiryDate,
    note,
  }) => {
    if (qty <= 0) return;
    setState((prev) => {
      const target = prev.materials.find((m) => m.id === materialId);
      if (!target) return prev;
      const beforeQty = getMaterialTotalStock(target);
      const afterQty = Number((beforeQty + qty).toFixed(4));
      const newBatch = {
        id: `${materialId}-B-${Date.now()}`,
        batchNo: batchNo.trim() || `LOT-${Date.now().toString().slice(-6)}`,
        qty,
        expiryDate,
        receivedAt: getTodayDateStr(),
      };

      const nextMaterials = prev.materials.map((m) =>
        m.id === materialId
          ? { ...m, batches: getSortedFifoBatches([...m.batches, newBatch]) }
          : m
      );

      const log: InventoryLog = {
        id: `LOG-${Date.now()}`,
        timestamp: formatNowTimestamp(),
        type: '進貨入庫',
        materialId: target.id,
        materialName: target.name,
        materialCategory: target.category,
        batchNo: newBatch.batchNo,
        expiryDate,
        deltaQty: qty,
        unit: target.baseUnit,
        beforeQty,
        afterQty,
        operatorRole: adminRole,
        note: note.trim() || '進貨驗收入庫',
      };

      return {
        ...prev,
        materials: nextMaterials,
        inventoryLogs: [log, ...prev.inventoryLogs],
      };
    });
    addToast({
      type: 'success',
      title: '進貨入庫成功',
      description: `已新增批號 ${batchNo}，數量 +${formatQty(qty)}`,
    });
  };

  const produceSemiFinished: BakeryContextValue['produceSemiFinished'] = ({
    subCode,
    batchesCount,
    batchNo,
    expiryDate,
    note,
  }) => {
    const subRows = state.subBomItems.filter((s) => s.subCode === subCode);
    if (subRows.length === 0 || batchesCount <= 0) {
      return { ok: false, error: '找不到對應的半成品子配方或生產批數無效。' };
    }

    const stdYield = subRows[0].standardYield;
    const subName = subRows[0].subName;
    const yieldUnit = subRows[0].yieldUnit;
    const producedQty = Number((stdYield * batchesCount).toFixed(2));

    // Check material availability first (allow soft warning or strict check — let's warn if insufficient)
    const shortages: string[] = [];
    for (const child of subRows) {
      const reqQty = child.quantity * batchesCount;
      const mat = state.materials.find(
        (m) => m.id === child.materialId || (m.name === child.materialName && m.category === child.materialCategory)
      );
      const avail = mat ? getMaterialTotalStock(mat) : 0;
      if (avail < reqQty) {
        shortages.push(`${child.materialName} (需 ${formatQty(reqQty)}${child.unit} / 僅剩 ${formatQty(avail)}${child.unit})`);
      }
    }
    if (shortages.length > 0) {
      addToast({
        type: 'error',
        title: '原料庫存不足，無法生產入庫',
        description: shortages.join('；'),
      });
      return { ok: false, error: `庫存不足：${shortages.join('、')}` };
    }

    setState((prev) => {
      let nextMaterials = [...prev.materials];
      const newLogs: InventoryLog[] = [];
      const ts = formatNowTimestamp();

      // 1. FIFO deduct each child ingredient/semi-finished
      for (const child of subRows) {
        const reqQty = Number((child.quantity * batchesCount).toFixed(4));
        const matIdx = nextMaterials.findIndex(
          (m) => m.id === child.materialId || (m.name === child.materialName && m.category === child.materialCategory)
        );
        if (matIdx === -1) continue;
        const mat = nextMaterials[matIdx];
        const beforeQty = getMaterialTotalStock(mat);
        const fifoRes = deductBatchesFifo(mat.batches, reqQty);
        const afterQty = Number((beforeQty - reqQty).toFixed(4));

        nextMaterials[matIdx] = { ...mat, batches: fifoRes.updatedBatches };

        newLogs.push({
          id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: ts,
          type: '半成品生產入庫',
          materialId: mat.id,
          materialName: mat.name,
          materialCategory: mat.category,
          batchNo: fifoRes.deductedBatches.map((d) => d.batchNo).join(', ') || '-',
          expiryDate: fifoRes.deductedBatches[0]?.expiryDate ?? null,
          deltaQty: -reqQty,
          unit: mat.baseUnit,
          beforeQty,
          afterQty,
          operatorRole: adminRole,
          note: `生產「${subName}」${batchesCount}批 (${batchNo}) 耗用`,
        });
      }

      // 2. Add produced semi-finished batch
      const semiIdx = nextMaterials.findIndex(
        (m) => m.category === '半成品' && (m.code === subCode || m.name === subName)
      );
      if (semiIdx !== -1) {
        const semiMat = nextMaterials[semiIdx];
        const beforeSemi = getMaterialTotalStock(semiMat);
        const afterSemi = Number((beforeSemi + producedQty).toFixed(4));
        const newSemiBatch = {
          id: `${semiMat.id}-B-${Date.now()}`,
          batchNo: batchNo.trim() || `${subCode}-${Date.now().toString().slice(-4)}`,
          qty: producedQty,
          expiryDate,
          receivedAt: getTodayDateStr(),
        };
        nextMaterials[semiIdx] = {
          ...semiMat,
          batches: getSortedFifoBatches([...semiMat.batches, newSemiBatch]),
        };

        newLogs.unshift({
          id: `LOG-${Date.now()}-SEMI`,
          timestamp: ts,
          type: '半成品生產入庫',
          materialId: semiMat.id,
          materialName: semiMat.name,
          materialCategory: '半成品',
          batchNo: newSemiBatch.batchNo,
          expiryDate,
          deltaQty: producedQty,
          unit: yieldUnit,
          beforeQty: beforeSemi,
          afterQty: afterSemi,
          operatorRole: adminRole,
          note: note.trim() || `依 ${subCode} 配方生產 ${batchesCount} 批入庫`,
        });
      }

      return {
        ...prev,
        materials: nextMaterials,
        inventoryLogs: [...newLogs, ...prev.inventoryLogs],
      };
    });

    addToast({
      type: 'success',
      title: `半成品生產入庫完成`,
      description: `已入庫「${subName}」${formatQty(producedQty)}${yieldUnit}，並依 FIFO 扣除對應原料。`,
    });
    return { ok: true };
  };

  const scrapStock: BakeryContextValue['scrapStock'] = ({ materialId, qty, batchId, note }) => {
    if (qty <= 0) return;
    setState((prev) => {
      const mat = prev.materials.find((m) => m.id === materialId);
      if (!mat) return prev;
      const beforeQty = getMaterialTotalStock(mat);
      const actualDeduct = Math.min(beforeQty, qty);
      if (actualDeduct <= 0) return prev;

      let updatedBatches = mat.batches;
      let batchNoUsed = '-';
      let expUsed: string | null = null;

      if (batchId) {
        const targetBatch = mat.batches.find((b) => b.id === batchId);
        if (targetBatch) {
          batchNoUsed = targetBatch.batchNo;
          expUsed = targetBatch.expiryDate;
          const take = Math.min(targetBatch.qty, actualDeduct);
          const rem = Number((targetBatch.qty - take).toFixed(4));
          updatedBatches = mat.batches
            .map((b) => (b.id === batchId ? { ...b, qty: rem } : b))
            .filter((b) => b.qty > 1e-6);
        }
      } else {
        const res = deductBatchesFifo(mat.batches, actualDeduct);
        updatedBatches = res.updatedBatches;
        batchNoUsed = res.deductedBatches.map((d) => d.batchNo).join(', ');
        expUsed = res.deductedBatches[0]?.expiryDate ?? null;
      }

      const afterQty = Number(
        updatedBatches.reduce((s, b) => s + b.qty, 0).toFixed(4)
      );

      const log: InventoryLog = {
        id: `LOG-${Date.now()}`,
        timestamp: formatNowTimestamp(),
        type: '損耗報廢',
        materialId: mat.id,
        materialName: mat.name,
        materialCategory: mat.category,
        batchNo: batchNoUsed,
        expiryDate: expUsed,
        deltaQty: Number((afterQty - beforeQty).toFixed(4)),
        unit: mat.baseUnit,
        beforeQty,
        afterQty,
        operatorRole: adminRole,
        note: note.trim() || '過期或損耗報廢',
      };

      return {
        ...prev,
        materials: prev.materials.map((m) =>
          m.id === materialId ? { ...m, batches: getSortedFifoBatches(updatedBatches) } : m
        ),
        inventoryLogs: [log, ...prev.inventoryLogs],
      };
    });

    addToast({
      type: 'warning',
      title: '已登記損耗報廢',
      description: `已從庫存扣除 ${formatQty(qty)}`,
    });
  };

  const adjustStock: BakeryContextValue['adjustStock'] = ({ materialId, newTotalQty, note }) => {
    if (newTotalQty < 0) return;
    setState((prev) => {
      const mat = prev.materials.find((m) => m.id === materialId);
      if (!mat) return prev;
      const beforeQty = getMaterialTotalStock(mat);
      const delta = Number((newTotalQty - beforeQty).toFixed(4));
      if (Math.abs(delta) < 1e-6) return prev;

      let updatedBatches = [...mat.batches];
      let batchLabel = '盤點調整';
      if (delta > 0) {
        if (updatedBatches.length > 0) {
          const lastIdx = updatedBatches.length - 1;
          updatedBatches[lastIdx] = {
            ...updatedBatches[lastIdx],
            qty: Number((updatedBatches[lastIdx].qty + delta).toFixed(4)),
          };
          batchLabel = updatedBatches[lastIdx].batchNo;
        } else {
          batchLabel = `ADJ-${getTodayDateStr().replace(/-/g, '')}`;
          updatedBatches.push({
            id: `${mat.id}-ADJ-${Date.now()}`,
            batchNo: batchLabel,
            qty: delta,
            expiryDate: null,
            receivedAt: getTodayDateStr(),
          });
        }
      } else {
        const res = deductBatchesFifo(updatedBatches, Math.abs(delta));
        updatedBatches = res.updatedBatches;
        batchLabel = res.deductedBatches.map((d) => d.batchNo).join(', ') || 'FIFO調整';
      }

      const log: InventoryLog = {
        id: `LOG-${Date.now()}`,
        timestamp: formatNowTimestamp(),
        type: '盤點調整',
        materialId: mat.id,
        materialName: mat.name,
        materialCategory: mat.category,
        batchNo: batchLabel,
        expiryDate: null,
        deltaQty: delta,
        unit: mat.baseUnit,
        beforeQty,
        afterQty: newTotalQty,
        operatorRole: adminRole,
        note: note.trim() || '實地盤點庫存校正',
      };

      return {
        ...prev,
        materials: prev.materials.map((m) =>
          m.id === materialId ? { ...m, batches: getSortedFifoBatches(updatedBatches) } : m
        ),
        inventoryLogs: [log, ...prev.inventoryLogs],
      };
    });

    addToast({
      type: 'success',
      title: '盤點調整已儲存',
      description: `最新庫存已更新為 ${formatQty(newTotalQty)}`,
    });
  };

  const resolveOrCreateMaterial = (
    materials: Material[],
    category: MaterialCategory,
    name: string,
    unit: string
  ): { materialId: string; nextMaterials: Material[] } => {
    const existing = materials.find((m) => m.category === category && m.name === name);
    if (existing) return { materialId: existing.id, nextMaterials: materials };
    const prefix = category === '食材' ? 'MAT-I' : category === '包材' ? 'MAT-P' : 'SB';
    const newId = `${prefix}${Date.now().toString().slice(-4)}`;
    const created: Material = {
      id: newId,
      code: newId,
      name,
      category,
      baseUnit: unit,
      purchaseUnit: `批 (${unit})`,
      conversionRate: 1,
      safetyStock: 100,
      batches: [],
    };
    return { materialId: newId, nextMaterials: [...materials, created] };
  };

  const addBomItem: BakeryContextValue['addBomItem'] = (item) => {
    setState((prev) => {
      const { materialId, nextMaterials } = resolveOrCreateMaterial(
        prev.materials,
        item.materialCategory,
        item.materialName,
        item.unit
      );
      const created: BomItem = {
        ...item,
        id: `BOM-${Date.now()}`,
        materialId,
      };
      return {
        ...prev,
        materials: nextMaterials,
        bomItems: [...prev.bomItems, created],
      };
    });
    addToast({ type: 'success', title: '已新增主商品 BOM 明細' });
  };

  const updateBomItem: BakeryContextValue['updateBomItem'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      bomItems: prev.bomItems.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
    addToast({ type: 'success', title: '主商品配方已更新' });
  };

  const deleteBomItem: BakeryContextValue['deleteBomItem'] = (id) => {
    setState((prev) => ({
      ...prev,
      bomItems: prev.bomItems.filter((b) => b.id !== id),
    }));
    addToast({ type: 'info', title: '已移除該筆主商品 BOM 明細' });
  };

  const addSubBomItem: BakeryContextValue['addSubBomItem'] = (item) => {
    if (
      wouldCreateSubBomCycle(
        state.subBomItems,
        item.subCode,
        item.materialName,
        item.materialCategory
      )
    ) {
      addToast({
        type: 'error',
        title: '配方無法儲存：偵測到循環依賴',
        description: `${item.subName} 不可直接或間接參照自身`,
      });
      return { ok: false, error: '半成品子配方不可產生循環依賴。' };
    }

    setState((prev) => {
      const { materialId, nextMaterials } = resolveOrCreateMaterial(
        prev.materials,
        item.materialCategory,
        item.materialName,
        item.unit
      );
      const created: SubBomItem = {
        ...item,
        id: `SUB-${Date.now()}`,
        materialId,
      };
      return {
        ...prev,
        materials: nextMaterials,
        subBomItems: [...prev.subBomItems, created],
      };
    });
    addToast({ type: 'success', title: '已新增半成品子配方明細' });
    return { ok: true };
  };

  const updateSubBomItem: BakeryContextValue['updateSubBomItem'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      subBomItems: prev.subBomItems.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    addToast({ type: 'success', title: '半成品子配方已更新' });
  };

  const deleteSubBomItem: BakeryContextValue['deleteSubBomItem'] = (id) => {
    setState((prev) => ({
      ...prev,
      subBomItems: prev.subBomItems.filter((s) => s.id !== id),
    }));
    addToast({ type: 'info', title: '已移除半成品子配方明細' });
  };

  const updateSubBomYield = (subCode: string, standardYield: number) => {
    if (standardYield <= 0) return;
    setState((prev) => ({
      ...prev,
      subBomItems: prev.subBomItems.map((s) =>
        s.subCode === subCode ? { ...s, standardYield } : s
      ),
    }));
    addToast({ type: 'success', title: `${subCode} 標準產出量已更新` });
  };

  const updateStoreSettings = (patch: Partial<StoreSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    addToast({ type: 'success', title: '接單檔期設定已更新' });
  };

  const resetAllData = () => {
    const seed = buildSeedDataset(getTodayDateStr());
    const fresh: PersistedState = {
      ...seed,
      settings: INITIAL_STORE_SETTINGS,
    };
    setState(fresh);
    addToast({
      type: 'info',
      title: '系統已重置為初始展示資料',
      description: '已還原 25 項商品、218 筆 BOM 與 27 筆 Sub-BOM。',
    });
  };

  const value = useMemo<BakeryContextValue>(
    () => ({
      appSide,
      setAppSide,
      adminSession,
      loginAdmin,
      logoutAdmin,
      adminRole,
      setAdminRole,
      products: state.products,
      materials: state.materials,
      bomItems: state.bomItems,
      subBomItems: state.subBomItems,
      orders: state.orders,
      inventoryLogs: state.inventoryLogs,
      settings: state.settings,
      toasts,
      addToast,
      dismissToast,
      placeOrder,
      getDateBookedCount,
      updateOrderStatus,
      receiveStock,
      produceSemiFinished,
      scrapStock,
      adjustStock,
      addBomItem,
      updateBomItem,
      deleteBomItem,
      addSubBomItem,
      updateSubBomItem,
      deleteSubBomItem,
      updateSubBomYield,
      updateStoreSettings,
      resetAllData,
    }),
    [appSide, adminSession, adminRole, state, toasts]
  );

  return <BakeryContext.Provider value={value}>{children}</BakeryContext.Provider>;
};

export function useBakeryStore() {
  const ctx = useContext(BakeryContext);
  if (!ctx) throw new Error('useBakeryStore must be used inside BakeryProvider');
  return ctx;
}
