import { createPortal } from "react-dom";
import { Printer, CheckCircle, X, Phone } from "lucide-react";

import type { Currency, PaymentMethod, PaymentType, Receipt } from "../types/pos.types";
import useCustomers from "../../customers/useCustomers";
import { printInNewTab } from "../../../utils/printWindow";
import useSettings from "../../settings/useSettings";

interface Props {
  receipt: Receipt;
  onClose: () => void;
  /** Opened from sales history rather than right after a sale. */
  reprint?: boolean;
}

const methodLabels: Record<PaymentMethod, string> = {
  cash: "ເງິນສົດ",
  transfer: "ເງິນໂອນ",
  mixed: "ເງິນສົດ + ເງິນໂອນ",
};

const typeLabels: Record<PaymentType, string> = {
  full: "ຈ່າຍເຕັມບິນ",
  partial: "ແບ່ງຈ່າຍ",
  debt: "ຕິດໜີ້",
};

const titles: Record<PaymentType, string> = {
  full: "ໃບຮັບເງິນ / RECEIPT",
  partial: "ໃບຮັບເງິນ (ແບ່ງຈ່າຍ) / PARTIAL RECEIPT",
  debt: "ໃບແຈ້ງໜີ້ / INVOICE",
};

const formatDay = (value?: string) => {
  if (!value) return "-";
  const [y, m, d] = value.split("-");
  return y && m && d ? `${d}/${m}/${y}` : value;
};

const currencySymbols: Record<Currency, string> = {
  LAK: "₭",
  THB: "฿",
  USD: "$",
};

const num = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const lak = (value: unknown) => `₭${num(value).toLocaleString("en-US")}`;

const formatDate = (iso: string) => {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");

  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  const cls = bold ? "font-bold text-slate-900" : "text-slate-500";

  return (
    <div className="flex items-center justify-between">
      <span className={cls}>{label}</span>
      <span className={cls}>{value}</span>
    </div>
  );
}

