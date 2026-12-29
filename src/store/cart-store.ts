"use client";

import { create } from "zustand";

export interface CartItem {
  productId: number;
  sku: string;
  name: string;
  sellingPrice: number;
  costPrice: number;
  stock: number;
  quantity: number;
}

export type DiscountType = "nominal" | "percent";

interface CartState {
  items: CartItem[];
  discountType: DiscountType;
  discountValue: number;
  note: string;
  addItem: (product: {
    id: number;
    sku: string;
    name: string;
    sellingPrice: number;
    costPrice: number;
    stock: number;
  }) => { ok: boolean; message?: string };
  updateQuantity: (productId: number, quantity: number) => {
    ok: boolean;
    message?: string;
  };
  removeItem: (productId: number) => void;
  setDiscountType: (type: DiscountType) => void;
  setDiscountValue: (value: number) => void;
  setNote: (note: string) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getDiscountAmount: () => number;
  getTotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  discountType: "nominal",
  discountValue: 0,
  note: "",

  addItem: (product) => {
    if (product.stock <= 0) {
      return { ok: false, message: `Stok ${product.name} sedang habis.` };
    }

    const existing = get().items.find((item) => item.productId === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        return {
          ok: false,
          message: `Maksimal stok ${product.name} adalah ${product.stock}.`,
        };
      }
      set({
        items: get().items.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1, stock: product.stock }
            : item
        ),
      });
    } else {
      set({
        items: [
          ...get().items,
          {
            productId: product.id,
            sku: product.sku,
            name: product.name,
            sellingPrice: product.sellingPrice,
            costPrice: product.costPrice,
            stock: product.stock,
            quantity: 1,
          },
        ],
      });
    }
    return { ok: true };
  },

  updateQuantity: (productId, quantity) => {
    const existing = get().items.find((item) => item.productId === productId);
    if (!existing) return { ok: false };

    if (quantity <= 0) {
      set({ items: get().items.filter((i) => i.productId !== productId) });
      return { ok: true };
    }

    if (quantity > existing.stock) {
      return {
        ok: false,
        message: `Stok ${existing.name} hanya tersisa ${existing.stock}.`,
      };
    }

    set({
      items: get().items.map((i) =>
        i.productId === productId ? { ...i, quantity } : i
      ),
    });
    return { ok: true };
  },

  removeItem: (productId) => {
    set({ items: get().items.filter((i) => i.productId !== productId) });
  },

  setDiscountType: (discountType) => set({ discountType, discountValue: 0 }),

  setDiscountValue: (value) => {
    const safe = Number.isFinite(value) && value >= 0 ? value : 0;
    const { discountType } = get();
    set({
      discountValue: discountType === "percent" ? Math.min(100, safe) : safe,
    });
  },

  setNote: (note) => set({ note }),

  clearCart: () =>
    set({
      items: [],
      discountType: "nominal",
      discountValue: 0,
      note: "",
    }),

  getSubtotal: () =>
    get().items.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0),

  getDiscountAmount: () => {
    const subtotal = get().getSubtotal();
    const { discountType, discountValue } = get();
    const raw =
      discountType === "percent"
        ? Math.round((subtotal * discountValue) / 100)
        : Math.round(discountValue);
    return Math.min(subtotal, Math.max(0, raw));
  },

  getTotal: () => {
    const subtotal = get().getSubtotal();
    const discount = get().getDiscountAmount();
    return Math.max(0, subtotal - discount);
  },
}));
