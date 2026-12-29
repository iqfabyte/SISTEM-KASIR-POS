import fs from "fs";
import path from "path";

export const PRODUCT_UPLOADS_DIR = path.join(
  process.cwd(),
  "uploads",
  "products"
);

export const PRODUCT_UPLOAD_URL_PREFIX = "/api/uploads/products/";
export const MAX_PRODUCT_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9._-]+$/;

export function ensureProductUploadsDir(): void {
  if (!fs.existsSync(PRODUCT_UPLOADS_DIR)) {
    fs.mkdirSync(PRODUCT_UPLOADS_DIR, { recursive: true });
  }
}

export function isValidUploadFilename(filename: string): boolean {
  if (!filename || filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
    return false;
  }
  return SAFE_FILENAME_REGEX.test(filename);
}

export function detectImageExtension(buffer: Buffer): {
  ext: ".jpg" | ".png" | ".webp" | ".gif";
  contentType: string;
} | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: ".jpg", contentType: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: ".png", contentType: "image/png" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: ".webp", contentType: "image/webp" };
  }

  // GIF: GIF8
  if (buffer.subarray(0, 4).toString("ascii") === "GIF8") {
    return { ext: ".gif", contentType: "image/gif" };
  }

  return null;
}

export function getContentTypeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

export function deleteProductImageFile(imageUrl: string | null | undefined): void {
  if (!imageUrl || !imageUrl.startsWith(PRODUCT_UPLOAD_URL_PREFIX)) return;
  const filename = imageUrl.slice(PRODUCT_UPLOAD_URL_PREFIX.length);
  if (!isValidUploadFilename(filename)) return;

  const fullPath = path.join(PRODUCT_UPLOADS_DIR, filename);
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch {
    // Abaikan error saat hapus file lama
  }
}
