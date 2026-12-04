import { useState } from "react";
import { createPortal } from "react-dom";
import { ImagePlus, Wallet, X } from "lucide-react";

import type { PaymentMethod } from "../pos/types/pos.types";
import { getLocalDate } from "../pos/types/pos.types";
import { readImage } from "../../utils/image";
import useSales from "./useSales";
import type { Sale, SalePayment } from "./types";

const money = (n: number) => `₭${Math.round(n).toLocaleString("en-US")}`;
const pad = (n: number) => String(n).padStart(2, "0");
const stamp = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const ymd = (value?: string) => (value ? value.split("-").reverse().join("/") : "—");

const typeBadges = {
  full: { label: "ຈ່າຍເຕັມ", className: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  partial: { label: "ແບ່ງຈ່າຍ", className: "border-sky-200 bg-sky-50 text-sky-700" },
  debt: { label: "ຕິດໜີ້", className: "border-orange-200 bg-orange-50 text-orange-600" },
} as const;

const methodBadges: Record<PaymentMethod, { label: string; className: string }> = {
  cash: { label: "ເງິນສົດ", className: "border-blue-200 bg-blue-50 text-blue-600" },
  transfer: { label: "ເງິນໂອນ", className: "border-violet-200 bg-violet-50 text-violet-600" },
  mixed: { label: "ສົດ + ໂອນ", className: "border-teal-200 bg-teal-50 text-teal-700" },
};

const input =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-orange-100";

function SlipViewer({ src, onClose }: { src: string; onClose: () => void }) {
  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-6" onClick={onClose}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute right-5 top-5 rounded-full bg-white/90 p-2 text-slate-700">
        <X size={18} />
      </button>
      <img src={src} alt="Transfer slip" className="max-h-full max-w-full rounded-xl bg-white object-contain shadow-2xl" />
    </div>,
    document.body
  );
}

