import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ensureDirectory,
  publicImageDiskPath,
  publicImagePath,
} from "@/lib/storage";

export type ExtractedImage = {
  url: string;
  path: string;
  ocrText?: string;
};

export async function extractPdfText(pdfPaths: string[]) {
  const pdfParse = (await import("pdf-parse")).default;
  const chunks: string[] = [];

  for (const pdfPath of pdfPaths) {
    const buffer = await readFile(pdfPath);
    const parsed = await pdfParse(buffer);
    chunks.push(`Source: ${path.basename(pdfPath)}\n${parsed.text}`);
  }

  return chunks.join("\n\n---\n\n").trim();
}

export async function extractEmbeddedImages(
  pdfPaths: string[],
  catalogId: string,
) {
  const images: ExtractedImage[] = [];

  for (const pdfPath of pdfPaths) {
    const buffer = await readFile(pdfPath);
    const discovered = [
      ...findJpegImages(buffer),
      ...findPngImages(buffer),
    ].slice(0, 12 - images.length);

    for (let index = 0; index < discovered.length; index += 1) {
      const image = discovered[index];
      const outExt = "png";
      const fileName = `${path.basename(pdfPath, path.extname(pdfPath))}-${index + 1}.${outExt}`;
      const diskPath = publicImageDiskPath(catalogId, fileName);
      await ensureDirectory(path.dirname(diskPath));

      let normalizedBuffer = image.buffer;
      try {
        const { default: sharp } = await import("sharp");
        normalizedBuffer = await sharp(image.buffer).png().toBuffer();
      } catch {
        try {
          const { default: Jimp } = await import("jimp");
          const jimg = await Jimp.read(image.buffer);
          normalizedBuffer = await jimg.getBufferAsync(Jimp.MIME_PNG);
        } catch {
          normalizedBuffer = image.buffer;
        }
      }

      await writeFile(diskPath, normalizedBuffer);
      const ocrText = await extractTextFromImage(normalizedBuffer);
      images.push({
        path: diskPath,
        url: publicImagePath(catalogId, fileName),
        ocrText,
      });
    }
  }

  return images;
}

function findJpegImages(buffer: Buffer) {
  const results: Array<{ extension: "jpg"; buffer: Buffer }> = [];
  let cursor = 0;

  while (cursor < buffer.length) {
    const start = buffer.indexOf(Buffer.from([0xff, 0xd8]), cursor);
    if (start === -1) break;

    const end = buffer.indexOf(Buffer.from([0xff, 0xd9]), start + 2);
    if (end === -1) break;

    const image = buffer.subarray(start, end + 2);
    if (image.length > 1024) {
      results.push({ extension: "jpg", buffer: image });
    }
    cursor = end + 2;
  }

  return results;
}

function findPngImages(buffer: Buffer) {
  const results: Array<{ extension: "png"; buffer: Buffer }> = [];
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const iend = Buffer.from("IEND");
  let cursor = 0;

  while (cursor < buffer.length) {
    const start = buffer.indexOf(signature, cursor);
    if (start === -1) break;

    const iendIndex = buffer.indexOf(iend, start + signature.length);
    if (iendIndex === -1) break;

    const end = iendIndex + 8;
    const image = buffer.subarray(start, end);
    if (image.length > 1024) {
      results.push({ extension: "png", buffer: image });
    }
    cursor = end;
  }

  return results;
}

async function extractTextFromImage(buffer: Buffer) {
  try {
    const { createWorker } = await import("tesseract.js");
    const workerPath = path.resolve(
      process.cwd(),
      "node_modules",
      "tesseract.js",
      "src",
      "worker-script",
      "node",
      "index.js",
    );
    const worker = await createWorker("eng", undefined, { workerPath });

    const timeoutPromise = new Promise<string>((_, reject) =>
      setTimeout(() => reject(new Error("OCR timeout")), 5000),
    );
    const ocrPromise = (async () => {
      try {
        const { data } = await worker.recognize(buffer);
        await worker.terminate();
        return String(data.text || "").trim();
      } catch (error) {
        try {
          await worker.terminate();
        } catch {
          // ignore cleanup errors
        }
        throw error;
      }
    })();

    return await Promise.race([ocrPromise, timeoutPromise]);
  } catch {
    return "";
  }
}
