import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { UsersClient } from "@/components/users-client";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const currentUser = await requireAdmin();

  const [userRows, txCounts] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .orderBy(asc(users.role), asc(users.name))
      .all(),
    db
      .select({
        userId: transactions.userId,
        txCount: sql<number>`count(*)`,
      })
      .from(transactions)
      .groupBy(transactions.userId)
      .all(),
  ]);

  const txCountMap = new Map<number, number>();
  for (const row of txCounts) {
    if (row.userId !== null) {
      txCountMap.set(row.userId, Number(row.txCount) || 0);
    }
  }

  return (
    <UsersClient
      currentUserId={currentUser.id}
      initialUsers={userRows.map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username,
        role: u.role,
        isActive: u.isActive,
        txCount: txCountMap.get(u.id) ?? 0,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
      }))}
    />
  );
}
