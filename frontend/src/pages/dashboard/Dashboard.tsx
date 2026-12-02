import {
  Wallet,
  TrendingUp,
  Warehouse,
  ShoppingBag,
  CalendarDays,
} from "lucide-react";

import StatCard from "./components/StatCard";
import QuickActions from "./components/QuickActions";
import SalesChart from "./components/SalesChart";
import BestSelling from "./components/BestSelling";
import LowStock from "./components/LowStock";
import RecentSales from "./components/RecentSales";

import { formatCurrency } from "./data/dashboardData";

export default function Dashboard() {
  const today = new Intl.DateTimeFormat("lo-LA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary md:text-3xl">
            ພາບລວມລະບົບ
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            ຕິດຕາມການຂາຍ ແລະ ສາງອາໄຫຼ່ລົດ
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
          <CalendarDays size={18} />
          {today}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          title="ຍອດຂາຍມື້ນີ້"
          value={formatCurrency(8500000)}
          description="+12.5% ຈາກມື້ວານ"
          icon={Wallet}
          color="text-green-600"
          iconBg="bg-green-50"
        />

        <StatCard
          title="ກຳໄລມື້ນີ້"
          value={formatCurrency(2450000)}
          description="+8.2% ຈາກມື້ວານ"
          icon={TrendingUp}
          color="text-orange-600"
          iconBg="bg-orange-50"
        />

        <StatCard
          title="ສິນຄ້າໃນສາງ"
          value="1,280"
          description="12 ລາຍການໃກ້ໝົດ"
          icon={Warehouse}
          color="text-blue-600"
          iconBg="bg-blue-50"
        />

        <StatCard
          title="ລໍຖ້າຮັບສິນຄ້າ"
          value="08"
          description="ໃບສັ່ງຊື້"
          icon={ShoppingBag}
          color="text-purple-600"
          iconBg="bg-purple-50"
        />
      </div>

      {/* Quick Navigation */}
      <QuickActions />

      {/* Chart & Best Selling */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <SalesChart />
        </div>

        <BestSelling />
      </div>

      {/* Transactions & Low Stock */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <RecentSales />
        </div>

        <LowStock />
      </div>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-4 text-xs text-slate-400">
        <p>Auto Parts POS System © 2026</p>
        <p>Version 1.0.0</p>
      </footer>

    </div>
  );
}