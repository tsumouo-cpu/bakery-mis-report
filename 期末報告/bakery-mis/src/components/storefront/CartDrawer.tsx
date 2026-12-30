import React, { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useBakeryStore } from '../../store/useBakeryStore';
import type { DeliveryMethod, OrderItem, PickupSlot, Product } from '../../types/bakery';
import { formatCurrency } from '../../utils/formatters';
import { EmptyState } from '../common/CommonUi';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: OrderItem[];
  products: Product[];
  selectedDate: string;
  selectedSlot: PickupSlot;
  onUpdateQty: (product: Product, delta: number) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  cart,
  products,
  selectedDate,
  selectedSlot,
  onUpdateQty,
  onClearCart,
}) => {
  const { placeOrder, addToast } = useBakeryStore();

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('門市自取');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [note, setNote] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<{
    orderNo: string;
    totalAmount: number;
    items: OrderItem[];
    deliveryMethod: DeliveryMethod;
    pickupDate: string;
    pickupSlot: PickupSlot;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  if (!open) return null;

  const totalAmount = cart.reduce((s, i) => s + i.quantity * i.unitPrice, 0);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError(null);

    if (cart.length === 0) {
      const msg = '購物車目前是空的，請先加入商品。';
      setFormError(msg);
      addToast({ type: 'error', title: '無法送出訂單', description: msg });
      return;
    }
    if (!customerName.trim()) {
      const msg = '請填寫取貨人／訂購人姓名';
      setFormError(msg);
      addToast({ type: 'error', title: '欄位未填寫完整', description: msg });
      return;
    }
    if (!customerPhone.trim()) {
      const msg = '請填寫聯絡電話';
      setFormError(msg);
      addToast({ type: 'error', title: '欄位未填寫完整', description: msg });
      return;
    }
    if (deliveryMethod === '宅配' && !customerAddress.trim()) {
      const msg = '選擇宅配時請填寫收件地址';
      setFormError(msg);
      addToast({ type: 'error', title: '欄位未填寫完整', description: msg });
      return;
    }

    const res = placeOrder({
      pickupDate: selectedDate,
      pickupSlot: selectedSlot,
      deliveryMethod,
      customerName,
      customerPhone,
      customerAddress: deliveryMethod === '宅配' ? customerAddress : undefined,
      note,
      items: cart,
    });

    if (!res.ok) {
      setFormError(res.error ?? '送出預定失敗');
      addToast({ type: 'error', title: '預定送出失敗', description: res.error });
      return;
    }

    setSubmittedOrder({
      orderNo: res.orderNo ?? '',
      totalAmount,
      items: [...cart],
      deliveryMethod,
      pickupDate: selectedDate,
      pickupSlot: selectedSlot,
    });
    onClearCart();
  };

  const handleResetAndClose = () => {
    setSubmittedOrder(null);
    setFormError(null);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setNote('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-cream-50 h-full shadow-2xl flex flex-col border-l border-caramel-500/20">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-cream-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-caramel-800">
            <ShoppingBag className="w-5 h-5 text-caramel-600" />
            <h2 className="text-lg font-bold">預定購物車與結帳</h2>
          </div>
          <button
            onClick={handleResetAndClose}
            className="p-2 rounded-xl hover:bg-cream-100 text-caramel-700"
            aria-label="關閉購物車"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {submittedOrder ? (
            <div className="bg-white rounded-3xl p-6 border border-emerald-200 text-center space-y-4 shadow-sm">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-caramel-800">訂單已送出成功！</h3>
                <p className="text-sm text-caramel-700/80 mt-1">
                  訂單已同步傳送至後台「訂單看板」與「每日備料清單」。
                </p>
              </div>
              <div className="bg-cream-100 rounded-2xl p-4 border border-caramel-500/20 text-left space-y-2">
                <div className="text-center pb-2 border-b border-caramel-500/15">
                  <p className="text-xs text-caramel-700">您的訂單編號（可於前台查詢進度）</p>
                  <p className="text-xl font-bold text-caramel-800 mt-1 tabular-nums select-all">
                    {submittedOrder.orderNo}
                  </p>
                  <p className="text-xs text-caramel-600 mt-1 tabular-nums">
                    取貨檔期：{submittedOrder.pickupDate} {submittedOrder.pickupSlot}（{submittedOrder.deliveryMethod}）
                  </p>
                </div>
                <div className="space-y-1 pt-1">
                  {submittedOrder.items.map((it) => (
                    <div key={it.productId} className="flex justify-between text-xs text-caramel-800">
                      <span>{it.productName} × {it.quantity}</span>
                      <span className="tabular-nums font-medium">{formatCurrency(it.quantity * it.unitPrice)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-caramel-500/15 flex justify-between text-sm font-bold text-caramel-800">
                  <span>訂單總額</span>
                  <span className="tabular-nums">{formatCurrency(submittedOrder.totalAmount)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full py-3 rounded-2xl bg-caramel-600 text-white font-medium hover:bg-caramel-700 transition"
              >
                返回商品櫥窗
              </button>
            </div>
          ) : cart.length === 0 ? (
            <EmptyState
              warm
              icon={<ShoppingBag className="w-6 h-6" />}
              title="購物車尚無商品"
              description="從左側櫥窗挑選喜愛的手作麵包、蛋糕或點心加入預定吧！"
            />
          ) : (
            <>
              {/* Schedule summary */}
              <div className="bg-white rounded-2xl p-4 border border-caramel-500/15 text-sm">
                <div className="flex items-center justify-between text-caramel-800">
                  <span className="font-medium">預約檔期</span>
                  <span className="font-bold tabular-nums">
                    {selectedDate} ・ {selectedSlot}
                  </span>
                </div>
              </div>

              {/* Items list */}
              <div className="space-y-3">
                {cart.map((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  return (
                    <div
                      key={item.productId}
                      className="bg-white rounded-2xl p-4 border border-caramel-500/15 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={prod?.imageUrl || `/images/${item.productId}.jpg`}
                          alt={item.productName}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-cream-200"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-caramel-800 truncate">
                            {item.productName}
                          </p>
                          <p className="text-xs text-caramel-600 tabular-nums">
                            {formatCurrency(item.unitPrice)} / 份
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => prod && onUpdateQty(prod, -1)}
                          className="w-7 h-7 rounded-lg bg-cream-100 text-caramel-700 hover:bg-cream-200 flex items-center justify-center"
                        >
                          {item.quantity === 1 ? (
                            <Trash2 className="w-3.5 h-3.5" />
                          ) : (
                            <Minus className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span className="w-7 text-center text-sm font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => prod && onUpdateQty(prod, 1)}
                          className="w-7 h-7 rounded-lg bg-cream-100 text-caramel-700 hover:bg-cream-200 flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Checkout Form */}
              <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-caramel-800 mb-2">
                    取貨方式
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['門市自取', '宅配'] as DeliveryMethod[]).map((method) => {
                      const active = deliveryMethod === method;
                      return (
                        <button
                          type="button"
                          key={method}
                          onClick={() => setDeliveryMethod(method)}
                          className={`py-2.5 px-3 rounded-2xl border text-sm font-medium flex items-center justify-center gap-2 transition ${
                            active
                              ? 'bg-caramel-600 text-white border-caramel-600 shadow-sm'
                              : 'bg-white text-caramel-700 border-caramel-500/20 hover:bg-cream-100'
                          }`}
                        >
                          {method === '門市自取' ? (
                            <Store className="w-4 h-4" />
                          ) : (
                            <Truck className="w-4 h-4" />
                          )}
                          {method}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-caramel-800 mb-1">
                    顧客姓名 *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="例如：王小明"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-caramel-500/25 text-sm focus:outline-none focus:ring-2 focus:ring-caramel-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-caramel-800 mb-1">
                    聯絡手機 *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="例如：0912-345-678"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-caramel-500/25 text-sm focus:outline-none focus:ring-2 focus:ring-caramel-500/40 tabular-nums"
                  />
                </div>

                {deliveryMethod === '宅配' && (
                  <div>
                    <label className="block text-xs font-semibold text-caramel-800 mb-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> 宅配收件地址 *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="請填寫完整縣市路段與樓層"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-caramel-500/25 text-sm focus:outline-none focus:ring-2 focus:ring-caramel-500/40"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-caramel-800 mb-1">
                    備註需求（生日寫字牌、切分片數、餐具等）
                  </label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="例如：蛋糕附 Happy Birthday 巧克力牌、生吐司請切厚片"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-caramel-500/25 text-sm focus:outline-none focus:ring-2 focus:ring-caramel-500/40"
                  />
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    {formError}
                  </div>
                )}
              </form>
            </>
          )}
        </div>

        {/* Footer */}
        {!submittedOrder && cart.length > 0 && (
          <div className="p-6 bg-white border-t border-cream-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-caramel-700">預定總金額</span>
              <span className="text-xl font-bold text-caramel-800 tabular-nums">
                {formatCurrency(totalAmount)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="w-full py-3.5 rounded-2xl bg-caramel-600 hover:bg-caramel-700 text-white font-semibold transition shadow-md"
            >
              送出預定訂單
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
