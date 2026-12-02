import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import {
  salesData,
  formatCurrency,
} from "../data/dashboardData";

export default function SalesChart() {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">
            ສະຖິຕິການຂາຍ
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Sales & Profit Overview
          </p>
        </div>

        <span className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-500">
          7 ມື້ຫຼ້າສຸດ
        </span>
      </div>

      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={salesData}
            margin={{ top: 10, right: 5, left: 0, bottom: 5 }}
          >
            <CartesianGrid
              strokeDasharray="4 4"
              vertical={false}
              stroke="#E2E8F0"
            />

            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#64748B" }}
            />

            <YAxis
              width={45}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickFormatter={(value) => `${value / 1000000}M`}
            />

            <Tooltip
              formatter={(value) =>
                formatCurrency(Number(value))
              }
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #E2E8F0",
                fontSize: "12px",
              }}
              cursor={{ fill: "#F8FAFC" }}
            />

            <Legend wrapperStyle={{ fontSize: "12px" }} />

            <Bar
              dataKey="sales"
              name="ຍອດຂາຍ"
              fill="#14243A"
              radius={[5, 5, 0, 0]}
              maxBarSize={32}
            />

            <Bar
              dataKey="profit"
              name="ກຳໄລ"
              fill="#F97316"
              radius={[5, 5, 0, 0]}
              maxBarSize={32}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}