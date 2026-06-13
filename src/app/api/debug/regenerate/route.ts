import { NextResponse } from "next/server";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { runCatalogWorkflow } from "@/lib/langgraph/catalogWorkflow";
import { uploadRoot } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing catalog id" }, { status: 400 });
  }

  const dir = path.join(uploadRoot, id);

  try {
    const files = await readdir(dir);
    const pdfPaths = files.map((f) => path.join(dir, f));
    const result = await runCatalogWorkflow(id, pdfPaths);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
