import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { ensureDirectory, outputRoot } from "@/lib/storage";
import type { ExtractedProduct } from "@/lib/ai/productExtraction";

export type PdfProduct = ExtractedProduct & {
  imagePath?: string;
};

const pageWidth = 595.28;
const pageHeight = 841.89;
const margin = 48;

export async function generateMasterCatalogPdf(options: {
  catalogId: string;
  catalogName: string;
  summary: string;
  products: PdfProduct[];
}) {
  await ensureDirectory(outputRoot);

  const pdf = await PDFDocument.create();
  const fonts = {
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
  };
  const categories = groupByCategory(options.products);

  addCoverPage(
    pdf,
    fonts,
    options.catalogName,
    options.products.length,
    categories.size,
  );
  addIntroduction(pdf, fonts, options.summary);
  addTableOfContents(pdf, fonts, [...categories.keys()]);

  for (const [category, products] of categories.entries()) {
    await addCategorySection(pdf, fonts, category, products);
  }

  const outputPath = path.join(
    outputRoot,
    `${options.catalogId}-master-catalog.pdf`,
  );
  await writeFile(outputPath, await pdf.save());
  return outputPath;
}

function addCoverPage(
  pdf: PDFDocument,
  fonts: PdfFonts,
  title: string,
  productCount: number,
  categoryCount: number,
) {
  const page = pdf.addPage([pageWidth, pageHeight]);
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageWidth,
    height: pageHeight,
    color: rgb(0.067, 0.094, 0.153),
  });
  drawText(
    page,
    "CatalogFusion Master Catalog",
    margin,
    760,
    13,
    fonts.bold,
    rgb(0.078, 0.722, 0.651),
  );
  drawWrappedText(
    page,
    title,
    margin,
    680,
    42,
    fonts.bold,
    rgb(1, 1, 1),
    460,
    50,
  );
  page.drawLine({
    start: { x: margin, y: 545 },
    end: { x: 220, y: 545 },
    thickness: 3,
    color: rgb(0.976, 0.451, 0.086),
  });
  drawText(
    page,
    `${productCount} products organized across ${categoryCount} categories`,
    margin,
    505,
    15,
    fonts.regular,
    rgb(0.898, 0.906, 0.922),
  );
  drawText(
    page,
    `Generated ${new Date().toLocaleDateString()}`,
    margin,
    64,
    10,
    fonts.regular,
    rgb(0.58, 0.639, 0.722),
  );
}

function addIntroduction(pdf: PDFDocument, fonts: PdfFonts, summary: string) {
  const page = pdf.addPage([pageWidth, pageHeight]);
  addPageTitle(page, fonts, "Company Introduction");
  drawWrappedText(
    page,
    summary,
    margin,
    706,
    13,
    fonts.regular,
    rgb(0.216, 0.255, 0.318),
    500,
    21,
  );
}

function addTableOfContents(
  pdf: PDFDocument,
  fonts: PdfFonts,
  categories: string[],
) {
  const page = pdf.addPage([pageWidth, pageHeight]);
  addPageTitle(page, fonts, "Table of Contents");

  categories.forEach((category, index) => {
    drawText(
      page,
      `${index + 1}. ${category}`,
      64,
      704 - index * 30,
      14,
      fonts.regular,
      rgb(0.067, 0.094, 0.153),
    );
  });
}

async function addCategorySection(
  pdf: PDFDocument,
  fonts: PdfFonts,
  category: string,
  products: PdfProduct[],
) {
  let page = pdf.addPage([pageWidth, pageHeight]);
  addPageTitle(page, fonts, category);
  let y = 660;
  const cardWidth = 500;
  const cardSpacing = 20;
  const imageSize = 88;
  const textWidth = 330;

  for (const product of products) {
    const titleLines = wrapText(
      sanitizeText(product.name),
      fonts.bold,
      14,
      textWidth,
    ).slice(0, 2);
    const descriptionLines = wrapText(
      sanitizeText(product.description),
      fonts.regular,
      10,
      textWidth,
    ).slice(0, 4);
    const titleHeight = titleLines.length * 18;
    const descriptionHeight = descriptionLines.length * 14;
    const contentHeight = titleHeight + descriptionHeight + 24;
    const cardHeight = Math.max(126, imageSize + 24, contentHeight + 20);

    if (y - cardHeight < 92) {
      page = pdf.addPage([pageWidth, pageHeight]);
      y = 730;
    }

    const cardY = y - cardHeight;
    page.drawRectangle({
      x: margin,
      y: cardY,
      width: cardWidth,
      height: cardHeight,
      borderColor: rgb(0.898, 0.906, 0.922),
      borderWidth: 1,
      color: rgb(1, 1, 1),
    });

    const imageY = cardY + (cardHeight - imageSize) / 2;
    await drawProductImage(pdf, page, product.imagePath, 64, imageY, imageSize);

    const titleY = cardY + cardHeight - 22;
    drawWrappedText(
      page,
      product.name,
      172,
      titleY,
      14,
      fonts.bold,
      rgb(0.067, 0.094, 0.153),
      textWidth,
      18,
      2,
    );

    const descriptionY = titleY - titleHeight - 8;
    drawWrappedText(
      page,
      product.description,
      172,
      descriptionY,
      10,
      fonts.regular,
      rgb(0.294, 0.333, 0.388),
      textWidth,
      14,
      4,
    );

    y = cardY - cardSpacing;
  }
}

