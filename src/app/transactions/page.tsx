import { db } from "@/db";
import { transactions, transactionItems } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { requireAuth } from "@/lib/auth";
import { getStoreSettings } from "@/lib/data";
import { TransactionsClient } from "@/components/transactions-client";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const currentUser = await requireAuth();
  const isAdmin = currentUser.role === "admin";

  const [txRows, store, itemCounts] = await Promise.all([
    isAdmin
      ? db
          .select()
          .from(transactions)
          .orderBy(desc(transactions.createdAt))
          .all()
      : db
          .select()
          .from(transactions)
          .where(eq(transactions.userId, currentUser.id))
          .orderBy(desc(transactions.createdAt))
          .all(),
    getStoreSettings(),
    db
      .select({
        transactionId: transactionItems.transactionId,
        qtySum: sql<number>`sum(${transactionItems.quantity})`,
      })
      .from(transactionItems)
      .groupBy(transactionItems.transactionId)
      .all(),
  ]);

  const countMap = new Map(itemCounts.map((c) => [c.transactionId, Number(c.qtySum) || 0]));

  return (
    <TransactionsClient
      isAdmin={isAdmin}
      initialTransactions={txRows.map((tx) => ({
        id: tx.id,
        invoiceNumber: tx.invoiceNumber,
        cashierName: tx.cashierName,
        subtotal: tx.subtotal,
        discount: tx.discount,
        total: tx.total,
        totalCost: tx.totalCost,
        paymentMethod: tx.paymentMethod,
        paidAmount: tx.paidAmount,
        changeAmount: tx.changeAmount,
        status: tx.status,
        note: tx.note,
        createdAt: tx.createdAt.toISOString(),
        itemCount: countMap.get(tx.id) ?? 0,
      }))}
      store={{
        storeName: store.storeName,
        address: store.address,
        phone: store.phone,
        receiptFooter: store.receiptFooter,
      }}
    />
  );
}
