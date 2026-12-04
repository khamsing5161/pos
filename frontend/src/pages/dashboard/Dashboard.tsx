import { HandCoins, TrendingUp, Wallet, Warehouse } from "lucide-react";

import useSettings from "../settings/useSettings";
import HeroBanner from "./components/HeroBanner";
import StatCard from "./components/StatCard";
import QuickActions from "./components/QuickActions";
import SalesChart from "./components/SalesChart";
import BestSelling from "./components/BestSelling";
import LowStock from "./components/LowStock";
import RecentSales from "./components/RecentSales";
import RaceTrack from "./components/RaceTrack";
import useDashboardData, { changePct, formatCurrency } from "./data/dashboardData";

const units = (n: number) => Math.round(n).toLocaleString("en-US");

export default function Dashboard() {
  const d = useDashboardData();
  const { isPageEnabled } = useSettings();
  const week = d.days.slice(-7);

  return (
    <div className="space-y-6">
      <HeroBanner todaySales={d.today.sales} todayBills={d.today.bills} />

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          title="ຍອດຂາຍມື້ນີ້"
          value={d.today.sales}
          format={formatCurrency}
          change={changePct(d.today.sales, d.yesterday.sales)}
          description={`ມື້ວານ ${formatCurrency(d.yesterday.sales)}`}
          icon={Wallet}
          color="text-green-600"
          iconBg="bg-green-50"
          stroke="#16A34A"
          spark={week.map((x) => x.sales)}
          to={isPageEnabled("/sales") ? "/sales" : undefined}
          delay={120}
        />

        <StatCard
          title="ກຳໄລມື້ນີ້"
          value={d.today.profit}
          format={formatCurrency}
          change={changePct(d.today.profit, d.yesterday.profit)}
          description="ຍອດຂາຍ − ຕົ້ນທຶນ (ບໍ່ລວມ VAT)"
          icon={TrendingUp}
          color="text-orange-600"
          iconBg="bg-orange-50"
          stroke="#F97316"
          spark={week.map((x) => Math.max(0, x.profit))}
          delay={200}
        />

        <StatCard
          title="ໜີ້ຄ້າງຮັບ"
          value={d.receivable}
          format={formatCurrency}
          description={
            d.unpaidCount
              ? `${d.unpaidCount} ບິນ${d.overdueCount ? ` · ເກີນກຳນົດ ${d.overdueCount}` : ""}`
              : "ບໍ່ມີໜີ້ຄ້າງ"
          }
          icon={HandCoins}
          color={d.overdueCount ? "text-red-600" : "text-purple-600"}
          iconBg={d.overdueCount ? "bg-red-50" : "bg-purple-50"}
          to={isPageEnabled("/sales") ? "/sales" : undefined}
          delay={280}
        />

        <StatCard
          title="ສິນຄ້າໃນສາງ"
          value={d.stockUnits}
          format={units}
          description={`${d.productCount} ລາຍການ · ໃກ້ໝົດ ${d.lowStock.length} · ມູນຄ່າ ${formatCurrency(d.stockValue)}`}
          icon={Warehouse}
          color="text-blue-600"
          iconBg="bg-blue-50"
          to={isPageEnabled("/inventory") ? "/inventory" : undefined}
          delay={360}
        />
      </div>

      <QuickActions delay={420} />

      {/* Chart & best sellers */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <SalesChart days={d.days} delay={500} />
        </div>
        <BestSelling rows={d.bestSelling} delay={580} />
      </div>

      {/* Recent bills & low stock */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <RecentSales sales={d.recentSales} delay={640} />
        </div>
        <LowStock products={d.lowStock} delay={700} />
      </div>

      <RaceTrack delay={760} />

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-4 text-xs text-slate-400">
        <p>Auto Parts POS System © 2026</p>
        <p>Version 1.0.0</p>
      </footer>
    </div>
  );
}
