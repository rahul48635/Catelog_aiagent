"use client";

import Image from "next/image";
import type { Product } from "@/types/catalog";

export function ProductGrid({ products }: { products: Product[] }) {
  const groups = products.reduce<Record<string, Product[]>>((accumulator, product) => {
    const category = product.category || "General";
    accumulator[category] = accumulator[category] ?? [];
    accumulator[category].push(product);
    return accumulator;
  }, {});

  return (
    <div className="space-y-8">
      {Object.entries(groups).map(([category, groupedProducts]) => (
        <section key={category}>
          <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
            <h2 className="text-lg font-semibold">{category}</h2>
            <span className="text-sm text-slate-500 dark:text-slate-400">{groupedProducts.length} products</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {groupedProducts.map((product) => (
              <article key={product.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
                <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-900">
                  {product.imageUrl ? (
                    <Image src={product.imageUrl} alt={product.name} fill sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-contain p-3" />
                  ) : (
                    <div className="grid h-full place-items-center text-sm text-slate-400">No image</div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold">{product.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{product.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
