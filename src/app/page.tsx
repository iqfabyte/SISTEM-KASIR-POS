import Link from "next/link";
import {
  Banknote,
  TrendingUp,
  ShoppingBag,
  ArrowDownCircle,
  AlertTriangle,
  ArrowRight,
  ShoppingCart,
} from "lucide-react";
import { getDashboardData } from "@/lib/data";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { RevenueChart } from "@/components/revenue-chart";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requireAdmin();
  const data = await getDashboardData();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ringkasan performa penjualan, stok, dan pengeluaran hari ini.
          </p>
        </div>
        <Link
          href="/pos"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors w-fit"
        >
          <ShoppingCart className="h-4 w-4" />
          Buka Kasir (POS)
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Omzet Hari Ini
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Banknote className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-3">
            {formatRupiah(data.todayRevenue)}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Total penjualan transaksi berhasil
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Laba Kotor Hari Ini
            </span>
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 tabular-nums mt-3">
            {formatRupiah(data.todayGrossProfit)}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Total Penjualan &minus; Total HPP
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Transaksi Berhasil
            </span>
            <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-3">
            {data.todayTxCount}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Struk selesai hari ini
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pengeluaran Hari Ini
            </span>
            <div className="h-9 w-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ArrowDownCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-rose-600 tabular-nums mt-3">
            {formatRupiah(data.todayExpense)}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Arus kas keluar operasional
          </div>
        </div>
      </div>

      {/* Chart + Low stock alert */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-day chart */}
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-slate-900">
                Grafik Omzet 7 Hari Terakhir
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hanya menghitung transaksi dengan status berhasil.
              </p>
            </div>
            <Link
              href="/finance"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
            >
              Laporan Lengkap <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <RevenueChart data={data.chartData} />
        </div>

        {/* Low stock alert */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-sm">
                  Peringatan Stok Menipis
                </h2>
                <p className="text-[11px] text-slate-500">
                  Produk dengan stok &le; 5
                </p>
              </div>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 tabular-nums">
              {data.lowStockProducts.length}
            </span>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-60 pr-1">
            {data.lowStockProducts.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center text-xs text-emerald-700 font-medium">
                Semua stok produk dalam kondisi aman (&gt; 5).
              </div>
            ) : (
              data.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {p.categoryName ?? "Tanpa Kategori"} •{" "}
                      <span className="font-mono">{p.sku}</span>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                      p.stock === 0
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    Sisa {p.stock}
                  </span>
                </div>
              ))
            )}
          </div>

          <Link
            href="/products"
            className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 py-2.5 text-xs font-semibold text-slate-800 transition-colors"
          >
            Kelola Stok di Halaman Produk
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-900 text-sm">
            Transaksi Terbaru
          </h2>
          <Link
            href="/transactions"
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
          >
            Lihat Semua <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Invoice</th>
                <th className="px-5 py-3">Kasir</th>
                <th className="px-5 py-3">Waktu</th>
                <th className="px-5 py-3">Metode</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentTransactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-slate-400 text-xs"
                  >
                    Belum ada transaksi tercatat.
                  </td>
                </tr>
              ) : (
                data.recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                      {tx.invoiceNumber}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {tx.cashierName || "-"}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="px-5 py-3 text-xs font-medium text-slate-700">
                      {tx.paymentMethod}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                      {formatRupiah(tx.total)}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {tx.status === "completed" ? (
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Berhasil
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                          Void
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
