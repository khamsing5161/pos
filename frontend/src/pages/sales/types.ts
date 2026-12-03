import type { PaymentMethod, Receipt } from "../pos/types/pos.types";

export interface SalePayment {
  id: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  note?: string;
}

export interface Sale extends Receipt {
  cashier: string;
  payments: SalePayment[];
}
