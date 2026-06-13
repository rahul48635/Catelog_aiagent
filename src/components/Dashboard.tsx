"use client";

import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CatalogCard } from "@/components/CatalogCard";
import { UploadZone } from "@/components/UploadZone";
import { catalogListState } from "@/recoil/catalogAtoms";
import { useRecoilCompatState } from "@/recoil/useRecoilCompatState";
import type { Catalog } from "@/types/catalog";

export function Dashboard() {
  const [catalogs, setCatalogs] = useRecoilCompatState(catalogListState);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalogs = useCallback(async () => {
    try {
      const response = await fetch("/api/catalogs", { cache: "no-store" });
      if (!response.ok) throw new Error("Catalog database is not available.");
      const payload = (await response.json()) as { catalogs: Catalog[] };
      setCatalogs(payload.catalogs);
      setError(null);
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to load catalogs.",
      );
    } finally {
      setLoading(false);
    }
  }, [setCatalogs]);

  useEffect(() => {
    void loadCatalogs();
  }, [loadCatalogs]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6">
        <UploadZone onComplete={loadCatalogs} />

        <section>
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">
                Catalog processing status
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Track generated master catalogs and open extracted product data.
              </p>
            </div>
            <button
              type="button"
              onClick={loadCatalogs}
              title="Refresh catalogs"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          {loading ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950">
              Loading catalogs...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-8 text-center text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
              {error}
            </div>
          ) : catalogs.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950">
              No catalogs yet. Upload supplier PDFs to create your first master
              catalog.
            </div>
          ) : (
            <motion.div layout className="grid gap-4 md:grid-cols-2">
              {catalogs.map((catalog) => (
                <CatalogCard
                  key={catalog.id}
                  catalog={catalog}
                  onCancel={loadCatalogs}
                />
              ))}
            </motion.div>
          )}
        </section>
      </div>

      <aside className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <h2 className="font-semibold">Pipeline</h2>
          <ol className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
            {[
              "Extract PDF text",
              "Extract images",
              "LLM product extraction",
              "Save products",
              "Generate summary",
              "Generate PDF",
            ].map((step, index) => (
              <li key={step} className="flex items-center gap-3">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <h2 className="font-semibold">MVP scope</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Built for fast catalog consolidation without auth, payments, queues,
            Redis, OCR services, vector storage, or RAG.
          </p>
        </div>
      </aside>
    </div>
  );
}
