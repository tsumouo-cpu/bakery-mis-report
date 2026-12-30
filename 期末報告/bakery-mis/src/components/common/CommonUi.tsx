import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  PackageOpen,
  X,
  XCircle,
} from 'lucide-react';
import type { MaterialCategory, OrderStatus, ToastMessage } from '../../types/bakery';

export const OrderStatusBadge: React.FC<{ status: OrderStatus; size?: 'sm' | 'md' }> = ({
  status,
  size = 'sm',
}) => {
  const styles: Record<OrderStatus, string> = {
    待付款: 'bg-amber-100 text-amber-800 border-amber-200',
    已確認: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    製作中: 'bg-sky-100 text-sky-800 border-sky-200',
    待取貨: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    已完成: 'bg-emerald-600 text-white border-emerald-700',
    已取消: 'bg-rose-100 text-rose-800 border-rose-200',
  };

  return (
    <span
      className={`inline-flex items-center font-medium border rounded-full whitespace-nowrap ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      } ${styles[status]}`}
    >
      {status}
    </span>
  );
};

export const MaterialCategoryBadge: React.FC<{ category: MaterialCategory }> = ({ category }) => {
  const styles: Record<MaterialCategory, string> = {
    食材: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    半成品: 'bg-amber-50 text-amber-800 border-amber-200',
    包材: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${styles[category]}`}
    >
      {category}
    </span>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  warm?: boolean;
}> = ({ title, description, icon, action, warm = false }) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed ${
        warm
          ? 'bg-cream-100/60 border-caramel-500/25 text-caramel-800'
          : 'bg-slate-50/80 border-slate-300 text-slate-600'
      }`}
    >
      <div
        className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 ${
          warm ? 'bg-cream-200 text-caramel-700' : 'bg-slate-200/70 text-slate-500'
        }`}
      >
        {icon ?? <PackageOpen className="w-6 h-6" />}
      </div>
      <h4 className="text-base font-semibold mb-1">{title}</h4>
      <p className="text-sm opacity-80 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  const styleMap: Record<ToastMessage['type'], { bg: string; icon: React.ReactNode }> = {
    success: {
      bg: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />,
    },
    error: {
      bg: 'bg-rose-50 border-rose-200 text-rose-900',
      icon: <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />,
    },
    warning: {
      bg: 'bg-amber-50 border-amber-200 text-amber-900',
      icon: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />,
    },
    info: {
      bg: 'bg-slate-50 border-slate-200 text-slate-900',
      icon: <Info className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />,
    },
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const s = styleMap[t.type];
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg transition-all ${s.bg}`}
          >
            {s.icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{t.title}</p>
              {t.description && <p className="text-xs opacity-85 mt-0.5 leading-relaxed">{t.description}</p>}
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              className="p-1 rounded-lg hover:bg-black/5 opacity-60 hover:opacity-100"
              aria-label="關閉通知"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
