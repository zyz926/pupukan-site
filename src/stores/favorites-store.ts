"use client";

import { create } from "zustand";

const KEY = "quilt_favorites_v1";

function readIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string");
  } catch {
    return [];
  }
}

type FavoritesState = {
  ids: string[];
  hydrated: boolean;
  hydrate: () => void;
  toggleSku: (skuId: string) => void;
  isFavorite: (skuId: string) => boolean;
};

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  ids: [],
  hydrated: false,
  hydrate: () => {
    if (get().hydrated) return;
    set({ ids: readIds(), hydrated: true });
  },
  toggleSku: (skuId) => {
    if (!skuId) return;
    set((s) => {
      const has = s.ids.includes(skuId);
      const ids = has ? s.ids.filter((id) => id !== skuId) : [...s.ids, skuId];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(KEY, JSON.stringify(ids));
      }
      return { ids, hydrated: true };
    });
  },
  isFavorite: (skuId) => get().ids.includes(skuId),
}));
