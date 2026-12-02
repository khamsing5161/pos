import { useState } from "react";
import type { ReactNode } from "react";

import {
  InventoryContext,
} from "./InventoryContext";

import type {
  ProductInput,
} from "./InventoryContext";

import type {
  Product,
} from "../pages/pos/types/pos.types";

import {
  products as initialProducts,
} from "../pages/pos/data/products";

const STORAGE_KEY = "auto-parts-inventory-v1";

function loadProducts(): Product[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const data = JSON.parse(saved);

      if (Array.isArray(data)) {
        return data;
      }
    }
  } catch {
    // Use initial data if storage is unavailable
  }

  return initialProducts;
}

export default function InventoryProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [products, setProductState] =
    useState<Product[]>(loadProducts);

  const setProducts: React.Dispatch<
    React.SetStateAction<Product[]>
  > = (action) => {
    setProductState(action);
  };

  const isValid = (product: ProductInput) =>
    product.name.trim().length > 0 &&
    product.sku.trim().length > 0 &&
    Number.isFinite(product.price) &&
    product.price >= 0 &&
    Number.isInteger(product.stock) &&
    product.stock >= 0 &&
    Number.isFinite(product.costPrice ?? 0) &&
    (product.costPrice ?? 0) >= 0 &&
    Number.isInteger(product.minStock ?? 0) &&
    (product.minStock ?? 0) >= 0;

  const isDuplicate = (
    product: ProductInput,
    excludeId?: number
  ) =>
    products.some((p) =>
      p.id !== excludeId &&
      (
        p.sku.trim().toLowerCase() ===
          product.sku.trim().toLowerCase() ||
        (
          Boolean(product.barcode.trim()) &&
          p.barcode.trim() ===
            product.barcode.trim()
        )
      )
    );

  const addProduct = (
    product: ProductInput
  ) => {
    if (!isValid(product)) return false;

    if (isDuplicate(product)) return false;

    setProducts((prev) => [
      ...prev,
      {
        ...product,
        id: Math.max(
          Date.now(),
          ...prev.map((p) => p.id + 1)
        ),
      },
    ]);

    return true;
  };

  const updateProduct = (
    id: number,
    product: ProductInput
  ) => {
    if (!isValid(product)) return false;

    if (isDuplicate(product, id)) return false;

    const current = products.find(
      (p) => p.id === id
    );

    if (!current || current.type !== "product") {
      return false;
    }

    setProducts((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              ...product,
              id,
              type: "product",
            }
          : p
      )
    );

    return true;
  };

  const deleteProduct = (id: number) => {
    const current = products.find(
      (p) => p.id === id
    );

    if (!current || current.type !== "product") {
      return false;
    }

    // Prevent deletion of package components
    const usedInPackage = products.some(
      (p) =>
        p.type === "package" &&
        p.items?.some(
          (item) => item.productId === id
        )
    );

    if (usedInPackage) return false;

    setProducts((prev) =>
      prev.filter((p) => p.id !== id)
    );

    return true;
  };

  return (
    <InventoryContext.Provider
      value={{
        products,
        setProducts,
        addProduct,
        updateProduct,
        deleteProduct,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}