export type AppSide = 'storefront' | 'admin';

export type AdminRole = '店長' | '烘焙師' | '門市人員';

export interface AdminSession {
  username: 'admin' | 'baker';
  displayName: string;
  defaultRole: AdminRole;
  isManager: boolean;
  loginAt: string;
}

export type ProductCategory =
  | '麵包類'
  | '冷藏蛋糕與慕斯'
  | '塔類與派類'
  | '常溫點心與泡芙'
  | '伴手禮與節慶禮盒';

export type MaterialCategory = '食材' | '半成品' | '包材';

export type OrderStatus =
  | '待付款'
  | '已確認'
  | '製作中'
  | '待取貨'
  | '已完成'
  | '已取消';

export type DeliveryMethod = '門市自取' | '宅配';

export type PickupSlot = '11:00-13:00' | '14:00-17:00' | '17:00-19:30';

export type InventoryLogType =
  | '進貨入庫'
  | '半成品生產入庫'
  | '損耗報廢'
  | '盤點調整'
  | '訂單扣庫';

export interface Product {
  id: string; // BK001 ~ BK025
  name: string;
  category: ProductCategory;
  price: number;
  spec: string;
  description: string;
  allergens: string[];
  dailyLimit: number;
  leadDays: number;
  isActive: boolean;
  accentColor: string;
  emoji: string;
  imageUrl?: string;
}

export interface MaterialBatch {
  id: string;
  batchNo: string;
  qty: number;
  expiryDate: string | null; // YYYY-MM-DD or null for packaging
  receivedAt: string; // YYYY-MM-DD
}

export interface Material {
  id: string; // MAT-I001, MAT-P001, SB001...
  code: string;
  name: string;
  category: MaterialCategory;
  baseUnit: string;
  purchaseUnit: string;
  conversionRate: number; // 1 purchaseUnit = conversionRate baseUnit
  safetyStock: number;
  batches: MaterialBatch[];
  note?: string;
}

export interface BomItem {
  id: string;
  productId: string;
  productName: string;
  materialCategory: MaterialCategory;
  materialName: string;
  materialId: string;
  note: string;
  quantity: number;
  unit: string;
}

export interface SubBomItem {
  id: string;
  subCode: string; // SB001 ~ SB006
  subName: string;
  standardYield: number;
  yieldUnit: string;
  materialCategory: MaterialCategory;
  materialName: string;
  materialId: string;
  quantity: number;
  unit: string;
  note: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  orderNo: string;
  createdAt: string;
  pickupDate: string; // YYYY-MM-DD
  pickupSlot: PickupSlot;
  deliveryMethod: DeliveryMethod;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  note: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
}

export interface InventoryLog {
  id: string;
  timestamp: string;
  type: InventoryLogType;
  materialId: string;
  materialName: string;
  materialCategory: MaterialCategory;
  batchNo: string;
  expiryDate: string | null;
  deltaQty: number;
  unit: string;
  beforeQty: number;
  afterQty: number;
  operatorRole: AdminRole;
  note: string;
}

export interface StoreSettings {
  minLeadDays: number;
  dailyStoreCap: number;
  pickupSlots: PickupSlot[];
}

export interface ExplosionSourceLine {
  productId: string;
  productName: string;
  productQty: number;
  path: string[]; // e.g. ['BK013 葡式蛋塔', 'SB006 冷凍千層起酥皮', 'SB005 千層派皮']
  contributionQty: number;
}

export interface PrepRequirementRow {
  materialId: string;
  materialName: string;
  materialCategory: MaterialCategory;
  unit: string;
  requiredQty: number;
  currentStock: number;
  safetyStock: number;
  shortageQty: number;
  sources: ExplosionSourceLine[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}
