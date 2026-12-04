import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Eye, Pencil, Phone, Plus, Search, Trash2, Upload } from "lucide-react";

import { downloadCsv, parseCsv } from "../../utils/csv";
import { clickableRow, rowClick } from "../../utils/rowClick";
import CustomerFormModal from "./CustomerFormModal";
import useCustomers from "./useCustomers";
import { genderLabels, initials, priceLevels } from "./options";
import type { Customer, CustomerInput, CustomerType, Gender, PriceLevel } from "./types";

const CSV_COLUMNS: [keyof CustomerInput | "code", string][] = [
  ["code", "Code"],
  ["name", "Name"],
  ["type", "Type"],
  ["company", "Company"],
  ["gender", "Gender"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["province", "Province"],
  ["district", "District"],
  ["village", "Village"],
  ["priceLevel", "PriceLevel"],
  ["note", "Note"],
];

export default function Customers() {
  const navigate = useNavigate();
  const { customers, deleteCustomer, importCustomers } = useCustomers();

  const [type, setType] = useState<CustomerType | "all">("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Customer | null | undefined>(undefined);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const q = search.trim().toLowerCase();
  const rows = customers.filter(
    (c) =>
      (type === "all" || c.type === type) &&
      (!q || [c.name, c.phone, c.code, c.email, c.company].some((v) => String(v ?? "").toLowerCase().includes(q)))
  );

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
  };

  const exportCsv = () =>
    downloadCsv(`customers-${new Date().toISOString().slice(0, 10)}.csv`, [
      CSV_COLUMNS.map(([, h]) => h),
      ...rows.map((c) => CSV_COLUMNS.map(([key]) => c[key])),
    ]);

  const importCsv = async (file?: File) => {
    if (!file) return;
    const [header, ...data] = parseCsv((await file.text()).replace(/^﻿/, ""));
    if (!header) return flash("ໄຟລ໌ວ່າງເປົ່າ");
    const index = new Map(header.map((h, i) => [h.trim().toLowerCase(), i]));
    const get = (cells: string[], name: string) => (cells[index.get(name.toLowerCase()) ?? -1] ?? "").trim();

    const parsed: CustomerInput[] = data.map((cells) => {
      const t = get(cells, "Type");
      const g = get(cells, "Gender");
      const p = get(cells, "PriceLevel");
      const company = t === "company" || t === "ນິຕິບຸກຄົນ";
      return {
        name: get(cells, "Name"),
        type: company ? "company" : "person",
        company: get(cells, "Company"),
        gender: company ? "" : ((Object.keys(genderLabels).find((k) => k === g || genderLabels[k as keyof typeof genderLabels] === g) ?? "") as Gender),
        phone: get(cells, "Phone"),
        email: get(cells, "Email"),
        province: get(cells, "Province"),
        district: get(cells, "District"),
        village: get(cells, "Village"),
        priceLevel: (priceLevels.some((l) => l.value === p) ? p : "retail") as PriceLevel,
        note: get(cells, "Note"),
        vehicles: [],
      };
    });

    const { added, updated } = importCustomers(parsed);
    flash(`Import ສຳເລັດ: ເພີ່ມ ${added}, ອັບເດດ ${updated} ລາຍການ (ອີງຕາມເບີໂທ)`);
  };

  const remove = (c: Customer) => {
    if (window.confirm(`ລົບລູກຄ້າ "${c.name}" ແທ້ບໍ?`)) deleteCustomer(c.id);
  };

  const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-slate-500";
  const td = "whitespace-nowrap px-4 py-3 text-xs text-slate-600";
  const toolButton =
    "flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:border-orange-300 hover:text-accent";

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex w-fit rounded-xl bg-slate-100 p-1">
          {(
            [
              ["all", "ທັງໝົດ"],
              ["person", "ບຸກຄົນ"],
              ["company", "ນິຕິບຸກຄົນ"],
            ] as [CustomerType | "all", string][]
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              onClick={() => setType(value)}
              className={`rounded-lg px-4 py-1.5 text-xs font-medium ${type === value ? "bg-white text-accent shadow-sm" : "text-slate-500"}`}
            >
              {text}
            </button>
          ))}
        </div>

        <div className="relative lg:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ຄົ້ນຫາ ຊື່, ເບີໂທ, ລະຫັດ..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm outline-none focus:border-accent"
          />
        </div>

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
            onClick={() => setEditing(null)}
            className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            <Plus size={14} /> ເພີ່ມລູກຄ້າ
          </button>
        </div>
      </div>

      {notice && <p role="status" className="rounded-xl bg-orange-50 px-4 py-2 text-xs text-orange-700">{notice}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="max-h-[calc(100vh-240px)] min-h-[50vh] overflow-auto">
          <table className="w-full min-w-[1150px]">
            <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#e2e8f0]">
              <tr>
                <th className={th}>ລະຫັດ</th>
                <th className={th}>ຊື່ລູກຄ້າ</th>
                <th className={th}>ບໍລິສັດ</th>
                <th className={th}>ປະເພດ</th>
                <th className={th}>ເພດ</th>
                <th className={th}>ເບີໂທ</th>
                <th className={th}>ແຂວງ</th>
                <th className={th}>ເມືອງ</th>
                <th className={th}>ບ້ານ</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr
                  key={c.id}
                  onClick={rowClick(() => navigate(`/customers/${c.id}`))}
                  className={`border-t border-slate-100 ${clickableRow}`}
                >
                  <td className={td}>
                    <button type="button" onClick={() => navigate(`/customers/${c.id}`)} className="font-mono font-medium text-accent hover:underline">
                      {c.code}
                    </button>
                  </td>
                  <td className={td}>
                    <div className="flex items-center gap-2.5">
                      {c.photo ? (
                        <img src={c.photo} alt="" className="h-8 w-8 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-50 text-[11px] font-bold text-accent">
                          {initials(c.name)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm text-slate-900">{c.name}</p>
                        {c.email && <p className="truncate text-[11px] text-slate-400">{c.email}</p>}
                      </div>
                    </div>
                  </td>
                  <td className={td}>{c.company || "—"}</td>
                  <td className={td}>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] ${
                        c.type === "company" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {c.type === "company" ? "ນິຕິບຸກຄົນ" : "ບຸກຄົນ"}
                    </span>
                  </td>
                  <td className={td}>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] ${
                        c.type === "company"
                          ? "border-slate-200 bg-slate-50 text-slate-500"
                          : c.gender === "female"
                            ? "border-pink-200 bg-pink-50 text-pink-600"
                            : "border-blue-200 bg-blue-50 text-blue-600"
                      }`}
                    >
                      {c.type === "company" ? "ນິຕິບຸກຄົນ" : c.gender ? genderLabels[c.gender] : "—"}
                    </span>
                  </td>
                  <td className={td}>
                    {c.phone ? (
                      <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="flex items-center gap-1 hover:text-accent">
                        <Phone size={11} /> {c.phone}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={td}>{c.province || "—"}</td>
                  <td className={td}>{c.district || "—"}</td>
                  <td className={td}>{c.village || "—"}</td>
                  <td className={td}>
                    <div className="flex items-center justify-end gap-1 text-slate-400">
                      <button type="button" title="ເບິ່ງ" onClick={() => navigate(`/customers/${c.id}`)} className="p-1 hover:text-accent">
                        <Eye size={14} />
                      </button>
                      <button type="button" title="ແກ້ໄຂ" onClick={() => setEditing(c)} className="p-1 hover:text-accent">
                        <Pencil size={14} />
                      </button>
                      <button type="button" title="ລົບ" onClick={() => remove(c)} className="p-1 hover:text-accent">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-sm text-slate-400">
                    ບໍ່ພົບລູກຄ້າ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">ສະແດງ {rows.length} ລາຍການ</div>
      </div>

      {editing !== undefined && <CustomerFormModal customer={editing ?? undefined} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
