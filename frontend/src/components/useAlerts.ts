import { useMemo } from "react";

import useInventory from "../pages/inventory/hooks/useInventory";
import { stockLevel } from "../pages/inventory/utils";
import { getLocalDate } from "../pages/pos/types/pos.types";
import useSales from "../pages/sales/useSales";

/** Things that need attention, shared by the notification bell and the sidebar badges. */
export default function useAlerts() {
  const { products, orders } = useInventory();
  const { sales } = useSales();

  return useMemo(() => {
    const today = getLocalDate();
    const lowStock = products.filter((p) => p.type === "product" && stockLevel(p) !== "ok");
    const unpaid = sales.filter((s) => s.balance > 0);
    const overdue = unpaid.filter((s) => s.dueDate && s.dueDate < today);
    const pendingOrders = orders.filter((o) => o.status !== "received");

    return {
      lowStock,
      negativeStock: lowStock.filter((p) => stockLevel(p) === "negative"),
      unpaid,
      overdue,
      pendingOrders,
      total: lowStock.length + overdue.length + pendingOrders.length,
    };
  }, [products, orders, sales]);
}
