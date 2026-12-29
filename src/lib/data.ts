import { db } from "@/db";
import {
  settings,
  categories,
  products,
  transactions,
  transactionItems,
  cashFlows,
} from "@/db/schema";
import { desc, asc, eq, lte, and, gte } from "drizzle-orm";
import {
  formatLocalDateInput,
  getEndOfDay,
  getStartOfDay,
} from "@/lib/format";

export async function getStoreSettings() {
  const row = await db.select().from(settings).limit(1).get();
  if (row) return row;
  return {
    id: 0,
    storeName: "Toko Berkah Mandiri",
    address: "",
    phone: "",
    receiptFooter: "Terima kasih atas kunjungan Anda!",
    updatedAt: new Date(),
  };
}

export async function getAllCategories() {
  return await db.select().from(categories).orderBy(asc(categories.name)).all();
}

export async function getAllProducts() {
  const rows = await db
    .select({
      id: products.id,
      categoryId: products.categoryId,
      categoryName: categories.name,
      sku: products.sku,
      name: products.name,
      costPrice: products.costPrice,
      sellingPrice: products.sellingPrice,
      stock: products.stock,
      imageUrl: products.imageUrl,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(asc(products.name))
    .all();

  return rows;
}

export async function getDashboardData() {
  const now = new Date();
  const todayStr = formatLocalDateInput(now);
  const startToday = getStartOfDay(now);
  const endToday = getEndOfDay(now);

  // Transaksi hari ini yang completed
  const todayTx = await db
    .select()
    .from(transactions)
    .where(
      and(
        eq(transactions.status, "completed"),
        gte(transactions.createdAt, startToday),
        lte(transactions.createdAt, endToday)
      )
    )
    .all();

  const todayRevenue = todayTx.reduce((sum, tx) => sum + tx.total, 0);
  const todayCost = todayTx.reduce((sum, tx) => sum + tx.totalCost, 0);
  const todayGrossProfit = todayRevenue - todayCost;
  const todayTxCount = todayTx.length;

  // Pengeluaran operasional hari ini
  const todayOutflows = await db
    .select()
    .from(cashFlows)
    .where(and(eq(cashFlows.date, todayStr), eq(cashFlows.type, "out")))
    .all();
  const todayExpense = todayOutflows.reduce((sum, cf) => sum + cf.amount, 0);

  // Produk stok menipis (<= 5)
  const lowStockProducts = await db
    .select({
      id: products.id,
      sku: products.sku,
      name: products.name,
      stock: products.stock,
      categoryName: categories.name,
      sellingPrice: products.sellingPrice,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(lte(products.stock, 5))
    .orderBy(asc(products.stock), asc(products.name))
    .all();

  // Omzet 7 hari terakhir
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  const start7Days = getStartOfDay(sevenDaysAgo);

  const last7Tx = await db
    .select()
    .from(transactions)
    .where(
      and(
        eq(transactions.status, "completed"),
        gte(transactions.createdAt, start7Days),
        lte(transactions.createdAt, endToday)
      )
    )
    .all();

  const revenueMap = new Map<string, { revenue: number; count: number; profit: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = formatLocalDateInput(d);
    revenueMap.set(key, { revenue: 0, count: 0, profit: 0 });
  }

  for (const tx of last7Tx) {
    const key = formatLocalDateInput(tx.createdAt);
    const bucket = revenueMap.get(key);
    if (bucket) {
      bucket.revenue += tx.total;
      bucket.count += 1;
      bucket.profit += tx.total - tx.totalCost;
    }
  }

  const chartData = Array.from(revenueMap.entries()).map(([date, val]) => {
    const [, m, d] = date.split("-");
    const dayObj = new Date(Number(date.slice(0, 4)), Number(m) - 1, Number(d));
    const label = new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
    }).format(dayObj);
    return {
      date,
      label,
      revenue: val.revenue,
      profit: val.profit,
      count: val.count,
    };
  });

  // Transaksi terbaru (5)
  const recentTransactions = await db
    .select()
    .from(transactions)
    .orderBy(desc(transactions.createdAt))
    .limit(5)
    .all();

  return {
    todayRevenue,
    todayGrossProfit,
    todayTxCount,
    todayExpense,
    lowStockProducts,
    chartData,
    recentTransactions,
  };
}

export async function getTransactionWithItems(id: number) {
  const tx = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id))
    .get();
  if (!tx) return null;
  const items = await db
    .select()
    .from(transactionItems)
    .where(eq(transactionItems.transactionId, id))
    .all();
  return { ...tx, items };
}