function Check({ checked, label }: { checked: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 text-slate-700">
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-sm border text-[10px] leading-none ${
          checked ? "border-slate-800 bg-slate-800 text-white" : "border-slate-400"
        }`}
      >
        {checked ? "✓" : ""}
      </span>
      {label}
    </div>
  );
}

export default function ReceiptModal({ receipt, onClose, reprint = false }: Props) {
  const { nameOf } = useCustomers();
  const { shop } = useSettings().settings;
  const currency: Currency = receipt.currency ?? "LAK";
  const paidCash = receipt.paymentMethod !== "transfer" && num(receipt.cashLAK) > 0;
  const paidTransfer = receipt.paymentMethod !== "cash" && num(receipt.transferAmount) > 0;
  const foreign = currency !== "LAK" && num(receipt.cashAmount) > 0;
  const type: PaymentType = receipt.paymentType ?? "full";
  const isCredit = type !== "full";

  // Portaled to <body> so print CSS can hide the rest of the app with display:none.
  return createPortal(
    <div
      id="receipt-root"
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 print:static print:block print:bg-transparent print:p-0"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Receipt"
        className="flex max-h-[95vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white print:block print:max-h-none print:max-w-none print:overflow-visible print:rounded-none"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 print:hidden">
          {reprint ? (
            <div className="flex items-center gap-2 text-slate-700">
              <Printer size={20} />
              <span className="font-bold">ພິມໃບບິນ {receipt.id}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle size={22} />
              <span className="font-bold">ຂາຍສຳເລັດ</span>
            </div>
          )}

          <button onClick={onClose} aria-label="Close receipt">
            <X size={22} />
          </button>
        </div>

        <div className="overflow-y-auto bg-slate-100 p-4 print:overflow-visible print:bg-white print:p-0">
          <div
            id="receipt-print"
            className="mx-auto flex min-h-[1000px] w-full max-w-[720px] flex-col bg-white p-10 text-[13px] text-slate-700 shadow print:min-h-0 print:max-w-none print:shadow-none"
          >
            {/* HEADER */}
            <div className="flex items-start justify-between gap-6 border-b-[3px] border-cyan-600 pb-4">
              <div className="flex items-center gap-3">
                {shop.logo ? (
                  <img src={shop.logo} alt="" className="h-20 w-20 shrink-0 rounded-lg object-contain" />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-green-600 text-4xl font-bold text-white">
                    {[...shop.name.trim()][0]?.toUpperCase() ?? ""}
                  </div>
                )}

                <div>
                  <h1 className="text-lg font-bold text-slate-900">{shop.name}</h1>
                  {(shop.phone || shop.taxId) && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      {shop.phone && <Phone size={11} className="text-pink-600" />}
                      {[shop.phone, shop.taxId && `ເລກປະຈຳຕົວຜູ້ເສຍພາສີ: ${shop.taxId}`].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {shop.address && <p className="text-xs text-slate-500">{shop.address}</p>}
                  {shop.hours && <p className="text-xs text-slate-500">{shop.hours}</p>}
                </div>
              </div>

              <div className="text-right">
                <h2 className={`text-base font-bold ${type === "debt" ? "text-accent" : "text-cyan-600"}`}>
                  {titles[type]}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  ເລກທີ / No. <strong className="text-slate-800">{receipt.id}</strong> ·{" "}
                  {formatDate(receipt.date)}
                </p>
              </div>
            </div>

            {/* INFO */}
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="border-b border-slate-200 pb-2 text-xs font-bold text-cyan-600">
                  ຂໍ້ມູນລູກຄ້າ / CUSTOMER
                </p>
                <div className="mt-2 flex gap-10 text-xs">
                  <span className="text-slate-500">ຊື່/Name:</span>
                  <span className="text-slate-800">
                    {nameOf(receipt.customerId)}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3">
                <p className="border-b border-slate-200 pb-2 text-xs font-bold text-cyan-600">
                  ລາຍລະອຽດ / DETAILS
                </p>
                <div className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-xs">
                  <span className="text-slate-500">ປະເພດ/Type:</span>
                  <span className="text-slate-800">{typeLabels[type]}</span>

                  {type !== "debt" && (
                    <>
                      <span className="text-slate-500">ການຊຳລະ/Payment:</span>
                      <span className="text-slate-800">
                        {methodLabels[receipt.paymentMethod] ?? receipt.paymentMethod}
                      </span>
                    </>
                  )}

                  {isCredit && (
                    <>
                      <span className="text-slate-500">ວັນນັດຈ່າຍ/Due:</span>
                      <span className="font-semibold text-accent">{formatDay(receipt.dueDate)}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* ITEMS */}
            <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-xs">
                <thead className="bg-cyan-600 text-white">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-medium">ລຳດັບ</th>
                    <th className="px-3 py-2.5 text-left font-medium">ລາຍການສິນຄ້າ / Items</th>
                    <th className="px-3 py-2.5 text-center font-medium">ຈຳນວນ</th>
                    <th className="px-3 py-2.5 text-right font-medium">ລາຄາ/ໜ່ວຍ</th>
                    <th className="px-3 py-2.5 text-right font-medium">ລາຄາລວມ</th>
                  </tr>
                </thead>
                <tbody>
                  {receipt.items.map((item, index) => (
                    <tr key={`${item.product.id}-${index}`} className="border-t border-slate-100">
                      <td className="px-3 py-2.5 text-slate-400">{index + 1}</td>
                      <td className="px-3 py-2.5 text-slate-800">{item.product.name}</td>
                      <td className="px-3 py-2.5 text-center">{item.quantity}</td>
                      <td className="px-3 py-2.5 text-right">{lak(item.product.price)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                        {lak(num(item.product.price) * num(item.quantity))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="min-h-40" />

            {/* SUMMARY */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="border-b border-slate-200 pb-2 text-xs font-bold text-slate-900">
                  ໄດ້ຮັບຊຳລະເງິນໂດຍ
                </p>
                <div className="mt-3 space-y-2.5 text-xs">
                  <Check checked={paidCash} label="ເງິນສົດ / Cash" />
                  <Check checked={paidTransfer} label="ເງິນໂອນ / Transfer" />
                  {isCredit && <Check checked label="ຕິດໜີ້ / Credit" />}
                  <p className="border-b border-dashed border-slate-300 pb-2 text-slate-400">
                    ຈຳນວນເງິນ / Amount {lak(receipt.received)}
                  </p>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-slate-200 p-4 text-xs">
                <Row label="ລາຄາລວມ / Subtotal" value={lak(receipt.subtotal)} />
                {num(receipt.discount) > 0 && (
                  <Row label="ສ່ວນຫຼຸດ / Discount" value={`-${lak(receipt.discount)}`} />
                )}
                <Row label={`VAT (${receipt.vatRate ?? 10}%)`} value={lak(receipt.vat)} />

                <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                  <span className="font-bold text-slate-900">ຍອດລວມທັງໝົດ / Total</span>
                  <span className="text-base font-bold text-slate-900">{lak(receipt.total)}</span>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <Row label="ຈຳນວນຊຳລະ / Payment:" value={lak(receipt.received)} bold />
                  {foreign && (
                    <p className="mt-1 text-right text-[11px] text-slate-500">
                      ຮັບຊຳລະເປັນ :{" "}
                      <strong className="text-slate-700">
                        {currencySymbols[currency]}
                        {num(receipt.cashAmount).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        {currency}
                      </strong>
                    </p>
                  )}
                </div>

                {num(receipt.change) > 0 && (
                  <Row label="ເງິນທອນ / Change" value={lak(receipt.change)} />
                )}
                {isCredit && (
                  <div className="mt-2 rounded-md bg-red-50 px-3 py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-red-600">ຍອດຄ້າງຊຳລະ / Balance Due</span>
                      <span className="text-base font-bold text-red-600">{lak(receipt.balance)}</span>
                    </div>
                    <p className="mt-1 text-right text-[11px] text-accent">
                      ກຳນົດຈ່າຍ / Due: {formatDay(receipt.dueDate)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {isCredit && (
              <div className="mt-16 grid grid-cols-2 gap-16 text-center text-xs text-slate-500">
                <div>
                  <div className="mx-auto w-48 border-b border-dotted border-slate-400" />
                  <p className="mt-2">ລາຍເຊັນລູກຄ້າ / Customer</p>
                </div>
                <div>
                  <div className="mx-auto w-48 border-b border-dotted border-slate-400" />
                  <p className="mt-2">ລາຍເຊັນຜູ້ຂາຍ / Seller</p>
                </div>
              </div>
            )}

            <div className="flex-1" />

            <p className="mt-16 text-center text-xs font-medium text-slate-700">
              {shop.receiptFooter}
            </p>
          </div>
        </div>

        <div className="flex gap-3 border-t border-slate-200 p-4 print:hidden">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl bg-orange-50 py-3 font-semibold text-orange-600"
          >
            {reprint ? "ປິດ" : "ຂາຍລາຍການໃໝ່"}
          </button>

          <button
            onClick={() => {
              const page = document.getElementById("receipt-print");
              if (page) printInNewTab(page, `ໃບຮັບເງິນ ${receipt.id}`);
              // Printing happens in its own tab, so this popup is no longer needed.
              onClose();
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 text-white"
          >
            <Printer size={20} />
            ພິມໃບບິນ
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
