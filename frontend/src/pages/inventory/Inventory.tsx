import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  ClipboardCheck,
  Download,
  Eye,
  PackagePlus,
  Pencil,
  Plus,
  Save,
  Search,
  X,
  Trash2,
  Upload,
} from "lucide-react";

import useInventory from "./hooks/useInventory";
import ProductFormModal from "./components/ProductFormModal";
import { CategoryTabs, ProductThumb, StockBadge, filterProducts } from "./components/Shared";
import type { InventoryProduct, ProductInput, StockStatus } from "./types/inventory.types";
import { categoriesOf, categoryLabel, categoryNames, locationText, money, stockLevel } from "./utils";
import { downloadCsv, parseCsv } from "../../utils/csv";
import { clickableRow, rowClick } from "../../utils/rowClick";
type DraftField = "name" | "category" | "brand" | "minStock" | "cost" | "price";
type Draft = Record<DraftField, string>;

const toDraft = (p: InventoryProduct): Draft => ({
  name: p.name,
  category: categoryLabel(p.category),
  brand: p.brand ?? "",
  minStock: String(p.minStock ?? 0),
  cost: p.cost === undefined ? "" : String(p.cost),
  price: String(p.price),
});

// Inline edits show the Lao category name; store the original key when it maps back to one.
const categoryKey = (label: string) =>
  Object.entries(categoryNames).find(([, lao]) => lao === label.trim())?.[0] ?? label.trim();

const CSV_COLUMNS: [keyof ProductInput | "stock", string][] = [
  ["sku", "SKU"],
  ["partsNumber", "PartsNumber"],
  ["barcode", "Barcode"],
  ["name", "Name"],
  ["category", "Category"],
  ["brand", "Brand"],
  ["model", "Model"],
  ["grade", "Grade"],
  ["vehicleYear", "VehicleYear"],
  ["vehicleType", "VehicleType"],
  ["unit", "Unit"],
  ["minStock", "MinStock"],
  ["stock", "Stock"],
  ["cost", "Cost"],
  ["price", "Price"],
  ["wholesalePrice", "WholesalePrice"],
];

const NUMERIC = new Set(["minStock", "cost", "price", "wholesalePrice"]);

