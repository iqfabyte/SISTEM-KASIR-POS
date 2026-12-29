"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Store,
  Save,
  DatabaseBackup,
  FileSpreadsheet,
  ReceiptText,
} from "lucide-react";
import { updateSettingsAction } from "@/app/actions/settings";
import { ReceiptContent } from "@/components/receipt-print";

interface SettingsClientProps {
  initialSettings: {
    storeName: string;
    address: string;
    phone: string;
    receiptFooter: string;
  };
}

export function SettingsClient({ initialSettings }: SettingsClientProps) {
  const router = useRouter();
  const [storeName, setStoreName] = useState(initialSettings.storeName);
  const [address, setAddress] = useState(initialSettings.address);
  const [phone, setPhone] = useState(initialSettings.phone);
  const [receiptFooter, setReceiptFooter] = useState(
    initialSettings.receiptFooter
  );
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateSettingsAction({
      storeName,
      address,
      phone,
      receiptFooter,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success("Profil toko & pengaturan struk berhasil disimpan.");
    router.refresh();
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Pengaturan &amp; Backup Lokal
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Atur identitas toko untuk struk belanja, backup database SQLite, dan ekspor laporan CSV.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Store Profile Form */}
        <div className="lg:col-span-2 space-y-6">
          <form
            onSubmit={handleSave}
            className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">Profil Toko</h2>
                <p className="text-xs text-slate-500">
                  Otomatis ditampilkan pada header &amp; footer cetakan struk.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Toko *
              </label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Alamat Toko
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nomor HP / Telepon
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812-3456-7890"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pesan Footer Struk
              </label>
              <textarea
                rows={2}
                value={receiptFooter}
                onChange={(e) => setReceiptFooter(e.target.value)}
                placeholder="Terima kasih telah berbelanja!"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                {saving ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            </div>
          </form>

          {/* Backup & Export */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="font-bold text-slate-900">
              Backup Database &amp; Ekspor Laporan
            </h2>
            <p className="text-xs text-slate-500">
              Semua data toko tersimpan secara lokal dalam satu file SQLite (
              <code className="bg-slate-100 px-1.5 py-0.5 rounded">pos.db</code>
              ). Lakukan backup rutin untuk keamanan data.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <a
                href="/api/backup"
                className="flex flex-col items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 hover:bg-emerald-100 transition-colors"
              >
                <div className="h-9 w-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <DatabaseBackup className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-emerald-900">
                    Backup pos.db
                  </div>
                  <div className="text-[11px] text-emerald-700">
                    Unduh snapshot SQLite
                  </div>
                </div>
              </a>

              <a
                href="/api/export/transactions"
                className="flex flex-col items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 hover:bg-slate-100 transition-colors"
              >
                <div className="h-9 w-9 rounded-lg bg-slate-800 text-white flex items-center justify-center">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Ekspor Transaksi
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Semua data ke CSV
                  </div>
                </div>
              </a>

              <a
                href="/api/export/cash-flows"
                className="flex flex-col items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 hover:bg-slate-100 transition-colors"
              >
                <div className="h-9 w-9 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <ReceiptText className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Ekspor Arus Kas
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Semua data ke CSV
                  </div>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Live Receipt Preview */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs h-fit space-y-4">
          <div>
            <h2 className="font-bold text-slate-900 text-sm">
              Pratinjau Struk Thermal (58mm)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tampilan akan langsung berubah sesuai input di samping.
            </p>
          </div>
          <div className="bg-slate-100 rounded-xl p-4">
            <ReceiptContent
              store={{
                storeName: storeName || "Nama Toko",
                address,
                phone,
                receiptFooter,
              }}
              paperWidth="58mm"
              receipt={{
                invoiceNumber: "INV-20261229-0001",
                createdAt: new Date(),
                paymentMethod: "Tunai",
                subtotal: 26000,
                discount: 1000,
                total: 25000,
                paidAmount: 50000,
                changeAmount: 25000,
                note: "Contoh struk",
                items: [
                  {
                    productName: "Aqua Botol 600ml",
                    quantity: 2,
                    sellingPrice: 4000,
                    subtotal: 8000,
                  },
                  {
                    productName: "Minyak Goreng 1L",
                    quantity: 1,
                    sellingPrice: 18000,
                    subtotal: 18000,
                  },
                ],
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
