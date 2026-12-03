import { TriangleAlert, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { lowStockProducts } from "../data/dashboardData";

export default function LowStock() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
          <TriangleAlert size={22} />
        </div>

        <div>
          <h2 className="font-bold">ສິນຄ້າໃກ້ໝົດ</h2>
          <p className="text-xs text-slate-500">
            Low Stock Alert
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {lowStockProducts
          .filter((product) => product.stock < product.minStock)
          .map((product) => (
            <div
              key={product.id}
              className="flex items-center justify-between gap-3 py-4"
            >
              <div>
                <p className="text-sm font-semibold">
                  {product.name}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {product.sku}
                </p>
              </div>

              <div className="text-right">
                <span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-accent">
                  {product.stock} ອັນ
                </span>

                <p className="mt-2 text-xs text-slate-400">
                  Min: {product.minStock}
                </p>
              </div>
            </div>
          ))}
      </div>

      <Link
        to="/purchase"
        className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-600 transition-colors hover:bg-orange-100"
      >
        ເພີ່ມສະຕ໊ອກສິນຄ້າ
        <ArrowRight size={17} />
      </Link>
    </section>
  );
}