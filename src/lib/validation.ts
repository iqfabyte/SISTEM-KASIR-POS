import { z } from "zod";

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi")
    .max(60, "Nama kategori maksimal 60 karakter"),
});

export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama produk wajib diisi")
    .max(120, "Nama produk maksimal 120 karakter"),
  sku: z
    .string()
    .trim()
    .min(1, "SKU/Barcode wajib diisi")
    .max(60, "SKU/Barcode maksimal 60 karakter"),
  categoryId: z
    .number()
    .int()
    .positive()
    .nullable()
    .optional(),
  costPrice: z
    .number()
    .int("Harga modal harus berupa bilangan bulat")
    .min(0, "Harga modal tidak boleh negatif"),
  sellingPrice: z
    .number()
    .int("Harga jual harus berupa bilangan bulat")
    .min(0, "Harga jual tidak boleh negatif"),
  stock: z
    .number()
    .int("Stok harus berupa bilangan bulat")
    .min(0, "Stok tidak boleh negatif"),
  imageUrl: z
    .string()
    .trim()
    .max(500, "URL foto terlalu panjang")
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("/api/uploads/products/") ||
        /^https?:\/\//i.test(val),
      "URL foto produk tidak valid"
    )
    .optional()
    .default(""),
});

export const cartItemInputSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().positive("Kuantitas minimal 1"),
});

export const createTransactionSchema = z.object({
  items: z
    .array(cartItemInputSchema)
    .min(1, "Keranjang belanja tidak boleh kosong"),
  discountType: z.enum(["nominal", "percent"]).default("nominal"),
  discountValue: z.number().min(0, "Diskon tidak boleh negatif").default(0),
  paymentMethod: z.enum(["Tunai", "QRIS", "Transfer"]),
  paidAmount: z.number().int().min(0, "Nominal bayar tidak boleh negatif"),
  note: z.string().trim().max(250, "Catatan maksimal 250 karakter").default(""),
});

export const cashFlowSchema = z.object({
  type: z.enum(["in", "out"]),
  category: z
    .string()
    .trim()
    .min(1, "Kategori wajib diisi")
    .max(60, "Kategori maksimal 60 karakter"),
  amount: z
    .number()
    .int("Nominal harus berupa bilangan bulat")
    .positive("Nominal harus lebih dari 0"),
  description: z
    .string()
    .trim()
    .max(250, "Keterangan maksimal 250 karakter")
    .default(""),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
});

export const settingsSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(1, "Nama toko wajib diisi")
    .max(100, "Nama toko maksimal 100 karakter"),
  address: z.string().trim().max(250, "Alamat maksimal 250 karakter").default(""),
  phone: z.string().trim().max(40, "Nomor HP maksimal 40 karakter").default(""),
  receiptFooter: z
    .string()
    .trim()
    .max(300, "Pesan footer maksimal 300 karakter")
    .default(""),
});

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Username wajib diisi")
    .max(50, "Username maksimal 50 karakter"),
  password: z.string().min(1, "Password wajib diisi").max(128),
});

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(80, "Nama lengkap maksimal 80 karakter"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username minimal 3 karakter")
    .max(40, "Username maksimal 40 karakter")
    .regex(
      /^[a-z0-9._-]+$/,
      "Username hanya boleh huruf kecil, angka, titik, garis bawah, atau tanda hubung"
    ),
  password: z
    .string()
    .min(6, "Password minimal 6 karakter")
    .max(128, "Password maksimal 128 karakter"),
  role: z.enum(["admin", "kasir"]).default("kasir"),
  isActive: z.boolean().default(true),
});

export const updateUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(80, "Nama lengkap maksimal 80 karakter"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username minimal 3 karakter")
    .max(40, "Username maksimal 40 karakter")
    .regex(
      /^[a-z0-9._-]+$/,
      "Username hanya boleh huruf kecil, angka, titik, garis bawah, atau tanda hubung"
    ),
  role: z.enum(["admin", "kasir"]),
  isActive: z.boolean(),
});

export const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(6, "Password baru minimal 6 karakter")
    .max(128, "Password maksimal 128 karakter"),
});
