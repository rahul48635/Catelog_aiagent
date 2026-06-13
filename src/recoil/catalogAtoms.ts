import type { Catalog, UploadProgress } from "@/types/catalog";

export type CatalogFusionAtom<T> = {
  key: string;
  default: T;
};

function atom<T>(config: CatalogFusionAtom<T>) {
  return config;
}

export const catalogListState = atom<Catalog[]>({
  key: "catalogListState",
  default: []
});

export const uploadProgressState = atom<UploadProgress>({
  key: "uploadProgressState",
  default: {
    active: false,
    percent: 0,
    message: "Idle"
  }
});

export const selectedCatalogIdState = atom<string | null>({
  key: "selectedCatalogIdState",
  default: null
});
