import type { Material, MaterialBatch } from '../types/bakery';
import { diffDays, getTodayDateStr } from './formatters';

export function getMaterialTotalStock(material: Material): number {
  return Number(
    material.batches.reduce((sum, b) => sum + Math.max(0, b.qty), 0).toFixed(4)
  );
}

export function getSortedFifoBatches(batches: MaterialBatch[]): MaterialBatch[] {
  return [...batches].sort((a, b) => {
    if (!a.expiryDate && !b.expiryDate) return a.receivedAt.localeCompare(b.receivedAt);
    if (!a.expiryDate) return 1;
    if (!b.expiryDate) return -1;
    const cmp = a.expiryDate.localeCompare(b.expiryDate);
    return cmp !== 0 ? cmp : a.receivedAt.localeCompare(b.receivedAt);
  });
}

export function getNearestExpiryDate(material: Material): string | null {
  const activeWithExpiry = getSortedFifoBatches(material.batches).filter(
    (b) => b.qty > 0 && b.expiryDate
  );
  return activeWithExpiry.length > 0 ? activeWithExpiry[0].expiryDate : null;
}

export function isBelowSafetyStock(material: Material): boolean {
  return getMaterialTotalStock(material) < material.safetyStock;
}

export function getExpiringBatches(
  material: Material,
  withinDays = 7,
  todayStr = getTodayDateStr()
): Array<MaterialBatch & { daysRemaining: number }> {
  return getSortedFifoBatches(material.batches)
    .filter((b) => b.qty > 0 && b.expiryDate !== null)
    .map((b) => ({
      ...b,
      daysRemaining: diffDays(todayStr, b.expiryDate as string),
    }))
    .filter((b) => b.daysRemaining <= withinDays);
}

/**
 * 依 FIFO 先進先出原則從批號中扣減庫存
 */
export function deductBatchesFifo(
  batches: MaterialBatch[],
  deductQty: number
): {
  updatedBatches: MaterialBatch[];
  deductedBatches: Array<{ batchNo: string; expiryDate: string | null; qty: number }>;
  shortfall: number;
} {
  const sorted = getSortedFifoBatches(batches);
  let remaining = deductQty;
  const deductedBatches: Array<{ batchNo: string; expiryDate: string | null; qty: number }> = [];
  const updatedBatches: MaterialBatch[] = [];

  for (const batch of sorted) {
    if (remaining <= 1e-6) {
      if (batch.qty > 0) updatedBatches.push(batch);
      continue;
    }
    if (batch.qty <= 0) continue;

    const take = Math.min(batch.qty, remaining);
    const left = Number((batch.qty - take).toFixed(4));
    remaining = Number((remaining - take).toFixed(4));

    deductedBatches.push({
      batchNo: batch.batchNo,
      expiryDate: batch.expiryDate,
      qty: Number(take.toFixed(4)),
    });

    if (left > 1e-6) {
      updatedBatches.push({ ...batch, qty: left });
    }
  }

  return {
    updatedBatches,
    deductedBatches,
    shortfall: remaining > 1e-6 ? remaining : 0,
  };
}
