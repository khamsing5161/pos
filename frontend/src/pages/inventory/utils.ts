import type { InventoryProduct, StockInCurrency } from "./types/inventory.types";

export const categoryNames: Record<string, string> = {
  Filter: "ກອງ",
  Brake: "ລະບົບເບຣກ",
  Engine: "ເຄື່ອງຈັກ",
  Oil: "ນ້ຳມັນເຄື່ອງ",
  Electrical: "ລະບົບໄຟ",
  Package: "ຊຸດສິນຄ້າ",
};

export const categoryLabel = (category: string) => categoryNames[category] ?? category;

export const currencySymbols: Record<StockInCurrency, string> = {
  LAK: "₭",
  THB: "฿",
  USD: "$",
  CNY: "¥",
};

export const money = (value: number | undefined, currency: StockInCurrency = "LAK") =>
  `${currencySymbols[currency]}${(Number.isFinite(value) ? (value as number) : 0).toLocaleString("en-US", {
    maximumFractionDigits: currency === "LAK" ? 0 : 2,
  })}`;

export const formatDate = (iso: string) => {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "—";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

export type StockLevel = "negative" | "low" | "ok";

export const stockLevel = (p: InventoryProduct): StockLevel =>
  p.stock < 0 ? "negative" : p.stock === 0 || p.stock <= (p.minStock ?? 0) ? "low" : "ok";

export const locationText = (p: InventoryProduct) =>
  p.locations?.length ? p.locations.map((l) => `${l.name} (${l.quantity})`).join(", ") : "—";

export const categoriesOf = (products: InventoryProduct[]) =>
  [...new Set(products.map((p) => p.category).filter(Boolean))].sort((a, b) =>
    categoryLabel(a).localeCompare(categoryLabel(b))
  );

export const vehicleTypes = ["ລົດໃຫຍ່", "ລົດຈັກ", "ລົດກະບະ", "ລົດບັນທຸກ", "ລົດຕູ້"];
