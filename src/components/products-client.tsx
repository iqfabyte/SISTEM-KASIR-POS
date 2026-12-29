"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Tags,
  Package,
  X,
  AlertTriangle,
  Check,
  ImagePlus,
  ImageOff,
  Loader2,
} from "lucide-react";
import {
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
  createProductAction,
  updateProductAction,
  deleteProductAction,
} from "@/app/actions/products";
import { formatRupiah } from "@/lib/format";

export interface ProductRow {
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

export interface CategoryRow {
  id: number;
  name: string;
}

interface ProductsClientProps {
  initialProducts: ProductRow[];
  initialCategories: CategoryRow[];
}

export function ProductsClient({
  initialProducts,
  initialCategories,
}: ProductsClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductRow | null>(null);
  const [formName, setFormName] = useState("");
  const [formSku, setFormSku] = useState("");
  const [formCategoryId, setFormCategoryId] = useState<string>("");
  const [formCostPrice, setFormCostPrice] = useState("");
  const [formSellingPrice, setFormSellingPrice] = useState("");
  const [formStock, setFormStock] = useState("");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProducts.filter((p) => {
      const matchCat =
        selectedCategory === "all" ||
        (selectedCategory === "none" && p.categoryId === null) ||
        String(p.categoryId) === selectedCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [initialProducts, search, selectedCategory]);

  const lowStockCount = useMemo(
    () => initialProducts.filter((p) => p.stock <= 5).length,
    [initialProducts]
  );

  function openCreateProduct() {
    setEditingProduct(null);
    setFormName("");
    setFormSku("");
    setFormCategoryId(initialCategories[0] ? String(initialCategories[0].id) : "");
    setFormCostPrice("");
    setFormSellingPrice("");
    setFormStock("0");
    setFormImageUrl("");
    setProductModalOpen(true);
  }

  function openEditProduct(p: ProductRow) {
    setEditingProduct(p);
    setFormName(p.name);
    setFormSku(p.sku);
    setFormCategoryId(p.categoryId ? String(p.categoryId) : "");
    setFormCostPrice(String(p.costPrice));
    setFormSellingPrice(String(p.sellingPrice));
    setFormStock(String(p.stock));
    setFormImageUrl(p.imageUrl ?? "");
    setProductModalOpen(true);
  }

  async function handleImageFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    if (file.size > 3 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 3 MB.");
      return;
    }

    const body = new FormData();
    body.append("file", file);

    setUploadingImage(true);
    try {
      const res = await fetch("/api/uploads/products", {
        method: "POST",
        body,
      });
      const json = (await res.json()) as {
        ok: boolean;
        imageUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.imageUrl) {
        toast.error(json.error ?? "Gagal mengunggah foto produk.");
        return;
      }
      setFormImageUrl(json.imageUrl);
      toast.success("Foto produk berhasil diunggah.");
    } catch {
      toast.error("Gagal mengunggah foto produk.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    const costPrice = Math.round(Number(formCostPrice));
    const sellingPrice = Math.round(Number(formSellingPrice));
    const stock = Math.round(Number(formStock));

    if (!Number.isFinite(costPrice) || !Number.isFinite(sellingPrice) || !Number.isFinite(stock)) {
      toast.error("Harga dan stok harus berupa angka yang valid.");
      return;
    }

    setSavingProduct(true);
    const payload = {
      name: formName,
      sku: formSku,
      categoryId: formCategoryId ? Number(formCategoryId) : null,
      costPrice,
      sellingPrice,
      stock,
      imageUrl: formImageUrl,
    };

    const res = editingProduct
      ? await updateProductAction(editingProduct.id, payload)
      : await createProductAction(payload);
    setSavingProduct(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(
      editingProduct
        ? "Produk berhasil diperbarui."
        : "Produk baru berhasil ditambahkan."
    );
    setProductModalOpen(false);
    router.refresh();
  }

  async function handleDeleteProduct(p: ProductRow) {
    if (!window.confirm(`Hapus produk "${p.name}"?`)) return;
    const res = await deleteProductAction(p.id);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Produk berhasil dihapus.");
    router.refresh();
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setSavingCategory(true);
    const res = await createCategoryAction({ name: newCategoryName });
    setSavingCategory(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Kategori ditambahkan.");
    setNewCategoryName("");
    router.refresh();
  }

  async function handleUpdateCategory(id: number) {
    if (!editingCategoryName.trim()) return;
    setSavingCategory(true);
    const res = await updateCategoryAction(id, { name: editingCategoryName });
    setSavingCategory(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Kategori diperbarui.");
    setEditingCategoryId(null);
    router.refresh();
  }

  async function handleDeleteCategory(c: CategoryRow) {
    if (
      !window.confirm(
        `Hapus kategori "${c.name}"? Produk dalam kategori ini akan tetap tersimpan tanpa kategori.`
      )
    )
      return;
    const res = await deleteCategoryAction(c.id);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Kategori dihapus.");
    if (selectedCategory === String(c.id)) setSelectedCategory("all");
    router.refresh();
  }

  const previewCost = Number(formCostPrice) || 0;
  const previewSell = Number(formSellingPrice) || 0;
  const previewMargin = previewSell - previewCost;
  const previewMarginPct =
    previewSell > 0 ? Math.round((previewMargin / previewSell) * 100) : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Produk &amp; Kategori
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola inventaris barang, harga modal (HPP), harga jual, dan kategori toko.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCategoryModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Tags className="h-4 w-4" />
            Kelola Kategori
          </button>
          <button
            type="button"
            onClick={openCreateProduct}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Produk
          </button>
        </div>
      </div>

      {/* Info strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Total Produk</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              {initialProducts.length}
            </div>
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Tags className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Total Kategori</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              {initialCategories.length}
            </div>
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-3.5">
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center ${
              lowStockCount > 0
                ? "bg-amber-50 text-amber-600"
                : "bg-emerald-50 text-emerald-600"
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">
              Stok Menipis (&le; 5)
            </div>
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              {lowStockCount}
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk atau SKU / barcode..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 md:w-56"
        >
          <option value="all">Semua Kategori</option>
          {initialCategories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
          <option value="none">Tanpa Kategori</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5 w-16">Foto</th>
                <th className="px-4 py-3.5">SKU / Barcode</th>
                <th className="px-4 py-3.5">Nama Produk</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5 text-right">HPP (Modal)</th>
                <th className="px-4 py-3.5 text-right">Harga Jual</th>
                <th className="px-4 py-3.5 text-right">Margin</th>
                <th className="px-4 py-3.5 text-center">Stok</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-12 text-center text-slate-400"
                  >
                    Tidak ada produk yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const margin = p.sellingPrice - p.costPrice;
                  const isLow = p.stock <= 5;
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-11 w-11 rounded-xl object-cover border border-slate-200 bg-slate-100"
                          />
                        ) : (
                          <div className="h-11 w-11 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-300">
                            <ImageOff className="h-4 w-4" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {p.sku}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {p.name}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {p.categoryName ?? "Tanpa Kategori"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {formatRupiah(p.costPrice)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-slate-900">
                        {formatRupiah(p.sellingPrice)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right tabular-nums text-xs font-medium ${
                          margin >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {formatRupiah(margin)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                            p.stock === 0
                              ? "bg-rose-100 text-rose-700"
                              : isLow
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                            title="Edit Produk"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            title="Hapus Produk"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                {editingProduct ? "Edit Produk" : "Tambah Produk Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
              {/* Foto Produk */}
              <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                {formImageUrl ? (
                  <img
                    src={formImageUrl}
                    alt="Pratinjau produk"
                    className="h-20 w-20 shrink-0 rounded-xl object-cover border border-slate-200 bg-white"
                  />
                ) : (
                  <div className="h-20 w-20 shrink-0 rounded-xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-slate-400">
                    <ImagePlus className="h-6 w-6 mb-0.5" />
                    <span className="text-[9px]">No Foto</span>
                  </div>
                )}
                <div className="flex-1 min-w-0 space-y-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-700">
                      Foto Produk
                    </div>
                    <p className="text-[11px] text-slate-500">
                      JPG, PNG, WebP, atau GIF (maks. 3 MB).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                      {uploadingImage ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" />
                      )}
                      {uploadingImage
                        ? "Mengunggah..."
                        : formImageUrl
                          ? "Ganti Foto"
                          : "Pilih Foto"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        disabled={uploadingImage}
                        onChange={handleImageFileChange}
                        className="sr-only"
                      />
                    </label>
                    {formImageUrl && (
                      <button
                        type="button"
                        onClick={() => setFormImageUrl("")}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Produk *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Aqua Botol 600ml"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    SKU / Barcode *
                  </label>
                  <input
                    type="text"
                    required
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    placeholder="8991001001"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kategori
                  </label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="">Tanpa Kategori</option>
                    {initialCategories.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Harga Modal (HPP) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={formCostPrice}
                    onChange={(e) => setFormCostPrice(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Harga Jual *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={formSellingPrice}
                    onChange={(e) => setFormSellingPrice(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Stok *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-600">Estimasi Laba per Unit</span>
                <span
                  className={`font-bold tabular-nums ${
                    previewMargin >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {formatRupiah(previewMargin)} ({previewMarginPct}%)
                </span>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {savingProduct ? "Menyimpan..." : "Simpan Produk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                Kelola Kategori
              </h2>
              <button
                type="button"
                onClick={() => setCategoryModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <form onSubmit={handleAddCategory} className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nama kategori baru..."
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <button
                  type="submit"
                  disabled={savingCategory || !newCategoryName.trim()}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  Tambah
                </button>
              </form>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {initialCategories.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400">
                    Belum ada kategori.
                  </div>
                ) : (
                  initialCategories.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      {editingCategoryId === c.id ? (
                        <div className="flex-1 flex items-center gap-2">
                          <input
                            type="text"
                            autoFocus
                            value={editingCategoryName}
                            onChange={(e) =>
                              setEditingCategoryName(e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleUpdateCategory(c.id);
                              if (e.key === "Escape") setEditingCategoryId(null);
                            }}
                            className="flex-1 rounded-lg border border-emerald-400 px-2.5 py-1 text-sm focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateCategory(c.id)}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCategoryId(null)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="text-sm font-medium text-slate-800">
                            {c.name}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryId(c.id);
                                setEditingCategoryName(c.name);
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(c)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