export default function PaymentsTab({ sale }: { sale: Sale }) {
  const { recordPayment } = useSales();

  const [cash, setCash] = useState("");
  const [transfer, setTransfer] = useState("");
  const [slip, setSlip] = useState("");
  const [note, setNote] = useState("");
  const [dueDate, setDueDate] = useState(sale.dueDate ?? getLocalDate(30));
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState<string | null>(null);

  const paid = Math.min(sale.total, sale.received);
  const badge = typeBadges[sale.paymentType];
  const entered = (Number(cash) || 0) + (Number(transfer) || 0);
  const remainingAfter = Math.max(0, sale.balance - entered);

  // Sales made before payments were detailed still show their checkout row.
  const rows: SalePayment[] = sale.payments.some((p) => p.atSale)
    ? sale.payments
    : [
        {
          id: "sale",
          date: sale.date,
          amount: Math.max(0, sale.total - sale.balance - sale.payments.reduce((s, p) => s + p.amount, 0)),
          method: sale.paymentMethod,
          due: sale.total,
          atSale: true,
        },
        ...sale.payments,
      ];

  const attachSlip = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("ກະລຸນາເລືອກໄຟລ໌ຮູບພາບ");
    try {
      setSlip(await readImage(file, 1000));
      setError("");
    } catch {
      setError("ອ່ານຮູບບໍ່ໄດ້");
    }
  };

  const save = () => {
    if ((Number(transfer) || 0) > 0 && !slip && !window.confirm("ຍັງບໍ່ໄດ້ແນບສະລິບການໂອນ — ບັນທຶກຕໍ່ບໍ?")) return;
    const result = recordPayment(sale.id, {
      cash: Number(cash) || 0,
      transfer: Number(transfer) || 0,
      slip: slip || undefined,
      note: note.trim() || undefined,
      dueDate: remainingAfter > 0 ? dueDate : undefined,
    });
    if (result) return setError(result);
    setCash("");
    setTransfer("");
    setSlip("");
    setNote("");
    setError("");
  };

  const th = "whitespace-nowrap px-3 py-3 text-right text-sm font-medium text-slate-500";
  const td = "whitespace-nowrap px-3 py-3.5 text-right text-sm text-slate-600";

  return (
    <div className="space-y-5 p-5">
      {/* Summary */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/60">
        <div className="flex items-center justify-between px-4 py-3">
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}>{badge.label}</span>
          <span className={`text-sm font-bold ${sale.balance > 0 ? "text-red-600" : "text-emerald-600"}`}>
            {sale.balance > 0 ? `ຄົງເຫຼືອ ${money(sale.balance)}` : "ຊຳລະຄົບແລ້ວ"}
          </span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 bg-white text-center">
          <div className="px-3 py-4">
            <p className="text-xs text-slate-500">ຍອດລວມທັງໝົດ</p>
            <p className="mt-1 text-base font-bold text-slate-900">{money(sale.total)}</p>
          </div>
          <div className="px-3 py-4">
            <p className="text-xs text-slate-500">ຈ່າຍແລ້ວ</p>
            <p className="mt-1 text-base font-bold text-emerald-600">{money(paid)}</p>
          </div>
          <div className="px-3 py-4">
            <p className="text-xs text-slate-500">ຍັງຄ້າງ</p>
            <p className={`mt-1 text-base font-bold ${sale.balance > 0 ? "text-red-600" : "text-slate-400"}`}>{money(sale.balance)}</p>
          </div>
        </div>
        {sale.paymentType !== "full" && (
          <div className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="text-slate-500">ວັນທີຈ່າຍຄັ້ງຕໍ່ໄປ</span>
            <span className="font-bold text-slate-800">{sale.balance > 0 ? ymd(sale.dueDate) : "—"}</span>
          </div>
        )}
      </section>

      {/* History */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1080px]">
          <thead className="bg-slate-50">
            <tr>
              <th className={th.replace("text-right", "text-left")}>ວັນທີ</th>
              <th className={th}>ລາຄາລວມ</th>
              <th className={th}>ສ່ວນຫຼຸດ</th>
              <th className={th}>VAT</th>
              <th className={th}>ຍອດລວມທີ່ຕ້ອງຊຳລະ</th>
              <th className={`${th} text-center`}>ວິທີຊຳລະ</th>
              <th className={`${th} text-center`}>ສະກຸນເງິນ</th>
              <th className={th}>ເງິນສົດ</th>
              <th className={th}>ເງິນໂອນ</th>
              <th className={`${th} text-center`}>ສະລິບ</th>
              <th className={th}>ຍອດຊຳລະ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const method = methodBadges[p.method];
              return (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className={`${td.replace("text-right", "text-left")} text-slate-400`}>
                    {stamp(p.date)}
                    {p.atSale ? (
                      <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">ຕອນຂາຍ</span>
                    ) : (
                      <span className="ml-1.5 rounded bg-orange-50 px-1.5 py-0.5 text-[10px] text-orange-600">ຊຳລະໜີ້</span>
                    )}
                    {p.note && <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-slate-400" title={p.note}>{p.note}</p>}
                  </td>
                  <td className={`${td} font-semibold text-blue-600`}>{p.atSale ? money(sale.subtotal) : "—"}</td>
                  <td className={td}>{p.atSale ? money(sale.discount) : "—"}</td>
                  <td className={td}>{p.atSale ? money(sale.vat) : "—"}</td>
                  <td className={`${td} font-semibold text-slate-800`}>{money(p.due ?? sale.total)}</td>
                  <td className={`${td} text-center`}>
                    {p.amount > 0 ? (
                      <span className={`rounded-full border px-2.5 py-1 text-xs ${method.className}`}>{method.label}</span>
                    ) : (
                      <span className="text-xs text-slate-400">ຍັງບໍ່ຈ່າຍ</span>
                    )}
                  </td>
                  <td className={`${td} text-center`}>
                    {p.currency ?? "LAK"}
                    {p.cashForeign !== undefined && <p className="text-[11px] text-slate-400">{p.cashForeign.toLocaleString("en-US")}</p>}
                  </td>
                  <td className={td}>{money(p.cash ?? (p.method === "cash" ? p.amount : 0))}</td>
                  <td className={td}>{money(p.transfer ?? (p.method === "transfer" ? p.amount : 0))}</td>
                  <td className={`${td} text-center`}>
                    {p.slip ? (
                      <button type="button" onClick={() => setViewing(p.slip!)} title="ເບິ່ງສະລິບ" className="inline-block">
                        <img src={p.slip} alt="Transfer slip" className="h-10 w-10 rounded-lg border border-slate-200 object-cover hover:ring-2 hover:ring-accent" />
                      </button>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className={`${td} font-bold ${p.amount > 0 ? "text-emerald-600" : "text-slate-400"}`}>{money(p.amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Record a payment */}
      {sale.balance > 0 && (
        <section className="space-y-3 rounded-2xl border border-orange-200 bg-orange-50/40 p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <Wallet size={15} className="text-accent" /> ຮັບຊຳລະ
            <span className="ml-auto text-xs font-normal text-slate-500">
              ຍອດຄ້າງ <strong className="text-red-600">{money(sale.balance)}</strong>
            </span>
          </p>

          <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <div>
              <label className="mb-1 block text-xs text-slate-500">ເງິນສົດ (LAK)</label>
              <input type="number" min="0" value={cash} onChange={(e) => setCash(e.target.value)} placeholder="0" className={`${input} text-right`} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">ເງິນໂອນ (LAK)</label>
              <input type="number" min="0" value={transfer} onChange={(e) => setTransfer(e.target.value)} placeholder="0" className={`${input} text-right`} />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setCash(String(sale.balance));
                  setTransfer("");
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 hover:border-orange-300"
              >
                ຈ່າຍທັງໝົດ
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-[auto_1fr_auto]">
            <div>
              <span className="mb-1 block text-xs text-slate-500">ສະລິບການໂອນ</span>
              {slip ? (
                <div className="relative h-16 w-16">
                  <img src={slip} alt="Transfer slip" className="h-16 w-16 rounded-xl border border-slate-200 object-cover" />
                  <button
                    type="button"
                    aria-label="Remove slip"
                    onClick={() => setSlip("")}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-white p-0.5 text-slate-500 shadow"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <label className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-slate-300 bg-white text-[10px] text-slate-400 hover:border-orange-300">
                  <ImagePlus size={18} />
                  ແນບຮູບ
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      attachSlip(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">ໝາຍເຫດ</label>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="ໝາຍເຫດ" className={input} />
            </div>
            {remainingAfter > 0 && (
              <div>
                <label className="mb-1 block text-xs text-slate-500">ນັດຈ່າຍຄັ້ງຕໍ່ໄປ</label>
                <input type="date" value={dueDate} min={getLocalDate()} onChange={(e) => setDueDate(e.target.value)} className={input} />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-orange-100 pt-3 text-sm">
            <span className="text-slate-500">
              ຮັບ <strong className="text-emerald-600">{money(entered)}</strong> · ເຫຼືອ{" "}
              <strong className={remainingAfter > 0 ? "text-red-600" : "text-emerald-600"}>{money(remainingAfter)}</strong>
            </span>
            {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
            <button type="button" onClick={save} className="ml-auto rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover">
              ບັນທຶກການຊຳລະ
            </button>
          </div>
        </section>
      )}

      {viewing && <SlipViewer src={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
