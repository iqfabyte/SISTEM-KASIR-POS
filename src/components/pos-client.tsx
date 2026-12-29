"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  QrCode,
  Printer,
  CheckCircle2,
  X,
  RotateCcw,
  Package,
} from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { createTransactionAction } from "@/app/actions/transactions";
import { formatRupiah } from "@/lib/format";
import {
  ReceiptContent,
  type ReceiptData,
  type ReceiptStoreInfo,
} from "@/components/receipt-print";

interface PosProduct {
  id: number;
  categoryId: number | null;
  categoryName: string | null;
  sku: string;
  name: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  imageUrl: string;
}

interface PosCategory {
  id: number;
  name: string;
}

interface PosClientProps {
  products: PosProduct[];
  categories: PosCategory[];
  store: ReceiptStoreInfo;
}

const QUICK_CASH = [20000, 50000, 100000];

export function PosClient({ products, categories, store }: PosClientProps) {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Payment modal state
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<
    "Tunai" | "QRIS" | "Transfer"
  >("Tunai");
  const [paidInput, setPaidInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Completed receipt modal state
  const [completedReceipt, setCompletedReceipt] = useState<ReceiptData | null>(
    null
  );
  const [paperWidth, setPaperWidth] = useState<"58mm" | "80mm">("58mm");

  // Zustand cart state
  const items = useCartStore((s) => s.items);
  const discountType = useCartStore((s) => s.discountType);
  const discountValue = useCartStore((s) => s.discountValue);
  const note = useCartStore((s) => s.note);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const setDiscountType = useCartStore((s) => s.setDiscountType);
  const setDiscountValue = useCartStore((s) => s.setDiscountValue);
  const setNote = useCartStore((s) => s.setNote);
  const clearCart = useCartStore((s) => s.clearCart);

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.sellingPrice * i.quantity, 0),
    [items]
  );

  const discountAmount = useMemo(() => {
    const raw =
      discountType === "percent"
        ? Math.round((subtotal * discountValue) / 100)
        : Math.round(discountValue);
    return Math.min(subtotal, Math.max(0, raw));
  }, [subtotal, discountType, discountValue]);

  const total = Math.max(0, subtotal - discountAmount);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        selectedCategory === "all" || String(p.categoryId) === selectedCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, search, selectedCategory]);

  function handleAddProduct(p: PosProduct) {
    const res = addItem(p);
    if (!res.ok && res.message) {
      toast.error(res.message);
    }
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;

    // Barcode scanner support: exact SKU match or single search result
    const exactSku = products.find((p) => p.sku.toLowerCase() === q);
    if (exactSku) {
      handleAddProduct(exactSku);
      setSearch("");
      return;
    }
    if (filteredProducts.length === 1) {
      handleAddProduct(filteredProducts[0]);
      setSearch("");
    }
  }

  function openPaymentModal() {
    if (items.length === 0) {
      toast.error("Keranjang belanja masih kosong.");
      return;
    }
    setPaymentMethod("Tunai");
    setPaidInput(String(total));
    setPayModalOpen(true);
  }

  const paidAmountNum =
    paymentMethod === "Tunai" ? Math.round(Number(paidInput) || 0) : total;
  const changeAmount = paidAmountNum - total;
  const canPay = items.length > 0 && paidAmountNum >= total && !submitting;

  async function handleConfirmPayment() {
    if (!canPay) return;
    setSubmitting(true);
    const res = await createTransactionAction({
      items: items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      })),
      discountType,
      discountValue,
      paymentMethod,
      paidAmount: paidAmountNum,
      note,
    });
    setSubmitting(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(`Transaksi ${res.data.invoiceNumber} berhasil!`);
    setPayModalOpen(false);
    setCompletedReceipt({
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
    clearCart();
    router.refresh();
  }

  function handleNewTransaction() {
    setCompletedReceipt(null);
    setSearch("");
    setTimeout(() => searchInputRef.current?.focus(), 50);
  }

  return (
    <div className="flex flex-col lg:flex-row h-auto lg:h-screen overflow-hidden">
      {/* Left Column: Catalog */}
      <section className="flex-1 min-w-0 flex flex-col p-4 sm:p-5 lg:p-6 overflow-hidden">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                Kasir (POS)
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Cari nama produk atau scan barcode lalu tekan Enter.
              </p>
            </div>
            <div className="text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-xl px-3 py-1.5">
              {filteredProducts.length} produk
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Cari produk atau scan SKU / barcode..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Category pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              Semua
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(String(cat.id))}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedCategory === String(cat.id)
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-400 text-sm">
              Produk tidak ditemukan.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 pb-4">
              {filteredProducts.map((p) => {
                const inCart = items.find((i) => i.productId === p.id);
                const outOfStock = p.stock <= 0;
                const lowStock = p.stock > 0 && p.stock <= 5;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => handleAddProduct(p)}
                    className={`relative text-left rounded-2xl border overflow-hidden flex flex-col justify-between transition-all cursor-pointer ${
                      outOfStock
                        ? "bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed"
                        : inCart
                          ? "bg-emerald-50/70 border-emerald-500 ring-1 ring-emerald-500/30 shadow-xs"
                          : "bg-white border-slate-200 hover:border-emerald-400 hover:shadow-sm active:scale-[0.98]"
                    }`}
                  >
                    {inCart && (
                      <span className="absolute top-2 right-2 z-10 h-6 min-w-6 px-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                        {inCart.quantity}
                      </span>
                    )}
                    <div className="relative aspect-square w-full bg-slate-100 overflow-hidden border-b border-slate-100">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-slate-300">
                          <Package className="h-9 w-9" />
                        </div>
                      )}
                      <span
                        className={`absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums shadow-xs ${
                          outOfStock
                            ? "bg-rose-600 text-white"
                            : lowStock
                              ? "bg-amber-500 text-white"
                              : "bg-white/90 text-slate-700 backdrop-blur-xs"
                        }`}
                      >
                        {outOfStock ? "Habis" : `Stok ${p.stock}`}
                      </span>
                    </div>
                    <div className="p-3 flex flex-col flex-1 justify-between">
                      <div>
                        <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400 truncate">
                          {p.categoryName ?? "Umum"}
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-slate-900 mt-0.5 line-clamp-2 leading-snug">
                          {p.name}
                        </div>
                      </div>
                      <div className="mt-2 flex items-end justify-between gap-2">
                        <div className="text-sm font-bold text-emerald-700 tabular-nums">
                          {formatRupiah(p.sellingPrice)}
                        </div>
                        <span className="text-[9px] font-mono text-slate-400 truncate">
                          {p.sku.slice(-4)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Right Column: Cart */}
      <aside className="w-full lg:w-[390px] xl:w-[420px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col max-h-[85vh] lg:max-h-screen">
        {/* Cart header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShoppingCart className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-sm">
                Keranjang Belanja
              </h2>
              <div className="text-xs text-slate-500">{totalItems} item</div>
            </div>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-medium text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              Kosongkan
            </button>
          )}
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 min-h-[160px]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10 text-slate-400">
              <ShoppingCart className="h-10 w-10 mb-2 opacity-30" />
              <p className="text-sm font-medium">Keranjang masih kosong</p>
              <p className="text-xs mt-0.5">
                Klik produk di sebelah kiri untuk menambahkan.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="rounded-xl border border-slate-200 p-3 flex flex-col gap-2 bg-slate-50/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {item.name}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatRupiah(item.sellingPrice)} / pcs
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="p-1 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    title="Hapus item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.productId, item.quantity - 1)
                      }
                      className="h-7 w-7 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center text-xs font-bold tabular-nums text-slate-900">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const res = updateQuantity(
                          item.productId,
                          item.quantity + 1
                        );
                        if (!res.ok && res.message) toast.error(res.message);
                      }}
                      className="h-7 w-7 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatRupiah(item.sellingPrice * item.quantity)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Discount, Note & Summary */}
        <div className="border-t border-slate-200 p-4 space-y-3 bg-white">
          {/* Discount input */}
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => setDiscountType("nominal")}
                className={`px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  discountType === "nominal"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                Rp
              </button>
              <button
                type="button"
                onClick={() => setDiscountType("percent")}
                className={`px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  discountType === "percent"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                %
              </button>
            </div>
            <input
              type="number"
              min={0}
              max={discountType === "percent" ? 100 : undefined}
              value={discountValue || ""}
              onChange={(e) => setDiscountValue(Number(e.target.value) || 0)}
              placeholder={
                discountType === "percent"
                  ? "Diskon (%)"
                  : "Diskon nominal (Rp)"
              }
              className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Note input */}
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan transaksi (opsional)..."
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />

          {/* Totals */}
          <div className="space-y-1.5 pt-1 border-t border-dashed border-slate-200 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium">
                {formatRupiah(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>
                  Diskon{" "}
                  {discountType === "percent" ? `(${discountValue}%)` : ""}
                </span>
                <span className="tabular-nums font-medium">
                  -{formatRupiah(discountAmount)}
                </span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-1.5 border-t border-slate-200">
              <span className="font-bold text-slate-900">Total Akhir</span>
              <span className="text-xl font-extrabold text-emerald-600 tabular-nums">
                {formatRupiah(total)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={items.length === 0}
            onClick={openPaymentModal}
            className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold py-3 text-sm shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            Bayar Sekarang • {formatRupiah(total)}
          </button>
        </div>
      </aside>

      {/* Payment Modal */}
      {payModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Pembayaran</h2>
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Total display */}
              <div className="rounded-2xl bg-slate-900 text-white p-4 text-center">
                <div className="text-xs text-slate-400 uppercase tracking-wider">
                  Total Tagihan
                </div>
                <div className="text-3xl font-extrabold text-emerald-400 tabular-nums mt-1">
                  {formatRupiah(total)}
                </div>
              </div>

              {/* Payment methods */}
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  Metode Pembayaran
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "Tunai", icon: Banknote },
                      { key: "QRIS", icon: QrCode },
                      { key: "Transfer", icon: CreditCard },
                    ] as const
                  ).map(({ key, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(key);
                        if (key === "Tunai") setPaidInput(String(total));
                      }}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition-colors cursor-pointer ${
                        paymentMethod === key
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {key}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cash input & quick buttons */}
              {paymentMethod === "Tunai" ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Uang Diterima (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      autoFocus
                      value={paidInput}
                      onChange={(e) => setPaidInput(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-lg font-bold tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaidInput(String(total))}
                      className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    >
                      Uang Pas
                    </button>
                    {QUICK_CASH.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setPaidInput(String(amt))}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 tabular-nums cursor-pointer"
                      >
                        {formatRupiah(amt)}
                      </button>
                    ))}
                  </div>
                  <div
                    className={`rounded-xl px-4 py-3 flex items-center justify-between text-sm font-bold ${
                      changeAmount >= 0
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    <span>
                      {changeAmount >= 0 ? "Kembalian" : "Uang Kurang"}
                    </span>
                    <span className="text-lg tabular-nums">
                      {formatRupiah(Math.abs(changeAmount))}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs text-blue-800">
                  Pastikan pelanggan telah menyelesaikan pembayaran{" "}
                  <strong>{paymentMethod}</strong> sebesar{" "}
                  <strong className="tabular-nums">{formatRupiah(total)}</strong>{" "}
                  sebelum menyelesaikan transaksi.
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPayModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!canPay}
                  onClick={handleConfirmPayment}
                  className="flex-[1.5] rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
                >
                  {submitting ? "Memproses..." : "Selesaikan Transaksi"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receipt / Success Modal */}
      {completedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 bg-emerald-600 text-white flex items-center gap-3 print:hidden">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <div>
                <h2 className="font-bold text-base">Pembayaran Berhasil!</h2>
                <p className="text-xs text-emerald-100">
                  Struk siap dicetak untuk printer thermal.
                </p>
              </div>
            </div>

            {/* Paper size toggle */}
            <div className="px-6 pt-4 flex items-center justify-between text-xs print:hidden">
              <span className="text-slate-500 font-medium">
                Ukuran Kertas Struk:
              </span>
              <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setPaperWidth("58mm")}
                  className={`px-3 py-1 font-semibold cursor-pointer ${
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
                  className={`px-3 py-1 font-semibold cursor-pointer ${
                    paperWidth === "80mm"
                      ? "bg-slate-900 text-white"
                      : "bg-white text-slate-600"
                  }`}
                >
                  80mm
                </button>
              </div>
            </div>

            {/* Printable thermal area */}
            <div className="flex-1 overflow-y-auto p-6">
              <div id="thermal-receipt-print-area">
                <ReceiptContent
                  store={store}
                  receipt={completedReceipt}
                  paperWidth={paperWidth}
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex gap-2.5 bg-slate-50 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                Cetak Struk
              </button>
              <button
                type="button"
                onClick={handleNewTransaction}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Transaksi Baru
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
