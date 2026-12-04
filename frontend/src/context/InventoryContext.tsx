import { createContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { products as seedProducts } from "../pages/pos/data/products";
import { packagePricing } from "../pages/package/utils";
import type {
  AdjustmentLine,
  InventoryProduct,
  PackageInput,
  OrderReceipt,
  ProductInput,
  PurchaseOrder,
  SaleLine,
  StockInInput,
  StockMovement,
} from "../pages/inventory/types/inventory.types";

const PRODUCTS_KEY = "flowpos-inventory-products-v1";
const MOVEMENTS_KEY = "flowpos-inventory-movements-v1";
const ORDERS_KEY = "flowpos-purchase-orders-v1";

export interface InventoryStore {
  products: InventoryProduct[];
  movements: StockMovement[];

  nextSku: () => string;
  addProduct: (input: ProductInput) => string | null;
  updateProduct: (id: number, input: ProductInput) => string | null;
  deleteProduct: (id: number) => string | null;
  importProducts: (rows: ProductInput[]) => { added: number; updated: number };

  orders: PurchaseOrder[];
  stockIn: (input: StockInInput, receiveNow?: boolean) => string;
  /** Counts goods into stock; returns an error message or null. */
  receivePurchase: (
    ref: string,
    counts: Record<number, number>,
    note?: string,
    reasons?: Record<number, string>
  ) => string | null;
  adjustStock: (lines: AdjustmentLine[], note: string) => string;
  recordSale: (ref: string, lines: SaleLine[], customerId?: string) => void;

  nextPackageCode: () => string;
  savePackage: (input: PackageInput, id?: number) => string | null;
  setPackageActive: (id: number, active: boolean) => void;
  setBarcode: (id: number, barcode: string) => string | null;
}

export const InventoryContext = createContext<InventoryStore | null>(null);

const seed = (): InventoryProduct[] =>
  seedProducts.map((p) =>
    p.type === "package"
      ? { ...p, unit: "ຊຸດ", packageType: "combo", discountType: "amount", discountValue: 26000, active: true }
      : { ...p, unit: "ອັນ", cost: Math.round(p.price * 0.7), minStock: 5, locations: [] }
  );

function load<T>(key: string, fallback: () => T): T {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const data = JSON.parse(saved);
      if (Array.isArray(data)) return data as T;
    }
  } catch {
    // storage unavailable or corrupt: start from defaults
  }
  return fallback();
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota exceeded (large images) or storage blocked
  }
}

const uid = () => crypto.randomUUID().slice(0, 8).toUpperCase();

const clean = (input: ProductInput): ProductInput => ({
  ...input,
  sku: input.sku.trim(),
  name: input.name.trim(),
  barcode: (input.barcode ?? "").trim(),
  oem: input.oem ?? "",
  category: (input.category ?? "").trim(),
  brand: (input.brand ?? "").trim(),
  model: (input.model ?? "").trim(),
});

