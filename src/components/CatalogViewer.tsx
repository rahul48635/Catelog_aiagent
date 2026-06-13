"use client";

import { Download, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ProductGrid } from "@/components/ProductGrid";
import { StatusPill } from "@/components/StatusPill";
import type { Catalog } from "@/types/catalog";

export function CatalogViewer({ catalogId }: { catalogId: string }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    try {
      const response = await fetch(`/api/catalogs/${catalogId}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Catalog could not be loaded.");
      setCatalog((await response.json()).catalog);
      setError(null);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Catalog could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [catalogId]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  if (loading) {
    return <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950">Loading catalog...</div>;
  }

  if (!catalog || error) {
    return <div className="rounded-lg border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950">{error ?? "Catalog not found."}</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <Link href="/" className="text-sm font-medium text-teal-700 hover:text-teal-800 dark:text-teal-300">Back to dashboard</Link>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold">{catalog.name}</h1>
              <StatusPill status={catalog.status} />
            </div>
            {catalog.summary ? <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">{catalog.summary}</p> : null}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadCatalog}
              title="Refresh catalog"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-200"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <a
              href={`/api/catalogs/${catalog.id}/download`}
              className={`inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-medium ${
                catalog.status === "COMPLETED"
                  ? "bg-ink text-white dark:bg-white dark:text-ink"
                  : "pointer-events-none bg-slate-100 text-slate-400 dark:bg-slate-900"
              }`}
            >
              <Download className="h-4 w-4" />
              Download PDF
            </a>
          </div>
        </div>
      </section>

      <ProductGrid products={catalog.products ?? []} />
    </div>
  );
}
