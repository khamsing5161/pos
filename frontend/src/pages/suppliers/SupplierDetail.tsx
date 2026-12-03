import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Mail, MapPin, Pencil, Phone, ShoppingBag, Trash2, Truck } from "lucide-react";

import useInventory from "../inventory/hooks/useInventory";
import { orderTotalLak } from "../inventory/types/inventory.types";
import { formatDate, money } from "../inventory/utils";
import SupplierFormModal from "./SupplierFormModal";
import ReceiveOrderModal, { OrderDetailModal, OrderStatusBadge, ReceiveButton } from "../purchase/ReceiveOrder";
import useSuppliers from "./useSuppliers";

export default function SupplierDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { findSupplier, deleteSupplier } = useSuppliers();
  const { orders } = useInventory();
  const [receiving, setReceiving] = useState<string | null>(null);
  const receivingOrder = orders.find((o) => o.ref === receiving);
  const [viewing, setViewing] = useState<string | null>(null);
  const viewingOrder = orders.find((o) => o.ref === viewing);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  const supplier = findSupplier(id ?? "");

  if (!supplier) {
    return (
      <div className="py-24 text-center text-sm text-slate-400">
        ບໍ່ພົບຜູ້ສະໜອງ ·{" "}
        <button type="button" onClick={() => navigate("/suppliers")} className="text-accent">
          ກັບຄືນ
        </button>
      </div>
    );
  }

  const history = orders.filter((o) => o.supplierId === supplier.id);
  const total = history.reduce((s, o) => s + orderTotalLak(o), 0);

  const remove = () => {
    if (history.length) return setError(`ລົບບໍ່ໄດ້ ເພາະມີ ${history.length} ໃບສັ່ງຊື້ — ໃຫ້ປິດໃຊ້ງານແທນ`);
    if (!window.confirm(`ລົບຜູ້ສະໜອງ "${supplier.name}" ແທ້ບໍ?`)) return;
    deleteSupplier(supplier.id);
    navigate("/suppliers");
  };

  const th = "whitespace-nowrap px-5 py-3 text-left text-sm font-medium text-slate-500";
  const td = "whitespace-nowrap px-5 py-3.5 text-sm";

  return (
    <div className="min-w-0 space-y-5">
      <nav className="flex items-center gap-2 text-sm text-slate-400">
        <button type="button" onClick={() => navigate("/suppliers")} className="flex items-center gap-1 hover:text-accent">
          <ArrowLeft size={14} /> ຜູ້ສະໜອງ
        </button>
        <span>/</span>
        <span className="text-slate-700">{supplier.name}</span>
      </nav>

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 md:flex-row md:items-center">
        {supplier.photo ? (
          <img src={supplier.photo} alt="" className="h-16 w-16 rounded-2xl border border-slate-100 object-contain" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-accent">
            <Truck size={26} />
          </div>
        )}
        <div>
          <h1 className="text-lg font-bold text-slate-900">{supplier.name}</h1>
          {!supplier.active && <span className="text-xs text-slate-400">ປິດໃຊ້ງານ</span>}
        </div>
        <div className="flex gap-3">
          <div className="rounded-xl bg-orange-50/60 px-5 py-2.5 text-center">
            <p className="text-xs text-slate-500">ຈຳນວນສັ່ງຊື້</p>
            <p className="mt-0.5 text-lg font-bold text-accent">{history.length}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 px-5 py-2.5 text-center">
            <p className="text-xs text-slate-500">ຍອດລວມ</p>
            <p className="mt-0.5 text-lg font-bold text-emerald-600">{money(total)}</p>
          </div>
        </div>
        <div className="flex gap-2 md:ml-auto">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex items-center gap-1.5 rounded-xl border border-orange-300 px-4 py-2 text-sm font-medium text-accent hover:bg-orange-50"
          >
            <Pencil size={14} /> ແກ້ໄຂ
          </button>
          <button type="button" onClick={remove} aria-label="Delete supplier" className="rounded-xl border border-slate-200 px-3 text-slate-400 hover:text-accent">
            <Trash2 size={15} />
          </button>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-xs text-red-600">{error}</p>}

      <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
        <section className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold text-slate-800">ຂໍ້ມູນຕິດຕໍ່</h2>
          {[
            { icon: <Phone size={15} />, label: "ເບີໂທ", value: supplier.phone },
            { icon: <Mail size={15} />, label: "ອີເມວ", value: supplier.email },
            { icon: <MapPin size={15} />, label: "ທີ່ຢູ່", value: supplier.address },
          ]
            .filter((r) => r.value)
            .map((r) => (
              <div key={r.label} className="flex items-start gap-3">
                <span className="rounded-full bg-orange-50 p-2.5 text-accent">{r.icon}</span>
                <div>
                  <p className="text-xs text-slate-400">{r.label}</p>
                  <p className="text-sm text-slate-800">{r.value}</p>
                </div>
              </div>
            ))}
          {supplier.note && <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{supplier.note}</p>}
        </section>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <h2 className="flex items-center gap-2 px-5 py-4 text-sm font-bold text-slate-800">
            <ShoppingBag size={16} className="text-accent" /> ປະຫວັດການສັ່ງຊື້ ({history.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="bg-slate-50/70">
                <tr>
                  <th className={th}>ເລກສັ່ງຊື້</th>
                  <th className={th}>ວັນທີ</th>
                  <th className={th}>ຍອດລວມ</th>
                  <th className={th}>ສະຖານະ</th>
                </tr>
              </thead>
              <tbody>
                {history.map((o) => (
                  <tr
                    key={o.ref}
                    onClick={() => setViewing(o.ref)}
                    className="cursor-pointer border-t border-slate-100 hover:bg-orange-50/40"
                  >
                    <td className={`${td} font-semibold text-accent`}>{o.ref}</td>
                    <td className={`${td} text-slate-400`}>{formatDate(o.createdAt)}</td>
                    <td className={`${td} font-semibold text-slate-900`}>{money(orderTotalLak(o))}</td>
                    <td className={td} onClick={(e) => e.stopPropagation()}>
                      <span className="inline-flex items-center gap-2">
                        <OrderStatusBadge order={o} onClick={() => setViewing(o.ref)} />
                        {o.status !== "received" && <ReceiveButton onClick={() => setReceiving(o.ref)} />}
                      </span>
                    </td>
                  </tr>
                ))}
                {!history.length && (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-sm text-slate-400">
                      ຍັງບໍ່ມີການສັ່ງຊື້
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {editing && <SupplierFormModal supplier={supplier} onClose={() => setEditing(false)} />}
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
    </div>
  );
}
