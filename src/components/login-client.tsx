"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Store,
  Lock,
  User,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { loginAction } from "@/app/actions/auth";

interface LoginClientProps {
  storeName: string;
}

export function LoginClient({ storeName }: LoginClientProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const res = await loginAction({ username, password });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    toast.success(
      res.role === "admin"
        ? "Berhasil masuk sebagai Admin."
        : "Berhasil masuk ke mode Kasir."
    );
    router.push(res.redirectTo);
    router.refresh();
  }

  function fillCredentials(u: string, p: string) {
    setUsername(u);
    setPassword(p);
    setError("");
  }

  return (
    <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        {/* Card */}
        <div className="rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
          {/* Header */}
          <div className="bg-slate-900 px-7 py-7 text-center relative">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950 shadow-lg mb-3.5">
              <Store className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              {storeName}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Masuk untuk mengakses Sistem Kasir (POS) &amp; Keuangan
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-7 space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="username"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: admin atau kasir1"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-3 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-50 cursor-pointer mt-2"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? "Memproses..." : "Masuk"}
            </button>
          </form>

          {/* Default Account Hint */}
          <div className="px-7 pb-6">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Akun Default (Klik untuk isi otomatis)
              </div>
              <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => fillCredentials("admin", "admin123")}
                  className="flex items-center justify-between rounded-lg bg-white border border-slate-200 px-3 py-1.5 hover:border-emerald-400 transition-colors cursor-pointer text-left"
                >
                  <span className="font-semibold text-slate-800">Admin</span>
                  <span className="font-mono text-slate-600">
                    admin / admin123
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => fillCredentials("kasir1", "kasir123")}
                    className="flex flex-col rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 hover:border-emerald-400 transition-colors cursor-pointer text-left"
                  >
                    <span className="font-semibold text-blue-700">Kasir 1</span>
                    <span className="font-mono text-slate-600">
                      kasir1 / kasir123
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fillCredentials("kasir2", "kasir123")}
                    className="flex flex-col rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 hover:border-emerald-400 transition-colors cursor-pointer text-left"
                  >
                    <span className="font-semibold text-blue-700">Kasir 2</span>
                    <span className="font-mono text-slate-600">
                      kasir2 / kasir123
                    </span>
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Segera ganti password default melalui menu{" "}
                <strong className="text-slate-600">Akun &amp; Kasir</strong>{" "}
                setelah masuk sebagai Admin.
              </p>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Database Lokal Aktif • SQLite Offline Ready
        </p>
      </div>
    </div>
  );
}
