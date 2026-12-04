import { Link } from "react-router-dom";
import { Trophy, TrendingUp } from "lucide-react";

import { formatCurrency } from "../data/dashboardData";

interface Row {
  id: number;
  name: string;
  sku: string;
  qty: number;
  revenue: number;
}

const medal = ["bg-amber-400 text-white", "bg-slate-300 text-white", "bg-orange-300 text-white"];

export default function BestSelling({ rows, delay = 0 }: { rows: Row[]; delay?: number }) {
  const max = Math.max(1, ...rows.map((r) => r.qty));

  return (
    <section className="reveal rounded-2xl border border-slate-200 bg-white p-5" style={{ ["--d" as string]: `${delay}ms` }}>
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
          <TrendingUp size={21} />
        </div>
        <div>
          <h2 className="font-bold">ອາໄຫຼ່ຂາຍດີ</h2>
          <p className="text-xs text-slate-500">30 ມື້ຫຼ້າສຸດ</p>
        </div>
      </div>

      {rows.length ? (
        <div className="space-y-4">
          {rows.map((r, i) => (
            <Link
              key={r.id}
              to={`/inventory/${r.id}`}
              className="reveal-row group block rounded-lg p-1 -m-1 hover:bg-slate-50"
              style={{ ["--d" as string]: `${delay + 150 + i * 90}ms` }}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      medal[i] ?? "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {i === 0 ? <Trophy size={12} /> : i + 1}
                  </span>
                  <span className="truncate text-sm font-medium group-hover:text-accent">{r.name}</span>
                </div>
                <span className="shrink-0 text-xs text-slate-500">{r.qty.toLocaleString("en-US")} ອັນ</span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="grow-bar h-full rounded-full bg-gradient-to-r from-orange-400 to-accent"
                  style={{ width: `${(r.qty / max) * 100}%`, ["--d" as string]: `${delay + 300 + i * 110}ms` }}
                />
              </div>
              <p className="mt-1 text-right text-[11px] text-slate-400">{formatCurrency(r.revenue)}</p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="py-10 text-center text-sm text-slate-400">ຍັງບໍ່ມີການຂາຍໃນ 30 ມື້</p>
      )}
    </section>
  );
}
