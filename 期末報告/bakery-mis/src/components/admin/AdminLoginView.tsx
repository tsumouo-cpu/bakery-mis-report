import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useBakeryStore } from '../../store/useBakeryStore';

export const AdminLoginView: React.FC = () => {
  const { loginAdmin, setAppSide } = useBakeryStore();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = loginAdmin(username, password);
    if (!res.ok) {
      setErrorMsg(res.error ?? '帳號或密碼錯誤');
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
          {/* Header */}
          <div className="px-6 py-5 bg-slate-900 text-white flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">後台營運系統登入</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                請輸入管理員或烘焙師帳號密碼以存取管理介面
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                登入帳號
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  required
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="請輸入 admin 或 baker"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                密碼
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="請輸入密碼"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900 tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 absolute right-2 top-1/2 -translate-y-1/2"
                  aria-label={showPassword ? '隱藏密碼' : '顯示密碼'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition inline-flex items-center justify-center gap-2 shadow-xs"
            >
              <LogIn className="w-4 h-4" />
              登入後台系統
            </button>
          </form>

          {/* Demo Account Info */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 space-y-2">
            <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
              系統授權帳號說明
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setUsername('admin');
                  setPassword('1234');
                  setErrorMsg(null);
                }}
                className="text-left p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-400 transition"
              >
                <p className="font-bold text-slate-800">管理員 (店長)</p>
                <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                  帳號: admin / 密碼: 1234
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUsername('baker');
                  setPassword('1234');
                  setErrorMsg(null);
                }}
                className="text-left p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-400 transition"
              >
                <p className="font-bold text-slate-800">烘焙師</p>
                <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                  帳號: baker / 密碼: 1234
                </p>
              </button>
            </div>
          </div>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => setAppSide('storefront')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg hover:bg-slate-200/70 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            返回前台：顧客線上預定
          </button>
        </div>
      </div>
    </div>
  );
};
