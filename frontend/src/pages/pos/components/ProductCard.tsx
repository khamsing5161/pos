import {
  Package,
  Wrench,
  Plus,
} from "lucide-react";

import type { Product } from "../types/pos.types";
import { formatCurrency } from "../data/products";

interface Props {
  product: Product;
  availableStock: number;
  onAdd: (product: Product) => void;
}

export default function ProductCard({
  product,
  availableStock,
  onAdd,
}: Props) {
  return (
    <button
      disabled={availableStock <= 0}
      onClick={() => onAdd(product)}
      className="group flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-3 text-left transition-all hover:border-accent hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
    >
      <div className="relative flex h-28 w-full items-center justify-center rounded-xl bg-slate-50">

        {product.type === "package" ? (
          <Package size={48} className="text-orange-400" />
        ) : (
          <Wrench size={44} className="text-slate-300" />
        )}

        {product.type === "package" && (
          <span className="absolute left-2 top-2 rounded-md bg-orange-100 px-2 py-1 text-[10px] font-bold text-orange-700">
            PACKAGE
          </span>
        )}
      </div>

      <div className="flex w-full flex-1 flex-col pt-3">
        <h3 className="text-sm font-bold text-primary">
          {product.name}
        </h3>

        <p className="mt-1 text-xs text-slate-400">
          {product.sku}
        </p>

        <p className="mt-1 text-xs text-slate-500">
          {product.brand} · {product.model}
        </p>

        <p className={`my-3 text-xs ${
          availableStock > 0
            ? "text-green-600"
            : "text-red-600"
        }`}>
          ຄົງເຫຼືອ: {availableStock}
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-orange-600">
            {formatCurrency(product.price)}
          </span>

          <span className="rounded-lg bg-orange-50 p-2 text-orange-600 group-hover:bg-accent group-hover:text-white">
            <Plus size={17} />
          </span>
        </div>
      </div>
    </button>
  );
}