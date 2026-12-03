
import type { Currency, Product } from "../../pos/types/pos.types";

export interface StockLocation {
  name: string;
  quantity: number;
}

export interface InventoryProduct extends Product {
  image?: string;
  partsNumber?: string;

  grade?: string;
  vehicleYear?: string;
  vehicleType?: string;

  unit?: string;
  locations?: StockLocation[];

  cost?: number;
  wholesalePrice?: number;

  minStock?: number;

  priceLevel1?: number;
  priceLevel2?: number;
  priceLevel3?: number;
  priceLevel4?: number;

  createdAt?: string;
  updatedAt?: string;

  packageType?: PackageType;
  discountType?: "percent" | "amount";
  discountValue?: number;
  startDate?: string;
  endDate?: string;
  usesPerCycle?: number;
  cycleDays?: number;
  usageLimit?: number;
  active?: boolean;
}

export type PackageType = "buyget" | "combo" | "campaign" | "monthly";

export interface PackageInput {
  name: string;
  barcode: string;
  packageType: PackageType;
  items: { productId: number; quantity: number; free?: boolean }[];
  discountType: "percent" | "amount";
  discountValue: number;
  startDate?: string;
  endDate?: string;
  usesPerCycle?: number;
  cycleDays?: number;
  usageLimit?: number;
}

export type ProductInput = Omit<InventoryProduct, "id" | "stock" | "type" | "items">;

export type StockStatus = "all" | "low" | "negative";

export type AdjustmentMode = "subtract" | "add" | "set";

export type StockInCurrency = Currency | "CNY";

export interface StockMovement {
  id: string;
  ref: string;
  productId: number;

  type: "in" | "sale" | "count";

  /** Signed change applied to stock. */
  quantity: number;
  before: number;
  after: number;

  unitPrice: number;
  currency: StockInCurrency;

  supplier?: string;
  customerId?: string;
  reason?: string;
  note?: string;

  date: string;
}

export interface StockInLine {
  productId: number;
  quantity: number;
  cost: number;
  /** Units counted into stock so far (purchase orders only). */
  received?: number;
}

export interface PurchaseOrder {
  ref: string;
  supplierId?: string;
  supplierName: string;
  currency: StockInCurrency;
  /** LAK per unit of `currency`; 1 for LAK. */
  rate: number;
  note: string;
  items: StockInLine[];
  /** partial = some goods counted in, the rest still expected. */
  status: "pending" | "partial" | "received";
  createdAt: string;
  receivedAt?: string;
  /** One entry per time goods were counted in. */
  receipts?: OrderReceipt[];
}

export interface OrderReceipt {
  date: string;
  note?: string;
  lines: {
    productId: number;
    /** Units still expected before this count. */
    expected: number;
    counted: number;
    /** Why fewer arrived than expected. */
    reason?: string;
  }[];
}

export const orderTotalLak = (o: PurchaseOrder) =>
  Math.round(o.items.reduce((s, i) => s + i.quantity * i.cost, 0) * o.rate);

export interface StockInInput {
  supplierId?: string;
  supplier: string;
  currency: StockInCurrency;
  rate: number;
  note: string;
  items: StockInLine[];
}

export interface AdjustmentLine {
  productId: number;
  mode: AdjustmentMode;
  quantity: number;
  reason: string;
}

export interface SaleLine {
  productId: number;
  quantity: number;
  unitPrice: number;
}
