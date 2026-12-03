import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { clickableRow, rowClick } from "../../utils/rowClick";
import { CircleCheck, Clock, ClipboardCheck, PackageCheck, TriangleAlert, X } from "lucide-react";

import useInventory from "../inventory/hooks/useInventory";
import { orderTotalLak } from "../inventory/types/inventory.types";
import type { PurchaseOrder, StockInLine } from "../inventory/types/inventory.types";
import { money } from "../inventory/utils";

/** Units already counted in; orders saved before counting existed have no `received`. */
export const receivedOf = (order: PurchaseOrder, line: StockInLine) =>
  line.received ?? (order.status === "received" ? line.quantity : 0);

export const shortageReasons = [
  "ຜູ້ສະໜອງສົ່ງບໍ່ຄົບ",
  "ເຄື່ອງເສຍຫາຍ",
  "ສົ່ງຜິດລາຍການ",
  "ສິນຄ້າໝົດ / ສົ່ງຕາມຫຼັງ",
  "ອື່ນໆ",
];

/** Clicking the badge opens the order details (what is missing and why). */
export function OrderStatusBadge({ order, onClick }: { order: PurchaseOrder; onClick?: () => void }) {
  const missing = order.items.reduce((s, i) => s + Math.max(0, i.quantity - receivedOf(order, i)), 0);
  const [className, icon, text] =
    order.status === "received"
      ? ["bg-emerald-50 text-emerald-700", <CircleCheck size={12} />, "ກວດເຄື່ອງຄົບແລ້ວ"]
      : order.status === "partial"
        ? ["bg-red-50 text-red-600", <TriangleAlert size={12} />, `ຮັບບໍ່ຄົບ (ຂາດ ${missing})`]
        : ["bg-amber-50 text-amber-700", <Clock size={12} />, "ລໍຖ້າເຄື່ອງເຂົ້າສາງ"];

  const content = (
    <>
      {icon} {text}
    </>
  );

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      title="ເບິ່ງລາຍລະອຽດ"
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs underline-offset-2 hover:underline ${className}`}
    >
      {content}
    </button>
  ) : (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${className}`}>{content}</span>
  );
}

