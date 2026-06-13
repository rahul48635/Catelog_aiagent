import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { prisma } from "@/lib/prisma";
import {
  extractEmbeddedImages,
  extractPdfText,
  type ExtractedImage,
} from "@/lib/pdf/extract";
import {
  extractProductsFromCatalogContent,
  generateCatalogSummary,
  type ExtractedProduct,
} from "@/lib/ai/productExtraction";
import {
  generateMasterCatalogPdf,
  imageUrlToPath,
  type PdfProduct,
} from "@/lib/pdf/generate";

const CatalogWorkflowState = Annotation.Root({
  catalogId: Annotation<string>(),
  pdfPaths: Annotation<string[]>(),
  text: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  images: Annotation<ExtractedImage[]>({
    reducer: (_, update) => update,
    default: () => [],
  }),
  products: Annotation<ExtractedProduct[]>({
    reducer: (_, update) => update,
    default: () => [],
  }),
  summary: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  outputPdfPath: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
});

async function assertNotCancelled(catalogId: string) {
  const catalog = await prisma.catalog.findUnique({ where: { id: catalogId } });
  if (catalog?.status === "CANCELLED") {
    throw new Error("Catalog processing has been cancelled.");
  }
}

export async function runCatalogWorkflow(
  catalogId: string,
  pdfPaths: string[],
) {
  await prisma.catalog.update({
    where: { id: catalogId },
    data: { status: "PROCESSING", error: null },
  });

  try {
    const graph = new StateGraph(CatalogWorkflowState)
      .addNode("extractPdfText", async (state) => {
        await assertNotCancelled(state.catalogId);
        return { text: await extractPdfText(state.pdfPaths) };
      })
      .addNode("extractImages", async (state) => {
        await assertNotCancelled(state.catalogId);
        return {
          images: await extractEmbeddedImages(state.pdfPaths, state.catalogId),
        };
      })
      .addNode("llmProductExtraction", async (state) => {
        await assertNotCancelled(state.catalogId);
        return {
          products: await extractProductsFromCatalogContent(
            state.text,
            state.images,
          ),
        };
      })
      .addNode("saveProducts", async (state) => {
        await assertNotCancelled(state.catalogId);
        await prisma.product.deleteMany({
          where: { catalogId: state.catalogId },
        });
        await prisma.product.createMany({
          data: state.products.map((product) => ({
            catalogId: state.catalogId,
            name: product.name,
            category: product.category || "General",
            description: product.description,
            imageUrl: product.image || null,
          })),
        });
        return {};
      })
      .addNode("generateCatalogSummary", async (state) => {
        await assertNotCancelled(state.catalogId);
        return { summary: await generateCatalogSummary(state.products) };
      })
      .addNode("generatePdf", async (state) => {
        await assertNotCancelled(state.catalogId);
        const catalog = await prisma.catalog.findUniqueOrThrow({
          where: { id: state.catalogId },
        });
        const pdfProducts: PdfProduct[] = await Promise.all(
          state.products.map(async (product) => ({
            ...product,
            imagePath: await imageUrlToPath(product.image),
          })),
        );
        return {
          outputPdfPath: await generateMasterCatalogPdf({
            catalogId: state.catalogId,
            catalogName: catalog.name,
            summary: state.summary,
            products: pdfProducts,
          }),
        };
      })
      .addEdge(START, "extractPdfText")
      .addEdge("extractPdfText", "extractImages")
      .addEdge("extractImages", "llmProductExtraction")
      .addEdge("llmProductExtraction", "saveProducts")
      .addEdge("saveProducts", "generateCatalogSummary")
      .addEdge("generateCatalogSummary", "generatePdf")
      .addEdge("generatePdf", END)
      .compile();

    const result = await graph.invoke({ catalogId, pdfPaths });

    await prisma.catalog.update({
      where: { id: catalogId },
      data: {
        status: "COMPLETED",
        summary: result.summary,
        outputPdfPath: result.outputPdfPath,
      },
    });

    return result;
  } catch (error) {
    const current = await prisma.catalog.findUnique({
      where: { id: catalogId },
    });
    if (current?.status === "CANCELLED") {
      return current as any;
    }

    await prisma.catalog.update({
      where: { id: catalogId },
      data: {
        status: "FAILED",
        error:
          error instanceof Error ? error.message : "Catalog processing failed",
      },
    });
    throw error;
  }
}
