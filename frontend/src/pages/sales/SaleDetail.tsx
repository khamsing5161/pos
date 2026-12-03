import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { ReactNode } from "react";
import { ArrowLeft, CreditCard, Hash, ListOrdered, Printer, UserRound, Wallet } from "lucide-react";

import ReceiptModal from "../pos/components/ReceiptModal";
import type { PaymentMethod } from "../pos/types/pos.types";
import useCustomers from "../customers/useCustomers";
import useInventory from "../inventory/hooks/useInventory";
import { categoryLabel } from "../inventory/utils";
import useSales from "./useSales";
import { clickableRow, rowClick } from "../../utils/rowClick";

const money = (n: number) => `₭${Math.round(n).toLocaleString("en-US")}`;
const pad = (n: number) => String(n).padStart(2, "0");
const day = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const time = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const ymd = (value?: string) => (value ? value.split("-").reverse().join("/") : "—");

const typeLabels = { full: "ຈ່າຍເຕັມ", partial: "ແບ່ງຈ່າຍ", debt: "ຕິດໜີ້" } as const;
const methodLabels: Record<PaymentMethod, string> = { cash: "ເງິນສົດ", transfer: "ເງິນໂອນ", mixed: "ເງິນສົດ + ເງິນໂອນ" };

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 py-3 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-slate-900">{value}</span>
    </div>
  );
}

