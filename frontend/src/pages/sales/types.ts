import type { Currency, PaymentMethod, Receipt } from "../pos/types/pos.types";

export interface SalePayment {
  id: string;
  date: string;
  /** Total received in LAK (cash + transfer, change excluded). */
  amount: number;
  method: PaymentMethod;
  /** Cash part in LAK. */
  cash?: number;
  /** Transfer part in LAK. */
  transfer?: number;
  /** Currency the cash was paid in, and the amount in that currency. */
  currency?: Currency;
  cashForeign?: number;
  /** Amount still owed just before this payment. */
  due?: number;
  /** Transfer slip photo (resized data URL). */
  slip?: string;
  note?: string;
  /** True for the payment taken at checkout. */
  atSale?: boolean;
}

export interface PaymentEntry {
  cash: number;
  transfer: number;
  slip?: string;
  note?: string;
  /** New next-payment date when money is still owed. */
  dueDate?: string;
}

export interface Sale extends Receipt {
  cashier: string;
  payments: SalePayment[];
}
