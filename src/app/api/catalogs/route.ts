import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runCatalogWorkflow } from "@/lib/langgraph/catalogWorkflow";
import { saveUploadedPdf } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET() {
  try {
    const catalogs = await prisma.catalog.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return NextResponse.json({ catalogs });
  } catch {
    return NextResponse.json(
      { error: "Database connection failed." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const files = formData
    .getAll("files")
    .filter((file): file is File => file instanceof File);
  const name = String(
    formData.get("name") || `Master Catalog ${new Date().toLocaleDateString()}`,
  );

  if (files.length === 0) {
    return NextResponse.json(
      { error: "Upload at least one PDF." },
      { status: 400 },
    );
  }

  const catalog = await prisma.catalog.create({
    data: {
      name,
      status: "PENDING",
    },
  });

  try {
    const pdfPaths = await Promise.all(
      files.map((file) => saveUploadedPdf(catalog.id, file)),
    );

    void runCatalogWorkflow(catalog.id, pdfPaths).catch((error) => {
      console.error(`Catalog workflow failed for ${catalog.id}:`, error);
    });

    return NextResponse.json({ catalog }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Catalog processing failed",
        catalogId: catalog.id,
      },
      { status: 500 },
    );
  }
}
