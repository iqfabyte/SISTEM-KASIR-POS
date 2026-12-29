"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { products, transactions, transactionItems } from "@/db/schema";
import { eq, sql, like, desc } from "drizzle-orm";
import { createTransactionSchema } from "@/lib/validation";
import { requireAdminAction, requireAuthAction } from "@/lib/auth";
import { generateInvoiceNumber } from "@/lib/format";

export async function createTransactionAction(input: {
  items: Array<{ productId: number; quantity: number }>;
  discountType: "nominal" | "percent";
  discountValue: number;
  paymentMethod: "Tunai" | "QRIS" | "Transfer";
  paidAmount: number;
  note: string;
}) {
  const auth = await requireAuthAction();
  if (!auth.ok) return auth;

  const parsed = createTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid.",
    };
  }

  try {
    const result = await db.transaction(async (tx) => {
      const now = new Date();
      let subtotal = 0;
      let totalCost = 0;

      // Gabungkan item dengan productId sama agar validasi stok akurat
      const qtyMap = new Map<number, number>();
      for (const item of parsed.data.items) {
        qtyMap.set(
          item.productId,
          (qtyMap.get(item.productId) ?? 0) + item.quantity
        );
      }

      const resolvedItems: Array<{
        productId: number;
        productName: string;
        quantity: number;
        costPrice: number;
        sellingPrice: number;
        subtotal: number;
      }> = [];

      for (const [productId, quantity] of qtyMap.entries()) {
        const prod = await tx
          .select()
          .from(products)
          .where(eq(products.id, productId))
          .get();

        if (!prod) {
          throw new Error(`Produk dengan ID ${productId} tidak ditemukan.`);
        }
        if (prod.stock < quantity) {
          throw new Error(
            `Stok ${prod.name} tidak mencukupi (tersisa ${prod.stock}, diminta ${quantity}).`
          );
        }

        const lineSubtotal = prod.sellingPrice * quantity;
        subtotal += lineSubtotal;
        totalCost += prod.costPrice * quantity;

        resolvedItems.push({
          productId: prod.id,
          productName: prod.name,
          quantity,
          costPrice: prod.costPrice,
          sellingPrice: prod.sellingPrice,
          subtotal: lineSubtotal,
        });
      }

      // Hitung diskon di server
      const rawDiscount =
        parsed.data.discountType === "percent"
          ? Math.round((subtotal * Math.min(100, parsed.data.discountValue)) / 100)
          : Math.round(parsed.data.discountValue);
      const discount = Math.min(subtotal, Math.max(0, rawDiscount));
      const total = Math.max(0, subtotal - discount);

      const paidAmount =
        parsed.data.paymentMethod === "Tunai"
          ? parsed.data.paidAmount
          : total;

      if (paidAmount < total) {
        throw new Error("Nominal pembayaran kurang dari total belanja.");
      }

      const changeAmount = Math.max(0, paidAmount - total);

      // Buat nomor invoice harian berurutan: INV-YYYYMMDD-XXXX
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, "0");
      const d = String(now.getDate()).padStart(2, "0");
      const prefix = `INV-${y}${m}${d}-`;

      const lastToday = await tx
        .select({ invoiceNumber: transactions.invoiceNumber })
        .from(transactions)
        .where(like(transactions.invoiceNumber, `${prefix}%`))
        .orderBy(desc(transactions.invoiceNumber))
        .limit(1)
        .get();

      let nextSeq = 1;
      if (lastToday) {
        const suffix = lastToday.invoiceNumber.slice(prefix.length);
        const parsedSeq = parseInt(suffix, 10);
        if (!Number.isNaN(parsedSeq)) {
          nextSeq = parsedSeq + 1;
        }
      }
      const invoiceNumber = generateInvoiceNumber(now, nextSeq);

      // 1. Simpan header transaksi
      const createdTx = await tx
        .insert(transactions)
        .values({
          invoiceNumber,
          userId: auth.user.id,
          cashierName: auth.user.name,
          subtotal,
          discount,
          total,
          totalCost,
          paymentMethod: parsed.data.paymentMethod,
          paidAmount,
          changeAmount,
          status: "completed",
          note: parsed.data.note,
          createdAt: now,
        })
        .returning()
        .get();

      // 2. Simpan detail item & 3. Kurangi stok produk
      const createdItems = [];
      for (const item of resolvedItems) {
        const insertedItem = await tx
          .insert(transactionItems)
          .values({
            transactionId: createdTx.id,
            ...item,
          })
          .returning()
          .get();
        createdItems.push(insertedItem);

        const updatedStock = await tx
          .update(products)
          .set({
            stock: sql`${products.stock} - ${item.quantity}`,
            updatedAt: now,
          })
          .where(eq(products.id, item.productId))
          .returning({ stock: products.stock })
          .get();

        if (!updatedStock || updatedStock.stock < 0) {
          throw new Error(`Gagal mengurangi stok ${item.productName}.`);
        }
      }

      return { ...createdTx, items: createdItems };
    });

    revalidatePath("/pos");
    revalidatePath("/products");
    revalidatePath("/transactions");
    revalidatePath("/finance");
    revalidatePath("/");

    return { ok: true as const, data: result };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Gagal memproses transaksi.",
    };
  }
}

export async function voidTransactionAction(transactionId: number) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  try {
    const result = await db.transaction(async (txDb) => {
      const tx = await txDb
        .select()
        .from(transactions)
        .where(eq(transactions.id, transactionId))
        .get();

      if (!tx) {
        throw new Error("Transaksi tidak ditemukan.");
      }
      if (tx.status === "void") {
        throw new Error("Transaksi ini sudah dibatalkan (void) sebelumnya.");
      }

      const items = await txDb
        .select()
        .from(transactionItems)
        .where(eq(transactionItems.transactionId, transactionId))
        .all();

      const now = new Date();

      // 1. Ubah status transaksi menjadi void
      const updatedTx = await txDb
        .update(transactions)
        .set({ status: "void" })
        .where(eq(transactions.id, transactionId))
        .returning()
        .get();

      // 2. Kembalikan stok produk yang masih ada di tabel products
      for (const item of items) {
        if (item.productId) {
          await txDb
            .update(products)
            .set({
              stock: sql`${products.stock} + ${item.quantity}`,
              updatedAt: now,
            })
            .where(eq(products.id, item.productId))
            .run();
        }
      }

      return { ...updatedTx, items };
    });

    revalidatePath("/transactions");
    revalidatePath("/products");
    revalidatePath("/pos");
    revalidatePath("/finance");
    revalidatePath("/");

    return { ok: true as const, data: result };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Gagal membatalkan transaksi.",
    };
  }
}

export async function getTransactionDetailAction(transactionId: number) {
  const auth = await requireAuthAction();
  if (!auth.ok) return auth;

  const tx = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, transactionId))
    .get();
  if (!tx) {
    return { ok: false as const, error: "Transaksi tidak ditemukan." };
  }
  if (auth.user.role !== "admin" && tx.userId !== auth.user.id) {
    return { ok: false as const, error: "Akses ditolak." };
  }
  const items = await db
    .select()
    .from(transactionItems)
    .where(eq(transactionItems.transactionId, transactionId))
    .all();

  return { ok: true as const, data: { ...tx, items } };
}
