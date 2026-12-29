"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  deleteAllUserSessions,
  deleteOtherUserSessions,
  requireAdminAction,
} from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
} from "@/lib/validation";

function getErrorMessage(err: unknown): string {
  if (err && typeof err === "object") {
    const code = "code" in err ? String((err as { code: unknown }).code) : "";
    const msg = err instanceof Error ? err.message : "";
    if (
      code === "SQLITE_CONSTRAINT_UNIQUE" ||
      code === "SQLITE_CONSTRAINT" ||
      msg.includes("UNIQUE constraint failed")
    ) {
      return "Username sudah digunakan. Silakan pilih username lain.";
    }
  }
  if (err instanceof Error) return err.message;
  return "Terjadi kesalahan pada server.";
}

async function countOtherActiveAdmins(excludeUserId: number): Promise<number> {
  const row = await db
    .select({ value: count() })
    .from(users)
    .where(
      and(
        eq(users.role, "admin"),
        eq(users.isActive, true),
        ne(users.id, excludeUserId)
      )
    )
    .get();
  return row?.value ?? 0;
}

export async function createUserAction(input: {
  name: string;
  username: string;
  password: string;
  role: "admin" | "kasir";
  isActive: boolean;
}) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Data akun tidak valid.",
    };
  }

  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, parsed.data.username))
      .get();
    if (existing) {
      return {
        ok: false as const,
        error: "Username sudah digunakan. Silakan pilih username lain.",
      };
    }

    const now = new Date();
    const created = await db
      .insert(users)
      .values({
        name: parsed.data.name,
        username: parsed.data.username,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
        isActive: parsed.data.isActive,
        createdAt: now,
        updatedAt: now,
      })
      .returning({
        id: users.id,
        name: users.name,
        username: users.username,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .get();

    revalidatePath("/users");
    return { ok: true as const, data: created };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}

export async function updateUserAction(
  id: number,
  input: {
    name: string;
    username: string;
    role: "admin" | "kasir";
    isActive: boolean;
  }
) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Data akun tidak valid.",
    };
  }

  const target = await db.select().from(users).where(eq(users.id, id)).get();
  if (!target) {
    return { ok: false as const, error: "Akun tidak ditemukan." };
  }

  // Proteksi agar admin tidak mengunci dirinya sendiri
  if (target.id === auth.user.id && !parsed.data.isActive) {
    return {
      ok: false as const,
      error: "Anda tidak dapat menonaktifkan akun yang sedang digunakan.",
    };
  }

  if (target.id === auth.user.id && parsed.data.role !== "admin") {
    return {
      ok: false as const,
      error: "Anda tidak dapat menurunkan peran akun Admin yang sedang digunakan.",
    };
  }

  // Proteksi agar selalu ada minimal 1 admin aktif
  if (
    target.role === "admin" &&
    target.isActive &&
    (parsed.data.role !== "admin" || !parsed.data.isActive) &&
    (await countOtherActiveAdmins(target.id)) === 0
  ) {
    return {
      ok: false as const,
      error: "Harus ada minimal 1 akun Admin aktif di sistem.",
    };
  }

  try {
    const duplicate = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.username, parsed.data.username), ne(users.id, id)))
      .get();
    if (duplicate) {
      return {
        ok: false as const,
        error: "Username sudah digunakan akun lain.",
      };
    }

    const updated = await db
      .update(users)
      .set({
        name: parsed.data.name,
        username: parsed.data.username,
        role: parsed.data.role,
        isActive: parsed.data.isActive,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        name: users.name,
        username: users.username,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .get();

    if (!parsed.data.isActive) {
      await deleteAllUserSessions(id);
    }

    revalidatePath("/users");
    revalidatePath("/", "layout");
    return { ok: true as const, data: updated };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}

export async function resetUserPasswordAction(
  id: number,
  input: { password: string }
) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Password baru tidak valid.",
    };
  }

  const target = await db.select().from(users).where(eq(users.id, id)).get();
  if (!target) {
    return { ok: false as const, error: "Akun tidak ditemukan." };
  }

  try {
    await db
      .update(users)
      .set({
        passwordHash: hashPassword(parsed.data.password),
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .run();

    if (id === auth.user.id) {
      await deleteOtherUserSessions(id);
    } else {
      await deleteAllUserSessions(id);
    }

    revalidatePath("/users");
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}

export async function toggleUserActiveAction(id: number, nextActive: boolean) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const target = await db.select().from(users).where(eq(users.id, id)).get();
  if (!target) {
    return { ok: false as const, error: "Akun tidak ditemukan." };
  }

  if (target.id === auth.user.id && !nextActive) {
    return {
      ok: false as const,
      error: "Anda tidak dapat menonaktifkan akun yang sedang digunakan.",
    };
  }

  if (
    target.role === "admin" &&
    target.isActive &&
    !nextActive &&
    (await countOtherActiveAdmins(target.id)) === 0
  ) {
    return {
      ok: false as const,
      error: "Harus ada minimal 1 akun Admin aktif di sistem.",
    };
  }

  try {
    await db
      .update(users)
      .set({
        isActive: nextActive,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .run();

    if (!nextActive) {
      await deleteAllUserSessions(id);
    }

    revalidatePath("/users");
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}

export async function deleteUserAction(id: number) {
  const auth = await requireAdminAction();
  if (!auth.ok) return auth;

  const target = await db.select().from(users).where(eq(users.id, id)).get();
  if (!target) {
    return { ok: false as const, error: "Akun tidak ditemukan." };
  }

  if (target.id === auth.user.id) {
    return {
      ok: false as const,
      error: "Anda tidak dapat menghapus akun yang sedang digunakan.",
    };
  }

  if (
    target.role === "admin" &&
    target.isActive &&
    (await countOtherActiveAdmins(target.id)) === 0
  ) {
    return {
      ok: false as const,
      error: "Harus ada minimal 1 akun Admin aktif di sistem.",
    };
  }

  try {
    await db.delete(users).where(eq(users.id, id)).run();
    revalidatePath("/users");
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: getErrorMessage(err) };
  }
}
