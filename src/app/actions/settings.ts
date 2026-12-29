"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { settingsSchema } from "@/lib/validation";
import { requireAdminAction } from "@/lib/auth";

export async function updateSettingsAction(input: {
  storeName: string;
  address: string;
  phone: string;
  receiptFooter: string;
}) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Data pengaturan tidak valid.",
    };
  }

  try {
    const existing = await db.select().from(settings).limit(1).get();
    const now = new Date();

    let saved;
    if (existing) {
      saved = await db
        .update(settings)
        .set({
          storeName: parsed.data.storeName,
          address: parsed.data.address,
          phone: parsed.data.phone,
          receiptFooter: parsed.data.receiptFooter,
          updatedAt: now,
        })
        .where(eq(settings.id, existing.id))
        .returning()
        .get();
    } else {
      saved = await db
        .insert(settings)
        .values({
          storeName: parsed.data.storeName,
          address: parsed.data.address,
          phone: parsed.data.phone,
          receiptFooter: parsed.data.receiptFooter,
          updatedAt: now,
        })
        .returning()
        .get();
    }

    revalidatePath("/", "layout");
    revalidatePath("/settings");
    revalidatePath("/pos");
    revalidatePath("/transactions");
    return { ok: true as const, data: saved };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Gagal menyimpan pengaturan.",
    };
  }
}
