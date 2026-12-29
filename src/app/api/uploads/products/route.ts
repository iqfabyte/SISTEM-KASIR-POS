import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth";
import {
  MAX_PRODUCT_IMAGE_BYTES,
  PRODUCT_UPLOADS_DIR,
  PRODUCT_UPLOAD_URL_PREFIX,
  detectImageExtension,
  ensureProductUploadsDir,
} from "@/lib/uploads";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi login telah berakhir." },
      { status: 401 }
    );
  }
  if (user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Hanya Admin yang dapat mengunggah foto produk." },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { ok: false, error: "File gambar kosong." },
        { status: 400 }
      );
    }

    if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Ukuran foto maksimal 3 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageExtension(buffer);
    if (!detected) {
      return NextResponse.json(
        {
          ok: false,
          error: "Format gambar tidak didukung. Gunakan JPG, PNG, WebP, atau GIF.",
        },
        { status: 400 }
      );
    }

    ensureProductUploadsDir();
    const filename = `product-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${detected.ext}`;
    const fullPath = path.join(PRODUCT_UPLOADS_DIR, filename);
    fs.writeFileSync(fullPath, buffer);

    return NextResponse.json({
      ok: true,
      imageUrl: `${PRODUCT_UPLOAD_URL_PREFIX}${filename}`,
    });
  } catch (err) {
    console.error("Upload product image error:", err);
    return NextResponse.json(
      { ok: false, error: "Gagal mengunggah foto produk." },
      { status: 500 }
    );
  }
}
