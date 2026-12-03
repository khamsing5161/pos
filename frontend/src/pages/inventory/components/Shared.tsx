import { Box, Check, Plus } from "lucide-react";
import type { ReactNode } from "react";

import type { InventoryProduct } from "../types/inventory.types";
import { categoryLabel, money, stockLevel } from "../utils";

export function ProductThumb({ product, size = "sm" }: { product: InventoryProduct; size?: "sm" | "lg" }) {
  const box = size === "lg" ? "h-24 w-24 rounded-2xl text-2xl" : "h-9 w-9 rounded-lg text-[10px]";

  if (product.image) {
    return <img src={product.image} alt="" className={`${box} shrink-0 border border-slate-200 object-cover`} />;
  }

  return (
    <div className={`${box} flex shrink-0 items-center justify-center bg-slate-100 font-semibold uppercase text-slate-300`}>
      {product.name.charAt(0)}
    </div>
  );
}

export function StockBadge({ product }: { product: InventoryProduct }) {
  const level = stockLevel(product);

  return (
    <span className="inline-flex items-center justify-end gap-2">
      <span className={level === "ok" ? "text-slate-800" : "font-semibold text-red-600"}>{product.stock}</span>
      {level === "low" && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-700">ໃກ້ໝົດ</span>
      )}
      {level === "negative" && (
        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-600">ຕິດລົບ</span>
      )}
    </span>
  );
}

export function CategoryTabs({
  categories,
  value,
  onChange,
}: {
  categories: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const pill = (active: boolean) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition ${
      active ? "border-accent bg-accent text-white" : "border-slate-200 bg-white text-slate-600 hover:border-orange-300"
    }`;

  return (
    <div className="flex min-w-0 gap-2 overflow-x-auto pb-2 [scrollbar-color:#fca5a5_transparent]">
      <button type="button" className={pill(value === "all")} onClick={() => onChange("all")}>
        ທັງໝົດ
      </button>
      {categories.map((c) => (
        <button type="button" key={c} className={pill(value === c)} onClick={() => onChange(c)}>
          {categoryLabel(c)}
        </button>
      ))}
    </div>
  );
}

export function ProductTile({
  product,
  selected,
  badge,
  showPrice,
  onClick,
}: {
  product: InventoryProduct;
  selected: boolean;
  badge?: ReactNode;
  showPrice?: boolean;
  onClick: () => void;
}) {
  const low = product.stock <= 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-white text-left transition hover:shadow-md ${
        selected ? "border-accent ring-1 ring-accent" : "border-slate-200"
      }`}
    >
      <span className="absolute right-2 top-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full border border-slate-200 bg-white px-1 text-[10px] font-bold text-slate-500">
        {badge ?? (selected ? <Check size={12} className="text-accent" /> : <Plus size={12} />)}
      </span>

      <div className="flex h-28 items-center justify-center bg-slate-100">
        {product.image ? (
          <img src={product.image} alt="" className="h-full w-full object-cover" />
        ) : (
          <Box size={26} className="text-slate-300" />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-0.5 p-2.5">
        <p className="truncate text-xs font-semibold text-slate-900">{product.name}</p>
        <p className="truncate text-[11px] text-slate-400">
          {categoryLabel(product.category)} · {product.sku}
        </p>

        <div className="mt-1.5 flex items-center justify-between gap-2">
          {showPrice ? (
            <span className="text-xs font-bold text-accent">{money(product.price)}</span>
          ) : (
            <span className={`text-[11px] font-medium ${low ? "text-red-600" : "text-slate-700"}`}>
              ຄົງເຫຼືອ {product.stock}
            </span>
          )}

          <span
            className={`rounded-full px-2 py-0.5 text-[10px] ${
              showPrice ? (low ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700") : "bg-slate-100 text-slate-500"
            }`}
          >
            {showPrice ? `ຄົງເຫຼືອ: ${product.stock} ${product.unit ?? ""}` : product.unit || "—"}
          </span>
        </div>
      </div>
    </button>
  );
}

export function filterProducts(products: InventoryProduct[], category: string, search: string) {
  const q = search.trim().toLowerCase();

  return products.filter(
    (p) =>
      p.type === "product" &&
      (category === "all" || p.category === category) &&
      (!q ||
        [p.sku, p.name, p.barcode, p.partsNumber, p.brand, p.model]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q)))
  );
}
