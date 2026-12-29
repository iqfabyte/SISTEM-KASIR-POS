"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { cashFlows } from "@/db/schema";
import { eq } from "drizzle-orm";
import { cashFlowSchema } from "@/lib/validation";
import { requireAdminAction } from "@/lib/auth";

export async function createCashFlowAction(input: {
  type: "in" | "out";
  category: string;
  amount: number;
  description: string;
  date: string;
}) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = cashFlowSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Data arus kas tidak valid.",
    };
  }

  try {
    const created = await db
      .insert(cashFlows)
      .values({
        type: parsed.data.type,
        category: parsed.data.category,
        amount: parsed.data.amount,
        description: parsed.data.description,
        date: parsed.data.date,
        createdAt: new Date(),
      })
      .returning()
      .get();
    revalidatePath("/finance");
    revalidatePath("/");
    return { ok: true as const, data: created };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Gagal menyimpan arus kas.",
    };
  }
}

export async function updateCashFlowAction(
  id: number,
  input: {
    type: "in" | "out";
    category: string;
    amount: number;
    description: string;
    date: string;
  }
) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = cashFlowSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Data arus kas tidak valid.",
    };
  }

  try {
    const updated = await db
      .update(cashFlows)
      .set({
        type: parsed.data.type,
        category: parsed.data.category,
        amount: parsed.data.amount,
        description: parsed.data.description,
        date: parsed.data.date,
      })
      .where(eq(cashFlows.id, id))
      .returning()
      .get();
    if (!updated) {
      return { ok: false as const, error: "Catatan arus kas tidak ditemukan." };
    }
    revalidatePath("/finance");
    revalidatePath("/");
    return { ok: true as const, data: updated };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Gagal memperbarui arus kas.",
    };
  }
}

export async function deleteCashFlowAction(id: number) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  try {
    await db.delete(cashFlows).where(eq(cashFlows.id, id)).run();
    revalidatePath("/finance");
    revalidatePath("/");
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Gagal menghapus arus kas.",
    };
  }
}
