"use client";

import { Download, Eye, X } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { StatusPill } from "@/components/StatusPill";
import type { Catalog } from "@/types/catalog";

export function CatalogCard({
  catalog,
  onCancel,
}: {
  catalog: Catalog;
  onCancel?: () => Promise<void>;
}) {
  const [isCancelling, setIsCancelling] = useState(false);
  const productCount =
    catalog._count?.products ?? catalog.products?.length ?? 0;

  const handleCancel = async () => {
    if (!window.confirm("Cancel this catalog processing?")) {
      return;
    }
    setIsCancelling(true);
    try {
      const response = await fetch(`/api/catalogs/${catalog.id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        await onCancel?.();
      } else {
        const payload = await response.json();
        window.alert(payload?.error || "Unable to cancel catalog.");
      }
    } catch {
      window.alert("Unable to cancel catalog.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-soft dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold">{catalog.name}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {productCount} products ·{" "}
            {new Date(catalog.createdAt).toLocaleDateString()}
          </p>
        </div>
        <StatusPill status={catalog.status} />
      </div>

      {catalog.error ? (
        <p className="mt-4 text-sm text-rose-600 dark:text-rose-300">
          {catalog.error}
        </p>
      ) : null}
      {catalog.summary ? (
        <p className="mt-4 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
          {catalog.summary}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href={`/catalogs/${catalog.id}`}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-medium transition hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
        >
          <Eye className="h-4 w-4" />
          View
        </Link>
        <a
          href={`/api/catalogs/${catalog.id}/download`}
          className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition ${
            catalog.status === "COMPLETED"
              ? "bg-ink text-white hover:bg-slate-700 dark:bg-white dark:text-ink dark:hover:bg-slate-200"
              : "pointer-events-none bg-slate-100 text-slate-400 dark:bg-slate-900"
          }`}
        >
          <Download className="h-4 w-4" />
          Download
        </a>
        {(catalog.status === "PENDING" || catalog.status === "PROCESSING") && (
          <button
            type="button"
            disabled={isCancelling}
            onClick={handleCancel}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 text-sm font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200 dark:hover:bg-rose-900"
          >
            <X className="h-4 w-4" />
            {isCancelling ? "Cancelling..." : "Cancel"}
          </button>
        )}
      </div>
    </article>
  );
}
