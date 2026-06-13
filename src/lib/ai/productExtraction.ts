import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import type { ExtractedImage } from "@/lib/pdf/extract";

const GEMINI_OPENAI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/";

const productSchema = z.object({
  products: z.array(
    z.object({
      name: z.string().min(1),
      category: z.string().min(1),
      description: z.string().min(1),
      image: z.string().optional().default(""),
    }),
  ),
});

export type ExtractedProduct = z.infer<
  typeof productSchema
>["products"][number];

export async function extractProductsFromCatalogContent(
  text: string,
  images: ExtractedImage[],
) {
  const model = createCatalogModel(0);

  if (!model) {
    return fallbackExtractProducts(text, images);
  }

  const structured = model.withStructuredOutput(productSchema, {
    name: "catalog_product_extraction",
    method: "functionCalling",
  });

  const imageList = images
    .map(
      (image, index) =>
        `${index + 1}. ${image.url}${image.ocrText ? ` | image text: ${image.ocrText}` : ""}`,
    )
    .join("\n");
  const textChunks = chunkCatalogText(text, 45000);
  const extractedProducts: ExtractedProduct[] = [];

  for (let index = 0; index < textChunks.length; index += 1) {
    const chunk = textChunks[index];
    const response = await structured.invoke([
      [
        "system",
        "Extract supplier catalog products as clean JSON. Do not invent products. Use concise category names. If an exact product image is unknown, leave image blank. If the same product appears in multiple chunks, return it consistently only once. If a mechanical part appears uniquely once in the catalog text, it is still a valid product and should be included in the extracted catalog as long as it looks like a real item.",
      ],
      [
        "human",
        `Catalog text (chunk ${index + 1} of ${textChunks.length}):\n${chunk}\n\nAvailable extracted image URLs:\n${imageList || "None"}`,
      ],
    ]);

    extractedProducts.push(
      ...response.products.map((product) => ({
        name: product.name.trim(),
        category: product.category.trim() || "General",
        description: product.description.trim(),
        image:
          product.image ||
          images[index % Math.max(images.length, 1)]?.url ||
          "",
      })),
    );
  }

  return dedupeProducts(extractedProducts);
}

function chunkCatalogText(text: string, maxLength: number) {
  const paragraphs = text.split(/\n\n+/g);
  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;
    if (candidate.length > maxLength) {
      if (current) {
        chunks.push(current);
        current = paragraph;
      } else {
        chunks.push(paragraph.slice(0, maxLength));
        current = "";
      }
    } else {
      current = candidate;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

function dedupeProducts(products: ExtractedProduct[]) {
  const seen = new Map<string, ExtractedProduct>();

  for (const product of products) {
    const key = `${product.name.toLowerCase()}|${product.category.toLowerCase()}|${product.description.slice(0, 120)}`;
    if (!seen.has(key)) {
      seen.set(key, product);
    }
  }

  return [...seen.values()];
}

export async function generateCatalogSummary(products: ExtractedProduct[]) {
  const categories = [...new Set(products.map((product) => product.category))];
  const model = createCatalogModel(0.2);

  if (!model) {
    return `This consolidated catalog brings together ${products.length} products across ${categories.length || 1} categories: ${categories.join(", ") || "General"}. It is organized for quick supplier comparison and purchasing review.`;
  }

  const response = await model.invoke([
    [
      "system",
      "Write a concise professional company catalog introduction in 80 words or fewer.",
    ],
    [
      "human",
      `Products: ${products
        .map(
          (product) =>
            `${product.name} (${product.category}): ${product.description}`,
        )
        .join("\n")
        .slice(0, 20000)}`,
    ],
  ]);

  return String(response.content);
}

function createCatalogModel(temperature: number) {
  const config = getModelConfig();

  if (!config) {
    return null;
  }

  return new ChatOpenAI({
    apiKey: config.apiKey,
    configuration: config.baseURL
      ? {
          baseURL: config.baseURL,
        }
      : undefined,
    model: config.model,
    temperature,
  });
}

function getModelConfig() {
  if (process.env.GEMINI_API_KEY) {
    return {
      apiKey: process.env.GEMINI_API_KEY,
      baseURL: process.env.GEMINI_BASE_URL ?? GEMINI_OPENAI_BASE_URL,
      model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash",
    };
  }

  if (process.env.OPENAI_API_KEY) {
    return {
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL,
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    };
  }

  return null;
}

function fallbackExtractProducts(text: string, images: ExtractedImage[]) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => line.length > 3);

  const imageTextLines = images.flatMap((image) =>
    image.ocrText
      ? image.ocrText
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [],
  );

  const uniqueLines = getUniqueLines(lines).filter(isLikelyMechanicalPart);
  const imageCandidates = imageTextLines
    .filter((line) => /[A-Za-z]/.test(line))
    .filter((line) => !/^(source|page|\d+)$/.test(line.toLowerCase()))
    .slice(0, 16);

  const candidates = lines
    .filter((line) => /[A-Za-z]/.test(line))
    .filter((line) => !/^(source|page|\d+)$/.test(line.toLowerCase()))
    .slice(0, 16);

  const productLines = [...uniqueLines, ...imageCandidates, ...candidates]
    .filter((line, index, array) => array.indexOf(line) === index)
    .slice(0, 50);

  const productItems =
    productLines.length > 0 ? productLines : ["General Catalog Item"];

  return productItems.map((line, index) => {
    const parts = line.split(/(?:-|:|\|)/).map((part) => part.trim());
    const name = parts[0].slice(0, 90);
    const description =
      parts.slice(1).join(" - ") ||
      `Product information extracted from supplier catalog content: ${line.slice(0, 160)}`;

    return {
      name,
      category: inferCategory(line),
      description,
      image: images[index % Math.max(images.length, 1)]?.url ?? "",
    };
  });
}

function getUniqueLines(lines: string[]) {
  const counts = new Map<string, number>();
  for (const line of lines) {
    counts.set(line, (counts.get(line) ?? 0) + 1);
  }
  return lines.filter((line) => counts.get(line) === 1);
}

function isLikelyMechanicalPart(text: string) {
  const lower = text.toLowerCase();
  return /\b(valve|pump|motor|gear|bearing|flange|gasket|pipe|hose|coupling|compressor|actuator|cylinder|regulator|filter|strainer|pump|nozzle|roller|idler|conveyor|hydraulic|pneumatic|shaft|bracket|fitting|valves|motors|compressors|actuators|couplings)\b/.test(
    lower,
  );
}

function inferCategory(text: string) {
  const lower = text.toLowerCase();
  if (/(chair|table|desk|sofa|cabinet|furniture)/.test(lower))
    return "Furniture";
  if (/(lamp|light|led|fixture|bulb)/.test(lower)) return "Lighting";
  if (/(tool|drill|saw|hardware|fastener)/.test(lower))
    return "Tools & Hardware";
  if (/(food|beverage|snack|drink|coffee|tea)/.test(lower))
    return "Food & Beverage";
  if (/(shirt|shoe|jacket|apparel|textile)/.test(lower)) return "Apparel";
  if (/(cable|adapter|battery|device|sensor|electronic)/.test(lower))
    return "Electronics";
  return "General";
}
