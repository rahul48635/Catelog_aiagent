export type CatalogStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type Product = {
  id: string;
  catalogId: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string | null;
};

export type Catalog = {
  id: string;
  name: string;
  status: CatalogStatus;
  summary: string | null;
  outputPdfPath?: string | null;
  error?: string | null;
  createdAt: string;
  updatedAt?: string;
  products?: Product[];
  _count?: {
    products: number;
  };
};

export type UploadProgress = {
  active: boolean;
  percent: number;
  message: string;
};