async function drawProductImage(
  pdf: PDFDocument,
  page: PdfPage,
  imagePath: string | undefined,
  x: number,
  y: number,
  size: number,
) {
  if (!imagePath) {
    drawImagePlaceholder(page, x, y, size);
    return;
  }

  try {
    const imageBytes = await readFile(imagePath);
    const image = imagePath.toLowerCase().endsWith(".png")
      ? await pdf.embedPng(imageBytes)
      : await pdf.embedJpg(imageBytes);
    const scale = Math.min(size / image.width, size / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    page.drawImage(image, {
      x: x + (size - width) / 2,
      y: y + (size - height) / 2,
      width,
      height,
    });
  } catch {
    drawImagePlaceholder(page, x, y, size);
  }
}

function drawImagePlaceholder(
  page: PdfPage,
  x: number,
  y: number,
  size: number,
) {
  page.drawRectangle({
    x,
    y,
    width: size,
    height: size,
    color: rgb(0.953, 0.957, 0.965),
    borderColor: rgb(0.898, 0.906, 0.922),
    borderWidth: 1,
  });
}

function addPageTitle(page: PdfPage, fonts: PdfFonts, title: string) {
  drawText(page, title, margin, 760, 24, fonts.bold, rgb(0.067, 0.094, 0.153));
  page.drawLine({
    start: { x: margin, y: 738 },
    end: { x: 548, y: 738 },
    thickness: 1,
    color: rgb(0.898, 0.906, 0.922),
  });
}

function drawText(
  page: PdfPage,
  text: string,
  x: number,
  y: number,
  size: number,
  font: PdfFont,
  color: PdfColor,
) {
  page.drawText(sanitizeText(text), { x, y, size, font, color });
}

function drawWrappedText(
  page: PdfPage,
  text: string,
  x: number,
  y: number,
  size: number,
  font: PdfFont,
  color: PdfColor,
  maxWidth: number,
  lineHeight: number,
  maxLines = Number.POSITIVE_INFINITY,
) {
  const lines = wrapText(sanitizeText(text), font, size, maxWidth).slice(
    0,
    maxLines,
  );
  lines.forEach((line, index) => {
    drawText(page, line, x, y - index * lineHeight, size, font, color);
  });
}

function wrapText(text: string, font: PdfFont, size: number, maxWidth: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
      continue;
    }

    if (current) lines.push(current);
    current = word;
  }

  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

function sanitizeText(text: string) {
  return text.replace(/[^\x09\x0a\x0d\x20-\x7e]/g, "");
}

function groupByCategory(products: PdfProduct[]) {
  const groups = new Map<string, PdfProduct[]>();

  for (const product of products) {
    const category = product.category || "General";
    const existing = groups.get(category) ?? [];
    existing.push(product);
    groups.set(category, existing);
  }

  return groups;
}

export async function imageUrlToPath(imageUrl?: string | null) {
  if (!imageUrl) return undefined;
  const diskPath = path.join(
    process.cwd(),
    "public",
    imageUrl.replace(/^\//, ""),
  );

  try {
    await readFile(diskPath);
    return diskPath;
  } catch {
    return undefined;
  }
}

type PdfFonts = {
  regular: PdfFont;
  bold: PdfFont;
};

type PdfPage = ReturnType<PDFDocument["addPage"]>;
type PdfFont = Awaited<ReturnType<PDFDocument["embedFont"]>>;
type PdfColor = ReturnType<typeof rgb>;
