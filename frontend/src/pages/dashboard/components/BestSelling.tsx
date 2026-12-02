import { TrendingUp } from "lucide-react";
import { bestSellingProducts } from "../data/dashboardData";

export default function BestSelling() {
  const maxSold = Math.max(
    1,
    ...bestSellingProducts.map((product) => product.sold)
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
          <TrendingUp size={21} />
        </div>

        <div>
          <h2 className="font-bold">ອາໄຫຼ່ຂາຍດີ</h2>
          <p className="text-xs text-slate-500">
            Best Selling Products
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {bestSellingProducts.map((product, index) => (
          <div key={product.id}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span className="text-sm font-medium">
                  {product.name}
                </span>
              </div>

              <span className="text-xs text-slate-500">
                {product.sold} ອັນ
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-accent"
                style={{
                  width: `${(product.sold / maxSold) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}