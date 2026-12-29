import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { cashFlows } from "@/db/schema";
import { desc, and, gte, lte, type SQL } from "drizzle-orm";
import { getSessionUserFromRequest } from "@/lib/auth";
import { escapeCsvCell, formatLocalDateInput } from "@/lib/format";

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
      conditions.push(gte(cashFlows.date, start));
    }
    if (end && /^\d{4}-\d{2}-\d{2}$/.test(end)) {
      conditions.push(lte(cashFlows.date, end));
    }

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(cashFlows)
            .where(and(...conditions))
            .orderBy(desc(cashFlows.date), desc(cashFlows.id))
            .all()
        : await db
            .select()
            .from(cashFlows)
            .orderBy(desc(cashFlows.date), desc(cashFlows.id))
            .all();

    const header = ["Tanggal", "Tipe", "Kategori", "Nominal", "Keterangan"];
    const lines = [header.map(escapeCsvCell).join(",")];

    for (const row of rows) {
      lines.push(
        [
          row.date,
          row.type === "in" ? "Masuk" : "Keluar",
          row.category,
          row.amount,
          row.description,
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
        "Content-Disposition": `attachment; filename="laporan-arus-kas-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Export cash flows CSV error:", err);
    return NextResponse.json(
      { error: "Gagal mengekspor CSV arus kas." },
      { status: 500 }
    );
  }
}
