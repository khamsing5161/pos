import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { Eye, Printer, ReceiptText, Search, ShoppingBag, TrendingUp } from "lucide-react";

import ReceiptModal from "../pos/components/ReceiptModal";
import useCustomers from "../customers/useCustomers";
import useSales from "./useSales";
import { clickableRow, rowClick } from "../../utils/rowClick";import type { Sale } from "./types";

type Range = "all" | "today" | "week" | "month" | "custom";

const money = (n: number) => `₭${Math.round(n).toLocaleString("en-US")}`;
const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function inRange(iso: string, range: Range, from: string, to: string) {
  const d = new Date(iso);
  const now = new Date();
  const key = dayKey(d);

  switch (range) {
    case "today":
      return key === dayKey(now);
    case "week": {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // weeks start on Monday
      return d >= start;
    }
    case "month":
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    case "custom":
      return (!from || key >= from) && (!to || key <= to);
    default:
      return true;
  }
}

function StatCard({ title, value, note, tone, icon }: { title: string; value: string; note: string; tone: string; icon: ReactNode }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 text-white ${tone}`}>
      <div className="absolute -right-6 top-3 h-28 w-28 rounded-full bg-white/10" />
      <div className="absolute -bottom-8 right-2 h-20 w-20 rounded-full bg-white/10" />
      <p className="relative flex items-center gap-2 text-sm font-semibold">
        <span className="rounded-md bg-white/25 p-1">{icon}</span>
        {title}
      </p>
      <p className="relative mt-2 text-2xl font-bold">{value}</p>
      <p className="relative text-xs text-white/85">{note}</p>
    </div>
  );
}

export default function SalesHistory() {
  const navigate = useNavigate();
  const { sales } = useSales();
  const { nameOf } = useCustomers();

  const [range, setRange] = useState<Range>("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [printing, setPrinting] = useState<Sale | null>(null);

  const q = search.trim().toLowerCase();
  const rows = sales.filter(
    (s) =>
      inRange(s.date, range, from, to) &&
      (!q || s.id.toLowerCase().includes(q) || nameOf(s.customerId).toLowerCase().includes(q))
  );

  const total = rows.reduce((sum, s) => sum + s.total, 0);

  const ranges: [Range, string][] = [
    ["all", "ທັງໝົດ"],
    ["today", "ມື້ນີ້"],
    ["week", "ອາທິດນີ້"],
    ["month", "ເດືອນນີ້"],
    ["custom", "ກຳນົດເອງ"],
  ];

  const th = "whitespace-nowrap px-5 py-3.5 text-left text-sm font-medium text-slate-500";
  const td = "whitespace-nowrap px-5 py-3.5 text-sm text-slate-700";

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-96">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ຄົ້ນຫາເລກບິນ, ລູກຄ້າ..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-accent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          {ranges.map(([value, text]) => (
            <button
              key={value}
              type="button"
              onClick={() => setRange(value)}
              className={`rounded-xl border px-3.5 py-2 text-sm font-medium ${
                range === value ? "border-accent bg-accent text-white" : "border-slate-200 bg-white text-accent hover:bg-orange-50"
              }`}
            >
              {text}
            </button>
          ))}
          {range === "custom" && (
            <div className="flex items-center gap-1.5 text-sm text-slate-500">
              <input type="date" aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-xl border border-slate-200 px-2.5 py-2 outline-none" />
              –
              <input type="date" aria-label="To" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="rounded-xl border border-slate-200 px-2.5 py-2 outline-none" />
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <StatCard title="ຈຳນວນບິນ" value={String(rows.length)} note="ບິນທີ່ສຳເລັດໃນຊ່ວງນີ້" tone="bg-gradient-to-r from-primary to-slate-700" icon={<ReceiptText size={14} />} />
        <StatCard title="ຍອດລວມ" value={money(total)} note="ຈາກລາຍການຂາຍທີ່ສຳເລັດ" tone="bg-gradient-to-r from-emerald-600 to-emerald-500" icon={<TrendingUp size={14} />} />
        <StatCard
          title="ສະເລ່ຍ/ບິນ"
          value={money(rows.length ? total / rows.length : 0)}
          note="ຍອດລວມ ÷ ຈຳນວນບິນ"
          tone="bg-gradient-to-r from-blue-600 to-blue-500"
          icon={<ShoppingBag size={14} />}
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="max-h-[calc(100vh-330px)] min-h-[40vh] overflow-auto">
          <table className="w-full min-w-[1100px]">
            <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#e2e8f0]">
              <tr>
                <th className={th}>ເລກບິນ</th>
                <th className={th}>ວັນທີ</th>
                <th className={th}>ລູກຄ້າ</th>
                <th className={`${th} text-center`}>ລາຍການ</th>
                <th className={`${th} text-right`}>ລາຄາຂາຍ</th>
                <th className={`${th} text-right`}>ອາກອນ</th>
                <th className={`${th} text-right`}>ສ່ວນຫຼຸດ</th>
                <th className={`${th} text-right`}>ຍອດລວມ</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const d = new Date(s.date);
                return (
                  <tr key={s.id} onClick={rowClick(() => navigate(`/sales/${s.id}`))} className={`border-t border-slate-100 ${clickableRow}`}>
                    <td className={td}>
                      <button type="button" onClick={() => navigate(`/sales/${s.id}`)} className="font-medium text-accent hover:underline">
                        {s.id}
                      </button>
                    </td>
                    <td className={td}>
                      <p>{`${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`}</p>
                      <p className="text-xs text-slate-400">{`${pad(d.getHours())}:${pad(d.getMinutes())}`}</p>
                    </td>
                    <td className={td}>{nameOf(s.customerId)}</td>
                    <td className={`${td} text-center`}>{s.items.length} ລາຍການ</td>
                    <td className={`${td} text-right`}>{money(s.subtotal)}</td>
                    <td className={`${td} text-right`}>{money(s.vat)}</td>
                    <td className={`${td} text-right text-slate-400`}>{s.discount > 0 ? `-${money(s.discount)}` : "-"}</td>
                    <td className={`${td} text-right`}>
                      <p className="font-bold text-slate-900">{money(s.total)}</p>
                      {s.balance > 0 && <p className="text-xs text-red-600">ຄ້າງ {money(s.balance)}</p>}
                    </td>
                    <td className={td}>
                      <div className="flex justify-end gap-1 text-slate-400">
                        <button type="button" title="ພິມໃບບິນ" onClick={() => setPrinting(s)} className="p-1.5 hover:text-accent">
                          <Printer size={16} />
                        </button>
                        <button type="button" title="ເບິ່ງ" onClick={() => navigate(`/sales/${s.id}`)} className="p-1.5 hover:text-accent">
                          <Eye size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-sm text-slate-400">
                    ບໍ່ມີບິນໃນຊ່ວງນີ້
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">ສະແດງ {rows.length} ລາຍການ</div>
      </div>

      {printing && <ReceiptModal receipt={printing} reprint onClose={() => setPrinting(null)} />}
    </div>
  );
}