export default function InventoryProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<InventoryProduct[]>(() => load(PRODUCTS_KEY, seed));
  const [movements, setMovements] = useState<StockMovement[]>(() => load(MOVEMENTS_KEY, () => []));

  // Package prices follow their components' current prices.
  const products = useMemo(
    () => stored.map((p) => (p.type === "package" ? { ...p, price: packagePricing(p, stored).price } : p)),
    [stored]
  );

  const [orders, setOrders] = useState<PurchaseOrder[]>(() => load(ORDERS_KEY, () => []));

  useEffect(() => save(ORDERS_KEY, orders), [orders]);
  useEffect(() => save(PRODUCTS_KEY, stored), [stored]);
  useEffect(() => save(MOVEMENTS_KEY, movements), [movements]);

  const validate = (input: ProductInput, excludeId?: number): string | null => {
    if (!input.sku.trim()) return "ກະລຸນາປ້ອນລະຫັດສິນຄ້າ (SKU)";
    if (!input.name.trim()) return "ກະລຸນາປ້ອນຊື່ສິນຄ້າ";
    if (!Number.isFinite(input.price) || input.price < 0) return "ລາຄາຂາຍບໍ່ຖືກຕ້ອງ";

    const sku = input.sku.trim().toLowerCase();
    const barcode = (input.barcode ?? "").trim();

    const duplicate = products.find(
      (p) =>
        p.id !== excludeId &&
        (p.sku.trim().toLowerCase() === sku || (barcode !== "" && p.barcode.trim() === barcode))
    );

    if (duplicate) return `SKU ຫຼື Barcode ຊ້ຳກັບ ${duplicate.sku}`;
    return null;
  };

  const nextSku = () => {
    const max = products.reduce((n, p) => {
      const m = /^PD-(\d+)$/.exec(p.sku);
      return m ? Math.max(n, Number(m[1])) : n;
    }, 0);
    return `PD-${String(max + 1).padStart(4, "0")}`;
  };

  const addProduct = (input: ProductInput) => {
    const error = validate(input);
    if (error) return error;

    const now = new Date().toISOString();

    setStored((prev) => [
      {
        ...clean(input),
        id: Math.max(Date.now(), ...prev.map((p) => p.id + 1)),
        stock: 0,
        type: "product",
        createdAt: now,
        updatedAt: now,
      },
      ...prev,
    ]);

    return null;
  };

  const updateProduct = (id: number, input: ProductInput) => {
    const error = validate(input, id);
    if (error) return error;

    setStored((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, ...clean(input), id, updatedAt: new Date().toISOString() } : p
      )
    );

    return null;
  };

  const deleteProduct = (id: number) => {
    const packages = products.filter(
      (p) => p.type === "package" && p.items?.some((item) => item.productId === id)
    );
    if (packages.length)
      return `ລົບບໍ່ໄດ້: ສິນຄ້ານີ້ຢູ່ໃນ Package ${packages.map((p) => `"${p.name}"`).join(", ")} · ກະລຸນາເອົາອອກຈາກ Package ຫຼື ລົບ Package ກ່ອນ`;

    setStored((prev) => prev.filter((p) => p.id !== id));
    return null;
  };

  const importProducts = (rows: ProductInput[]) => {
    let added = 0;
    let updated = 0;
    const next = [...products];
    let nextId = Math.max(Date.now(), ...next.map((p) => p.id + 1));
    const now = new Date().toISOString();

    for (const raw of rows) {
      const row = clean(raw);
      if (!row.sku || !row.name) continue;

      const index = next.findIndex((p) => p.sku.toLowerCase() === row.sku.toLowerCase());

      if (index >= 0) {
        next[index] = { ...next[index]!, ...row, updatedAt: now };
        updated++;
      } else {
        next.unshift({ ...row, id: nextId++, stock: 0, type: "product", createdAt: now, updatedAt: now });
        added++;
      }
    }

    setStored(next);
    return { added, updated };
  };

  /** Adds counted units of an order to stock; `counts` maps productId → units. */
  const applyOrder = (order: PurchaseOrder, counts: Record<number, number>, date: string, note?: string) => {
    const added: StockMovement[] = [];
    const next = products.map((p) => ({ ...p }));

    for (const line of order.items) {
      const qty = Math.round(counts[line.productId] ?? 0);
      const product = next.find((p) => p.id === line.productId);
      if (!product || qty <= 0) continue;

      const before = product.stock;
      product.stock = before + qty;
      if (order.rate > 0) product.cost = Math.round(line.cost * order.rate);

      added.push({
        id: uid(),
        ref: order.ref,
        productId: product.id,
        type: "in",
        quantity: qty,
        before,
        after: product.stock,
        unitPrice: line.cost,
        currency: order.currency,
        supplier: order.supplierName || undefined,
        note: note || order.note || undefined,
        date,
      });
    }

    setStored(next);
    setMovements((prev) => [...added, ...prev]);
  };

  const stockIn = (input: StockInInput, receiveNow = true) => {
    const date = new Date().toISOString();
    const order: PurchaseOrder = {
      ref: `PO-${new Date().getFullYear()}-${uid()}`,
      supplierId: input.supplierId,
      supplierName: input.supplier,
      currency: input.currency,
      rate: input.currency === "LAK" ? 1 : input.rate,
      note: input.note,
      items: input.items
        .filter((i) => i.quantity > 0)
        .map((i) => ({ ...i, received: receiveNow ? i.quantity : 0 })),
      status: receiveNow ? "received" : "pending",
      createdAt: date,
      receivedAt: receiveNow ? date : undefined,
    };

    if (receiveNow) {
      applyOrder(order, Object.fromEntries(order.items.map((i) => [i.productId, i.quantity])), date);
    }
    setOrders((prev) => [order, ...prev]);
    return order.ref;
  };

  const receivePurchase = (
    ref: string,
    counts: Record<number, number>,
    note?: string,
    reasons: Record<number, string> = {}
  ) => {
    const order = orders.find((o) => o.ref === ref);
    if (!order || order.status === "received") return "ໃບສັ່ງຊື້ນີ້ຮັບຄົບແລ້ວ";

    const clean = Object.fromEntries(
      Object.entries(counts).map(([id, n]) => [Number(id), Math.max(0, Math.round(Number(n) || 0))])
    ) as Record<number, number>;
    if (!Object.values(clean).some((n) => n > 0)) return "ກະລຸນາປ້ອນຈຳນວນທີ່ນັບໄດ້";

    const date = new Date().toISOString();
    applyOrder(order, clean, date, note);

    const receipt: OrderReceipt = {
      date,
      note,
      lines: order.items.map((i) => {
        const expected = Math.max(0, i.quantity - (i.received ?? 0));
        const counted = clean[i.productId] ?? 0;
        return {
          productId: i.productId,
          expected,
          counted,
          reason: counted < expected ? reasons[i.productId] || undefined : undefined,
        };
      }),
    };

    const items = order.items.map((i) => ({ ...i, received: (i.received ?? 0) + (clean[i.productId] ?? 0) }));
    const complete = items.every((i) => i.received >= i.quantity);

    setOrders((prev) =>
      prev.map((o) =>
        o.ref === ref
          ? {
              ...o,
              items,
              status: complete ? "received" : "partial",
              receivedAt: date,
              receipts: [...(o.receipts ?? []), receipt],
            }
          : o
      )
    );
    return null;
  };

  const adjustStock = (lines: AdjustmentLine[], note: string) => {
    const ref = `SC-${new Date().getFullYear()}-${uid()}`;
    const date = new Date().toISOString();
    const added: StockMovement[] = [];
    const next = products.map((p) => ({ ...p }));

    for (const line of lines) {
      const product = next.find((p) => p.id === line.productId);
      if (!product || !Number.isFinite(line.quantity) || line.quantity < 0) continue;

      const before = product.stock;
      const after =
        line.mode === "set"
          ? line.quantity
          : line.mode === "add"
            ? before + line.quantity
            : before - line.quantity;

      if (after === before) continue;
      product.stock = after;

      added.push({
        id: uid(),
        ref,
        productId: product.id,
        type: "count",
        quantity: after - before,
        before,
        after,
        unitPrice: product.cost ?? 0,
        currency: "LAK",
        reason: line.reason || undefined,
        note: note || undefined,
        date,
      });
    }

    setStored(next);
    setMovements((prev) => [...added, ...prev]);
    return ref;
  };

  // Package lines are logged for sales history only; their stock lives in the component products.
  const recordSale = (ref: string, lines: SaleLine[], customerId?: string) => {
    const date = new Date().toISOString();
    const added: StockMovement[] = [];
    const next = stored.map((p) => ({ ...p }));

    for (const line of lines) {
      const product = next.find((p) => p.id === line.productId);
      if (!product) continue;

      const isPackage = product.type === "package";
      const before = product.stock;
      if (!isPackage) product.stock = before - line.quantity;

      added.push({
        id: uid(),
        ref,
        productId: product.id,
        type: "sale",
        quantity: -line.quantity,
        before,
        after: product.stock,
        unitPrice: line.unitPrice,
        currency: "LAK",
        customerId,
        date,
      });
    }

    setStored(next);
    setMovements((prev) => [...added, ...prev]);
  };

  const nextPackageCode = () => {
    const max = stored.reduce((n, p) => {
      const m = /^PKG-(\d+)$/.exec(p.sku);
      return m ? Math.max(n, Number(m[1])) : n;
    }, 0);
    return `PKG-${String(max + 1).padStart(3, "0")}`;
  };

  const savePackage = (input: PackageInput, id?: number) => {
    const name = input.name.trim();
    const barcode = input.barcode.trim();
    const items = input.items.filter((i) => i.quantity > 0);

    if (!name) return "ກະລຸນາປ້ອນຊື່ Package";
    if (!items.some((i) => !i.free)) {
      return input.packageType === "buyget" ? "ກະລຸນາເລືອກສິນຄ້າຫຼັກ (ຕ້ອງຊື້)" : "ກະລຸນາເລືອກສິນຄ້າໃນ Package";
    }
    if (input.packageType === "buyget" && !items.some((i) => i.free)) return "ກະລຸນາເລືອກສິນຄ້າແຖມ";
    if (!Number.isFinite(input.discountValue) || input.discountValue < 0) return "ສ່ວນຫຼຸດບໍ່ຖືກຕ້ອງ";
    if (input.discountType === "percent" && input.discountValue > 100) return "ສ່ວນຫຼຸດຕ້ອງບໍ່ເກີນ 100%";

    if (input.packageType === "campaign") {
      if (!input.startDate || !input.endDate) return "ກະລຸນາເລືອກວັນເລີ່ມ ແລະ ວັນສິ້ນສຸດ";
      if (input.endDate < input.startDate) return "ວັນສິ້ນສຸດຕ້ອງຫຼັງວັນເລີ່ມ";
    }
    if (input.packageType === "monthly" && (!(input.usesPerCycle! >= 1) || !(input.cycleDays! >= 1))) {
      return "ກະລຸນາປ້ອນຈຳນວນຄັ້ງ ແລະ ໄລຍະໝູນວຽນ";
    }

    const duplicate = barcode && stored.find((p) => p.id !== id && p.barcode.trim() === barcode);
    if (duplicate) return `ບາໂຄດຊ້ຳກັບ ${duplicate.sku}`;

    const now = new Date().toISOString();
    const fields = {
      name,
      barcode,
      items,
      packageType: input.packageType,
      discountType: input.discountType,
      discountValue: input.discountValue,
      startDate: input.packageType === "campaign" ? input.startDate : undefined,
      endDate: input.packageType === "campaign" ? input.endDate : undefined,
      usesPerCycle: input.packageType === "monthly" ? input.usesPerCycle : undefined,
      cycleDays: input.packageType === "monthly" ? input.cycleDays : undefined,
      usageLimit: input.usageLimit && input.usageLimit > 0 ? input.usageLimit : undefined,
      updatedAt: now,
    };
    const price = packagePricing({ ...fields, price: 0 }, stored).price;

    if (id !== undefined) {
      setStored((prev) => prev.map((p) => (p.id === id ? { ...p, ...fields, price } : p)));
    } else {
      setStored((prev) => [
        {
          ...fields,
          id: Math.max(Date.now(), ...prev.map((p) => p.id + 1)),
          sku: nextPackageCode(),
          oem: "-",
          category: "Package",
          brand: "",
          model: "",
          price,
          stock: 0,
          unit: "ຊຸດ",
          type: "package",
          active: true,
          createdAt: now,
        },
        ...prev,
      ]);
    }

    return null;
  };

  const setPackageActive = (id: number, active: boolean) =>
    setStored((prev) => prev.map((p) => (p.id === id ? { ...p, active } : p)));

  const setBarcode = (id: number, value: string) => {
    const barcode = value.trim();
    if (/\s/.test(barcode)) return "ບາໂຄ້ດຫ້າມມີຍະຫວ່າງ";

    const duplicate = barcode && stored.find((p) => p.id !== id && p.barcode.trim() === barcode);
    if (duplicate) return `ບາໂຄ້ດຊ້ຳກັບ ${duplicate.sku} (${duplicate.name})`;

    setStored((prev) =>
      prev.map((p) => (p.id === id ? { ...p, barcode, updatedAt: new Date().toISOString() } : p))
    );
    return null;
  };

  return (
    <InventoryContext.Provider
      value={{
        products,
        movements,
        nextSku,
        addProduct,
        updateProduct,
        deleteProduct,
        importProducts,
        orders,
        stockIn,
        receivePurchase,
        adjustStock,
        recordSale,
        nextPackageCode,
        savePackage,
        setPackageActive,
        setBarcode,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}
