"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  ArrowUpCircle,
  ArrowDownCircle,
  TrendingUp,
  TrendingDown,
  Wallet,
  Download,
} from "lucide-react";
import {
  createCashFlowAction,
  updateCashFlowAction,
  deleteCashFlowAction,
} from "@/app/actions/finance";
import {
  formatDateShort,
  formatLocalDateInput,
  formatRupiah,
} from "@/lib/format";

export interface CashFlowRow {
  id: number;
  type: "in" | "out";
  category: string;
  amount: number;
  description: string;
  date: string;
}

export interface CompactTx {
  id: number;
  total: number;
  totalCost: number;
  date: string; // YYYY-MM-DD local
}

interface FinanceClientProps {
  initialCashFlows: CashFlowRow[];
  completedTransactions: CompactTx[];
}

const EXPENSE_CATEGORIES = [
  "Listrik & Air",
  "Gaji Karyawan",
  "Belanja Bahan",
  "Sewa Tempat",
  "Operasional Toko",
  "Pengeluaran Lain",
];

const INCOME_CATEGORIES = [
  "Modal Tambahan",
  "Pemasukan Lain",
  "Komisi / Jasa",
  "Pengembalian Dana",
];

type RangePreset = "today" | "7d" | "month" | "custom";

export function FinanceClient({
  initialCashFlows,
  completedTransactions,
}: FinanceClientProps) {
  const router = useRouter();
  const todayStr = formatLocalDateInput(new Date());
  const firstOfMonth = (() => {
    const n = new Date();
    return formatLocalDateInput(new Date(n.getFullYear(), n.getMonth(), 1));
  })();

  const [preset, setPreset] = useState<RangePreset>("month");
  const [startDate, setStartDate] = useState(firstOfMonth);
  const [endDate, setEndDate] = useState(todayStr);

  // Modal CRUD state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<CashFlowRow | null>(null);
  const [formType, setFormType] = useState<"in" | "out">("out");
  const [formCategory, setFormCategory] = useState("Operasional Toko");
  const [formAmount, setFormAmount] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDate, setFormDate] = useState(todayStr);
  const [saving, setSaving] = useState(false);

  function selectPreset(next: RangePreset) {
    setPreset(next);
    const now = new Date();
    const today = formatLocalDateInput(now);
    if (next === "today") {
      setStartDate(today);
      setEndDate(today);
    } else if (next === "7d") {
      const d = new Date(now);
      d.setDate(now.getDate() - 6);
      setStartDate(formatLocalDateInput(d));
      setEndDate(today);
    } else if (next === "month") {
      setStartDate(
        formatLocalDateInput(new Date(now.getFullYear(), now.getMonth(), 1))
      );
      setEndDate(today);
    }
  }

  const filteredCashFlows = useMemo(() => {
    return initialCashFlows.filter((c) => {
      const afterStart = !startDate || c.date >= startDate;
      const beforeEnd = !endDate || c.date <= endDate;
      return afterStart && beforeEnd;
    });
  }, [initialCashFlows, startDate, endDate]);

  const filteredTransactions = useMemo(() => {
    return completedTransactions.filter((t) => {
      const afterStart = !startDate || t.date >= startDate;
      const beforeEnd = !endDate || t.date <= endDate;
      return afterStart && beforeEnd;
    });
  }, [completedTransactions, startDate, endDate]);

  const report = useMemo(() => {
    const totalSales = filteredTransactions.reduce((s, t) => s + t.total, 0);
    const totalCost = filteredTransactions.reduce((s, t) => s + t.totalCost, 0);
    const grossProfit = totalSales - totalCost;
    const totalExpenses = filteredCashFlows
      .filter((c) => c.type === "out")
      .reduce((s, c) => s + c.amount, 0);
    const otherIncome = filteredCashFlows
      .filter((c) => c.type === "in")
      .reduce((s, c) => s + c.amount, 0);
    // Rumus: (Total Penjualan - Total HPP) - Total Pengeluaran + Pemasukan Lain
    const netProfit = grossProfit - totalExpenses + otherIncome;
    return {
      totalSales,
      totalCost,
      grossProfit,
      totalExpenses,
      otherIncome,
      netProfit,
      txCount: filteredTransactions.length,
    };
  }, [filteredTransactions, filteredCashFlows]);

  function openCreate(defaultType: "in" | "out") {
    setEditingRow(null);
    setFormType(defaultType);
    setFormCategory(
      defaultType === "out" ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0]
    );
    setFormAmount("");
    setFormDescription("");
    setFormDate(formatLocalDateInput(new Date()));
    setModalOpen(true);
  }

  function openEdit(row: CashFlowRow) {
    setEditingRow(row);
    setFormType(row.type);
    setFormCategory(row.category);
    setFormAmount(String(row.amount));
    setFormDescription(row.description);
    setFormDate(row.date);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const amount = Math.round(Number(formAmount));
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Nominal harus lebih dari 0.");
      return;
    }

    setSaving(true);
    const payload = {
      type: formType,
      category: formCategory,
      amount,
      description: formDescription,
      date: formDate,
    };
    const res = editingRow
      ? await updateCashFlowAction(editingRow.id, payload)
      : await createCashFlowAction(payload);
    setSaving(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(
      editingRow ? "Arus kas berhasil diperbarui." : "Arus kas berhasil dicatat."
    );
    setModalOpen(false);
    router.refresh();
  }

  async function handleDelete(row: CashFlowRow) {
    if (
      !window.confirm(
        `Hapus catatan ${row.type === "in" ? "pemasukan" : "pengeluaran"} "${row.category}" sebesar ${formatRupiah(row.amount)}?`
      )
    )
      return;
    const res = await deleteCashFlowAction(row.id);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Catatan arus kas dihapus.");
    router.refresh();
  }

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (startDate) params.set("start", startDate);
    if (endDate) params.set("end", endDate);
    const qs = params.toString();
    return `/api/export/cash-flows${qs ? `?${qs}` : ""}`;
  }, [startDate, endDate]);

  const categorySuggestions =
    formType === "out" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Keuangan &amp; Arus Kas
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Catat pemasukan/pengeluaran operasional dan pantau Laba/Rugi Bersih.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={exportUrl}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </a>
          <button
            type="button"
            onClick={() => openCreate("in")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Catat Masuk
          </button>
          <button
            type="button"
            onClick={() => openCreate("out")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-rose-700 shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Catat Keluar
          </button>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "today", label: "Hari Ini" },
              { key: "7d", label: "7 Hari Terakhir" },
              { key: "month", label: "Bulan Ini" },
              { key: "custom", label: "Custom" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => selectPreset(item.key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                preset === item.key
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setPreset("custom");
              setStartDate(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
          <span className="text-xs text-slate-400">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setPreset("custom");
              setEndDate(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Profit & Loss Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Penjualan Bersih
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-2">
            {formatRupiah(report.totalSales)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            HPP: {formatRupiah(report.totalCost)} ({report.txCount} transaksi)
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Laba Kotor
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 tabular-nums mt-2">
            {formatRupiah(report.grossProfit)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Total Penjualan &minus; Total HPP
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Pengeluaran</span>
            <span className="font-bold text-rose-600 tabular-nums">
              -{formatRupiah(report.totalExpenses)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Pemasukan Lain</span>
            <span className="font-bold text-emerald-600 tabular-nums">
              +{formatRupiah(report.otherIncome)}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-400">
            <Wallet className="h-3.5 w-3.5" />
            <span>{filteredCashFlows.length} catatan arus kas</span>
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            report.netProfit >= 0
              ? "bg-slate-900 border-slate-800 text-white"
              : "bg-rose-950 border-rose-900 text-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Laba / Rugi Bersih
            </span>
            {report.netProfit >= 0 ? (
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            ) : (
              <TrendingDown className="h-4 w-4 text-rose-400" />
            )}
          </div>
          <div
            className={`text-2xl font-extrabold tabular-nums mt-2 ${
              report.netProfit >= 0 ? "text-emerald-400" : "text-rose-300"
            }`}
          >
            {formatRupiah(report.netProfit)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Laba Kotor &minus; Keluar + Masuk Lain
          </div>
        </div>
      </div>

      {/* Cash flow table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-900 text-sm">
            Buku Arus Kas Non-Penjualan
          </h2>
          <span className="text-xs text-slate-500">
            {startDate} s/d {endDate}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Tipe</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Keterangan</th>
                <th className="px-4 py-3 text-right">Nominal</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCashFlows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-slate-400"
                  >
                    Belum ada catatan arus kas pada rentang tanggal ini.
                  </td>
                </tr>
              ) : (
                filteredCashFlows.map((cf) => (
                  <tr
                    key={cf.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {formatDateShort(cf.date)}
                    </td>
                    <td className="px-4 py-3">
                      {cf.type === "in" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <ArrowUpCircle className="h-3.5 w-3.5" />
                          Masuk
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          <ArrowDownCircle className="h-3.5 w-3.5" />
                          Keluar
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {cf.category}
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs max-w-xs truncate">
                      {cf.description || "-"}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold tabular-nums ${
                        cf.type === "in" ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {cf.type === "in" ? "+" : "-"}
                      {formatRupiah(cf.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(cf)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cf)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Hapus"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit CashFlow Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editingRow ? "Edit Arus Kas" : "Catat Arus Kas Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormType("out");
                    if (!editingRow) setFormCategory(EXPENSE_CATEGORIES[0]);
                  }}
                  className={`rounded-xl border py-2.5 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    formType === "out"
                      ? "border-rose-500 bg-rose-50 text-rose-700"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  <ArrowDownCircle className="h-4 w-4" />
                  Keluar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormType("in");
                    if (!editingRow) setFormCategory(INCOME_CATEGORIES[0]);
                  }}
                  className={`rounded-xl border py-2.5 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    formType === "in"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  Masuk
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tanggal *
                </label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kategori *
                </label>
                <input
                  type="text"
                  required
                  list="cashflow-category-list"
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  placeholder="Mis. Listrik, Gaji, Belanja Bahan..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <datalist id="cashflow-category-list">
                  {categorySuggestions.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nominal (Rp) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  step={1}
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Keterangan
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Catatan opsional..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`rounded-xl px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer ${
                    formType === "in"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
