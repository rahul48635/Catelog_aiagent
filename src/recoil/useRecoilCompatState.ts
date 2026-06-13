"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { CatalogFusionAtom } from "@/recoil/catalogAtoms";

const values = new Map<string, unknown>();
const listeners = new Map<string, Set<() => void>>();

export function useRecoilCompatState<T>(atom: CatalogFusionAtom<T>) {
  const subscribe = useCallback(
    (listener: () => void) => {
      const atomListeners = listeners.get(atom.key) ?? new Set<() => void>();
      atomListeners.add(listener);
      listeners.set(atom.key, atomListeners);

      return () => {
        atomListeners.delete(listener);
      };
    },
    [atom.key]
  );

  const getSnapshot = useCallback(() => getAtomValue(atom), [atom]);
  const value = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const setValue = useCallback(
    (nextValue: T | ((current: T) => T)) => {
      const current = getAtomValue(atom);
      const resolved = typeof nextValue === "function" ? (nextValue as (current: T) => T)(current) : nextValue;
      values.set(atom.key, resolved);
      listeners.get(atom.key)?.forEach((listener) => listener());
    },
    [atom]
  );

  return [value, setValue] as const;
}

function getAtomValue<T>(atom: CatalogFusionAtom<T>) {
  if (!values.has(atom.key)) {
    values.set(atom.key, atom.default);
  }

  return values.get(atom.key) as T;
}
