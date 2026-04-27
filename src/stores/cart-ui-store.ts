"use client";

import { create } from "zustand";

type FlyPayload = {
  fromX: number;
  fromY: number;
  fromW: number;
  fromH: number;
  /** 飞入小圆内展示的花型缩略图 */
  patternThumbUrl?: string;
};

type CartUiState = {
  fly: FlyPayload | null;
  triggerFly: (payload: FlyPayload) => void;
  clearFly: () => void;
};

export const useCartUiStore = create<CartUiState>((set) => ({
  fly: null,
  triggerFly: (payload) => set({ fly: payload }),
  clearFly: () => set({ fly: null }),
}));
