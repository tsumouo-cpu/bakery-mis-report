import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChefHat,
  Columns3,
  List,
  PackageCheck,
  Phone,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { useBakeryStore } from '../../store/useBakeryStore';
import type { Order, OrderStatus } from '../../types/bakery';
import { formatCurrency } from '../../utils/formatters';
import { EmptyState, OrderStatusBadge } from '../common/CommonUi';

const ALL_STATUSES: OrderStatus[] = [
  '待付款',
  '已確認',
  '製作中',
  '待取貨',
  '已完成',
  '已取消',
];

const NEXT_STATUS_ACTION: Partial<
  Record<OrderStatus, { next: OrderStatus; label: string; btnClass: string }>
> = {
  待付款: {
    next: '已確認',
    label: '確認收款 → 已確認',
    btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  已確認: {
    next: '製作中',
    label: '排入製作 → 製作中',
    btnClass: 'bg-sky-600 hover:bg-sky-700 text-white',
  },
  製作中: {
    next: '待取貨',
    label: '烘焙完成 → 待取貨',
    btnClass: 'bg-indigo-600 hover:bg-indigo-700 text-white',
  },
  待取貨: {
    next: '已完成',
    label: '交付結案 → 已完成',
    btnClass: 'bg-emerald-700 hover:bg-emerald-800 text-white',
  },
};

export const OrderBoard: React.FC = () => {
  const { orders, updateOrderStatus } = useBakeryStore();

  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [statusFilter, setStatusFilter] = useState<'全部' | OrderStatus>('全部');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== '全部' && o.status !== statusFilter) return false;
      if (dateFilter && o.pickupDate !== dateFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const hit =
          o.orderNo.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q) ||
          o.items.some((it) => it.productName.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [orders, statusFilter, dateFilter, searchQuery]);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { 全部: orders.length };
    for (const s of ALL_STATUSES) map[s] = 0;
    for (const o of orders) map[o.status] = (map[o.status] || 0) + 1;
    return map;
  }, [orders]);

  const renderActionButtons = (order: Order) => {
    const nextAction = NEXT_STATUS_ACTION[order.status];
    return (
      <div className="flex flex-wrap items-center gap-2">
        {nextAction && (
          <button
            onClick={() => updateOrderStatus(order.orderNo, nextAction.next)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 shadow-xs ${nextAction.btnClass}`}
          >
            {order.status === '已確認' ? (
              <ChefHat className="w-3.5 h-3.5" />
            ) : order.status === '製作中' ? (
              <PackageCheck className="w-3.5 h-3.5" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            {nextAction.label}
          </button>
        )}
        {order.status !== '已完成' && order.status !== '已取消' && (
          <button
            onClick={() => updateOrderStatus(order.orderNo, '已取消')}
            className="px-3 py-2 rounded-xl text-xs font-medium bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1"
          >
            <XCircle className="w-3.5 h-3.5" />
            取消
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['全部', ...ALL_STATUSES] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition tabular-nums ${
                  statusFilter === s
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {s} ({statusCounts[s] ?? 0})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="訂單編號 / 姓名 / 品項..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs w-52 focus:outline-none focus:ring-2 focus:ring-slate-400"
              />
            </div>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs tabular-nums"
              title="篩選取貨日期"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="text-xs text-slate-500 hover:text-slate-800 px-2"
              >
                清除日期
              </button>
            )}
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                  viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                <List className="w-3.5 h-3.5" /> 列表
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                  viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" /> 看板
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      {filteredOrders.length === 0 ? (
        <EmptyState
          title="沒有符合條件的訂單"
          description="請調整狀態篩選、取貨日期或搜尋關鍵字，或至前台送出新預定單。"
        />
      ) : viewMode === 'list' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">訂單編號 / 建立時間</th>
                  <th className="text-left px-4 py-3 font-semibold">取貨檔期</th>
                  <th className="text-left px-4 py-3 font-semibold">顧客資訊</th>
                  <th className="text-left px-4 py-3 font-semibold">訂購品項明細</th>
                  <th className="text-right px-4 py-3 font-semibold">總金額</th>
                  <th className="text-center px-4 py-3 font-semibold">狀態</th>
                  <th className="text-right px-4 py-3 font-semibold">操作（平板友善大按鈕）</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr key={order.orderNo} className="hover:bg-slate-50/70 align-top">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900 tabular-nums">{order.orderNo}</p>
                      <p className="text-xs text-slate-400 mt-0.5 tabular-nums">{order.createdAt}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-slate-800 tabular-nums flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {order.pickupDate}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {order.pickupSlot} ・{' '}
                        <span className="inline-flex items-center gap-0.5">
                          {order.deliveryMethod === '宅配' && <Truck className="w-3 h-3" />}
                          {order.deliveryMethod}
                        </span>
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{order.customerName}</p>
                      <p className="text-xs text-slate-500 tabular-nums flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {order.customerPhone}
                      </p>
                      {order.note && (
                        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 mt-1.5 max-w-xs">
                          備註：{order.note}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <ul className="space-y-1 text-xs">
                        {order.items.map((it) => (
                          <li key={it.productId} className="text-slate-700">
                            <span className="text-slate-400 tabular-nums mr-1">{it.productId}</span>
                            {it.productName} ×{' '}
                            <span className="font-bold text-slate-900 tabular-nums">
                              {it.quantity}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex justify-end">{renderActionButtons(order)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Kanban View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {(['待付款', '已確認', '製作中', '待取貨', '已完成'] as OrderStatus[]).map((col) => {
            const colOrders = filteredOrders.filter((o) => o.status === col);
            return (
              <div
                key={col}
                className="bg-slate-100/80 rounded-2xl border border-slate-200 p-3 flex flex-col gap-3 min-h-[320px]"
              >
                <div className="flex items-center justify-between px-1">
                  <OrderStatusBadge status={col} />
                  <span className="text-xs font-bold text-slate-500 tabular-nums">
                    {colOrders.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {colOrders.map((order) => (
                    <div
                      key={order.orderNo}
                      className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs space-y-2.5"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-xs font-bold text-slate-900 tabular-nums">
                          {order.orderNo}
                        </span>
                        <span className="text-xs font-bold text-slate-700 tabular-nums">
                          {formatCurrency(order.totalAmount)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {order.pickupDate} {order.pickupSlot}・{order.customerName}
                      </p>
                      <div className="text-xs text-slate-700 space-y-0.5 bg-slate-50 p-2 rounded-lg">
                        {order.items.map((it) => (
                          <div key={it.productId} className="flex justify-between">
                            <span className="truncate mr-2">{it.productName}</span>
                            <span className="font-bold tabular-nums">×{it.quantity}</span>
                          </div>
                        ))}
                      </div>
                      {order.note && (
                        <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded-lg border border-amber-200">
                          {order.note}
                        </p>
                      )}
                      {renderActionButtons(order)}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