export default function Inventory() {
  const navigate = useNavigate();
  const { products, deleteProduct, importProducts, updateProduct } = useInventory();
  const [drafts, setDrafts] = useState<Record<number, Draft> | null>(null);
  const [draftError, setDraftError] = useState("");
  const editMode = drafts !== null;

  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<StockStatus>("all");
  const [location, setLocation] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [editing, setEditing] = useState<InventoryProduct | null | undefined>(undefined);
  const [notice, setNotice] = useState("");
  // Stays until closed: a blocked delete must be noticed.
  const [deleteError, setDeleteError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const stockProducts = useMemo(() => products.filter((p) => p.type === "product"), [products]);
  const categories = useMemo(() => categoriesOf(stockProducts), [stockProducts]);
  const locations = useMemo(
    () => [...new Set(stockProducts.flatMap((p) => p.locations?.map((l) => l.name) ?? []))].sort(),
    [stockProducts]
  );

  const counts = useMemo(
    () => ({
      low: stockProducts.filter((p) => stockLevel(p) === "low").length,
      negative: stockProducts.filter((p) => stockLevel(p) === "negative").length,
    }),
    [stockProducts]
  );

  const rows = filterProducts(stockProducts, category, search).filter(
    (p) =>
      (status === "all" || stockLevel(p) === status) &&
      (location === "all" || p.locations?.some((l) => l.name === location))
  );

  const allChecked = rows.length > 0 && rows.every((p) => selected.includes(p.id));

  const toggle = (id: number) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
  };

  const remove = (p: InventoryProduct) => {
    if (!window.confirm(`ລົບສິນຄ້າ "${p.name}" ແທ້ບໍ?`)) return;
    const error = deleteProduct(p.id);
    setDeleteError(error ?? "");
    if (error) return;
    setSelected((s) => s.filter((x) => x !== p.id));
  };

  const startEdit = () => {
    setDrafts(Object.fromEntries(stockProducts.map((p) => [p.id, toDraft(p)])));
    setDraftError("");
  };

  const setDraft = (id: number, field: DraftField, value: string) =>
    setDrafts((d) => (d && d[id] ? { ...d, [id]: { ...d[id], [field]: value } } : d));

  const saveEdit = () => {
    if (!drafts) return;
    const errors: string[] = [];

    for (const p of stockProducts) {
      const draft = drafts[p.id];
      if (!draft || JSON.stringify(draft) === JSON.stringify(toDraft(p))) continue;

      const price = Number(draft.price);
      const cost = draft.cost.trim() === "" ? undefined : Number(draft.cost);
      const minStock = Number(draft.minStock || 0);

      if (draft.price.trim() === "" || !Number.isFinite(price) || price < 0) {
        errors.push(`${p.sku}: ລາຄາຂາຍບໍ່ຖືກຕ້ອງ`);
        continue;
      }
      if ((cost !== undefined && (!Number.isFinite(cost) || cost < 0)) || !Number.isInteger(minStock) || minStock < 0) {
        errors.push(`${p.sku}: ລາຄາຊື້ ຫຼື ເຕືອນສະຕ໊ອກບໍ່ຖືກຕ້ອງ`);
        continue;
      }

      const { id, stock, type, items, ...rest } = p;
      const error = updateProduct(id, {
        ...rest,
        name: draft.name,
        category: categoryKey(draft.category),
        brand: draft.brand,
        minStock,
        cost,
        price,
      });
      if (error) errors.push(`${p.sku}: ${error}`);
    }

    if (errors.length) {
      setDraftError(errors.slice(0, 3).join(" · ") + (errors.length > 3 ? ` (+${errors.length - 3})` : ""));
      return;
    }

    setDrafts(null);
    flash("ບັນທຶກການແກ້ໄຂສຳເລັດ");
  };

  const exportCsv = () => {
    const source = selected.length ? stockProducts.filter((p) => selected.includes(p.id)) : rows;
    downloadCsv(`products-${new Date().toISOString().slice(0, 10)}.csv`, [
      CSV_COLUMNS.map(([, header]) => header),
      ...source.map((p) => CSV_COLUMNS.map(([key]) => p[key as keyof InventoryProduct])),
    ]);
  };

  const importCsv = async (file?: File) => {
    if (!file) return;
    const [header, ...data] = parseCsv((await file.text()).replace(/^﻿/, ""));
    if (!header) return flash("ໄຟລ໌ວ່າງເປົ່າ");

    const index = new Map(header.map((h, i) => [h.trim().toLowerCase(), i]));

    const parsed: ProductInput[] = data.map((cells) => {
      const row: Record<string, unknown> = { oem: "" };
      for (const [key, name] of CSV_COLUMNS) {
        if (key === "stock") continue;
        const i = index.get(name.toLowerCase());
        if (i === undefined) continue;
        const raw = (cells[i] ?? "").trim();
        row[key] = NUMERIC.has(key) ? (raw === "" ? undefined : Number(raw.replace(/,/g, "")) || 0) : raw;
      }
      row.price = (row.price as number | undefined) ?? 0;
      return row as unknown as ProductInput;
    });

    const { added, updated } = importProducts(parsed);
    flash(`Import ສຳເລັດ: ເພີ່ມ ${added}, ອັບເດດ ${updated} ລາຍການ`);
  };

  const field = (p: InventoryProduct, key: DraftField, options: { numeric?: boolean; width: string; list?: string }) => (
    <input
      type={options.numeric ? "number" : "text"}
      min={options.numeric ? 0 : undefined}
      list={options.list}
      aria-label={`${p.sku} ${key}`}
      value={drafts?.[p.id]?.[key] ?? ""}
      onChange={(e) => setDraft(p.id, key, e.target.value)}
      className={`${options.width} rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-accent focus:ring-2 focus:ring-orange-100 ${
        options.numeric ? "text-right" : ""
      } ${key === "price" ? "font-medium text-accent" : ""}`}
    />
  );

  const th = "whitespace-nowrap px-3 py-3 text-left text-xs font-medium text-slate-500";
  const td = "whitespace-nowrap px-3 py-3 text-xs text-slate-600";
  const toolButton =
    "flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-accent hover:bg-orange-50 disabled:opacity-40";

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="min-w-0 xl:flex-1">
          <CategoryTabs categories={categories} value={category} onChange={setCategory} />
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none"
          >
            <option value="all">ທຸກບ່ອນຈັດເກັບ</option>
            {locations.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          {(
            [
              ["all", "ທັງໝົດ"],
              ["low", `ໃກ້ໝົດ (${counts.low})`],
              ["negative", `ຕິດລົບ (${counts.negative})`],
            ] as [StockStatus, string][]
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                status === value ? "border-accent bg-accent text-white" : "border-slate-200 bg-white text-slate-600"
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ຄົ້ນຫາ SKU, ຊື່, ຍີ່ຫໍ້, ບາໂຄດ..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
          />
        </div>

        {editMode ? (
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <button type="button" className={toolButton} onClick={() => setDrafts(null)}>
              <X size={14} /> ຍົກເລີກ
            </button>
            <button
              type="button"
              onClick={saveEdit}
              className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              <Save size={14} /> ບັນທຶກ
            </button>
          </div>
        ) : (
        <div className="flex flex-wrap gap-2 lg:ml-auto">
          <button type="button" className={toolButton} onClick={exportCsv}>
            <Download size={14} /> Export
          </button>
          <button type="button" className={toolButton} onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              importCsv(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className={toolButton}
            onClick={() => navigate("/inventory/stock-in", { state: { ids: selected } })}
          >
            <PackagePlus size={14} /> ເພີ່ມສາງ
          </button>
          <button
            type="button"
            className={toolButton}
            onClick={() => navigate("/inventory/count", { state: { ids: selected } })}
          >
            <ClipboardCheck size={14} /> ກວດສະຕ໊ອກ
          </button>
          <button type="button" className={toolButton} onClick={startEdit}>
            <Pencil size={14} /> ແກ້ໄຂ
          </button>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            <Plus size={14} /> ເພີ່ມສິນຄ້າ
          </button>
        </div>
        )}
      </div>

      {draftError && editMode && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-600">
          {draftError}
        </p>
      )}

      {notice && (
        <p role="status" className="rounded-xl border border-slate-200 bg-orange-50 px-4 py-2 text-xs text-orange-700">
          {notice}
        </p>
      )}

      {deleteError && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span className="flex items-start gap-2">
            <Trash2 size={16} className="mt-0.5 shrink-0" />
            {deleteError}
          </span>
          <button type="button" onClick={() => setDeleteError("")} aria-label="Close message" className="shrink-0 text-red-400 hover:text-red-600">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="max-h-[calc(100vh-280px)] overflow-auto">
          <table className="w-full min-w-[1400px]">
            <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#e2e8f0]">
              <tr>
                <th className="w-10 px-3 py-3">
                  {!editMode && (
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={allChecked}
                      onChange={() =>
                        setSelected(allChecked ? [] : [...new Set([...selected, ...rows.map((p) => p.id)])])
                      }
                    />
                  )}
                </th>
                <th className={th} />
                <th className={th}>ລະຫັດ</th>
                <th className={th}>PartsNumber</th>
                <th className={th}>Barcode</th>
                <th className={th}>ຊື່ສິນຄ້າ</th>
                <th className={th}>ໝວດ</th>
                <th className={th}>ຍີ່ຫໍ້</th>
                <th className={th}>ລຸ້ນທີ່ໃຊ້ໄດ້</th>
                <th className={th}>ປະເພດເກຍ</th>
                <th className={th}>ລົດປີ</th>
                <th className={th}>ປະເພດລົດ</th>
                <th className={th}>ບ່ອນຈັດເກັບ</th>
                <th className={`${th} text-center`}>ຫົວໜ່ວຍ</th>
                <th className={`${th} text-center`}>ເຕືອນ</th>
                <th className={`${th} text-right`}>ຈຳນວນຄົງເຫຼືອ</th>
                <th className={`${th} text-right`}>ລາຄາຊື້</th>
                <th className={`${th} text-right`}>ລາຄາຂາຍ</th>
                <th className={`${th} text-center`}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((p) => (
                <tr
                  key={p.id}
                  onClick={editMode ? undefined : rowClick(() => navigate(`/inventory/${p.id}`))}
                  className={`border-t border-slate-100 ${editMode ? "hover:bg-orange-50/30" : clickableRow}`}
                >
                  <td className="px-3 py-2">
                    {!editMode && (
                      <input
                        type="checkbox"
                        aria-label={`Select ${p.name}`}
                        checked={selected.includes(p.id)}
                        onChange={() => toggle(p.id)}
                      />
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <ProductThumb product={p} />
                  </td>
                  <td className={td}>
                    <button
                      type="button"
                      onClick={() => navigate(`/inventory/${p.id}`)}
                      className="font-mono text-accent hover:underline"
                    >
                      {p.sku}
                    </button>
                  </td>
                  <td className={td}>{p.partsNumber || "—"}</td>
                  <td className={`${td} font-mono text-slate-400`}>{p.barcode || "—"}</td>
                  {editMode ? (
                    <>
                      <td className={td}>{field(p, "name", { width: "w-40" })}</td>
                      <td className={td}>{field(p, "category", { width: "w-32", list: "inline-categories" })}</td>
                      <td className={td}>{field(p, "brand", { width: "w-28", list: "inline-brands" })}</td>
                    </>
                  ) : (
                    <>
                      <td className={`${td} max-w-[280px] truncate text-slate-900`} title={p.name}>
                        {p.name}
                      </td>
                      <td className={td}>
                        {p.category ? (
                          <span className="rounded-full border border-slate-200 bg-orange-50 px-2.5 py-0.5 text-[11px] text-accent">
                            {categoryLabel(p.category)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className={td}>{p.brand || "—"}</td>
                    </>
                  )}
                  <td className={`${td} text-slate-400`}>{p.model || "—"}</td>
                  <td className={td}>{p.grade || "—"}</td>
                  <td className={td}>{p.vehicleYear || "—"}</td>
                  <td className={td}>{p.vehicleType || "—"}</td>
                  <td className={td}>{locationText(p)}</td>
                  <td className={`${td} text-center`}>{p.unit || "—"}</td>
                  <td className={`${td} text-center`}>
                    {editMode ? field(p, "minStock", { numeric: true, width: "w-16" }) : (p.minStock ?? 0)}
                  </td>
                  <td className={`${td} text-right`}>
                    <StockBadge product={p} />
                  </td>
                  <td className={`${td} text-right`}>
                    {editMode ? field(p, "cost", { numeric: true, width: "w-24" }) : money(p.cost)}
                  </td>
                  <td className={`${td} text-right font-medium text-accent`}>
                    {editMode ? field(p, "price", { numeric: true, width: "w-24" }) : money(p.price)}
                  </td>
                  <td className={td}>
                    <div className={`flex items-center justify-center gap-1 text-slate-400 ${editMode ? "invisible" : ""}`}>
                      <button type="button" title="ເບິ່ງ" className="rounded p-1 hover:text-accent" onClick={() => navigate(`/inventory/${p.id}`)}>
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        title="ກວດສະຕ໊ອກ"
                        className="rounded p-1 hover:text-accent"
                        onClick={() => navigate("/inventory/count", { state: { ids: [p.id] } })}
                      >
                        <ArrowLeftRight size={14} />
                      </button>
                      <button type="button" title="ແກ້ໄຂ" className="rounded p-1 hover:text-accent" onClick={() => setEditing(p)}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" title="ລົບ" className="rounded p-1 hover:text-accent" onClick={() => remove(p)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!rows.length && (
                <tr>
                  <td colSpan={19} className="py-16 text-center text-sm text-slate-400">
                    ບໍ່ພົບສິນຄ້າ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
          <span>ສະແດງ {rows.length} ລາຍການ</span>
          {selected.length > 0 && (
            <button type="button" onClick={() => setSelected([])} className="text-accent">
              ເລືອກແລ້ວ {selected.length} · ລ້າງ
            </button>
          )}
        </div>
      </div>

      {editMode && (
        <>
          <datalist id="inline-categories">
            {categories.map((c) => (
              <option key={c} value={categoryLabel(c)} />
            ))}
          </datalist>
          <datalist id="inline-brands">
            {[...new Set(stockProducts.map((p) => p.brand).filter(Boolean))].map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
        </>
      )}

      {editing !== undefined && (
        <ProductFormModal product={editing ?? undefined} onClose={() => setEditing(undefined)} />
      )}
    </div>
  );
}
