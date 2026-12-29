import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import os from "os";
import path from "path";
import { client, ensurePragmas } from "@/db";
import { getSessionUserFromRequest } from "@/lib/auth";
import { formatLocalDateInput } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const tempFile = path.join(
    os.tmpdir(),
    `pos-backup-${Date.now()}-${Math.random().toString(36).slice(2)}.db`
  );

  try {
    await ensurePragmas();
    const escapedPath = tempFile.replace(/\\/g, "/").replace(/'/g, "''");
    await client.execute(`VACUUM INTO '${escapedPath}'`);
    const buffer = fs.readFileSync(tempFile);
    const dateStamp = formatLocalDateInput(new Date());

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="pos-backup-${dateStamp}.db"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Backup error:", err);
    return NextResponse.json(
      { error: "Gagal membuat backup database pos.db." },
      { status: 500 }
    );
  } finally {
    try {
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }
    } catch {
      // ignore cleanup error
    }
  }
}
