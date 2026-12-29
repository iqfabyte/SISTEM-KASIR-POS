"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, deleteSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { loginSchema } from "@/lib/validation";

export async function loginAction(input: {
  username: string;
  password: string;
}) {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Input login tidak valid.",
    };
  }

  const user = await db
    .select()
    .from(users)
    .where(eq(users.username, parsed.data.username))
    .get();

  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return {
      ok: false as const,
      error: "Username atau password salah.",
    };
  }

  if (!user.isActive) {
    return {
      ok: false as const,
      error:
        "Akun Anda sedang dinonaktifkan. Hubungi Admin untuk mengaktifkan kembali.",
    };
  }

  await createSession(user.id);

  return {
    ok: true as const,
    role: user.role,
    redirectTo: user.role === "admin" ? "/" : "/pos",
  };
}

export async function logoutAction() {
  await deleteSession();
  redirect("/login");
}
