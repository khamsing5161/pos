import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CircleCheck,
  ClipboardCheck,
  Clock,
  History,
  PackagePlus,
  Plus,
  Search,
  ShoppingCart,
  TriangleAlert,
} from "lucide-react";

import useInventory from "../inventory/hooks/useInventory";
import { ProductThumb, StockBadge } from "../inventory/components/Shared";
import ProductFormModal from "../inventory/components/ProductFormModal";
import ReceiveOrderModal, { OrderDetailModal, OrderStatusBadge, ReceiveButton } from "./ReceiveOrder";
import { clickableRow, rowClick } from "../../utils/rowClick";
import { orderTotalLak } from "../inventory/types/inventory.types";
import type { StockInState } from "../inventory/StockIn";
import { categoryLabel, formatDate, money, stockLevel } from "../inventory/utils";

type Tab = "restock" | "orders" | "movements";
type OrderFilter = "all" | "pending" | "received";

/** Enough to reach twice the alert level (at least 1). */
const suggestedQty = (stock: number, minStock = 0) => Math.max(1, minStock * 2 - stock, minStock - stock);

function StatCard({ title, value, note, tone, icon }: { title: string; value: string; note: string; tone: string; icon: ReactNode }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 text-white ${tone}`}>
      <div className="absolute -right-6 top-3 h-28 w-28 rounded-full bg-white/10" />
      <div className="absolute -bottom-8 right-2 h-20 w-20 rounded-full bg-white/10" />
      <p className="relative flex items-center gap-2 text-sm font-semibold">
        <span className="rounded-md bg-white/25 p-1">{icon}</span>
        {title}
      </p>
      <p className="relative mt-2 text-2xl font-bold">{value}</p>
      <p className="relative text-xs text-white/85">{note}</p>
    </div>
  );
}

export default function Purchase() {
  const navigate = useNavigate();
  const { products, orders, movements } = useInventory();
  const [receiving, setReceiving] = useState<string | null>(null);
  const receivingOrder = orders.find((o) => o.ref === receiving);
  const [viewing, setViewing] = useState<string | null>(null);
  const viewingOrder = orders.find((o) => o.ref === viewing);

  const [tab, setTab] = useState<Tab>("restock");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [addingProduct, setAddingProduct] = useState(false);

  const stockProducts = useMemo(() => products.filter((p) => p.type === "product"), [products]);
  const needRestock = useMemo(() => stockProducts.filter((p) => stockLevel(p) !== "ok"), [stockProducts]);
  const pending = orders.filter((o) => o.status !== "received");

  const now = new Date();
  const receivedThisMonth = orders
    .filter((o) => {
      const d = new Date(o.receivedAt ?? o.createdAt);
      return o.status === "received" && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
    .reduce((s, o) => s + orderTotalLak(o), 0);

  const q = search.trim().toLowerCase();
  const matches = (...values: (string | undefined)[]) => !q || values.some((v) => v?.toLowerCase().includes(q));
  const nameOf = (id: number) => products.find((p) => p.id === id)?.name ?? "ສິນຄ້າຖືກລົບ";

  const restockRows = needRestock
    .filter((p) => matches(p.name, p.sku, p.partsNumber, p.barcode))
    .sort((a, b) => a.stock - (a.minStock ?? 0) - (b.stock - (b.minStock ?? 0)));

  const orderRows = orders.filter(
    (o) =>
      (orderFilter === "all" || (orderFilter === "received" ? o.status === "received" : o.status !== "received")) &&
      matches(o.ref, o.supplierName, ...o.items.map((i) => nameOf(i.productId)))
  );

  const movementRows = movements.filter((m) => matches(m.ref, nameOf(m.productId), m.supplier, m.reason, m.note)).slice(0, 300);

  const allChecked = restockRows.length > 0 && restockRows.every((p) => selected.includes(p.id));

  const openStockIn = (ids: number[]) => {
    const state: StockInState = {
      ids,
      qty: Object.fromEntries(
        ids.map((id) => {
          const p = stockProducts.find((x) => x.id === id);
          return [id, p ? suggestedQty(p.stock, p.minStock) : 1];
        })
      ),
      returnTo: "/purchase",
    };
    navigate("/inventory/stock-in", { state });
  };

  const tabs: { value: Tab; label: string; icon: typeof History; count?: number }[] = [
    { value: "restock", label: "ສິນຄ້າຕ້ອງເຕີມ", icon: TriangleAlert, count: needRestock.length },
    { value: "orders", label: "ໃບສັ່ງຊື້", icon: ShoppingCart, count: orders.length },
    { value: "movements", label: "ປະຫວັດເຄື່ອນໄຫວ", icon: History },
  ];

  const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-slate-500";
  const td = "whitespace-nowrap px-4 py-3 text-sm text-slate-700";

  const movementType = {
    in: { label: "ນຳເຂົ້າ", icon: ArrowDownToLine, className: "bg-emerald-50 text-emerald-700" },
    sale: { label: "ຂາຍ", icon: ArrowUpFromLine, className: "bg-blue-50 text-blue-700" },
    count: { label: "ກວດນັບ", icon: ClipboardCheck, className: "bg-amber-50 text-amber-700" },
  } as const;

  return (
    <div className="min-w-0 space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <StatCard
          title="ສິນຄ້າຕ້ອງເຕີມ"
          value={String(needRestock.length)}
          note="ໃກ້ໝົດ ຫຼື ຕິດລົບ"
          tone="bg-gradient-to-r from-primary to-slate-700"
          icon={<TriangleAlert size={14} />}
        />
        <StatCard
          title="ລໍຖ້າເຄື່ອງເຂົ້າສາງ"
          value={String(pending.length)}
          note={`ມູນຄ່າ ${money(pending.reduce((s, o) => s + orderTotalLak(o), 0))}`}
          tone="bg-gradient-to-r from-amber-500 to-orange-500"
          icon={<Clock size={14} />}
        />
        <StatCard
          title="ຮັບເຂົ້າເດືອນນີ້"
          value={money(receivedThisMonth)}
          note="ມູນຄ່າເຄື່ອງທີ່ຮັບເຂົ້າສາງແລ້ວ"
          tone="bg-gradient-to-r from-emerald-600 to-emerald-500"
          icon={<CircleCheck size={14} />}
        />
      </div>

      <div className="flex flex-col gap-3 border-b border-slate-200 lg:flex-row lg:items-end">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map(({ value, label, icon: Icon, count }) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium ${
                tab === value ? "border-accent text-accent" : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <Icon size={15} /> {label}
              {count !== undefined && <span className="rounded-full bg-slate-100 px-1.5 text-[11px] text-slate-500">{count}</span>}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pb-2 lg:ml-auto">
          <div className="relative w-full sm:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ຄົ້ນຫາ ສິນຄ້າ, ເລກສັ່ງຊື້, ຜູ້ສະໜອງ..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm outline-none focus:border-accent"
            />
          </div>
          <button
            type="button"
            onClick={() => setAddingProduct(true)}
            className="flex items-center gap-1.5 rounded-xl border border-dashed border-orange-300 bg-white px-4 py-2 text-sm font-medium text-accent hover:bg-orange-50"
          >
            <Plus size={15} /> ເພີ່ມສິນຄ້າໃໝ່
          </button>
          <button
            type="button"
            onClick={() => navigate("/inventory/stock-in", { state: { returnTo: "/purchase" } satisfies StockInState })}
            className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <PackagePlus size={15} /> ເພີ່ມສະຕ໊ອກ
          </button>
        </div>
      </div>

      {addingProduct && <ProductFormModal onClose={() => setAddingProduct(false)} />}
      {receivingOrder && <ReceiveOrderModal order={receivingOrder} onClose={() => setReceiving(null)} />}
      {viewingOrder && (
        <OrderDetailModal
          order={viewingOrder}
          onClose={() => setViewing(null)}
          onReceive={() => {
            setViewing(null);
            setReceiving(viewingOrder.ref);
          }}
        />
      )}

      {tab === "restock" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
            <p className="text-sm text-slate-500">ສິນຄ້າທີ່ຄົງເຫຼືອຕ່ຳກວ່າ ຫຼື ເທົ່າກັບລະດັບເຕືອນ</p>
            <button
              type="button"
              disabled={!selected.length}
              onClick={() => openStockIn(selected)}
              className="ml-auto flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-accent hover:bg-orange-50 disabled:opacity-40"
            >
              <ShoppingCart size={14} /> ສ້າງໃບສັ່ງຊື້ {selected.length > 0 && `(${selected.length})`}
            </button>
          </div>
          <div className="max-h-[calc(100vh-380px)] min-h-[40vh] overflow-auto">
            <table className="w-full min-w-[880px]">
              <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#e2e8f0]">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={allChecked}
                      onChange={() => setSelected(allChecked ? [] : restockRows.map((p) => p.id))}
                    />
                  </th>
                  <th className={th}>ສິນຄ້າ</th>
                  <th className={th}>ໝວດ</th>
                  <th className={`${th} text-right`}>ຄົງເຫຼືອ</th>
                  <th className={`${th} text-center`}>ເຕືອນ</th>
                  <th className={`${th} text-center`}>ແນະນຳສັ່ງ</th>
                  <th className={`${th} text-right`}>ລາຄາຊື້</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody>
                {restockRows.map((p) => (
                  <tr key={p.id} onClick={rowClick(() => navigate(`/inventory/${p.id}`))} className={`border-t border-slate-100 ${clickableRow}`}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${p.name}`}
                        checked={selected.includes(p.id)}
                        onChange={() => setSelected((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))}
                      />
                    </td>
                    <td className={td}>
                      <div className="flex items-center gap-2.5">
                        <ProductThumb product={p} />
                        <div className="min-w-0">
                          <button type="button" onClick={() => navigate(`/inventory/${p.id}`)} className="block max-w-[280px] truncate text-left text-slate-900 hover:text-accent">
                            {p.name}
                          </button>
                          <p className="font-mono text-[11px] text-slate-400">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className={`${td} text-slate-500`}>{categoryLabel(p.category) || "—"}</td>
                    <td className={`${td} text-right`}>
                      <StockBadge product={p} />
                    </td>
                    <td className={`${td} text-center`}>{p.minStock ?? 0}</td>
                    <td className={`${td} text-center font-semibold text-accent`}>
                      +{suggestedQty(p.stock, p.minStock)} {p.unit ?? ""}
                    </td>
                    <td className={`${td} text-right`}>{money(p.cost)}</td>
                    <td className={td}>
                      <button
                        type="button"
                        onClick={() => openStockIn([p.id])}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-accent hover:bg-orange-50"
                      >
                        <PackagePlus size={13} /> ເຕີມ
                      </button>
                    </td>
                  </tr>
                ))}
                {!restockRows.length && (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-sm text-slate-400">
                      <CircleCheck size={28} className="mx-auto mb-2 text-emerald-400" />
                      ສະຕ໊ອກພຽງພໍທຸກລາຍການ
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap gap-2 border-b border-slate-100 px-4 py-3">
            {(
              [
                ["all", "ທັງໝົດ", orders.length],
                ["pending", "ລໍຖ້າເຄື່ອງ", pending.length],
                ["received", "ຮັບແລ້ວ", orders.length - pending.length],
              ] as [OrderFilter, string, number][]
            ).map(([value, text, count]) => (
              <button
                key={value}
                type="button"
                onClick={() => setOrderFilter(value)}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium ${
                  orderFilter === value ? "border-accent bg-orange-50 text-accent" : "border-slate-200 text-slate-600"
                }`}
              >
                {text} ({count})
              </button>
            ))}
          </div>
          <div className="max-h-[calc(100vh-380px)] min-h-[40vh] overflow-auto">
            <table className="w-full min-w-[860px]">
              <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#e2e8f0]">
                <tr>
                  <th className={th}>ເລກສັ່ງຊື້</th>
                  <th className={th}>ວັນທີ</th>
                  <th className={th}>ຜູ້ສະໜອງ</th>
                  <th className={`${th} text-center`}>ລາຍການ</th>
                  <th className={`${th} text-right`}>ຍອດລວມ</th>
                  <th className={th}>ສະຖານະ</th>
                </tr>
              </thead>
              <tbody>
                {orderRows.map((o) => (
                  <tr
                    key={o.ref}
                    onClick={() => setViewing(o.ref)}
                    className="cursor-pointer border-t border-slate-100 hover:bg-orange-50/40"
                  >
                    <td className={`${td} font-semibold text-accent`}>{o.ref}</td>
                    <td className={`${td} text-slate-500`}>{formatDate(o.createdAt)}</td>
                    <td className={td}>
                      {o.supplierId ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/suppliers/${o.supplierId}`);
                          }}
                          className="hover:text-accent hover:underline"
                        >
                          {o.supplierName || o.supplierId}
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className={`${td} text-center`}>{o.items.length}</td>
                    <td className={`${td} text-right font-semibold text-slate-900`}>{money(orderTotalLak(o))}</td>
                    <td className={td} onClick={(e) => e.stopPropagation()}>
                      <span className="inline-flex items-center gap-2">
                        <OrderStatusBadge order={o} onClick={() => setViewing(o.ref)} />
                        {o.status !== "received" && <ReceiveButton onClick={() => setReceiving(o.ref)} />}
                      </span>
                    </td>
                  </tr>
                ))}
                {!orderRows.length && (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-sm text-slate-400">
                      ບໍ່ມີໃບສັ່ງຊື້
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "movements" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="max-h-[calc(100vh-330px)] min-h-[40vh] overflow-auto">
            <table className="w-full min-w-[920px]">
              <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#e2e8f0]">
                <tr>
                  <th className={th}>ວັນທີ</th>
                  <th className={th}>ປະເພດ</th>
                  <th className={th}>ເລກອ້າງອີງ</th>
                  <th className={th}>ສິນຄ້າ</th>
                  <th className={`${th} text-right`}>ຈຳນວນ</th>
                  <th className={`${th} text-center`}>ກ່ອນ → ຫຼັງ</th>
                  <th className={th}>ໝາຍເຫດ</th>
                </tr>
              </thead>
              <tbody>
                {movementRows.map((m) => {
                  const type = movementType[m.type];
                  const d = new Date(m.date);
                  // Stock-in → its order, sale → its bill, stock count → the product.
                  const open =
                    m.type === "in" && orders.some((o) => o.ref === m.ref)
                      ? () => setViewing(m.ref)
                      : m.type === "sale" && m.ref.startsWith("RV-")
                        ? () => navigate(`/sales/${m.ref}`)
                        : products.some((p) => p.id === m.productId)
                          ? () =>
                              navigate(
                                products.find((p) => p.id === m.productId)?.type === "package"
                                  ? `/package/${m.productId}`
                                  : `/inventory/${m.productId}`
                              )
                          : undefined;
                  return (
                    <tr key={m.id} onClick={open && rowClick(open)} className={`border-t border-slate-100 ${open ? clickableRow : ""}`}>
                      <td className={`${td} text-slate-500`}>
                        {formatDate(m.date)}{" "}
                        <span className="text-xs text-slate-400">
                          {String(d.getHours()).padStart(2, "0")}:{String(d.getMinutes()).padStart(2, "0")}
                        </span>
                      </td>
                      <td className={td}>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${type.className}`}>
                          <type.icon size={12} /> {type.label}
                        </span>
                      </td>
                      <td className={td}>
                        {m.type === "sale" && m.ref.startsWith("RV-") ? (
                          <button type="button" onClick={() => navigate(`/sales/${m.ref}`)} className="font-mono text-xs text-accent hover:underline">
                            {m.ref}
                          </button>
                        ) : (
                          <span className="font-mono text-xs text-slate-500">{m.ref}</span>
                        )}
                      </td>
                      <td className={`${td} max-w-[260px] truncate`} title={nameOf(m.productId)}>
                        {nameOf(m.productId)}
                      </td>
                      <td className={`${td} text-right font-semibold ${m.quantity < 0 ? "text-red-600" : "text-emerald-600"}`}>
                        {m.quantity > 0 ? "+" : ""}
                        {m.quantity}
                      </td>
                      <td className={`${td} text-center text-slate-500`}>
                        {products.find((p) => p.id === m.productId)?.type === "package" ? "—" : `${m.before} → ${m.after}`}
                      </td>
                      <td className={`${td} max-w-[220px] truncate text-slate-400`} title={m.reason ?? m.note ?? m.supplier}>
                        {m.reason || m.supplier || m.note || "—"}
                      </td>
                    </tr>
                  );
                })}
                {!movementRows.length && (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-sm text-slate-400">
                      ຍັງບໍ່ມີການເຄື່ອນໄຫວ
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {movements.length > 300 && (
            <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-400">ສະແດງ 300 ລາຍການລ່າສຸດ</p>
          )}
        </div>
      )}
    </div>
  );
}
