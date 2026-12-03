import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";

import useInventory from "../inventory/hooks/useInventory";
import type { InventoryProduct, PackageType } from "../inventory/types/inventory.types";
import { formatDate } from "../inventory/utils";
import PackageFormModal from "./PackageFormModal";
import { clickableRow, rowClick } from "../../utils/rowClick";import { Toggle } from "./components";
import { discountText, packagePricing, packageStatus, packageTypeLabel, packageTypes, statusStyles } from "./utils";

const money = (n: number) => `₭${n.toLocaleString("en-US")}`;

export default function Package() {
  const navigate = useNavigate();
  const { products, movements, deleteProduct, setPackageActive } = useInventory();

  const [type, setType] = useState<PackageType | "all">("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<InventoryProduct | null | undefined>(undefined);
  const [error, setError] = useState("");

  const packages = useMemo(() => products.filter((p) => p.type === "package"), [products]);
  const q = search.trim().toLowerCase();
  const rows = packages.filter(
    (p) =>
      (type === "all" || (p.packageType ?? "combo") === type) &&
      (!q || [p.name, p.sku, p.barcode].some((v) => String(v ?? "").toLowerCase().includes(q)))
  );

  const remove = (p: InventoryProduct) => {
    if (!window.confirm(`ລົບ Package "${p.name}" ແທ້ບໍ?`)) return;
    const result = deleteProduct(p.id);
    setError(result ?? "");
  };

  const pill = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-xs font-medium ${
      active ? "border-accent bg-accent text-white" : "border-slate-200 bg-white text-slate-600 hover:border-orange-300"
    }`;

  const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-slate-500";
  const td = "whitespace-nowrap px-4 py-3 text-xs text-slate-600";

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={pill(type === "all")} onClick={() => setType("all")}>
            ທັງໝົດ
          </button>
          {packageTypes.map((t) => (
            <button key={t.value} type="button" className={pill(type === t.value)} onClick={() => setType(t.value)}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 lg:ml-auto">
          <div className="relative min-w-0 flex-1 lg:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ຄົ້ນຫາ ຊື່ Package..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm outline-none focus:border-accent"
            />
          </div>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            <Plus size={14} /> ເພີ່ມ Package
          </button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-xs text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="min-h-[60vh] overflow-x-auto">
          <table className="w-full min-w-[1100px]">
            <thead className="bg-slate-50/60">
              <tr>
                <th className={th}>ລະຫັດ</th>
                <th className={th}>ຊື່</th>
                <th className={th}>ບາໂຄ້ດ</th>
                <th className={th}>ປະເພດ</th>
                <th className={th}>ເງື່ອນໄຂ</th>
                <th className={th}>ໄລຍະເວລາ</th>
                <th className={`${th} text-right`}>ລາຄາປົກກະຕິ</th>
                <th className={`${th} text-right`}>ລາຄາຫຼັງຫຼຸດ</th>
                <th className={th}>ສະຖານະ</th>
                <th className={`${th} text-center`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const pricing = packagePricing(p, products);
                const status = statusStyles[packageStatus(p, movements)];

                return (
                  <tr key={p.id} onClick={rowClick(() => navigate(`/package/${p.id}`))} className={`border-t border-slate-100 ${clickableRow}`}>
                    <td className={td}>
                      <button type="button" onClick={() => navigate(`/package/${p.id}`)} className="font-mono text-accent hover:underline">
                        {p.sku}
                      </button>
                    </td>
                    <td className={`${td} max-w-[220px] truncate text-slate-900`} title={p.name}>
                      {p.name}
                    </td>
                    <td className={`${td} font-mono`}>{p.barcode || "—"}</td>
                    <td className={td}>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-600">
                        {packageTypeLabel(p.packageType)}
                      </span>
                    </td>
                    <td className={td}>{discountText(p)}</td>
                    <td className={td}>
                      {p.packageType === "campaign" && p.startDate
                        ? `${formatDate(p.startDate)} - ${p.endDate ? formatDate(p.endDate) : "…"}`
                        : p.packageType === "monthly"
                          ? `${p.usesPerCycle ?? 1} ຄັ້ງ / ${p.cycleDays ?? 30} ວັນ`
                          : "—"}
                    </td>
                    <td className={`${td} text-right text-slate-400 line-through`}>{money(pricing.normal)}</td>
                    <td className={`${td} text-right font-semibold text-accent`}>{money(pricing.price)}</td>
                    <td className={td}>
                      <span className={`flex items-center gap-1.5 font-medium ${status.className}`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {status.label}
                      </span>
                    </td>
                    <td className={td}>
                      <div className="flex items-center justify-center gap-2 text-slate-400">
                        <Toggle
                          checked={p.active !== false}
                          onChange={(v) => setPackageActive(p.id, v)}
                          label={`ເປີດ/ປິດ ${p.name}`}
                        />
                        <button type="button" title="ເບິ່ງ" onClick={() => navigate(`/package/${p.id}`)} className="p-1 hover:text-accent">
                          <Eye size={14} />
                        </button>
                        <button type="button" title="ແກ້ໄຂ" onClick={() => setEditing(p)} className="p-1 hover:text-accent">
                          <Pencil size={14} />
                        </button>
                        <button type="button" title="ລົບ" onClick={() => remove(p)} className="p-1 hover:text-accent">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={10} className="py-20 text-center text-sm text-slate-400">
                    ບໍ່ມີ Package
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">ສະແດງ {rows.length} ລາຍການ</div>
      </div>

      {editing !== undefined && <PackageFormModal pkg={editing ?? undefined} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
