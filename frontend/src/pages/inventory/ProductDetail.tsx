import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Barcode,
  Boxes,
  CalendarRange,
  Car,
  ClipboardCheck,
  Hash,
  Layers,
  MapPin,
  Package,
  Pencil,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingDown,
  Wrench,
} from "lucide-react";
import type { ReactNode } from "react";

import useInventory from "./hooks/useInventory";
import ProductFormModal from "./components/ProductFormModal";
import { OrderDetailModal } from "../purchase/ReceiveOrder";
import { clickableRow, rowClick } from "../../utils/rowClick";
import { ProductThumb } from "./components/Shared";
import type { StockMovement } from "./types/inventory.types";
import { categoryLabel, formatDate, locationText, money } from "./utils";

type Tab = "in" | "sale" | "repair" | "count";

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone: "red" | "green" }) {
  return (
    <div className={`min-w-[88px] rounded-xl px-4 py-2.5 text-center ${tone === "red" ? "bg-orange-50" : "bg-slate-50"}`}>
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className={`mt-1 text-base font-bold ${tone === "red" ? "text-accent" : "text-green-600"}`}>{value}</p>
      {sub && <p className="text-[10px] text-slate-400">{sub}</p>}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-xs">
      <span className="flex items-center gap-2 text-slate-500">
        <span className="text-slate-400">{icon}</span>
        {label}
      </span>
      <span className="text-right text-slate-800">{value || "—"}</span>
    </div>
  );
}

