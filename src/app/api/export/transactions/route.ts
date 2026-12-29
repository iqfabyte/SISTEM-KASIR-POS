import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, transactionItems } from "@/db/schema";
import { desc, and, gte, lte, eq, type SQL } from "drizzle-orm";
import { getSessionUserFromRequest } from "@/lib/auth";
import {
  escapeCsvCell,
  formatLocalDateInput,
  getEndOfDay,
  getStartOfDay,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const start = req.nextUrl.searchParams.get("start");
    const end = req.nextUrl.searchParams.get("end");

    const conditions: SQL[] = [];
    if (start && /^\d{4}-\d{2}-\d{2}$/.test(start)) {
      conditions.push(gte(transactions.createdAt, getStartOfDay(start)));
    }
    if (end && /^\d{4}-\d{2}-\d{2}$/.test(end)) {
      conditions.push(lte(transactions.createdAt, getEndOfDay(end)));
    }

    const txRows =
      conditions.length > 0
        ? await db
            .select()
            .from(transactions)
            .where(and(...conditions))
            .orderBy(desc(transactions.createdAt))
            .all()
        : await db
            .select()
            .from(transactions)
            .orderBy(desc(transactions.createdAt))
            .all();

    const header = [
      "No Invoice",
      "Kasir",
      "Tanggal",
      "Waktu",
      "Status",
      "Metode Bayar",
      "Subtotal",
      "Diskon",
      "Total",
      "Total HPP",
      "Laba Kotor",
      "Nominal Bayar",
      "Kembalian",
      "Catatan",
      "Item",
    ];

    const lines = [header.map(escapeCsvCell).join(",")];

    for (const tx of txRows) {
      const items = await db
        .select()
        .from(transactionItems)
        .where(eq(transactionItems.transactionId, tx.id))
        .all();

      const itemSummary = items
        .map((i) => `${i.productName} (${i.quantity}x)`)
        .join("; ");

      const dt = new Date(tx.createdAt);
      const datePart = formatLocalDateInput(dt);
      const timePart = dt.toTimeString().slice(0, 8);
      const grossProfit = tx.status === "completed" ? tx.total - tx.totalCost : 0;

      lines.push(
        [
          tx.invoiceNumber,
          tx.cashierName || "-",
          datePart,
          timePart,
          tx.status,
          tx.paymentMethod,
          tx.subtotal,
          tx.discount,
          tx.total,
          tx.totalCost,
          grossProfit,
          tx.paidAmount,
          tx.changeAmount,
          tx.note,
          itemSummary,
        ]
          .map(escapeCsvCell)
          .join(",")
      );
    }

    const csv = "\uFEFF" + lines.join("\r\n");
    const stamp = formatLocalDateInput(new Date());

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="laporan-transaksi-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Export transactions CSV error:", err);
    return NextResponse.json(
      { error: "Gagal mengekspor CSV transaksi." },
      { status: 500 }
    );
  }
}
