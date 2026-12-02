
import type { Product } from "../../pos/types/pos.types";

export interface StockLocation {
  id: string;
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
  location?: string;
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
}

export type StockStatus =
  | "all"
  | "low"
  | "out"
  | "available";

export type AdjustmentType =
  | "add"
  | "subtract"
  | "set";

export interface StockMovement {
  id: string;
  productId: number;
  productName: string;

  type: "in" | "out" | "adjustment";

  beforeStock: number;
  afterStock: number;
  quantity: number;

  note: string;
  date: string;
}

export interface StockAdjustmentItem {
  productId: number;
  type: AdjustmentType;
  quantity: number;
  reason: string;
}

export interface StockInItem {
  productId: number;
  quantity: number;
  cost: number;
}