export default function ProductDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { products, movements, orders, deleteProduct } = useInventory();

  const [tab, setTab] = useState<Tab>("in");
  const [viewing, setViewing] = useState<string | null>(null);
  const viewingOrder = orders.find((o) => o.ref === viewing);

  // Stock-ins open their purchase order; sales open their bill.
  const openMovement = (m: StockMovement) => {
    if (m.type === "in" && orders.some((o) => o.ref === m.ref)) return () => setViewing(m.ref);
    if (m.type === "sale" && m.ref.startsWith("RV-")) return () => navigate(`/sales/${m.ref}`);
    return undefined;
  };
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  const product = products.find((p) => String(p.id) === id);

  const history = useMemo(() => {
    const own = movements.filter((m) => String(m.productId) === id);
    return {
      in: own.filter((m) => m.type === "in"),
      sale: own.filter((m) => m.type === "sale"),
      repair: [] as StockMovement[],
      count: own.filter((m) => m.type === "count"),
    };
  }, [movements, id]);

  if (!product) {
    return (
      <div className="py-24 text-center text-sm text-slate-400">
        ບໍ່ພົບສິນຄ້າ ·{" "}
        <button type="button" onClick={() => navigate("/inventory")} className="text-accent">
          ກັບຄືນ
        </button>
      </div>
    );
  }

  const cost = product.cost ?? 0;
  const profit = product.price - cost;
  const margin = product.price > 0 ? Math.round((profit / product.price) * 100) : 0;

  const remove = () => {
    if (!window.confirm(`ລົບສິນຄ້າ "${product.name}" ແທ້ບໍ?`)) return;
    const result = deleteProduct(product.id);
    if (result) return setError(result);
    navigate("/inventory");
  };

  const tabs: { value: Tab; label: string; icon: typeof Package }[] = [
    { value: "in", label: "ປະຫວັດນຳເຂົ້າ", icon: TrendingDown },
    { value: "sale", label: "ປະຫວັດການຂາຍ", icon: ShoppingBag },
    { value: "repair", label: "ປະຫວັດສ້ອມແປງ", icon: Wrench },
    { value: "count", label: "ປະຫວັດກວດນັບສະຕ໊ອກ", icon: ClipboardCheck },
  ];

  const rows = history[tab];
  const th = "whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-slate-500";
  const td = "whitespace-nowrap px-3 py-3 text-xs text-slate-600";

  return (
    <div className="min-w-0 space-y-4">
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <button type="button" onClick={() => navigate("/inventory")} className="flex items-center gap-1 hover:text-accent">
          <ArrowLeft size={13} /> ລາຍການສິນຄ້າ
        </button>
        <span>/</span>
        <span className="font-medium text-slate-700">{product.name}</span>
      </nav>

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center">
        <ProductThumb product={product} size="lg" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-orange-50 px-2 py-0.5 font-mono text-xs text-accent">{product.sku}</span>
            {product.category && (
              <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] text-accent">
                {categoryLabel(product.category)}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-lg font-bold text-slate-900">{product.name}</h1>
        </div>

        <div className="flex flex-wrap items-start gap-3">
          <Stat label="ຄົງເຫຼືອ" value={String(product.stock)} tone="red" />
          <Stat label="ລາຄາຂາຍ" value={money(product.price)} tone="red" />
          <Stat label="ກຳໄລ" value={money(profit)} sub={`${margin}%`} tone="green" />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 rounded-xl border border-orange-300 px-3 py-2 text-xs font-medium text-accent hover:bg-orange-50"
            >
              <Pencil size={13} /> ແກ້ໄຂ
            </button>
            <button
              type="button"
              onClick={remove}
              aria-label="Delete product"
              className="rounded-xl border border-slate-200 px-2.5 py-2 text-slate-400 hover:text-accent"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-xs text-red-600">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-bold text-slate-900">ລາຍລະອຽດ</h2>
            <InfoRow icon={<Hash size={13} />} label="PartsNumber" value={product.partsNumber} />
            <InfoRow icon={<Barcode size={13} />} label="Barcode" value={product.barcode} />
            <InfoRow icon={<Tag size={13} />} label="ຍີ່ຫໍ້" value={product.brand} />
            <InfoRow icon={<Tag size={13} />} label="ປະເພດເກຍ" value={product.grade} />
            <InfoRow icon={<Layers size={13} />} label="ລຸ້ນທີ່ໃຊ້ໄດ້" value={product.model} />
            <InfoRow icon={<CalendarRange size={13} />} label="ລົດປີ" value={product.vehicleYear} />
            <InfoRow icon={<Car size={13} />} label="ປະເພດລົດ" value={product.vehicleType} />
            <InfoRow icon={<Boxes size={13} />} label="ຫົວໜ່ວຍ" value={product.unit} />
            <InfoRow icon={<MapPin size={13} />} label="ບ່ອນຈັດເກັບ" value={locationText(product)} />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-bold text-slate-900">ລາຄາ & ສາງ</h2>
            <InfoRow icon={null} label="ລາຄາຊື້" value={<span className="text-slate-700">{money(cost)}</span>} />
            <InfoRow icon={null} label="ລາຄາຂາຍ" value={<span className="font-semibold text-accent">{money(product.price)}</span>} />
            {product.wholesalePrice !== undefined && (
              <InfoRow icon={null} label="ລາຄາຂາຍສົ່ງ" value={money(product.wholesalePrice)} />
            )}
            <InfoRow
              icon={null}
              label="ກຳໄລ"
              value={<span className="text-green-600">{`${money(profit)} (${margin}%)`}</span>}
            />
            <InfoRow
              icon={null}
              label="ຄົງເຫຼືອ"
              value={<span className="font-semibold text-accent">{`${product.stock} ${product.unit ?? ""}`}</span>}
            />
            <InfoRow icon={null} label="ສາງຂັ້ນຕ່ຳ" value={`${product.minStock ?? 0} ${product.unit ?? ""}`} />
          </section>
        </div>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex gap-2 overflow-x-auto border-b border-slate-100 pb-3">
            {tabs.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs ${
                  tab === value ? "bg-orange-50 font-medium text-accent" : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                <Icon size={13} /> {label}
                <span className="rounded-full bg-slate-100 px-1.5 text-[10px] text-slate-500">{history[value].length}</span>
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className={th}>ເລກທີ</th>
                  <th className={`${th} text-center`}>ຈຳນວນ</th>
                  {tab === "count" ? (
                    <>
                      <th className={`${th} text-center`}>ກ່ອນ → ຫຼັງ</th>
                      <th className={th}>ເຫດຜົນ</th>
                    </>
                  ) : (
                    <>
                      <th className={`${th} text-right`}>ລາຄາ/ໜ່ວຍ</th>
                      <th className={`${th} text-right`}>ລວມ</th>
                      {tab === "in" && <th className={th}>ຜູ້ສະໜອງ</th>}
                    </>
                  )}
                  <th className={th}>ວັນທີ</th>
                  <th className={th}>ໝາຍເຫດ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => {
                  const open = openMovement(m);
                  return (
                  <tr key={m.id} onClick={open && rowClick(open)} className={`border-b border-slate-50 ${open ? clickableRow : ""}`}>
                    <td className={`${td} font-mono text-accent`}>{m.ref}</td>
                    <td className={`${td} text-center font-semibold ${m.quantity < 0 ? "text-red-600" : "text-slate-900"}`}>
                      {tab === "count" && m.quantity > 0 ? "+" : ""}
                      {tab === "sale" ? Math.abs(m.quantity) : m.quantity}
                    </td>
                    {tab === "count" ? (
                      <>
                        <td className={`${td} text-center`}>
                          {m.before} → {m.after}
                        </td>
                        <td className={td}>{m.reason || "—"}</td>
                      </>
                    ) : (
                      <>
                        <td className={`${td} text-right text-green-600`}>{money(m.unitPrice, m.currency)}</td>
                        <td className={`${td} text-right font-semibold text-accent`}>
                          {money(m.unitPrice * Math.abs(m.quantity), m.currency)}
                        </td>
                        {tab === "in" && <td className={td}>{m.supplier || "—"}</td>}
                      </>
                    )}
                    <td className={td}>{formatDate(m.date)}</td>
                    <td className={`${td} max-w-[200px] truncate`} title={m.note}>
                      {m.note || "—"}
                    </td>
                  </tr>
                  );
                })}
                {!rows.length && (
                  <tr>
                    <td colSpan={7} className="py-14 text-center text-xs text-slate-400">
                      {tab === "repair" ? "ຍັງບໍ່ມີລະບົບສ້ອມແປງ" : "ຍັງບໍ່ມີປະຫວັດ"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {editing && <ProductFormModal product={product} onClose={() => setEditing(false)} />}
      {viewingOrder && <OrderDetailModal order={viewingOrder} onClose={() => setViewing(null)} />}
    </div>
  );
}
