import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ReceiptText } from "lucide-react";

import useCustomers from "../../customers/useCustomers";
import type { Sale } from "../../sales/types";
import { formatCurrency } from "../data/dashboardData";

const methodLabel = { cash: "ເງິນສົດ", transfer: "ເງິນໂອນ", mixed: "ສົດ + ໂອນ" } as const;

const status = {
  paid: { label: "ຈ່າຍແລ້ວ", cls: "bg-green-50 text-green-700" },
  partial: { label: "ຈ່າຍບາງສ່ວນ", cls: "bg-amber-50 text-amber-700" },
  unpaid: { label: "ຕິດໜີ້", cls: "bg-red-50 text-red-600" },
} as const;

const when = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function RecentSales({ sales, delay = 0 }: { sales: Sale[]; delay?: number }) {
  const navigate = useNavigate();
  const { nameOf } = useCustomers();

  return (
    <section className="reveal overflow-hidden rounded-2xl border border-slate-200 bg-white" style={{ ["--d" as string]: `${delay}ms` }}>
      <div className="flex items-center gap-3 p-5">
        <div className="rounded-xl bg-slate-100 p-3 text-primary">
          <ReceiptText size={22} />
        </div>
        <div className="flex-1">
          <h2 className="font-bold">ລາຍການຂາຍຫຼ້າສຸດ</h2>
          <p className="text-xs text-slate-500">ກົດແຖວເພື່ອເບິ່ງບິນ</p>
        </div>
        <Link to="/sales" className="group flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
          ເບິ່ງທັງໝົດ <ArrowRight size={14} className="nudge" />
        </Link>
      </div>

      {sales.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-y border-slate-200 bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3">ເລກບິນ</th>
                <th className="px-5 py-3">ລູກຄ້າ</th>
                <th className="px-5 py-3 text-right">ຍອດລວມ</th>
                <th className="px-5 py-3">ການຊຳລະ</th>
                <th className="px-5 py-3">ເວລາ</th>
                <th className="px-5 py-3">ສະຖານະ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.map((s, i) => (
                <tr
                  key={s.id}
                  onClick={() => navigate(`/sales/${s.id}`)}
                  className="reveal-row cursor-pointer transition-colors hover:bg-orange-50/60"
                  style={{ ["--d" as string]: `${delay + 120 + i * 70}ms` }}
                >
                  <td className="px-5 py-3.5 font-semibold text-primary">{s.id}</td>
                  <td className="px-5 py-3.5">{nameOf(s.customerId)}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold">{formatCurrency(s.total)}</td>
                  <td className="px-5 py-3.5 text-slate-500">{s.paymentType === "debt" ? "—" : methodLabel[s.paymentMethod]}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">{when(s.date)}</td>
                  <td className="px-5 py-3.5">
                    <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${status[s.paymentStatus].cls}`}>
                      {status[s.paymentStatus].label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="border-t border-slate-100 py-12 text-center text-sm text-slate-400">ຍັງບໍ່ມີບິນຂາຍ</p>
      )}
    </section>
  );
}
