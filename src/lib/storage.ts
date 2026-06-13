import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const uploadRoot = process.env.CATALOG_UPLOAD_DIR
  ? path.resolve(process.env.CATALOG_UPLOAD_DIR)
  : path.join(process.cwd(), ".data", "uploads");
export const outputRoot = process.env.CATALOG_OUTPUT_DIR
  ? path.resolve(process.env.CATALOG_OUTPUT_DIR)
  : path.join(process.cwd(), ".data", "generated");
export const publicUploadRoot = path.join(process.cwd(), "public", "uploads");

export async function ensureDirectory(directory: string) {
  await mkdir(directory, { recursive: true });
}

export async function saveUploadedPdf(catalogId: string, file: File) {
  const safeName = file.name.replace(/[^a-z0-9._-]/gi, "_").toLowerCase();
  const catalogDir = path.join(uploadRoot, catalogId);
  await ensureDirectory(catalogDir);

  const filePath = path.join(catalogDir, `${Date.now()}-${safeName}`);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  return filePath;
}

export function publicImagePath(catalogId: string, fileName: string) {
  return `/uploads/${catalogId}/${fileName}`;
}

export function publicImageDiskPath(catalogId: string, fileName: string) {
  return path.join(publicUploadRoot, catalogId, fileName);
}
