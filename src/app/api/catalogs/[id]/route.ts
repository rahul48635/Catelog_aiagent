import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const catalog = await prisma.catalog.findUnique({
      where: { id },
      include: {
        products: {
          orderBy: [{ category: "asc" }, { name: "asc" }],
        },
      },
    });

    if (!catalog) {
      return NextResponse.json({ error: "Catalog not found" }, { status: 404 });
    }

    return NextResponse.json({ catalog });
  } catch {
    return NextResponse.json(
      { error: "Database connection failed." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const catalog = await prisma.catalog.findUnique({ where: { id } });
    if (!catalog) {
      return NextResponse.json({ error: "Catalog not found" }, { status: 404 });
    }

    if (catalog.status === "COMPLETED" || catalog.status === "FAILED") {
      return NextResponse.json(
        { error: "Only pending or processing catalogs can be cancelled." },
        { status: 400 },
      );
    }

    const updated = await prisma.catalog.update({
      where: { id },
      data: {
        status: "CANCELLED",
        error: "Processing cancelled by user.",
      },
    });

    return NextResponse.json({ catalog: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to cancel catalog." },
      { status: 500 },
    );
  }
}
