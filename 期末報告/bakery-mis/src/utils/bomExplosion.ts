import type {
  BomItem,
  ExplosionSourceLine,
  Material,
  MaterialCategory,
  Order,
  OrderStatus,
  PrepRequirementRow,
  SubBomItem,
} from '../types/bakery';
import { getMaterialTotalStock } from './fifoInventory';
import { formatQty } from './formatters';

export type PrepExplosionMode = 'direct' | 'multi_level';

export interface PrepCalculationResult {
  rows: PrepRequirementRow[];
  matchedOrdersCount: number;
  totalUnits: number;
  cycleWarnings: string[];
}

/**
 * 計算特定日期與指定訂單狀態範圍的備料需求
 * - direct: 僅彙總主商品 BOM 直接消耗的食材、半成品與包材
 * - multi_level: 遞迴展開所有半成品 (Sub-BOM) 為基礎食材與包材
 *   公式: 基礎原料需求 = (主商品所需的半成品用量 / 半成品標準產出量) × 子配方原料用量
 */
export function calculateDailyPrepRequirements(params: {
  orders: Order[];
  pickupDate: string;
  includedStatuses: OrderStatus[];
  bomItems: BomItem[];
  subBomItems: SubBomItem[];
  materials: Material[];
  mode: PrepExplosionMode;
}): PrepCalculationResult {
  const { orders, pickupDate, includedStatuses, bomItems, subBomItems, materials, mode } = params;

  const matchedOrders = orders.filter(
    (o) => o.pickupDate === pickupDate && includedStatuses.includes(o.status)
  );

  // 1. 統計各主商品總訂購數量
  const productQtyMap = new Map<string, { productName: string; qty: number }>();
  let totalUnits = 0;

  for (const order of matchedOrders) {
    for (const item of order.items) {
      totalUnits += item.quantity;
      const existing = productQtyMap.get(item.productId);
      if (existing) {
        existing.qty += item.quantity;
      } else {
        productQtyMap.set(item.productId, { productName: item.productName, qty: item.quantity });
      }
    }
  }

  // 建立查詢索引
  const materialByKey = new Map<string, Material>();
  const materialById = new Map<string, Material>();
  for (const mat of materials) {
    materialByKey.set(`${mat.category}::${mat.name}`, mat);
    materialById.set(mat.id, mat);
  }

  const subBomBySubName = new Map<string, SubBomItem[]>();
  const subBomBySubCode = new Map<string, SubBomItem[]>();
  for (const row of subBomItems) {
    const byName = subBomBySubName.get(row.subName) ?? [];
    byName.push(row);
    subBomBySubName.set(row.subName, byName);

    const byCode = subBomBySubCode.get(row.subCode) ?? [];
    byCode.push(row);
    subBomBySubCode.set(row.subCode, byCode);
  }

  // 彙總目標 Map
  const resultMap = new Map<
    string,
    {
      materialId: string;
      materialName: string;
      materialCategory: MaterialCategory;
      unit: string;
      requiredQty: number;
      sources: ExplosionSourceLine[];
    }
  >();

  const cycleWarnings: string[] = [];

  const addRequirement = (
    materialId: string,
    materialName: string,
    materialCategory: MaterialCategory,
    unit: string,
    qty: number,
    source: ExplosionSourceLine
  ) => {
    const aggKey = `${materialCategory}::${materialName}::${unit}`;
    const existing = resultMap.get(aggKey);
    if (existing) {
      existing.requiredQty += qty;
      const sameSource = existing.sources.find(
        (s) => s.productId === source.productId && s.path.join('>') === source.path.join('>')
      );
      if (sameSource) {
        sameSource.contributionQty += source.contributionQty;
      } else {
        existing.sources.push({ ...source });
      }
    } else {
      resultMap.set(aggKey, {
        materialId,
        materialName,
        materialCategory,
        unit,
        requiredQty: qty,
        sources: [{ ...source }],
      });
    }
  };

  const expandRecursive = (
    materialId: string,
    materialName: string,
    materialCategory: MaterialCategory,
    unit: string,
    requiredQty: number,
    productId: string,
    productName: string,
    productQty: number,
    path: string[],
    visitedSubCodes: Set<string>
  ) => {
    if (mode === 'multi_level' && materialCategory === '半成品') {
      const subRows = subBomBySubCode.get(materialId) ?? subBomBySubName.get(materialName);
      if (subRows && subRows.length > 0) {
        const subCode = subRows[0].subCode;
        const stdYield = subRows[0].standardYield || 1;
        if (visitedSubCodes.has(subCode)) {
          cycleWarnings.push(`偵測到半成品循環參照：${path.join(' → ')} → ${subCode} ${materialName}`);
          addRequirement(materialId, materialName, materialCategory, unit, requiredQty, {
            productId,
            productName,
            productQty,
            path,
            contributionQty: requiredQty,
          });
          return;
        }

        const nextVisited = new Set(visitedSubCodes);
        nextVisited.add(subCode);
        const ratio = requiredQty / stdYield;

        for (const child of subRows) {
          const childQty = ratio * child.quantity;
          expandRecursive(
            child.materialId,
            child.materialName,
            child.materialCategory,
            child.unit,
            childQty,
            productId,
            productName,
            productQty,
            [...path, `${subCode} ${materialName}`],
            nextVisited
          );
        }
        return;
      }
    }

    addRequirement(materialId, materialName, materialCategory, unit, requiredQty, {
      productId,
      productName,
      productQty,
      path,
      contributionQty: requiredQty,
    });
  };

  // 2. 展開每一項訂單商品
  for (const [productId, { productName, qty }] of productQtyMap.entries()) {
    const productBom = bomItems.filter((b) => b.productId === productId);
    for (const line of productBom) {
      const totalLineQty = qty * line.quantity;
      const mat =
        materialById.get(line.materialId) ??
        materialByKey.get(`${line.materialCategory}::${line.materialName}`);
      const resolvedId = mat?.id ?? line.materialId;

      expandRecursive(
        resolvedId,
        line.materialName,
        line.materialCategory,
        line.unit,
        totalLineQty,
        productId,
        productName,
        qty,
        [`${productId} ${productName}`],
        new Set<string>()
      );
    }
  }

  // 3. 結合庫存量與排序
  const catOrder: Record<MaterialCategory, number> = { 半成品: 1, 食材: 2, 包材: 3 };
  const rows: PrepRequirementRow[] = Array.from(resultMap.values())
    .map((entry) => {
      const mat =
        materialById.get(entry.materialId) ??
        materialByKey.get(`${entry.materialCategory}::${entry.materialName}`);
      const currentStock = mat ? getMaterialTotalStock(mat) : 0;
      const safetyStock = mat ? mat.safetyStock : 0;
      const requiredQty = Number(entry.requiredQty.toFixed(2));
      const shortageQty = Math.max(0, Number((requiredQty - currentStock).toFixed(2)));
      return {
        materialId: mat?.id ?? entry.materialId,
        materialName: entry.materialName,
        materialCategory: entry.materialCategory,
        unit: entry.unit,
        requiredQty,
        currentStock,
        safetyStock,
        shortageQty,
        sources: entry.sources,
      };
    })
    .sort((a, b) => {
      if (a.shortageQty > 0 && b.shortageQty === 0) return -1;
      if (a.shortageQty === 0 && b.shortageQty > 0) return 1;
      const cDiff = catOrder[a.materialCategory] - catOrder[b.materialCategory];
      return cDiff !== 0 ? cDiff : b.requiredQty - a.requiredQty;
    });

  return {
    rows,
    matchedOrdersCount: matchedOrders.length,
    totalUnits,
    cycleWarnings: Array.from(new Set(cycleWarnings)),
  };
}

