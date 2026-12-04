import { ArrowRight, CircleCheck, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";

import type { InventoryProduct } from "../../inventory/types/inventory.types";

export default function LowStock({ products, delay = 0 }: { products: InventoryProduct[]; delay?: number }) {
  const shown = products.slice(0, 5);

  return (
    <section className="reveal flex flex-col rounded-2xl border border-slate-200 bg-white p-5" style={{ ["--d" as string]: `${delay}ms` }}>
      <div className="mb-3 flex items-center gap-3">
        <div className="relative rounded-xl bg-orange-50 p-3 text-orange-600">
          <TriangleAlert size={22} />
          {products.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-3 w-3">
              <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-red-400" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
            </span>
          )}
        </div>
        <div className="flex-1">
          <h2 className="font-bold">ສິນຄ້າໃກ້ໝົດ</h2>
          <p className="text-xs text-slate-500">{products.length} ລາຍການຕ້ອງເຕີມ</p>
        </div>
      </div>

      {shown.length ? (
        <div className="flex-1 divide-y divide-slate-100">
          {shown.map((p, i) => {
            const min = p.minStock ?? 0;
            const pct = min > 0 ? Math.max(0, Math.min(100, (p.stock / min) * 100)) : 0;
            const negative = p.stock < 0;

            return (
              <Link
                key={p.id}
                to={`/inventory/${p.id}`}
                className="reveal-row group block py-3"
                style={{ ["--d" as string]: `${delay + 150 + i * 80}ms` }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold group-hover:text-accent">{p.name}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{p.sku}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${
                      negative ? "bg-red-50 text-red-600" : "bg-orange-50 text-accent"
                    }`}
                  >
                    {p.stock} / {min} {p.unit ?? "ອັນ"}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`grow-bar h-full rounded-full ${negative ? "bg-red-500" : pct < 40 ? "bg-orange-500" : "bg-amber-400"}`}
                    style={{ width: `${negative ? 100 : Math.max(pct, 4)}%`, ["--d" as string]: `${delay + 300 + i * 90}ms` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-sm text-slate-400">
          <CircleCheck size={30} className="text-green-500" />
          ສິນຄ້າພໍທຸກລາຍການ
        </div>
      )}

      <Link
        to="/purchase"
        className="group mt-4 flex items-center justify-center gap-2 rounded-xl bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-600 transition-colors hover:bg-orange-100"
      >
        ເພີ່ມສະຕ໊ອກສິນຄ້າ
        <ArrowRight size={17} className="nudge" />
      </Link>
    </section>
  );
}
