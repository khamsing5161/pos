import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarRange, Gift, Hash, Infinity as InfinityIcon, Pencil, Repeat, ShoppingBag, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import useInventory from "../inventory/hooks/useInventory";
import useCustomers from "../customers/useCustomers";
import { clickableRow, rowClick } from "../../utils/rowClick";
import { formatDate } from "../inventory/utils";
import PackageFormModal from "./PackageFormModal";
import { Toggle } from "./components";
import { discountText, packagePricing, packageStatus, packageTypeLabel, soldCount, statusStyles } from "./utils";

const money = (n: number) => `₭${n.toLocaleString("en-US")}`;

function Row({ icon, label, value }: { icon?: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-xs">
      <span className="flex items-center gap-2 text-slate-500">
        {icon && <span className="text-slate-400">{icon}</span>}
        {label}
      </span>
      <span className="text-right text-slate-800">{value}</span>
    </div>
  );
}

export default function PackageDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { products, movements, deleteProduct, setPackageActive } = useInventory();
  const [editing, setEditing] = useState(false);
  const { nameOf } = useCustomers();

  const pkg = products.find((p) => String(p.id) === id && p.type === "package");

  if (!pkg) {
    return (
      <div className="py-24 text-center text-sm text-slate-400">
        ບໍ່ພົບ Package ·{" "}
        <button type="button" onClick={() => navigate("/package")} className="text-accent">
          ກັບຄືນ
        </button>
      </div>
    );
  }

  const pricing = packagePricing(pkg, products);
  const status = statusStyles[packageStatus(pkg, movements)];
  const sold = soldCount(pkg.id, movements);
  const sales = movements.filter((m) => m.productId === pkg.id && m.type === "sale");
  const isBuyGet = pkg.packageType === "buyget";

  const remove = () => {
    if (!window.confirm(`ລົບ Package "${pkg.name}" ແທ້ບໍ?`)) return;
    if (!deleteProduct(pkg.id)) navigate("/package");
  };

  const th = "whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-slate-500";
  const td = "whitespace-nowrap px-3 py-3 text-xs text-slate-600";

  return (
    <div className="min-w-0 space-y-4">
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <button type="button" onClick={() => navigate("/package")} className="flex items-center gap-1 hover:text-accent">
          <ArrowLeft size={13} /> Package
        </button>
        <span>/</span>
        <span className="font-medium text-slate-700">{pkg.name}</span>
      </nav>

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-white">
          <Gift size={24} />
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-base font-bold text-slate-900">{pkg.name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-md bg-orange-50 px-2 py-0.5 font-mono text-accent">{pkg.sku}</span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">{packageTypeLabel(pkg.packageType)}</span>
            <span className={`flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5 font-medium ${status.className}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {status.label}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-[88px] rounded-xl bg-orange-50 px-4 py-2.5 text-center">
            <p className="text-[11px] text-slate-500">ລາຄາຫຼັງຫຼຸດ</p>
            <p className="mt-1 text-base font-bold text-accent">{money(pricing.price)}</p>
          </div>
          <div className="min-w-[88px] rounded-xl bg-slate-50 px-4 py-2.5 text-center">
            <p className="text-[11px] text-slate-500">ຂາຍໄດ້</p>
            <p className="mt-1 text-base font-bold text-slate-800">
              {sold}
              {pkg.usageLimit ? <span className="text-xs font-normal text-slate-400"> / {pkg.usageLimit}</span> : null}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Toggle checked={pkg.active !== false} onChange={(v) => setPackageActive(pkg.id, v)} label="ເປີດ/ປິດ Package" />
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
              aria-label="Delete package"
              className="rounded-xl border border-slate-200 px-2.5 py-2 text-slate-400 hover:text-accent"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-bold text-slate-900">ເງື່ອນໄຂ</h2>
            <Row icon={<Hash size={13} />} label="ວິທີຫຼຸດ" value={discountText(pkg)} />
            {pkg.packageType === "campaign" && (
              <Row
                icon={<CalendarRange size={13} />}
                label="ໄລຍະເວລາ"
                value={`${pkg.startDate ? formatDate(pkg.startDate) : "—"} - ${pkg.endDate ? formatDate(pkg.endDate) : "—"}`}
              />
            )}
            {pkg.packageType === "monthly" && (
              <Row icon={<Repeat size={13} />} label="ໃຊ້ໄດ້" value={`${pkg.usesPerCycle ?? 1} ຄັ້ງ / ${pkg.cycleDays ?? 30} ວັນ / ລູກຄ້າ`} />
            )}
            <Row
              icon={<InfinityIcon size={13} />}
              label="ຈຳກັດຈຳນວນ"
              value={pkg.usageLimit ? `${pkg.usageLimit} (ເຫຼືອ ${Math.max(0, pkg.usageLimit - sold)})` : "ບໍ່ຈຳກັດ"}
            />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-bold text-slate-900">ລາຄາ</h2>
            <Row label="ລາຄາປົກກະຕິ" value={<span className="text-slate-400 line-through">{money(pricing.normal)}</span>} />
            <Row label="ລາຄາຫຼັງຫຼຸດ" value={<span className="font-semibold text-accent">{money(pricing.price)}</span>} />
            <Row label="ປະຢັດໄດ້" value={<span className="font-semibold text-emerald-600">{`${money(pricing.saving)} (${pricing.percent}%)`}</span>} />
          </section>
        </div>

        <div className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-bold text-slate-900">ສິນຄ້າໃນ Package</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px]">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className={th}>ສິນຄ້າ</th>
                    <th className={th}>SKU</th>
                    {isBuyGet && <th className={th}>ປະເພດ</th>}
                    <th className={`${th} text-right`}>ລາຄາ</th>
                    <th className={`${th} text-center`}>ຈຳນວນ</th>
                    <th className={`${th} text-right`}>ຄົງເຫຼືອ</th>
                  </tr>
                </thead>
                <tbody>
                  {(pkg.items ?? []).map((item) => {
                    const p = products.find((x) => x.id === item.productId);
                    return (
                      <tr
                        key={`${item.productId}-${item.free ? "f" : "m"}`}
                        onClick={p ? rowClick(() => navigate(`/inventory/${p.id}`)) : undefined}
                        className={`border-b border-slate-50 ${p ? clickableRow : ""}`}
                      >
                        <td className={`${td} text-slate-900`}>
                          {p ? (
                            <button type="button" onClick={() => navigate(`/inventory/${p.id}`)} className="hover:text-accent">
                              {p.name}
                            </button>
                          ) : (
                            <span className="text-red-600">ສິນຄ້າຖືກລົບ</span>
                          )}
                        </td>
                        <td className={`${td} font-mono text-slate-400`}>{p?.sku ?? "—"}</td>
                        {isBuyGet && (
                          <td className={td}>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] ${
                                item.free ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-accent"
                              }`}
                            >
                              {item.free ? "ແຖມ" : "ຕ້ອງຊື້"}
                            </span>
                          </td>
                        )}
                        <td className={`${td} text-right`}>{item.free ? <span className="text-emerald-600">ຟຣີ</span> : money(p?.price ?? 0)}</td>
                        <td className={`${td} text-center font-semibold text-slate-900`}>{item.quantity}</td>
                        <td className={`${td} text-right ${p && p.stock < item.quantity ? "text-red-600" : ""}`}>{p?.stock ?? 0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShoppingBag size={14} /> ປະຫວັດການຂາຍ
              <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-normal text-slate-500">{sales.length}</span>
            </h2>
            {sales.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px]">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className={th}>ເລກບິນ</th>
                      <th className={th}>ລູກຄ້າ</th>
                      <th className={`${th} text-center`}>ຈຳນວນ</th>
                      <th className={`${th} text-right`}>ລາຄາ</th>
                      <th className={`${th} text-right`}>ລວມ</th>
                      <th className={th}>ວັນທີ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((m) => (
                      <tr
                        key={m.id}
                        onClick={m.ref.startsWith("RV-") ? rowClick(() => navigate(`/sales/${m.ref}`)) : undefined}
                        className={`border-b border-slate-50 ${m.ref.startsWith("RV-") ? clickableRow : ""}`}
                      >
                        <td className={`${td} font-mono text-accent`}>{m.ref}</td>
                        <td className={td}>{m.customerId ? nameOf(m.customerId) : "—"}</td>
                        <td className={`${td} text-center font-semibold`}>{Math.abs(m.quantity)}</td>
                        <td className={`${td} text-right`}>{money(m.unitPrice)}</td>
                        <td className={`${td} text-right font-semibold text-accent`}>{money(m.unitPrice * Math.abs(m.quantity))}</td>
                        <td className={td}>{formatDate(m.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-10 text-center text-xs text-slate-400">ຍັງບໍ່ມີປະຫວັດການຂາຍ</p>
            )}
          </section>
        </div>
      </div>

      {editing && <PackageFormModal pkg={pkg} onClose={() => setEditing(false)} />}
    </div>
  );
}
