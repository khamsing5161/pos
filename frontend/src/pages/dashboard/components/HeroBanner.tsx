import { Link } from "react-router-dom";
import { ArrowRight, Moon, ReceiptText, ShoppingCart, Sun, Sunrise, Sunset } from "lucide-react";

import useSettings from "../../settings/useSettings";
import { formatCurrency, laoDaysShort, useClock, useCountUp } from "../data/dashboardData";

const laoMonths = ["ມັງກອນ", "ກຸມພາ", "ມີນາ", "ເມສາ", "ພຶດສະພາ", "ມິຖຸນາ", "ກໍລະກົດ", "ສິງຫາ", "ກັນຍາ", "ຕຸລາ", "ພະຈິກ", "ທັນວາ"];

function greeting(hour: number) {
  if (hour < 11) return { text: "ສະບາຍດີຕອນເຊົ້າ", icon: Sunrise };
  if (hour < 16) return { text: "ສະບາຍດີຕອນສວາຍ", icon: Sun };
  if (hour < 19) return { text: "ສະບາຍດີຕອນແລງ", icon: Sunset };
  return { text: "ສະບາຍດີຕອນຄ່ຳ", icon: Moon };
}

interface HeroBannerProps {
  todaySales: number;
  todayBills: number;
}

export default function HeroBanner({ todaySales, todayBills }: HeroBannerProps) {
  const { settings, isPageEnabled } = useSettings();
  const now = useClock();
  const sales = useCountUp(todaySales, 1500, 250);
  const bills = useCountUp(todayBills, 1200, 250);
  const hello = greeting(now.getHours());
  const HelloIcon = hello.icon;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section className="reveal relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-[#1b3150] to-primary-dark p-6 text-white md:p-8">
      {/* Moving background */}
      <div className="float-slow pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent/30 blur-3xl" />
      <div className="float-slower pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-sky-400/15 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
          backgroundSize: "32px 32px",
          maskImage: "linear-gradient(to left, black, transparent 70%)",
        }}
      />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm text-orange-200">
            <HelloIcon size={17} className="text-accent" />
            {hello.text}, {settings.cashier || "ທ່ານ"}
          </p>

          <h1 className="mt-2 truncate text-2xl font-bold tracking-tight md:text-3xl">{settings.shop.name}</h1>

          <p className="mt-2 text-sm text-slate-300">
            ວັນ{laoDaysShort[now.getDay()]}ທີ {now.getDate()} {laoMonths[now.getMonth()]} {now.getFullYear()}
          </p>

          <p className="mt-1 font-mono text-4xl font-bold tabular-nums tracking-wider md:text-5xl">
            {pad(now.getHours())}
            <span className="animate-pulse text-accent">:</span>
            {pad(now.getMinutes())}
            <span className="ml-1 text-xl text-slate-400 md:text-2xl">{pad(now.getSeconds())}</span>
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm sm:min-w-56">
            <p className="flex items-center gap-2 text-xs text-slate-300">
              <span className="relative flex h-2 w-2">
                <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-green-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" />
              </span>
              ຍອດຂາຍມື້ນີ້
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums">{formatCurrency(sales)}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
              <ReceiptText size={13} />
              {Math.round(bills)} ບິນ
            </p>
          </div>

          {isPageEnabled("/pos") && (
            <Link
              to="/pos"
              className="group relative flex items-center justify-center gap-3 overflow-hidden rounded-2xl bg-accent px-6 py-4 font-semibold shadow-lg shadow-orange-500/30 transition hover:bg-accent-hover hover:shadow-orange-500/50"
            >
              <span className="shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/25" />
              <ShoppingCart size={22} className="wiggle" />
              ເປີດໜ້າຂາຍ
              <ArrowRight size={18} className="nudge" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
