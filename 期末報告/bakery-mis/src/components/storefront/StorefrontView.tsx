import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Clock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Wheat,
} from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../../data/seedData';
import { useBakeryStore } from '../../store/useBakeryStore';
import type { OrderItem, PickupSlot, Product, ProductCategory } from '../../types/bakery';
import { addDays, formatCurrency, getTodayDateStr } from '../../utils/formatters';
import { EmptyState } from '../common/CommonUi';
import { CartDrawer } from './CartDrawer';
import { OrderLookupModal } from './OrderLookupModal';

export const StorefrontView: React.FC = () => {
  const { products, settings, getDateBookedCount, addToast } = useBakeryStore();

  const minDate = addDays(getTodayDateStr(), settings.minLeadDays);
  const [selectedDate, setSelectedDate] = useState<string>(minDate);
  const [selectedSlot, setSelectedSlot] = useState<PickupSlot>(settings.pickupSlots[0]);
  const [selectedCategory, setSelectedCategory] = useState<'全部' | ProductCategory>('全部');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLookupOpen, setIsLookupOpen] = useState(false);

  const dateBookedTotal = getDateBookedCount(selectedDate);
  const dateRemainingCap = Math.max(0, settings.dailyStoreCap - dateBookedTotal);
  const cartTotalUnits = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotalAmount = cart.reduce((s, i) => s + i.quantity * i.unitPrice, 0);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive) return false;
      const matchCat = selectedCategory === '全部' || p.category === selectedCategory;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchTerm]);

  const getCartQty = (productId: string) =>
    cart.find((c) => c.productId === productId)?.quantity ?? 0;

  const updateCartQty = (product: Product, delta: number) => {
    const existing = cart.find((i) => i.productId === product.id);
    const currentQty = existing?.quantity ?? 0;
    const nextQty = currentQty + delta;

    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== product.id));
      if (currentQty > 0) {
        addToast({
          type: 'info',
          title: `已移除「${product.name}」`,
          description: '商品已從預定購物車移除。',
        });
      }
      return;
    }

    const productBooked = getDateBookedCount(selectedDate, product.id);
    const productRemaining = Math.max(0, product.dailyLimit - productBooked);
    if (nextQty > productRemaining) {
      addToast({
        type: 'warning',
        title: `已達「${product.name}」當日限量`,
        description: `${selectedDate} 僅剩 ${productRemaining} 份可預定。`,
      });
      return;
    }

    const otherUnitsInCart = cart
      .filter((i) => i.productId !== product.id)
      .reduce((s, i) => s + i.quantity, 0);
    if (otherUnitsInCart + nextQty > dateRemainingCap) {
      addToast({
        type: 'warning',
        title: '已達全店當日接單上限',
        description: `${selectedDate} 全店剩餘可預定總數為 ${dateRemainingCap} 份。`,
      });
      return;
    }

    setCart((prev) => {
      const found = prev.find((i) => i.productId === product.id);
      if (found) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: nextQty } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          quantity: nextQty,
          unitPrice: product.price,
        },
      ];
    });

    if (delta > 0 && currentQty === 0) {
      addToast({
        type: 'success',
        title: `已加入購物車`,
        description: `${product.name}（${product.spec}）× 1`,
      });
    }
  };

  return (
    <div className="min-h-screen bg-cream-50 text-caramel-800">
      {/* Warm Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-cream-100 via-oat to-cream-200/70 border-b border-caramel-500/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-caramel-500/20 text-caramel-700 text-xs font-medium mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                每日清晨手作・嚴選天然發酵奶油與法國粉
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-caramel-800">
                麥香手作工坊｜線上預定專區
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-caramel-700/90 leading-relaxed">
                為確保每一顆麵包與蛋糕都在最佳賞味狀態交付，全品項採接單新鮮製作，請提前{' '}
                <span className="font-semibold text-caramel-800 tabular-nums">
                  {settings.minLeadDays}
                </span>{' '}
                天預約取貨或宅配檔期。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setIsLookupOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-caramel-700 border border-caramel-500/25 hover:bg-cream-100 transition text-sm font-medium shadow-sm"
                >
                  <Search className="w-4 h-4" />
                  查詢我的預定訂單
                </button>
                <button
                  onClick={() => setIsCartOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-caramel-600 text-white hover:bg-caramel-700 transition text-sm font-medium shadow-sm"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>預定購物車</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-xs tabular-nums">
                    {cartTotalUnits}
                  </span>
                </button>
              </div>
            </div>

            {/* 檔期與限量控管卡片 */}
            <div className="bg-white/90 backdrop-blur rounded-3xl p-5 border border-caramel-500/15 shadow-sm w-full lg:w-[400px]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-caramel-800 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-caramel-600" />
                  選擇預定取貨檔期
                </span>
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-full tabular-nums ${
                    dateRemainingCap > 10
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : dateRemainingCap > 0
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  當日餘額 {dateRemainingCap} / {settings.dailyStoreCap} 份
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-caramel-700/80 mb-1">
                    取貨 / 到貨日期
                  </label>
                  <input
                    type="date"
                    min={minDate}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-caramel-500/25 bg-cream-50 text-sm text-caramel-800 focus:outline-none focus:ring-2 focus:ring-caramel-500/40 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-caramel-700/80 mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> 取貨時段
                  </label>
                  <select
                    value={selectedSlot}
                    onChange={(e) => setSelectedSlot(e.target.value as PickupSlot)}
                    className="w-full px-3 py-2 rounded-xl border border-caramel-500/25 bg-cream-50 text-sm text-caramel-800 focus:outline-none focus:ring-2 focus:ring-caramel-500/40 tabular-nums"
                  >
                    {settings.pickupSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-caramel-700/75 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                最早可選日期為 {minDate}（提前 {settings.minLeadDays} 天預定）
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28">
        {/* Category Pills & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
            {(['全部', ...PRODUCT_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
                    active
                      ? 'bg-caramel-600 text-white shadow-sm'
                      : 'bg-white text-caramel-700 border border-caramel-500/20 hover:bg-cream-100'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-caramel-600/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜尋品項名稱、編號..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-caramel-500/20 text-sm text-caramel-800 placeholder:text-caramel-600/50 focus:outline-none focus:ring-2 focus:ring-caramel-500/35"
            />
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <EmptyState
            warm
            icon={<Wheat className="w-6 h-6" />}
            title="找不到符合條件的烘焙品項"
            description="請試著切換其他分類或清除搜尋關鍵字。"
            action={
              <button
                onClick={() => {
                  setSelectedCategory('全部');
                  setSearchTerm('');
                }}
                className="px-4 py-2 rounded-xl bg-caramel-600 text-white text-sm font-medium hover:bg-caramel-700"
              >
                顯示全部 25 項品項
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const inCart = getCartQty(product.id);
              const bookedForProd = getDateBookedCount(selectedDate, product.id);
              const prodRemaining = Math.max(0, product.dailyLimit - bookedForProd);
              const canAddMore =
                inCart < prodRemaining && cartTotalUnits < dateRemainingCap;

              return (
                <article
                  key={product.id}
                  className="group bg-white rounded-3xl border border-caramel-500/15 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
                >
                  {/* Real Bakery Photo */}
                  <div
                    className="aspect-[4/3] w-full relative overflow-hidden bg-cream-100"
                    style={{
                      background: `linear-gradient(135deg, ${product.accentColor} 0%, #FAF7F2 100%)`,
                    }}
                  >
                    <img
                      src={product.imageUrl || `/images/${product.id}.jpg`}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/30 to-transparent pointer-events-none" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur text-[11px] font-semibold text-caramel-800 tabular-nums shadow-sm">
                      {product.id}・{product.category}
                    </span>
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums shadow-sm ${
                        prodRemaining <= 3
                          ? 'bg-rose-600 text-white'
                          : 'bg-white/90 text-caramel-800'
                      }`}
                    >
                      可訂 {prodRemaining} 份
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-caramel-800 leading-snug">
                        {product.name}
                      </h3>
                      <span className="text-lg font-bold text-caramel-600 tabular-nums shrink-0">
                        {formatCurrency(product.price)}
                      </span>
                    </div>

                    <p className="text-xs text-caramel-600/80 mt-1 font-medium">
                      規格：{product.spec}
                    </p>

                    <p className="text-xs text-caramel-700/85 mt-2.5 leading-relaxed line-clamp-2 flex-1">
                      {product.description}
                    </p>

                    {/* Allergen Badges */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {product.allergens.map((alg) => (
                        <span
                          key={alg}
                          className="px-2 py-0.5 rounded-lg bg-cream-100 text-caramel-700 text-[11px] border border-caramel-500/15"
                        >
                          含{alg}
                        </span>
                      ))}
                    </div>

                    {/* Add to Cart Controls */}
                    <div className="mt-4 pt-3.5 border-t border-cream-200">
                      {inCart === 0 ? (
                        <button
                          disabled={!canAddMore}
                          onClick={() => updateCartQty(product, 1)}
                          className="w-full py-2.5 rounded-2xl bg-caramel-600 hover:bg-caramel-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-sm font-medium transition flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          {prodRemaining === 0
                            ? '當日已滿單'
                            : dateRemainingCap === 0
                            ? '全店當日額滿'
                            : '加入預定'}
                        </button>
                      ) : (
                        <div className="flex items-center justify-between bg-cream-100 rounded-2xl p-1 border border-caramel-500/20">
                          <button
                            onClick={() => updateCartQty(product, -1)}
                            className="w-9 h-9 rounded-xl bg-white text-caramel-700 hover:bg-cream-200 flex items-center justify-center shadow-sm"
                            aria-label="減少數量"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-sm font-bold text-caramel-800 tabular-nums">
                            {inCart} 份
                          </span>
                          <button
                            disabled={!canAddMore}
                            onClick={() => updateCartQty(product, 1)}
                            className="w-9 h-9 rounded-xl bg-caramel-600 text-white hover:bg-caramel-700 disabled:bg-stone-300 flex items-center justify-center shadow-sm"
                            aria-label="增加數量"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Floating Bottom Cart Bar (Mobile & Desktop quick summary) */}
      {cartTotalUnits > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full px-5 py-3.5 rounded-2xl bg-caramel-800 text-white shadow-xl hover:bg-caramel-700 transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold tabular-nums">
                  已選 {cartTotalUnits} 份品項・取貨日 {selectedDate}
                </p>
                <p className="text-xs text-cream-200 tabular-nums">時段 {selectedSlot}</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-base font-bold tabular-nums">
                {formatCurrency(cartTotalAmount)}
              </span>
              <span className="block text-[11px] text-cream-200">前往結帳 →</span>
            </div>
          </button>
        </div>
      )}

      <CartDrawer
        open={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        products={products}
        selectedDate={selectedDate}
        selectedSlot={selectedSlot}
        onUpdateQty={updateCartQty}
        onClearCart={() => setCart([])}
      />

      <OrderLookupModal
        open={isLookupOpen}
        onClose={() => setIsLookupOpen(false)}
      />
    </div>
  );
};
