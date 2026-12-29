import crypto from "crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { and, eq, gt, ne } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { SESSION_COOKIE_NAME } from "@/lib/auth-constants";

export { SESSION_COOKIE_NAME };
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari
const USE_SECURE_COOKIE = process.env.COOKIE_SECURE === "true";

export type UserRole = "admin" | "kasir";

export interface SessionUser {
  id: number;
  name: string;
  username: string;
  role: UserRole;
}

async function lookupSessionByToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token || token.length < 32) return null;

  const now = new Date();
  const row = await db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      userId: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
      isActive: users.isActive,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, now)))
    .get();

  if (!row) {
    return null;
  }

  if (!row.isActive) {
    await db.delete(sessions).where(eq(sessions.id, row.sessionId)).run();
    return null;
  }

  return {
    id: row.userId,
    name: row.name,
    username: row.username,
    role: row.role,
  };
}

export async function createSession(userId: number): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);

  await db
    .insert(sessions)
    .values({
      token,
      userId,
      expiresAt,
      createdAt: now,
    })
    .run();

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: USE_SECURE_COOKIE,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    await db.delete(sessions).where(eq(sessions.token, token)).run();
  }

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: USE_SECURE_COOKIE,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function deleteAllUserSessions(userId: number): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId)).run();
}

export async function deleteOtherUserSessions(userId: number): Promise<void> {
  const cookieStore = await cookies();
  const currentToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (currentToken) {
    await db
      .delete(sessions)
      .where(and(eq(sessions.userId, userId), ne(sessions.token, currentToken)))
      .run();
  } else {
    await deleteAllUserSessions(userId);
  }
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return await lookupSessionByToken(token);
});

export async function getSessionUserFromRequest(
  req: NextRequest
): Promise<SessionUser | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return await lookupSessionByToken(token);
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireAuth();
  if (user.role !== "admin") {
    redirect("/pos");
  }
  return user;
}

export async function requireAuthAction(): Promise<
  { ok: true; user: SessionUser } | { ok: false; error: string }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      error: "Sesi login telah berakhir. Silakan login kembali.",
    };
  }
  return { ok: true, user };
}

export async function requireAdminAction(): Promise<
  { ok: true; user: SessionUser } | { ok: false; error: string }
> {
  const res = await requireAuthAction();
  if (!res.ok) return res;
  if (res.user.role !== "admin") {
    return {
      ok: false,
      error: "Akses ditolak. Fitur ini hanya untuk Admin.",
    };
  }
  return res;
}
