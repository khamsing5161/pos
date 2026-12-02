import { Printer, CheckCircle, X } from "lucide-react";

import type { Receipt } from "../types/pos.types";
import { formatCurrency } from "../data/products";

interface Props {
  receipt: Receipt;
  onClose: () => void;
}

export default function ReceiptModal({ receipt, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Receipt"
        className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-6"
      >
        <div className="mb-5 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle size={22} />
            <span className="font-bold">ຂາຍສຳເລັດ</span>
          </div>

          <button onClick={onClose} aria-label="Close receipt">
            <X size={22} />
          </button>
        </div>

        <div id="receipt-print" className="bg-white p-4 text-sm">
          <div className="text-center">
            <h2 className="text-xl font-bold">AUTO PARTS</h2>

            <p>ໃບຮັບເງິນ</p>

            <p className="mt-3 text-xs text-slate-500">{receipt.id}</p>

            <p className="text-xs text-slate-500">
              {new Date(receipt.date).toLocaleString("lo-LA")}
            </p>
          </div>

          <div className="my-4 space-y-3 border-y border-dashed border-slate-300 py-4">
            {receipt.items.map((item) => (
              <div key={item.product.id} className="flex justify-between gap-3">
                <div>
                  <p>{item.product.name}</p>
                  <p className="text-xs text-slate-500">x {item.quantity}</p>
                </div>

                <span className="whitespace-nowrap">
                  {formatCurrency(item.product.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <span>ລວມລາຄາ</span>
              <span>{formatCurrency(receipt.subtotal)}</span>
            </div>

            <div className="flex justify-between">
              <span>ສ່ວນຫຼຸດ</span>
              <span>{formatCurrency(receipt.discount)}</span>
            </div>

            <div className="flex justify-between font-bold">
              <span>ຍອດຊຳລະ</span>
              <span>{formatCurrency(receipt.total)}</span>
            </div>

            <div className="flex justify-between">
              <span>ການຊຳລະ</span>
              <span>
                {receipt.paymentMethod === "cash" ? "ເງິນສົດ" : "ເງິນໂອນ"}
              </span>
            </div>

            <div className="flex justify-between">
              <span>ຮັບເງິນ</span>
              <span>{formatCurrency(receipt.received)}</span>
            </div>
            <div className="flex justify-between">
              <span>ອາກອນ (VAT 10%)</span>

              <span>{formatCurrency(receipt.vat)}</span>
            </div>

            <div className="flex justify-between">
              <span>ເງິນທອນ</span>
              <span>{formatCurrency(receipt.change)}</span>
            </div>
          </div>

          <p className="mt-6 border-t border-dashed border-slate-300 pt-4 text-center text-xs">
            ຂອບໃຈທີ່ມາອຸດໜູນ
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-white print:hidden"
        >
          <Printer size={20} />
          ພິມໃບບິນ
        </button>

        <button
          onClick={onClose}
          className="mt-3 w-full rounded-xl bg-orange-50 py-3 font-semibold text-orange-600 print:hidden"
        >
          ຂາຍລາຍການໃໝ່
        </button>
      </div>
    </div>
  );
}
