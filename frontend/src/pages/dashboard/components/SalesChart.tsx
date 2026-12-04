import { useState } from "react";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatCurrency, type DayPoint } from "../data/dashboardData";

const ranges = [
  { days: 7, label: "7 ມື້" },
  { days: 30, label: "30 ມື້" },
] as const;

const short = (value: number) =>
  value >= 1_000_000 ? `${+(value / 1_000_000).toFixed(1)}M` : value >= 1000 ? `${Math.round(value / 1000)}K` : `${value}`;

export default function SalesChart({ days, delay = 0 }: { days: DayPoint[]; delay?: number }) {
  const [range, setRange] = useState<7 | 30>(7);
  const data = days.slice(-range);
  const total = data.reduce((s, d) => s + d.sales, 0);
  const profit = data.reduce((s, d) => s + d.profit, 0);

  return (
    <section className="reveal min-w-0 rounded-2xl border border-slate-200 bg-white p-5" style={{ ["--d" as string]: `${delay}ms` }}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">ສະຖິຕິການຂາຍ</h2>
          <p className="mt-1 text-xs text-slate-500">
            ລວມ <span className="font-semibold text-primary">{formatCurrency(total)}</span> · ກຳໄລ{" "}
            <span className="font-semibold text-accent">{formatCurrency(profit)}</span>
          </p>
        </div>

        {/* Segmented control with a sliding pill */}
        <div className="relative grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <span
            className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-sm transition-transform duration-300 ease-out"
            style={{ transform: range === 30 ? "translateX(100%)" : "none" }}
          />
          {ranges.map((r) => (
            <button
              key={r.days}
              type="button"
              onClick={() => setRange(r.days)}
              className={`relative z-10 px-4 py-1.5 transition-colors ${range === r.days ? "text-primary" : "text-slate-400 hover:text-slate-600"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart key={range} data={data} margin={{ top: 10, right: 8, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="fillSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14243A" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#14243A" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="fillProfit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F97316" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#F97316" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E2E8F0" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#64748B" }}
              interval={range === 30 ? 4 : 0}
            />
            <YAxis width={45} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748B" }} tickFormatter={short} />
            <Tooltip
              formatter={(value) => formatCurrency(Number(value))}
              labelFormatter={(_, payload) => {
                const p = payload?.[0]?.payload as DayPoint | undefined;
                return p ? `${p.key.split("-").reverse().join("/")} · ${p.bills} ບິນ` : "";
              }}
              contentStyle={{ borderRadius: "12px", border: "1px solid #E2E8F0", fontSize: "12px" }}
              cursor={{ stroke: "#F97316", strokeDasharray: "4 4" }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />

            <Area
              type="monotone"
              dataKey="sales"
              name="ຍອດຂາຍ"
              stroke="#14243A"
              strokeWidth={2.5}
              fill="url(#fillSales)"
              animationDuration={1400}
              animationBegin={delay}
              activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
            />
            <Area
              type="monotone"
              dataKey="profit"
              name="ກຳໄລ"
              stroke="#F97316"
              strokeWidth={2.5}
              fill="url(#fillProfit)"
              animationDuration={1400}
              animationBegin={delay + 250}
              activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
