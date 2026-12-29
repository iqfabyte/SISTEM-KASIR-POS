"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Search,
  Eye,
  Printer,
  Ban,
  X,
  ReceiptText,
  Download,
  AlertTriangle,
} from "lucide-react";
import {
  getTransactionDetailAction,
  voidTransactionAction,
} from "@/app/actions/transactions";
import {
  formatDateTime,
  formatLocalDateInput,
  formatRupiah,
} from "@/lib/format";
import {
  ReceiptContent,
  type ReceiptData,
  type ReceiptStoreInfo,
} from "@/components/receipt-print";

export interface TransactionRow {
  id: number;
  invoiceNumber: string;
  cashierName: string;
  subtotal: number;
  discount: number;
  total: number;
  totalCost: number;
  paymentMethod: "Tunai" | "QRIS" | "Transfer";
  paidAmount: number;
  changeAmount: number;
  status: "completed" | "void";
  note: string;
  createdAt: string;
  itemCount: number;
}

interface TransactionsClientProps {
  isAdmin: boolean;
  initialTransactions: TransactionRow[];
  store: ReceiptStoreInfo;
}

export function TransactionsClient({
  isAdmin,
  initialTransactions,
  store,
}: TransactionsClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "void">(
    "all"
  );

  // Detail modal
  const [selectedTx, setSelectedTx] = useState<
    (ReceiptData & { id: number; status: "completed" | "void" }) | null
  >(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [voidingId, setVoidingId] = useState<number | null>(null);
  const [paperWidth, setPaperWidth] = useState<"58mm" | "80mm">("58mm");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialTransactions.filter((tx) => {
      const matchSearch =
        !q || tx.invoiceNumber.toLowerCase().includes(q);
      const txLocalDate = formatLocalDateInput(new Date(tx.createdAt));
      const matchStart = !startDate || txLocalDate >= startDate;
      const matchEnd = !endDate || txLocalDate <= endDate;
      const matchStatus =
        statusFilter === "all" || tx.status === statusFilter;
      return matchSearch && matchStart && matchEnd && matchStatus;
    });
  }, [initialTransactions, search, startDate, endDate, statusFilter]);

  const totalCompletedRevenue = useMemo(
    () =>
      filtered
        .filter((tx) => tx.status === "completed")
        .reduce((sum, tx) => sum + tx.total, 0),
    [filtered]
  );

  function applyQuickDate(range: "all" | "today" | "7d" | "month") {
    const now = new Date();
    const todayStr = formatLocalDateInput(now);
    if (range === "all") {
      setStartDate("");
      setEndDate("");
    } else if (range === "today") {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (range === "7d") {
      const d = new Date(now);
      d.setDate(now.getDate() - 6);
      setStartDate(formatLocalDateInput(d));
      setEndDate(todayStr);
    } else {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(formatLocalDateInput(first));
      setEndDate(todayStr);
    }
  }

  async function openDetail(txId: number) {
    setLoadingDetail(true);
    const res = await getTransactionDetailAction(txId);
    setLoadingDetail(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setSelectedTx({
      id: res.data.id,
      invoiceNumber: res.data.invoiceNumber,
      cashierName: res.data.cashierName,
      createdAt: res.data.createdAt,
      paymentMethod: res.data.paymentMethod,
      subtotal: res.data.subtotal,
      discount: res.data.discount,
      total: res.data.total,
      paidAmount: res.data.paidAmount,
      changeAmount: res.data.changeAmount,
      status: res.data.status,
      note: res.data.note,
      items: res.data.items.map((i) => ({
        productName: i.productName,
        quantity: i.quantity,
        sellingPrice: i.sellingPrice,
        subtotal: i.subtotal,
      })),
    });
  }

  async function handleVoid(txId: number, invoiceNumber: string) {
    if (
      !window.confirm(
        `Batalkan transaksi ${invoiceNumber} (Void)? Stok produk akan dikembalikan secara otomatis ke inventaris.`
      )
    )
      return;

    setVoidingId(txId);
    const res = await voidTransactionAction(txId);
    setVoidingId(null);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(`Transaksi ${invoiceNumber} berhasil di-void dan stok dikembalikan.`);
    if (selectedTx && selectedTx.id === txId) {
      setSelectedTx({ ...selectedTx, status: "void" });
    }
    router.refresh();
  }

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (startDate) params.set("start", startDate);
    if (endDate) params.set("end", endDate);
    const qs = params.toString();
    return `/api/export/transactions${qs ? `?${qs}` : ""}`;
  }, [startDate, endDate]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Riwayat Transaksi
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isAdmin
              ? "Pantau seluruh transaksi, cetak ulang struk, atau batalkan transaksi (void)."
              : "Lihat riwayat transaksi Anda dan cetak ulang struk belanja."}
          </p>
        </div>
        {isAdmin && (
          <a
            href={exportUrl}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors w-fit"
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </a>
        )}
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor invoice (mis. INV-2026...)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-4 py-2 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
            <span className="text-xs text-slate-400">s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "completed" | "void")
              }
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="completed">Berhasil</option>
              <option value="void">Void (Dibatalkan)</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            {(
              [
                { key: "all", label: "Semua" },
                { key: "today", label: "Hari Ini" },
                { key: "7d", label: "7 Hari" },
                { key: "month", label: "Bulan Ini" },
              ] as const
            ).map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => applyQuickDate(btn.key)}
                className="rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700 cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-600">
            Menampilkan <strong>{filtered.length}</strong> transaksi • Total
            Berhasil:{" "}
            <strong className="text-emerald-700 tabular-nums">
              {formatRupiah(totalCompletedRevenue)}
            </strong>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">No. Invoice</th>
                <th className="px-4 py-3.5">Kasir</th>
                <th className="px-4 py-3.5">Waktu</th>
                <th className="px-4 py-3.5 text-center">Qty Item</th>
                <th className="px-4 py-3.5">Metode</th>
                <th className="px-4 py-3.5 text-right">Total</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-slate-400"
                  >
                    <ReceiptText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Tidak ada transaksi ditemukan.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                      {tx.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {tx.cashierName || "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums text-slate-700">
                      {tx.itemCount}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {tx.paymentMethod}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-3 text-right tabular-nums font-semibold ${
                        tx.status === "void"
                          ? "text-slate-400 line-through"
                          : "text-slate-900"
                      }`}
                    >
                      {formatRupiah(tx.total)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {tx.status === "completed" ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          Berhasil
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          Void
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={loadingDetail}
                          onClick={() => openDetail(tx.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                          title="Detail & Cetak Ulang Struk"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </button>
                        {isAdmin && tx.status === "completed" && (
                          <button
                            type="button"
                            disabled={voidingId === tx.id}
                            onClick={() =>
                              handleVoid(tx.id, tx.invoiceNumber)
                            }
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                            title="Batalkan Transaksi (Void)"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Void
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Detail & Reprint Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between print:hidden">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Detail Transaksi
                </h2>
                <p className="text-xs font-mono text-slate-500">
                  {selectedTx.invoiceNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left: info & items */}
              <div className="space-y-4 print:hidden">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Waktu</span>
                    <span className="font-medium text-slate-800">
                      {formatDateTime(selectedTx.createdAt)}
                    </span>
                  </div>
                  {selectedTx.cashierName && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Kasir</span>
                      <span className="font-medium text-slate-800">
                        {selectedTx.cashierName}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">Metode Bayar</span>
                    <span className="font-medium text-slate-800">
                      {selectedTx.paymentMethod}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status</span>
                    <span
                      className={`font-semibold ${
                        selectedTx.status === "completed"
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {selectedTx.status === "completed"
                        ? "Berhasil"
                        : "Dibatalkan (Void)"}
                    </span>
                  </div>
                  {selectedTx.note && (
                    <div className="pt-1.5 border-t border-slate-200">
                      <span className="text-slate-500">Catatan: </span>
                      <span className="text-slate-800">{selectedTx.note}</span>
                    </div>
                  )}
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="px-3 py-2 text-left">Item</th>
                        <th className="px-3 py-2 text-right">Qty</th>
                        <th className="px-3 py-2 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedTx.items.map((item, idx) => (
                        <tr key={`${item.productName}-${idx}`}>
                          <td className="px-3 py-2">
                            <div className="font-medium text-slate-800">
                              {item.productName}
                            </div>
                            <div className="text-[11px] text-slate-400 tabular-nums">
                              @ {formatRupiah(item.sellingPrice)}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {item.quantity}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-semibold">
                            {formatRupiah(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {isAdmin && selectedTx.status === "completed" && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      Membatalkan transaksi (Void) akan mengubah status menjadi{" "}
                      <strong>void</strong> dan mengembalikan stok produk secara
                      otomatis.
                    </div>
                  </div>
                )}
              </div>

              {/* Right: thermal receipt preview */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs print:hidden">
                  <span className="font-semibold text-slate-700">
                    Pratinjau Struk Thermal
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setPaperWidth("58mm")}
                      className={`px-2.5 py-1 font-semibold cursor-pointer ${
                        paperWidth === "58mm"
                          ? "bg-slate-900 text-white"
                          : "bg-white text-slate-600"
                      }`}
                    >
                      58mm
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaperWidth("80mm")}
                      className={`px-2.5 py-1 font-semibold cursor-pointer ${
                        paperWidth === "80mm"
                          ? "bg-slate-900 text-white"
                          : "bg-white text-slate-600"
                      }`}
                    >
                      80mm
                    </button>
                  </div>
                </div>
                <div id="thermal-receipt-print-area">
                  <ReceiptContent
                    store={store}
                    receipt={selectedTx}
                    paperWidth={paperWidth}
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap justify-between gap-2.5 print:hidden">
              <div>
                {isAdmin && selectedTx.status === "completed" && (
                  <button
                    type="button"
                    disabled={voidingId === selectedTx.id}
                    onClick={() =>
                      handleVoid(selectedTx.id, selectedTx.invoiceNumber)
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                  >
                    <Ban className="h-4 w-4" />
                    Batalkan (Void)
                  </button>
                )}
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  Cetak Ulang Struk
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
