import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, CircleCheck, CircleX, Pencil, Plus, Search, Trash2, Truck } from "lucide-react";

import useInventory from "../inventory/hooks/useInventory";
import SupplierFormModal from "./SupplierFormModal";
import { clickableRow, rowClick } from "../../utils/rowClick";import useSuppliers from "./useSuppliers";
import type { Supplier } from "./types";

type Filter = "all" | "active" | "inactive";

function StatCard({ title, value, note, tone, icon }: { title: string; value: number; note: string; tone: string; icon: ReactNode }) {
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

export default function Suppliers() {
  const navigate = useNavigate();
  const { suppliers, deleteSupplier } = useSuppliers();
  const { orders } = useInventory();

  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Supplier | null | undefined>(undefined);
  const [error, setError] = useState("");

  const active = suppliers.filter((s) => s.active).length;
  const q = search.trim().toLowerCase();
  const rows = suppliers.filter(
    (s) =>
      (filter === "all" || (filter === "active" ? s.active : !s.active)) &&
      (!q || [s.name, s.phone, s.id, s.email, s.address].some((v) => v.toLowerCase().includes(q)))
  );

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);

  const remove = (s: Supplier) => {
    const count = orders.filter((o) => o.supplierId === s.id).length;
    if (count) {
      setError(`ລົບ "${s.name}" ບໍ່ໄດ້ ເພາະມີ ${count} ໃບສັ່ງຊື້ — ໃຫ້ປິດໃຊ້ງານແທນ`);
      return;
    }
    if (window.confirm(`ລົບຜູ້ສະໜອງ "${s.name}" ແທ້ບໍ?`)) {
      deleteSupplier(s.id);
      setError("");
    }
  };

  const pill = (value: Filter, text: string, icon: ReactNode) => (
    <button
      type="button"
      onClick={() => {
        setFilter(value);
        setPage(1);
      }}
      className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm ${
        filter === value ? "border-accent bg-orange-50 text-accent" : "border-slate-200 text-slate-600 hover:border-orange-300"
      }`}
    >
      {icon} {text}
    </button>
  );

  const th = "whitespace-nowrap px-4 py-3.5 text-left text-sm font-medium text-slate-500";
  const td = "px-4 py-3.5 text-sm text-slate-700";

  return (
    <div className="min-w-0 space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <StatCard title="ຜູ້ສະໜອງທັງໝົດ" value={suppliers.length} note="ລາຍຊື່ຜູ້ສະໜອງທັງໝົດ" tone="bg-gradient-to-r from-primary to-slate-700" icon={<Truck size={14} />} />
        <StatCard title="ໃຊ້ງານ" value={active} note="ຜູ້ສະໜອງທີ່ໃຊ້ງານຢູ່" tone="bg-gradient-to-r from-emerald-600 to-emerald-500" icon={<CircleCheck size={14} />} />
        <StatCard title="ປິດໃຊ້ງານ" value={suppliers.length - active} note="ຜູ້ສະໜອງທີ່ປິດໃຊ້ງານ" tone="bg-gradient-to-r from-slate-700 to-slate-600" icon={<CircleX size={14} />} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-3.5 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2">
            {pill("all", "ທັງໝົດ", <Truck size={14} />)}
            {pill("active", "ໃຊ້ງານ", <CircleCheck size={14} />)}
            {pill("inactive", "ປິດໃຊ້ງານ", <CircleX size={14} />)}
          </div>
          <div className="relative lg:ml-auto lg:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ຄົ້ນຫາຊື່, ເບີໂທ..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-8 pr-3 text-sm outline-none focus:border-accent"
            />
          </div>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <Plus size={15} /> ເພີ່ມຜູ້ສະໜອງ
          </button>
        </div>

        {error && <p role="alert" className="mx-4 mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

        <div className="min-h-[50vh] overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-slate-100">
                <th className={th}>ລະຫັດ</th>
                <th className={th}>ຊື່ຜູ້ສະໜອງ</th>
                <th className={th}>ເບີໂທ</th>
                <th className={th}>ອີເມວ</th>
                <th className={th}>ທີ່ຢູ່</th>
                <th className={th}>ສະຖານະ</th>
                <th className={`${th} text-right`}>ດຳເນີນການ</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => (
                <tr key={s.id} onClick={rowClick(() => navigate(`/suppliers/${s.id}`))} className={`border-b border-slate-50 ${clickableRow}`}>
                  <td className={`${td} text-slate-400`}>{s.id}</td>
                  <td className={td}>
                    <button type="button" onClick={() => navigate(`/suppliers/${s.id}`)} className="flex items-center gap-2.5 font-semibold text-slate-900 hover:text-accent">
                      {s.photo && <img src={s.photo} alt="" className="h-8 w-8 rounded-lg object-contain" />}
                      {s.name}
                    </button>
                  </td>
                  <td className={td}>{s.phone}</td>
                  <td className={td}>{s.email || "—"}</td>
                  <td className={`${td} max-w-[320px] truncate`} title={s.address}>
                    {s.address || "—"}
                  </td>
                  <td className={td}>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs ${s.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}
                    >
                      {s.active ? "ໃຊ້ງານ" : "ປິດໃຊ້ງານ"}
                    </span>
                  </td>
                  <td className={td}>
                    <div className="flex justify-end gap-1 text-slate-400">
                      <button type="button" title="ແກ້ໄຂ" onClick={() => setEditing(s)} className="p-1.5 hover:text-accent">
                        <Pencil size={15} />
                      </button>
                      <button type="button" title="ລົບ" onClick={() => remove(s)} className="p-1.5 hover:text-accent">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!visible.length && (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-sm text-slate-400">
                    {suppliers.length ? "ບໍ່ພົບຜູ້ສະໜອງ" : 'ຍັງບໍ່ມີຜູ້ສະໜອງ — ກົດ "ເພີ່ມຜູ້ສະໜອງ"'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
          >
            {[20, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n} / ໜ້າ
              </option>
            ))}
          </select>
          <span>
            ໜ້າ <strong className="text-slate-700">{current} / {pages}</strong> <span className="text-slate-400">({rows.length} ລາຍການ)</span>
          </span>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" aria-label="Previous page" disabled={current <= 1} onClick={() => setPage(current - 1)} className="p-2 disabled:opacity-30">
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: pages }, (_, i) => i + 1)
              .filter((n) => n === 1 || n === pages || Math.abs(n - current) <= 1)
              .map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`h-8 min-w-8 rounded-lg px-2 text-sm font-semibold ${n === current ? "bg-accent text-white" : "text-slate-500 hover:bg-slate-100"}`}
                >
                  {n}
                </button>
              ))}
            <button type="button" aria-label="Next page" disabled={current >= pages} onClick={() => setPage(current + 1)} className="p-2 disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {editing !== undefined && <SupplierFormModal supplier={editing ?? undefined} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
