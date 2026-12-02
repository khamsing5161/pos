import { ReceiptText } from "lucide-react";

import {
  recentSales,
  formatCurrency,
} from "../data/dashboardData";

export default function RecentSales() {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center gap-3 p-5">
        <div className="rounded-xl bg-slate-100 p-3 text-primary">
          <ReceiptText size={22} />
        </div>

        <div>
          <h2 className="font-bold">
            ລາຍການຂາຍຫຼ້າສຸດ
          </h2>

          <p className="text-xs text-slate-500">
            Recent Transactions
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="border-y border-slate-200 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-4">ເລກບິນ</th>
              <th className="px-5 py-4">ລູກຄ້າ</th>
              <th className="px-5 py-4">ຍອດລວມ</th>
              <th className="px-5 py-4">ການຊຳລະ</th>
              <th className="px-5 py-4">ເວລາ</th>
              <th className="px-5 py-4">ສະຖານະ</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {recentSales.map((sale) => (
              <tr
                key={sale.id}
                className="transition-colors hover:bg-slate-50"
              >
                <td className="px-5 py-4 font-semibold">
                  {sale.id}
                </td>

                <td className="px-5 py-4">
                  {sale.customer}
                </td>

                <td className="whitespace-nowrap px-5 py-4 font-semibold">
                  {formatCurrency(sale.total)}
                </td>

                <td className="px-5 py-4 text-slate-500">
                  {sale.payment === "Cash"
                    ? "ເງິນສົດ"
                    : "ເງິນໂອນ"}
                </td>

                <td className="px-5 py-4 text-slate-500">
                  {sale.time}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${
                      sale.status === "completed"
                        ? "bg-green-50 text-green-700"
                        : "bg-yellow-50 text-yellow-700"
                    }`}
                  >
                    {sale.status === "completed"
                      ? "ສຳເລັດ"
                      : "ລໍຖ້າ"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}