/**
 * 檢查編輯 Sub-BOM 時是否會產生循環依賴
 */
export function wouldCreateSubBomCycle(
  subBomItems: SubBomItem[],
  parentSubCode: string,
  candidateChildName: string,
  candidateChildCategory: MaterialCategory
): boolean {
  if (candidateChildCategory !== '半成品') return false;
  const parentName = subBomItems.find((s) => s.subCode === parentSubCode)?.subName;
  if (candidateChildName === parentName) return true;

  // BFS from candidateChildName downward
  const queue = [candidateChildName];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    const children = subBomItems.filter((s) => s.subName === curr);
    for (const c of children) {
      if (c.materialCategory === '半成品') {
        if (c.materialName === parentName) return true;
        queue.push(c.materialName);
      }
    }
  }
  return false;
}

export function buildPrepCsvContent(
  pickupDate: string,
  mode: PrepExplosionMode,
  rows: PrepRequirementRow[]
): string {
  const modeLabel = mode === 'multi_level' ? '多階展開(含Sub-BOM)' : '直接需求';
  const header = [
    '取貨日期',
    '計算模式',
    '物料編號',
    '物料類別',
    '物料名稱',
    '總需求量',
    '單位',
    '目前庫存',
    '待採購缺口',
    '來源展開明細',
  ].join(',');

  const escapeCsv = (v: string) => `"${v.replace(/"/g, '""')}"`;

  const lines = rows.map((r) => {
    const sourceText = r.sources
      .map((s) => `${s.path.join(' → ')} (${formatQty(s.contributionQty)}${r.unit})`)
      .join(' | ');
    return [
      pickupDate,
      modeLabel,
      r.materialId,
      r.materialCategory,
      escapeCsv(r.materialName),
      r.requiredQty,
      r.unit,
      r.currentStock,
      r.shortageQty,
      escapeCsv(sourceText),
    ].join(',');
  });

  // Add UTF-8 BOM for Excel Traditional Chinese compatibility
  return '\uFEFF' + [header, ...lines].join('\r\n');
}
