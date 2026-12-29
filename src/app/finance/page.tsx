import { db } from "@/db";
import { cashFlows, transactions } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { formatLocalDateInput } from "@/lib/format";
import { FinanceClient } from "@/components/finance-client";

export const dynamic = "force-dynamic";

export default async function FinancePage() {
  await requireAdmin();
  const [cfRows, txRows] = await Promise.all([
    db
      .select()
      .from(cashFlows)
      .orderBy(desc(cashFlows.date), desc(cashFlows.id))
      .all(),
    db
      .select({
        id: transactions.id,
        total: transactions.total,
        totalCost: transactions.totalCost,
        createdAt: transactions.createdAt,
      })
      .from(transactions)
      .where(eq(transactions.status, "completed"))
      .all(),
  ]);

  return (
    <FinanceClient
      initialCashFlows={cfRows.map((c) => ({
        id: c.id,
        type: c.type,
        category: c.category,
        amount: c.amount,
        description: c.description,
        date: c.date,
      }))}
      completedTransactions={txRows.map((tx) => ({
        id: tx.id,
        total: tx.total,
        totalCost: tx.totalCost,
        date: formatLocalDateInput(tx.createdAt),
      }))}
    />
  );
}
