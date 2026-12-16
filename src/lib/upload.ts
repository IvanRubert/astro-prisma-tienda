import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ALLOWED_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
};

/**
 * Guarda un archivo de imagen subido en public/uploads y devuelve su ruta pública.
 */
export async function saveUploadedImage(file: File | null): Promise<string | null> {
  if (!file || file.size === 0) return null;
  const ext = ALLOWED_EXT[file.type];
  if (!ext) {
    throw new Error("Formato de imagen no válido (usa JPG, PNG, WEBP o SVG).");
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error("La imagen supera el tamaño máximo de 4 MB.");
  }

  const uploadsDir = path.resolve("public/uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(uploadsDir, filename), buffer);
  return `/uploads/${filename}`;
}
