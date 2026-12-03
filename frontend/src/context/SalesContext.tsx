import { createContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { PaymentMethod, Receipt } from "../pages/pos/types/pos.types";
import type { Sale } from "../pages/sales/types";

const SALES_KEY = "flowpos-sales-v1";

export interface SalesStore {
  sales: Sale[];
  findSale: (id: string) => Sale | undefined;
  /** Next bill number for the given date, e.g. RV-2612-0012. */
  nextReceiptId: (date?: Date) => string;
  addSale: (receipt: Receipt, cashier: string) => void;
  recordPayment: (id: string, amount: number, method: PaymentMethod, note?: string) => string | null;
}

export const SalesContext = createContext<SalesStore | null>(null);

function load(): Sale[] {
  try {
    const data = JSON.parse(localStorage.getItem(SALES_KEY) ?? "null");
    if (Array.isArray(data)) return data as Sale[];
  } catch {
    // storage unavailable or corrupt
  }
  return [];
}

export default function SalesProvider({ children }: { children: ReactNode }) {
  const [sales, setSales] = useState<Sale[]>(load);

  useEffect(() => {
    try {
      localStorage.setItem(SALES_KEY, JSON.stringify(sales));
    } catch {
      // quota exceeded or storage blocked
    }
  }, [sales]);

  const findSale = (id: string) => sales.find((s) => s.id === id);

  const nextReceiptId = (date = new Date()) => {
    const prefix = `RV-${String(date.getFullYear()).slice(2)}${String(date.getMonth() + 1).padStart(2, "0")}-`;
    const max = sales.reduce((n, s) => (s.id.startsWith(prefix) ? Math.max(n, Number(s.id.slice(prefix.length)) || 0) : n), 0);
    return `${prefix}${String(max + 1).padStart(4, "0")}`;
  };

  const addSale = (receipt: Receipt, cashier: string) => {
    const paid = Math.min(receipt.total, receipt.received);
    const sale: Sale = {
      ...receipt,
      // Product photos are dropped from the stored copy to keep browser storage small.
      items: receipt.items.map((i) => ({ ...i, product: { ...i.product, image: undefined } as typeof i.product })),
      cashier,
      payments:
        paid > 0 ? [{ id: crypto.randomUUID(), date: receipt.date, amount: paid, method: receipt.paymentMethod }] : [],
    };
    setSales((prev) => [sale, ...prev]);
  };

  const recordPayment = (id: string, amount: number, method: PaymentMethod, note?: string) => {
    const sale = findSale(id);
    if (!sale) return "ບໍ່ພົບບິນ";
    if (!Number.isFinite(amount) || amount <= 0) return "ກະລຸນາປ້ອນຈຳນວນເງິນ";
    if (amount > sale.balance) return `ຈຳນວນເງິນເກີນຍອດຄ້າງ (${sale.balance.toLocaleString("en-US")})`;

    const amt = Math.round(amount);
    setSales((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const balance = s.balance - amt;
        return {
          ...s,
          received: s.received + amt,
          balance,
          paymentStatus: balance === 0 ? "paid" : "partial",
          payments: [...s.payments, { id: crypto.randomUUID(), date: new Date().toISOString(), amount: amt, method, note }],
        };
      })
    );
    return null;
  };

  return (
    <SalesContext.Provider value={{ sales, findSale, nextReceiptId, addSale, recordPayment }}>{children}</SalesContext.Provider>
  );
}
