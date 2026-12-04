import { useEffect, useMemo, useRef, useState } from "react";

import useInventory from "../../inventory/hooks/useInventory";
import useSales from "../../sales/useSales";
import { stockLevel } from "../../inventory/utils";
import type { InventoryProduct } from "../../inventory/types/inventory.types";
import type { Sale } from "../../sales/types";

export const formatCurrency = (value: number) => `${Math.round(value).toLocaleString("en-US")} ₭`;

export const laoDaysShort = ["ອາທິດ", "ຈັນ", "ອັງຄານ", "ພຸດ", "ພະຫັດ", "ສຸກ", "ເສົາ"];

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const saleDay = (s: Sale) => {
  const d = new Date(s.date);
  return Number.isFinite(d.getTime()) ? dayKey(d) : "";
};

/** Percent change, or null when there is nothing to compare against. */
export const changePct = (now: number, before: number) => (before > 0 ? ((now - before) / before) * 100 : null);

export interface DayPoint {
  key: string;
  label: string;
  sales: number;
  profit: number;
  bills: number;
}

export default function useDashboardData() {
  const { products, orders } = useInventory();
  const { sales } = useSales();

  return useMemo(() => {
    const byId = new Map<number, InventoryProduct>(products.map((p) => [p.id, p]));

    // Cost of one unit; a package costs what its (paid and free) items cost.
    const unitCost = (id: number, depth = 0): number => {
      const p = byId.get(id);
      if (!p) return 0;
      if (p.type === "package" && p.items?.length && depth < 3)
        return p.items.reduce((sum, i) => sum + unitCost(i.productId, depth + 1) * i.quantity, 0);
      return p.cost ?? 0;
    };

    const profitOf = (s: Sale) =>
      s.subtotal - s.discount - s.items.reduce((sum, i) => sum + unitCost(i.product.id) * i.quantity, 0);

    // Totals per day for the last 30 days (oldest first).
    const days: DayPoint[] = [];
    const index = new Map<string, DayPoint>();
    for (let offset = 29; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const point = {
        key: dayKey(d),
        label: offset < 7 ? laoDaysShort[d.getDay()] : `${d.getDate()}/${d.getMonth() + 1}`,
        sales: 0,
        profit: 0,
        bills: 0,
      };
      days.push(point);
      index.set(point.key, point);
    }

    for (const s of sales) {
      const point = index.get(saleDay(s));
      if (!point) continue;
      point.sales += s.total;
      point.profit += profitOf(s);
      point.bills += 1;
    }

    const today = days[days.length - 1];
    const yesterday = days[days.length - 2];

    // Best sellers over the last 30 days, by units sold.
    const sold = new Map<number, { id: number; name: string; sku: string; qty: number; revenue: number }>();
    for (const s of sales) {
      if (!index.has(saleDay(s))) continue;
      for (const i of s.items) {
        const row = sold.get(i.product.id) ?? { id: i.product.id, name: i.product.name, sku: i.product.sku, qty: 0, revenue: 0 };
        row.qty += i.quantity;
        row.revenue += i.product.price * i.quantity;
        sold.set(i.product.id, row);
      }
    }
    const bestSelling = [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);

    const unpaid = sales.filter((s) => s.balance > 0);
    const todayKey = today.key;
    const stockItems = products.filter((p) => p.type === "product");
    const lowStock = stockItems
      .filter((p) => stockLevel(p) !== "ok")
      .sort((a, b) => a.stock - (a.minStock ?? 0) - (b.stock - (b.minStock ?? 0)));

    return {
      days,
      today,
      yesterday,
      bestSelling,
      recentSales: [...sales].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
      receivable: unpaid.reduce((sum, s) => sum + s.balance, 0),
      unpaidCount: unpaid.length,
      overdueCount: unpaid.filter((s) => s.dueDate && s.dueDate < todayKey).length,
      stockUnits: stockItems.reduce((sum, p) => sum + Math.max(0, p.stock), 0),
      stockValue: stockItems.reduce((sum, p) => sum + Math.max(0, p.stock) * (p.cost ?? 0), 0),
      productCount: stockItems.length,
      lowStock,
      pendingOrders: orders.filter((o) => o.status !== "received").length,
    };
  }, [products, orders, sales]);
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Animates a number from its previous value to `target` (ease-out). */
export function useCountUp(target: number, duration = 1200, delay = 0) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  const from = useRef(value);

  useEffect(() => {
    if (prefersReducedMotion()) {
      from.current = target;
      setValue(target);
      return;
    }

    const start = from.current;
    let frame = 0;
    let begin = 0;

    const tick = (now: number) => {
      if (!begin) begin = now + delay;
      const t = Math.min(1, Math.max(0, (now - begin) / duration));
      const eased = 1 - Math.pow(1 - t, 3);
      const next = start + (target - start) * eased;
      from.current = next;
      setValue(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, delay]);

  return value;
}

/** Current time, refreshed every second. */
export function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}