const when = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function OrderDetailModal({
  order,
  onClose,
  onReceive,
}: {
  order: PurchaseOrder;
  onClose: () => void;
  onReceive?: () => void;
}) {
  const { products } = useInventory();
  const navigate = useNavigate();
  const nameOf = (id: number) => products.find((p) => p.id === id)?.name ?? "ສິນຄ້າຖືກລົບ";
  const unitOf = (id: number) => products.find((p) => p.id === id)?.unit ?? "";
  const receipts = order.receipts ?? [];

  // The most recent reason given for each product's shortage.
  const lastReason = (id: number) =>
    [...receipts].reverse().flatMap((r) => r.lines).find((l) => l.productId === id && l.reason)?.reason;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{order.ref}</h2>
            <p className="text-xs text-slate-400">
              {order.supplierName || "ບໍ່ລະບຸຜູ້ສະໜອງ"} · ສັ່ງວັນທີ {when(order.createdAt)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <OrderStatusBadge order={order} />
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="space-y-5 overflow-y-auto p-5">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 text-left font-medium">ສິນຄ້າ</th>
                  <th className="px-3 py-2.5 text-center font-medium">ສັ່ງ</th>
                  <th className="px-3 py-2.5 text-right font-medium">ລາຄາ/ໜ່ວຍ</th>
                  <th className="px-3 py-2.5 text-right font-medium">ລວມ</th>
                  <th className="px-3 py-2.5 text-center font-medium">ຮັບແລ້ວ</th>
                  <th className="px-3 py-2.5 text-center font-medium">ຍັງຂາດ</th>
                  <th className="px-3 py-2.5 text-left font-medium">ສາເຫດ</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((i) => {
                  const got = receivedOf(order, i);
                  const missing = Math.max(0, i.quantity - got);
                  return (
                    <tr
                      key={i.productId}
                      onClick={
                        products.some((p) => p.id === i.productId)
                          ? rowClick(() => {
                              onClose();
                              navigate(`/inventory/${i.productId}`);
                            })
                          : undefined
                      }
                      className={`border-t border-slate-100 ${products.some((p) => p.id === i.productId) ? clickableRow : ""}`}
                    >
                      <td className="px-3 py-2.5 text-slate-900">{nameOf(i.productId)}</td>
                      <td className="px-3 py-2.5 text-center">
                        {i.quantity} <span className="text-xs text-slate-400">{unitOf(i.productId)}</span>
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-500">{money(i.cost, order.currency)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-slate-800">{money(i.cost * i.quantity, order.currency)}</td>
                      <td className="px-3 py-2.5 text-center text-emerald-600">{got}</td>
                      <td className={`px-3 py-2.5 text-center font-semibold ${missing ? "text-red-600" : "text-slate-300"}`}>{missing || "—"}</td>
                      <td className="px-3 py-2.5 text-xs">
                        {missing ? (
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-600">
                            {lastReason(i.productId) ?? (got === 0 ? "ຍັງບໍ່ໄດ້ຮັບ" : "ບໍ່ລະບຸສາເຫດ")}
                          </span>
                        ) : (
                          <span className="text-emerald-600">ຄົບ</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="ml-auto max-w-xs space-y-1 text-sm">
            <div className="flex justify-between font-bold">
              <span className="text-slate-700">ຍອດລວມ</span>
              <span className="text-accent">{money(order.items.reduce((s, i) => s + i.cost * i.quantity, 0), order.currency)}</span>
            </div>
            {order.currency !== "LAK" && (
              <div className="flex justify-between text-xs text-slate-500">
                <span>1 {order.currency} = {order.rate.toLocaleString("en-US")} LAK</span>
                <span>≈ {money(orderTotalLak(order))}</span>
              </div>
            )}
          </div>

          {order.note && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">ໝາຍເຫດໃບສັ່ງຊື້: {order.note}</p>}

          <section>
            <h3 className="mb-2 text-xs font-bold text-slate-700">ປະຫວັດການຮັບເຄື່ອງ ({receipts.length})</h3>
            {receipts.length ? (
              <ol className="space-y-3">
                {receipts.map((r, n) => {
                  const shortLines = r.lines.filter((l) => l.counted < l.expected);
                  return (
                    <li key={r.date + n} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">ຄັ້ງທີ {n + 1}</span>
                        <span className="text-slate-400">{when(r.date)}</span>
                      </div>
                      <ul className="mt-2 space-y-1 text-xs">
                        {r.lines
                          .filter((l) => l.expected > 0 || l.counted > 0)
                          .map((l) => (
                            <li key={l.productId} className="flex flex-wrap items-center gap-x-2">
                              <span className="min-w-0 flex-1 truncate text-slate-700">{nameOf(l.productId)}</span>
                              <span className={l.counted < l.expected ? "text-accent" : "text-emerald-600"}>
                                ນັບໄດ້ {l.counted}/{l.expected}
                              </span>
                              {l.reason && <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-600">{l.reason}</span>}
                            </li>
                          ))}
                      </ul>
                      {r.note && <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">ໝາຍເຫດ: {r.note}</p>}
                      {!shortLines.length && <p className="mt-1 text-[11px] text-emerald-600">ຄົບທຸກລາຍການ</p>}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="rounded-xl bg-slate-50 py-6 text-center text-xs text-slate-400">
                {order.status === "received" ? "ຮັບເຂົ້າສາງທັນທີ (ບໍ່ມີການກວດນັບ)" : "ຍັງບໍ່ໄດ້ຮັບເຄື່ອງ"}
              </p>
            )}
          </section>
        </div>

        {onReceive && order.status !== "received" && (
          <footer className="flex justify-end border-t border-slate-200 px-5 py-3">
            <button
              type="button"
              onClick={onReceive}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <PackageCheck size={15} /> ຮັບເຄື່ອງທີ່ຂາດ
            </button>
          </footer>
        )}
      </div>
    </div>,
    document.body
  );
}

export function ReceiveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
    >
      <PackageCheck size={12} /> ຮັບເຄື່ອງ
    </button>
  );
}

export default function ReceiveOrderModal({ order, onClose }: { order: PurchaseOrder; onClose: () => void }) {
  const { products, receivePurchase } = useInventory();

  const lines = order.items.map((line) => {
    const done = receivedOf(order, line);
    return { line, done, remaining: Math.max(0, line.quantity - done), product: products.find((p) => p.id === line.productId) };
  });

  const [counts, setCounts] = useState<Record<number, string>>(() =>
    Object.fromEntries(lines.map((l) => [l.line.productId, String(l.remaining)]))
  );
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const counted = (id: number) => Math.max(0, Math.round(Number(counts[id]) || 0));
  const reasonOf = (id: number) => reasons[id] ?? shortageReasons[0]!;

  const rows = lines.map((l) => ({ ...l, diff: counted(l.line.productId) - l.remaining }));
  const short = rows.filter((r) => r.diff < 0);
  const over = rows.filter((r) => r.diff > 0);

  const submit = () => {
    const result = receivePurchase(
      order.ref,
      Object.fromEntries(rows.map((r) => [r.line.productId, counted(r.line.productId)])),
      note.trim() || undefined,
      Object.fromEntries(short.map((r) => [r.line.productId, reasonOf(r.line.productId)]))
    );
    if (result) return setError(result);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-accent">
              <ClipboardCheck size={17} /> ກວດນັບເຄື່ອງ
            </h2>
            <p className="text-xs text-slate-400">
              {order.ref}
              {order.supplierName && ` · ${order.supplierName}`}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">ປ້ອນຈຳນວນທີ່ນັບໄດ້ຈິງ — ສະຕ໊ອກຈະເພີ່ມຕາມຈຳນວນນີ້</p>
            <button
              type="button"
              onClick={() => setCounts(Object.fromEntries(lines.map((l) => [l.line.productId, String(l.remaining)])))}
              className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-orange-300"
            >
              ນັບຄົບທັງໝົດ
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 text-left font-medium">ສິນຄ້າ</th>
                  <th className="px-3 py-2.5 text-center font-medium">ສັ່ງ</th>
                  <th className="px-3 py-2.5 text-center font-medium">ຮັບແລ້ວ</th>
                  <th className="px-3 py-2.5 text-center font-medium">ນັບໄດ້</th>
                  <th className="px-3 py-2.5 text-left font-medium">ຜົນ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ line, done, remaining, product, diff }) => (
                  <tr key={line.productId} className="border-t border-slate-100">
                    <td className="px-3 py-2.5">
                      <p className="text-slate-900">{product?.name ?? "ສິນຄ້າຖືກລົບ"}</p>
                      <p className="font-mono text-[11px] text-slate-400">{product?.sku}</p>
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-700">
                      {line.quantity} <span className="text-xs text-slate-400">{product?.unit}</span>
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-400">{done}</td>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="number"
                        min="0"
                        aria-label={`${product?.name ?? line.productId} counted`}
                        value={counts[line.productId] ?? ""}
                        onChange={(e) => {
                          setCounts((c) => ({ ...c, [line.productId]: e.target.value }));
                          setError("");
                        }}
                        className={`w-20 rounded-lg border px-2 py-1.5 text-center font-semibold outline-none focus:ring-2 focus:ring-orange-100 ${
                          diff < 0 ? "border-red-300 text-red-600" : diff > 0 ? "border-amber-300 text-amber-700" : "border-emerald-300 text-emerald-700"
                        }`}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      {remaining === 0 && counted(line.productId) === 0 ? (
                        <span className="text-xs text-slate-400">ຮັບຄົບກ່ອນໜ້ານີ້</span>
                      ) : diff === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                          <CircleCheck size={12} /> ຄົບ
                        </span>
                      ) : diff < 0 ? (
                        <div className="space-y-1">
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-600">ຂາດ {-diff}</span>
                          <select
                            aria-label={`${product?.name ?? line.productId} reason`}
                            value={reasonOf(line.productId)}
                            onChange={(e) => setReasons((r) => ({ ...r, [line.productId]: e.target.value }))}
                            className="block w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none"
                          >
                            {shortageReasons.map((r) => (
                              <option key={r}>{r}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">ເກີນ {diff}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {short.length === 0 && over.length === 0 ? (
            <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              <CircleCheck size={17} /> ເຄື່ອງຄົບຕາມໃບສັ່ງຊື້
            </p>
          ) : (
            <div className="space-y-1 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {short.length > 0 && (
                <p className="flex items-center gap-2 font-medium">
                  <TriangleAlert size={16} /> ເຄື່ອງຍັງບໍ່ຄົບ {short.length} ລາຍການ — ໃບສັ່ງຊື້ຈະຍັງເປີດລໍຖ້າສ່ວນທີ່ຂາດ
                </p>
              )}
              {over.length > 0 && <p className="text-xs text-amber-700">ມີ {over.length} ລາຍການທີ່ນັບໄດ້ເກີນ — ສະຕ໊ອກຈະເພີ່ມຕາມທີ່ນັບໄດ້</p>}
            </div>
          )}

          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="ໝາຍເຫດ (ເຊັ່ນ ກ່ອງເສຍຫາຍ 1 ກ່ອງ)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>

        <footer className="flex flex-col gap-2 border-t border-slate-200 px-5 py-3 sm:flex-row sm:items-center sm:justify-end">
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 sm:mr-auto">{error}</p>}
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-accent hover:bg-orange-50">
            ຍົກເລີກ
          </button>
          <button
            type="button"
            onClick={submit}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <PackageCheck size={15} /> ຮັບເຂົ້າສາງ
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}
