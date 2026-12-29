"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { eq } from "drizzle-orm";
import { categorySchema, productSchema } from "@/lib/validation";
import { requireAdminAction } from "@/lib/auth";
import { deleteProductImageFile } from "@/lib/uploads";

function getErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = String((err as { code: unknown }).code);
    if (code === "SQLITE_CONSTRAINT_UNIQUE") {
      return "Data duplikat sudah ada (nama kategori atau SKU/Barcode harus unik).";
    }
  }
  if (err instanceof Error) return err.message;
  return "Terjadi kesalahan pada server.";
}

export async function createCategoryAction(input: { name: string }) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Input tidak valid" };
  }

  try {
    const created = db
      .insert(categories)
      .values({ name: parsed.data.name })
      .returning()
      .get();
    revalidatePath("/products");
    revalidatePath("/pos");
    return { ok: true as const, data: created };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}

export async function updateCategoryAction(id: number, input: { name: string }) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Input tidak valid" };
  }

  try {
    const updated = db
      .update(categories)
      .set({ name: parsed.data.name })
      .where(eq(categories.id, id))
      .returning()
      .get();
    if (!updated) {
      return { ok: false as const, error: "Kategori tidak ditemukan." };
    }
    revalidatePath("/products");
    revalidatePath("/pos");
    return { ok: true as const, data: updated };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}

export async function deleteCategoryAction(id: number) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  try {
    db.delete(categories).where(eq(categories.id, id)).run();
    revalidatePath("/products");
    revalidatePath("/pos");
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}

export async function createProductAction(input: {
  name: string;
  sku: string;
  categoryId: number | null;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  imageUrl?: string;
}) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Input tidak valid" };
  }

  try {
    const now = new Date();
    const created = db
      .insert(products)
      .values({
        name: parsed.data.name,
        sku: parsed.data.sku,
        categoryId: parsed.data.categoryId ?? null,
        costPrice: parsed.data.costPrice,
        sellingPrice: parsed.data.sellingPrice,
        stock: parsed.data.stock,
        imageUrl: parsed.data.imageUrl ?? "",
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();
    revalidatePath("/products");
    revalidatePath("/pos");
    revalidatePath("/");
    return { ok: true as const, data: created };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}

export async function updateProductAction(
  id: number,
  input: {
    name: string;
    sku: string;
    categoryId: number | null;
    costPrice: number;
    sellingPrice: number;
    stock: number;
    imageUrl?: string;
  }
) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Input tidak valid" };
  }

  try {
    const existing = db
      .select({ imageUrl: products.imageUrl })
      .from(products)
      .where(eq(products.id, id))
      .get();

    if (!existing) {
      return { ok: false as const, error: "Produk tidak ditemukan." };
    }

    const nextImageUrl = parsed.data.imageUrl ?? "";
    const updated = db
      .update(products)
      .set({
        name: parsed.data.name,
        sku: parsed.data.sku,
        categoryId: parsed.data.categoryId ?? null,
        costPrice: parsed.data.costPrice,
        sellingPrice: parsed.data.sellingPrice,
        stock: parsed.data.stock,
        imageUrl: nextImageUrl,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning()
      .get();

    if (existing.imageUrl && existing.imageUrl !== nextImageUrl) {
      deleteProductImageFile(existing.imageUrl);
    }

    revalidatePath("/products");
    revalidatePath("/pos");
    revalidatePath("/");
    return { ok: true as const, data: updated };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}

export async function deleteProductAction(id: number) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  try {
    const existing = db
      .select({ imageUrl: products.imageUrl })
      .from(products)
      .where(eq(products.id, id))
      .get();

    db.delete(products).where(eq(products.id, id)).run();
    if (existing?.imageUrl) {
      deleteProductImageFile(existing.imageUrl);
    }
    revalidatePath("/products");
    revalidatePath("/pos");
    revalidatePath("/");
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}
