import { getLocalDate } from "../pos/types/pos.types";
import type { InventoryProduct, PackageType, StockMovement } from "../inventory/types/inventory.types";

export const packageTypes: { value: PackageType; label: string }[] = [
  { value: "buyget", label: "ຊື້ແຖມ" },
  { value: "combo", label: "ຄອມໂບ" },
  { value: "campaign", label: "ແຄມເປນ" },
  { value: "monthly", label: "ລາຍເດືອນ" },
];

export const packageTypeLabel = (type?: PackageType) =>
  packageTypes.find((t) => t.value === type)?.label ?? "ຄອມໂບ";

export const discountText = (p: InventoryProduct) =>
  !p.discountValue
    ? "—"
    : p.discountType === "amount"
      ? `ຫຼຸດ ₭${p.discountValue.toLocaleString("en-US")}`
      : `ຫຼຸດ ${p.discountValue}%`;

/** Normal price counts every item; the package price charges only paid (non-free) items, minus the discount. */
export function packagePricing(
  pkg: Pick<InventoryProduct, "items" | "discountType" | "discountValue" | "packageType" | "price">,
  products: InventoryProduct[]
) {
  const priceOf = (id: number) => products.find((p) => p.id === id && p.type === "product")?.price ?? 0;
  const items = pkg.items ?? [];

  const normal = items.reduce((sum, i) => sum + priceOf(i.productId) * i.quantity, 0);

  // Packages saved before package types existed keep their fixed price.
  if (!pkg.packageType) {
    const saving = Math.max(0, normal - pkg.price);
    return { normal, price: pkg.price, saving, percent: normal ? Math.round((saving / normal) * 100) : 0 };
  }

  const paid = items.filter((i) => !i.free).reduce((sum, i) => sum + priceOf(i.productId) * i.quantity, 0);
  const value = Math.max(0, pkg.discountValue ?? 0);
  const discount = pkg.discountType === "amount" ? value : Math.round((paid * Math.min(value, 100)) / 100);
  const price = Math.max(0, paid - discount);
  const saving = Math.max(0, normal - price);

  return { normal, price, saving, percent: normal ? Math.round((saving / normal) * 100) : 0 };
}

export const soldCount = (pkgId: number, movements: StockMovement[]) =>
  movements
    .filter((m) => m.productId === pkgId && m.type === "sale")
    .reduce((sum, m) => sum + Math.abs(m.quantity), 0);

export type PackageStatus = "active" | "inactive" | "upcoming" | "expired" | "soldout";

export function packageStatus(pkg: InventoryProduct, movements: StockMovement[], today = getLocalDate()): PackageStatus {
  if (pkg.active === false) return "inactive";
  if (pkg.packageType === "campaign") {
    if (pkg.startDate && today < pkg.startDate) return "upcoming";
    if (pkg.endDate && today > pkg.endDate) return "expired";
  }
  if (pkg.usageLimit && soldCount(pkg.id, movements) >= pkg.usageLimit) return "soldout";
  return "active";
}

export const statusStyles: Record<PackageStatus, { label: string; className: string }> = {
  active: { label: "ໃຊ້ງານ", className: "text-emerald-600" },
  inactive: { label: "ປິດ", className: "text-slate-400" },
  upcoming: { label: "ຍັງບໍ່ເລີ່ມ", className: "text-sky-600" },
  expired: { label: "ໝົດອາຍຸ", className: "text-accent" },
  soldout: { label: "ຄົບຈຳນວນ", className: "text-amber-600" },
};

/** EAN-13 with a valid check digit, using the 885 prefix the shop's existing barcodes use. */
export function generateBarcode() {
  const body = "885" + Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join("");
  const sum = [...body].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return body + ((10 - (sum % 10)) % 10);
}