export default function SaleDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { findSale, recordPayment } = useSales();
  const { nameOf } = useCustomers();
  const { products } = useInventory();

  const [tab, setTab] = useState<"items" | "payments">("items");
  const [printing, setPrinting] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const sale = findSale(id ?? "");

  if (!sale) {
    return (
      <div className="py-24 text-center text-sm text-slate-400">
        ບໍ່ພົບບິນ ·{" "}
        <button type="button" onClick={() => navigate("/sales")} className="text-accent">
          ກັບຄືນ
        </button>
      </div>
    );
  }

  const customer = nameOf(sale.customerId);
  const paid = Math.min(sale.total, sale.received);

  const pay = () => {
    const result = recordPayment(sale.id, Number(amount), method, note.trim() || undefined);
    if (result) return setError(result);
    setAmount("");
    setNote("");
    setError("");
  };

  return (
    <div className="min-w-0 space-y-5">
      <nav className="flex items-center gap-2 text-sm text-slate-400">
        <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-1 hover:text-accent">
          <ArrowLeft size={14} /> ກັບຄືນ
        </button>
        <span>/</span>
        <span className="text-slate-700">{sale.id}</span>
      </nav>

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:flex-row md:items-center">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-lg font-bold text-accent">
          {[...customer][0]}
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-bold text-slate-900">{customer}</h1>
          <p className="text-sm text-accent">{sale.id}</p>
        </div>
        <div className="flex items-center gap-5 md:ml-auto">
          <div className="text-center">
            <p className="text-xs text-slate-400">ສະຖານະ</p>
            <span
              className={`mt-1 inline-block rounded-full px-3 py-1 text-sm font-semibold ${
                sale.balance > 0 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {sale.balance > 0 ? "ຄ້າງຊຳລະ" : "ສຳເລັດ"}
            </span>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-400">ວັນທີ</p>
            <p className="mt-1 font-bold text-slate-900">{day(sale.date)}</p>
          </div>
          <button
            type="button"
            title="ພິມໃບບິນ"
            onClick={() => setPrinting(true)}
            className="rounded-full border border-slate-200 p-2.5 text-slate-500 hover:border-orange-300 hover:text-accent"
          >
            <Printer size={17} />
          </button>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-slate-800">ຂໍ້ມູນການຂາຍ</h2>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-orange-50 p-2.5 text-accent">
                <UserRound size={16} />
              </span>
              <div>
                <p className="text-xs text-slate-400">ພະນັກງານຂາຍ</p>
                <p className="text-sm font-semibold text-slate-900">{sale.cashier || "—"}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-1 flex items-center gap-1.5 text-sm font-bold text-slate-800">
              <Hash size={14} /> ຂໍ້ມູນທົ່ວໄປ
            </h2>
            <InfoRow label="ວັນທີ" value={day(sale.date)} />
            <InfoRow label="ເວລາ" value={time(sale.date)} />
            <InfoRow label="ປະເພດການຊຳລະ" value={typeLabels[sale.paymentType]} />
            {sale.paymentType !== "debt" && <InfoRow label="ວິທີຊຳລະ" value={methodLabels[sale.paymentMethod]} />}
            <InfoRow label="ຈຳນວນລາຍການ" value={`${sale.items.length} ລາຍການ`} />
            {sale.dueDate && <InfoRow label="ວັນທີຈ່າຍຄັ້ງຕໍ່ໄປ" value={ymd(sale.dueDate)} />}
          </section>
        </div>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white">
          <div className="flex gap-1 border-b border-slate-100 px-5">
            {(
              [
                ["items", "ລາຍການ", ListOrdered],
                ["payments", "ປະຫວັດຊຳລະ", CreditCard],
              ] as const
            ).map(([value, text, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-3.5 text-sm ${
                  tab === value ? "border-accent font-medium text-accent" : "border-transparent text-slate-500"
                }`}
              >
                <Icon size={15} /> {text}
                {value === "payments" && sale.payments.length > 0 && (
                  <span className="rounded-full bg-slate-100 px-1.5 text-[10px] text-slate-500">{sale.payments.length}</span>
                )}
              </button>
            ))}
          </div>

          {tab === "items" && (
            <div className="p-5">
              <ul className="space-y-4">
                {sale.items.map((item, i) => {
                  const p = item.product;
                  const unit = products.find((x) => x.id === p.id)?.unit ?? (p.type === "package" ? "ຊຸດ" : "ອັນ");
                  return (
                    <li
                      key={`${p.id}-${i}`}
                      onClick={rowClick(() => navigate(p.type === "package" ? `/package/${p.id}` : `/inventory/${p.id}`))}
                      className={`-mx-2 flex flex-wrap items-start gap-x-6 gap-y-1 rounded-lg px-2 py-1.5 ${clickableRow}`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-slate-900">
                          <span className="text-slate-400">{i + 1}.</span> {p.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>{p.sku}</span>
                          {p.category && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{categoryLabel(p.category)}</span>
                          )}
                          {p.brand && <span>{p.brand}</span>}
                        </div>
                      </div>
                      <span className="w-16 text-right text-sm text-slate-400">
                        x{item.quantity} {unit}
                      </span>
                      <span className="w-28 text-right text-sm text-slate-400">{money(p.price)}</span>
                      <span className="w-28 text-right text-sm font-semibold text-slate-900">{money(p.price * item.quantity)}</span>
                    </li>
                  );
                })}
              </ul>

              <div className="ml-auto mt-6 max-w-sm space-y-2 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between text-slate-500">
                  <span>ລວມຍອດ</span>
                  <span className="text-slate-800">{money(sale.subtotal)}</span>
                </div>
                {sale.discount > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>ສ່ວນຫຼຸດ</span>
                    <span className="text-emerald-600">-{money(sale.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>ອາກອນ 10%</span>
                  <span className="text-slate-800">{money(sale.vat)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 font-bold">
                  <span className="text-slate-900">ຍອດລວມ</span>
                  <span className="text-accent">{money(sale.total)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>ຈ່າຍແລ້ວ</span>
                  <span className="font-semibold text-emerald-600">{money(paid)}</span>
                </div>
                {sale.change > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>ເງິນທອນ</span>
                    <span className="text-slate-800">{money(sale.change)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>ຍັງຄ້າງ</span>
                  <span className={`font-semibold ${sale.balance > 0 ? "text-red-600" : "text-slate-400"}`}>{money(sale.balance)}</span>
                </div>
              </div>
            </div>
          )}

          {tab === "payments" && (
            <div className="space-y-5 p-5">
              {sale.payments.length ? (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                      <th className="py-2 font-medium">ວັນທີ</th>
                      <th className="py-2 font-medium">ວິທີຊຳລະ</th>
                      <th className="py-2 font-medium">ໝາຍເຫດ</th>
                      <th className="py-2 text-right font-medium">ຈຳນວນເງິນ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sale.payments.map((p) => (
                      <tr key={p.id} className="border-b border-slate-50">
                        <td className="py-2.5 text-slate-700">
                          {day(p.date)} <span className="text-xs text-slate-400">{time(p.date)}</span>
                        </td>
                        <td className="py-2.5 text-slate-700">{methodLabels[p.method]}</td>
                        <td className="py-2.5 text-slate-400">{p.note || "—"}</td>
                        <td className="py-2.5 text-right font-semibold text-emerald-600">{money(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="py-8 text-center text-sm text-slate-400">ຍັງບໍ່ມີການຊຳລະ</p>
              )}

              {sale.balance > 0 && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-orange-50/40 p-4">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                    <Wallet size={15} className="text-accent" /> ຮັບຊຳລະ
                    <span className="ml-auto text-xs font-normal text-slate-500">
                      ຍອດຄ້າງ <strong className="text-red-600">{money(sale.balance)}</strong>
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="number"
                      min="1"
                      max={sale.balance}
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        setError("");
                      }}
                      placeholder="ຈຳນວນເງິນ"
                      className="w-40 rounded-xl border border-slate-200 bg-white px-3 py-2 text-right text-sm outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={() => setAmount(String(sale.balance))}
                      className="rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600 hover:border-orange-300"
                    >
                      ທັງໝົດ
                    </button>
                    <select
                      aria-label="Payment method"
                      value={method}
                      onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                    >
                      <option value="cash">ເງິນສົດ</option>
                      <option value="transfer">ເງິນໂອນ</option>
                    </select>
                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="ໝາຍເຫດ"
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={pay}
                      className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
                    >
                      ບັນທຶກ
                    </button>
                  </div>
                  {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {printing && <ReceiptModal receipt={sale} reprint onClose={() => setPrinting(false)} />}
    </div>
  );
}
