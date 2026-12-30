import React, { useState } from 'react';
import { Calendar, Package, Search, X } from 'lucide-react';
import { useBakeryStore } from '../../store/useBakeryStore';
import { formatCurrency } from '../../utils/formatters';
import { EmptyState, OrderStatusBadge } from '../common/CommonUi';

interface OrderLookupModalProps {
  open: boolean;
  onClose: () => void;
}

export const OrderLookupModal: React.FC<OrderLookupModalProps> = ({ open, onClose }) => {
  const { orders } = useBakeryStore();
  const [query, setQuery] = useState('');

  if (!open) return null;

  const trimmed = query.trim().toUpperCase();
  const matchedOrder = trimmed
    ? orders.find(
        (o) =>
          o.orderNo.toUpperCase() === trimmed ||
          o.customerPhone.replace(/-/g, '') === trimmed.replace(/-/g, '')
      )
    : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-cream-50 rounded-3xl max-w-lg w-full shadow-2xl border border-caramel-500/20 overflow-hidden">
        <div className="px-6 py-4 bg-white border-b border-cream-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-caramel-800 flex items-center gap-2">
            <Search className="w-5 h-5 text-caramel-600" />
            訂單進度查詢
          </h3>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-cream-100 text-caramel-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-caramel-800 mb-1.5">
              輸入訂單編號或訂購手機號碼
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="例如：ORD-20261225-001"
                className="flex-1 px-4 py-2.5 rounded-2xl bg-white border border-caramel-500/25 text-sm focus:outline-none focus:ring-2 focus:ring-caramel-500/40 tabular-nums"
              />
            </div>
            {/* Quick sample chips */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-caramel-700/70">快速帶入範例：</span>
              {orders.slice(0, 3).map((o) => (
                <button
                  key={o.orderNo}
                  onClick={() => setQuery(o.orderNo)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-caramel-500/20 text-caramel-700 hover:bg-cream-100 tabular-nums"
                >
                  {o.orderNo}
                </button>
              ))}
            </div>
          </div>

          {!trimmed ? (
            <EmptyState
              warm
              icon={<Package className="w-6 h-6" />}
              title="請輸入訂單編號"
              description="輸入結帳時產生的訂單編號（ORD-...），即可即時查看製作與取貨狀態。"
            />
          ) : !matchedOrder ? (
            <EmptyState
              warm
              title="查無此筆訂單"
              description={`找不到「${query}」的相關預定資料，請確認編號或電話是否正確。`}
            />
          ) : (
            <div className="bg-white rounded-2xl p-5 border border-caramel-500/20 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-caramel-600">訂單編號</p>
                  <p className="text-base font-bold text-caramel-800 tabular-nums">
                    {matchedOrder.orderNo}
                  </p>
                </div>
                <OrderStatusBadge status={matchedOrder.status} size="md" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-cream-50 p-3 rounded-xl border border-cream-200">
                <div>
                  <span className="text-caramel-600 block">取貨人</span>
                  <span className="font-semibold text-caramel-800">
                    {matchedOrder.customerName} ({matchedOrder.customerPhone})
                  </span>
                </div>
                <div>
                  <span className="text-caramel-600 block flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> 取貨檔期
                  </span>
                  <span className="font-semibold text-caramel-800 tabular-nums">
                    {matchedOrder.pickupDate} {matchedOrder.pickupSlot}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-caramel-700 mb-2">訂購明細</p>
                <div className="space-y-1.5">
                  {matchedOrder.items.map((it) => (
                    <div
                      key={it.productId}
                      className="flex justify-between text-sm text-caramel-800"
                    >
                      <span>
                        {it.productName} ×{' '}
                        <span className="tabular-nums font-semibold">{it.quantity}</span>
                      </span>
                      <span className="tabular-nums font-medium">
                        {formatCurrency(it.quantity * it.unitPrice)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-cream-200 flex justify-between font-bold text-caramel-800">
                  <span>訂單總額（{matchedOrder.deliveryMethod}）</span>
                  <span className="tabular-nums">{formatCurrency(matchedOrder.totalAmount)}</span>
                </div>
              </div>

              {matchedOrder.note && (
                <div className="text-xs bg-amber-50/70 text-amber-900 p-3 rounded-xl border border-amber-200">
                  備註：{matchedOrder.note}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
