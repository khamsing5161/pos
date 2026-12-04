import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Car, Mail, MapPin, Paperclip, Pencil, Phone, ReceiptText, Tag, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { formatDate } from "../inventory/utils";
import CustomerFormModal from "./CustomerFormModal";
import useCustomers from "./useCustomers";
import useSales from "../sales/useSales";
import { clickableRow, rowClick } from "../../utils/rowClick";
import { genderLabels, initials, priceLevels } from "./options";

const money = (n: number) => `₭${n.toLocaleString("en-US")}`;

const paymentLabels = { full: "ຈ່າຍເຕັມ", partial: "ແບ່ງຈ່າຍ", debt: "ຕິດໜີ້" } as const;

function Row({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-xs">
      <span className="flex shrink-0 items-center gap-2 text-slate-500">
        <span className="text-slate-400">{icon}</span>
        {label}
      </span>
      <span className="text-right text-slate-800">{value || "—"}</span>
    </div>
  );
}

export default function CustomerDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { findCustomer, deleteCustomer } = useCustomers();
  const { sales } = useSales();
  const [editing, setEditing] = useState(false);

  const customer = findCustomer(id ?? "");

  if (!customer) {
    return (
      <div className="py-24 text-center text-sm text-slate-400">
        ບໍ່ພົບລູກຄ້າ ·{" "}
        <button type="button" onClick={() => navigate("/customers")} className="text-accent">
          ກັບຄືນ
        </button>
      </div>
    );
  }

  const history = sales.filter((s) => s.customerId === customer.id);
  const spent = history.reduce((s, p) => s + p.total, 0);
  const owed = history.reduce((s, p) => s + p.balance, 0);
  const address = [customer.village, customer.district, customer.province].filter(Boolean).join(", ");

  const remove = () => {
    if (!window.confirm(`ລົບລູກຄ້າ "${customer.name}" ແທ້ບໍ?`)) return;
    deleteCustomer(customer.id);
    navigate("/customers");
  };

  const th = "whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-slate-500";
  const td = "whitespace-nowrap px-3 py-3 text-xs text-slate-600";

  return (
    <div className="min-w-0 space-y-4">
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <button type="button" onClick={() => navigate("/customers")} className="flex items-center gap-1 hover:text-accent">
          <ArrowLeft size={13} /> ລູກຄ້າ
        </button>
        <span>/</span>
        <span className="font-medium text-slate-700">{customer.name}</span>
      </nav>

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center">
        {customer.photo ? (
          <img src={customer.photo} alt="" className="h-16 w-16 rounded-2xl object-cover" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-xl font-bold text-accent">
            {initials(customer.name)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-md bg-orange-50 px-2 py-0.5 font-mono text-accent">{customer.code}</span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
              {customer.type === "company" ? "ນິຕິບຸກຄົນ" : "ບຸກຄົນ"}
            </span>
          </div>
          <h1 className="mt-1.5 text-lg font-bold text-slate-900">{customer.name}</h1>
          {customer.company && <p className="text-xs text-slate-500">{customer.company}</p>}
        </div>

        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-[96px] rounded-xl bg-slate-50 px-4 py-2.5 text-center">
            <p className="text-[11px] text-slate-500">ຊື້ທັງໝົດ</p>
            <p className="mt-1 text-base font-bold text-slate-800">{money(spent)}</p>
          </div>
          <div className="min-w-[96px] rounded-xl bg-orange-50 px-4 py-2.5 text-center">
            <p className="text-[11px] text-slate-500">ຍອດຄ້າງຊຳລະ</p>
            <p className="mt-1 text-base font-bold text-accent">{money(owed)}</p>
          </div>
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
            aria-label="Delete customer"
            className="rounded-xl border border-slate-200 px-2.5 py-2 text-slate-400 hover:text-accent"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-2 text-sm font-bold text-slate-900">ຂໍ້ມູນລູກຄ້າ</h2>
          <Row icon={<Phone size={13} />} label="ເບີໂທ" value={customer.phone} />
          <Row icon={<Mail size={13} />} label="ອີເມວ" value={customer.email} />
          {customer.type === "person" && (
            <Row icon={<Tag size={13} />} label="ເພດ" value={customer.gender ? genderLabels[customer.gender] : ""} />
          )}
          <Row icon={<MapPin size={13} />} label="ທີ່ຢູ່" value={address} />
          <Row icon={<Tag size={13} />} label="ລະດັບລາຄາ" value={priceLevels.find((p) => p.value === customer.priceLevel)?.label} />          {customer.note && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{customer.note}</p>}
        </section>

        <div className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Car size={15} /> ລົດ
              <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-normal text-slate-500">{customer.vehicles.length}</span>
            </h2>
            {customer.vehicles.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {customer.vehicles.map((v) => (
                  <div key={v.id} className="flex gap-3 rounded-xl border border-slate-200 p-3">
                    {v.photo ? (
                      <img src={v.photo} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-300">
                        <Car size={24} />
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5 text-xs text-slate-500">
                      <p className="text-sm font-semibold text-slate-900">
                        {[v.brand, v.model].filter(Boolean).join(" ") || "ລົດ"} {v.year}
                      </p>
                      <p>
                        ທະບຽນ: <span className="text-slate-700">{[v.plateProvince, v.plate].filter(Boolean).join(" ") || "—"}</span>
                      </p>
                      <p>
                        ສີ {v.color || "—"} · ເກຍ {v.gear || "—"} · {v.mileage ? `${Number(v.mileage).toLocaleString("en-US")} km` : "— km"}
                      </p>
                      {(v.engineNo || v.chassisNo) && (
                        <p className="font-mono text-[10px]">
                          {v.engineNo && `E: ${v.engineNo}`} {v.chassisNo && `C: ${v.chassisNo}`}
                        </p>
                      )}
                      {v.documents.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {v.documents.map((d, i) =>
                            d.image ? (
                              <a key={i} href={d.image} target="_blank" rel="noreferrer" title={d.name}>
                                <img src={d.image} alt={d.name} className="h-8 w-8 rounded object-cover" />
                              </a>
                            ) : (
                              <span key={i} className="flex items-center gap-1 rounded bg-slate-100 px-1.5 py-1 text-[10px]">
                                <Paperclip size={10} /> {d.name}
                              </span>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-slate-400">ຍັງບໍ່ມີລົດ</p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900">
              <ReceiptText size={15} /> ປະຫວັດການຊື້
              <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-normal text-slate-500">{history.length}</span>
            </h2>
            {history.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px]">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className={th}>ເລກບິນ</th>
                      <th className={th}>ວັນທີ</th>
                      <th className={`${th} text-center`}>ລາຍການ</th>
                      <th className={th}>ການຊຳລະ</th>
                      <th className={`${th} text-right`}>ຍອດລວມ</th>
                      <th className={`${th} text-right`}>ຄ້າງຊຳລະ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((p) => (
                      <tr key={p.id} onClick={rowClick(() => navigate(`/sales/${p.id}`))} className={`border-b border-slate-50 ${clickableRow}`}>
                        <td className={td}>
                          <button type="button" onClick={() => navigate(`/sales/${p.id}`)} className="font-mono text-accent hover:underline">
                            {p.id}
                          </button>
                        </td>
                        <td className={td}>{formatDate(p.date)}</td>
                        <td className={`${td} text-center`}>{p.items.length}</td>
                        <td className={td}>{paymentLabels[p.paymentType]}</td>
                        <td className={`${td} text-right font-semibold text-slate-900`}>{money(p.total)}</td>
                        <td className={`${td} text-right ${p.balance > 0 ? "font-semibold text-red-600" : ""}`}>{money(p.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-slate-400">ຍັງບໍ່ມີປະຫວັດການຊື້</p>
            )}
          </section>
        </div>
      </div>

      {editing && <CustomerFormModal customer={customer} onClose={() => setEditing(false)} />}
    </div>
  );
}
