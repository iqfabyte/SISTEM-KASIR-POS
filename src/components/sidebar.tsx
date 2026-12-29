"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Wallet,
  ReceiptText,
  Settings,
  Users,
  Store,
  Menu,
  X,
  LogOut,
  Shield,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import type { SessionUser } from "@/lib/auth";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, adminOnly: true },
  { href: "/pos", label: "Kasir (POS)", icon: ShoppingCart, adminOnly: false },
  {
    href: "/products",
    label: "Produk & Kategori",
    icon: Package,
    adminOnly: true,
  },
  {
    href: "/transactions",
    label: "Riwayat Transaksi",
    icon: ReceiptText,
    adminOnly: false,
  },
  { href: "/finance", label: "Keuangan", icon: Wallet, adminOnly: true },
  { href: "/users", label: "Akun & Kasir", icon: Users, adminOnly: true },
  { href: "/settings", label: "Pengaturan", icon: Settings, adminOnly: true },
];

export function Sidebar({
  storeName,
  user,
}: {
  storeName: string;
  user: SessionUser | null;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === "/login" || !user) {
    return null;
  }

  const visibleItems = navItems.filter(
    (item) => !item.adminOnly || user.role === "admin"
  );

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile top bar */}
      <header className="lg:hidden print:hidden sticky top-0 z-30 flex items-center justify-between bg-slate-900 text-white px-4 h-14 border-b border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-slate-950">
            <Store className="h-4 w-4" />
          </div>
          <span className="font-semibold text-sm truncate">{storeName}</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="p-2 rounded-lg text-slate-200 hover:bg-slate-800"
          aria-label="Toggle navigasi"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden print:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`print:hidden fixed lg:sticky top-0 left-0 z-50 lg:z-20 h-screen w-64 shrink-0 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 shadow-sm">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm leading-tight truncate">
              {storeName}
            </div>
            <div className="text-[11px] text-slate-400">
              POS &amp; Keuangan Lokal
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-emerald-500 text-slate-950 shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Active User & Logout */}
        <div className="p-3.5 border-t border-slate-800 space-y-2.5">
          <div className="rounded-xl bg-slate-800/80 px-3 py-2.5 flex items-center gap-2.5">
            <div
              className={`h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                user.role === "admin"
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-blue-500 text-white"
              }`}
            >
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {user.name}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                {user.role === "admin" ? (
                  <>
                    <Shield className="h-2.5 w-2.5 text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Admin</span>
                  </>
                ) : (
                  <span className="text-blue-400 font-semibold">Kasir</span>
                )}
                <span>• @{user.username}</span>
              </div>
            </div>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/50 hover:bg-rose-600/20 hover:border-rose-500/40 hover:text-rose-300 py-2 text-xs font-semibold text-slate-300 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
