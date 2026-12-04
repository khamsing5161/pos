
export interface Product {
  id: number;
  sku: string;
  barcode: string;
  oem: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  price: number;
  stock: number;

  type: "product" | "package";

  items?: {
    productId: number;
    quantity: number;
    free?: boolean;
  }[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

// ==============================
// PAYMENT TYPES
// ==============================

export type PaymentMethod =
  | "cash"
  | "transfer"
  | "mixed";

export type PaymentType =
  | "full"
  | "partial"
  | "debt";

export type Currency =
  | "LAK"
  | "THB"
  | "USD";

export type PaymentStatus =
  | "paid"
  | "partial"
  | "unpaid";

// ==============================
// PAYMENT INPUT
// ==============================

export interface PaymentInput {
  customerId: string;

  paymentType: PaymentType;
  paymentMethod: PaymentMethod;

  currency: Currency;
  exchangeRate: number;

  cashAmount: number;
  transferAmount: number;

  dueDate?: string | undefined;
  proofName?: string | undefined;
  /** Transfer slip photo (resized data URL). */
  proofImage?: string | undefined;
}

// ==============================
// RECEIPT
// ==============================

export interface Receipt {
  id: string;
  date: string;

  customerId: string;

  items: CartItem[];

  subtotal: number;
  discount: number;
  /** VAT percent at the time of sale (older bills: 10). */
  vatRate?: number;
  vat: number;
  total: number;

  paymentType: PaymentType;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;

  currency: Currency;
  exchangeRate: number;

  cashAmount: number;
  cashLAK: number;
  transferAmount: number;

  received: number;
  change: number;
  balance: number;

  dueDate?: string | undefined;
  proofName?: string | undefined;
  proofImage?: string | undefined;
}

// ==============================
// DATE HELPER
// ==============================

export function getLocalDate(
  offsetDays = 0
): string {
  const date = new Date();

  date.setDate(
    date.getDate() + offsetDays
  );

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isValidDueDate(
  value?: string
): boolean {
  if (
    !value ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00Z`
  );

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    value >= getLocalDate()
  );
}

// ==============================
// CALCULATE PAYMENT
// ==============================

/** Smallest note given back as change (LAK). */
export const CHANGE_STEP = 1000;

export function calculatePayment(
  total: number,
  input: PaymentInput
) {
  const isDebt =
    input.paymentType === "debt";

  const usesCash =
    !isDebt &&
    input.paymentMethod !== "transfer";

  const usesTransfer =
    !isDebt &&
    input.paymentMethod !== "cash";

  const rate =
    input.currency === "LAK"
      ? 1
      : input.exchangeRate;

  // Validate cash

  const validCash =
    !usesCash ||
    (
      Number.isFinite(input.cashAmount) &&
      input.cashAmount >= 0 &&
      Number.isFinite(rate) &&
      rate > 0
    );

  // Validate transfer

  const validTransfer =
    !usesTransfer ||
    (
      Number.isFinite(input.transferAmount) &&
      input.transferAmount >= 0
    );

  // Convert to LAK

  const cashLAK =
    usesCash && validCash
      ? Math.round(
          input.cashAmount * rate
        )
      : 0;

  const transferLAK =
    usesTransfer && validTransfer
      ? Math.round(input.transferAmount)
      : 0;

  const received =
    cashLAK + transferLAK;

  // Change is given in whole ₭1,000 notes: anything below that is rounded off (the shop keeps it).
  const exactChange = Math.max(
    0,
    received - total
  );

  const change =
    Math.floor(exactChange / CHANGE_STEP) * CHANGE_STEP;

  const roundedOff = exactChange - change;

  const balance = Math.max(
    0,
    total - received
  );

  // Payment status

  const paymentStatus: PaymentStatus =
    balance === 0
      ? "paid"
      : received > 0
        ? "partial"
        : "unpaid";

  // Validate payment type

  const validType =
    input.paymentType === "full"
      ? received >= total
      : input.paymentType === "partial"
        ? received > 0 &&
          received < total
        : received === 0 &&
          total > 0;

  // Require customer for credit sales

  const validCustomer =
    input.paymentType === "full" ||
    (
      Boolean(input.customerId.trim()) &&
      input.customerId !== "walkin"
    );

  // Validate due date

  const validDate =
    input.paymentType === "full" ||
    isValidDueDate(input.dueDate);

  // Mixed payment

  const validMethod =
    isDebt ||
    input.paymentMethod !== "mixed" ||
    (
      cashLAK > 0 &&
      transferLAK > 0
    );

  // No change from excess transfer

  const validChange =
    transferLAK <= total &&
    change <= cashLAK;

  const valid =
    Number.isFinite(total) &&
    total >= 0 &&
    Number.isFinite(received) &&
    validCash &&
    validTransfer &&
    validType &&
    validCustomer &&
    validDate &&
    validMethod &&
    validChange;

  return {
    cashLAK,
    transferLAK,
    received,
    change,
    roundedOff,
    balance,
    paymentStatus,
    valid,
  };
}
