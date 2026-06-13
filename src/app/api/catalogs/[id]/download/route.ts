import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalog = await prisma.catalog.findUnique({ where: { id } });

  if (!catalog?.outputPdfPath) {
    return NextResponse.json({ error: "Generated PDF is not available yet." }, { status: 404 });
  }

  const file = await readFile(catalog.outputPdfPath);
  const fileName = `${catalog.name.replace(/[^a-z0-9-]+/gi, "_").toLowerCase()}-catalog.pdf`;

  return new NextResponse(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Length": String(file.length),
      "X-CatalogFusion-File": path.basename(catalog.outputPdfPath)
    }
  });
}
