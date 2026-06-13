DROP TABLE IF EXISTS product CASCADE;
DROP TABLE IF EXISTS catalog CASCADE;
DROP TYPE IF EXISTS catalogstatus CASCADE;
DROP TABLE IF EXISTS "Product" CASCADE;
DROP TABLE IF EXISTS "Catalog" CASCADE;
DROP TYPE IF EXISTS "CatalogStatus" CASCADE;

CREATE TYPE "CatalogStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

CREATE TABLE "Catalog" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "status" "CatalogStatus" NOT NULL DEFAULT 'PENDING',
  "summary" TEXT,
  "outputPdfPath" TEXT,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Catalog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Product" (
  "id" TEXT NOT NULL,
  "catalogId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "imageUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Product_catalogId_idx" ON "Product"("catalogId");
CREATE INDEX "Product_category_idx" ON "Product"("category");

ALTER TABLE "Product"
  ADD CONSTRAINT "Product_catalogId_fkey"
  FOREIGN KEY ("catalogId")
  REFERENCES "Catalog"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;
