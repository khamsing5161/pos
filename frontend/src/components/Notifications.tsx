import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CircleCheck, Clock, PackageX, ReceiptText } from "lucide-react";

import useCustomers from "../pages/customers/useCustomers";
import useAlerts from "./useAlerts";
import useNotificationState from "./useNotificationState";
import { stockLevel } from "../pages/inventory/utils";

const money = (n: number) => `₭${Math.round(n).toLocaleString("en-US")}`;
const ymd = (value?: string) => (value ? value.split("-").reverse().join("/") : "");

export default function Notifications() {
  const navigate = useNavigate();
  const alerts = useAlerts();
  const { nameOf } = useCustomers();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const go = (path: string, readKeys: string[]) => {
    markRead(readKeys);
    setOpen(false);
    navigate(path);
  };

  const all = [
    {
      key: "overdue",
      title: "ໜີ້ເກີນກຳນົດ",
      icon: ReceiptText,
      tone: "text-red-600 bg-red-50",
      items: alerts.overdue.map((s) => ({
        key: `overdue:${s.id}`,
        title: `${s.id} · ${nameOf(s.customerId)}`,
        sub: `ຄ້າງ ${money(s.balance)} · ນັດ ${ymd(s.dueDate)}`,
        path: `/sales/${s.id}`,
      })),
      more: "/sales",
    },
    {
      key: "stock",
      title: "ສິນຄ້າໃກ້ໝົດ / ຕິດລົບ",
      icon: PackageX,
      tone: "text-amber-700 bg-amber-50",
      items: alerts.lowStock.map((p) => ({
        // The level is part of the key: going from "low" to "negative" is a new notification.
        key: `stock:${p.id}:${stockLevel(p)}`,
        title: p.name,
        sub: `${p.sku} · ຄົງເຫຼືອ ${p.stock} ${p.unit ?? ""}`,
        path: `/inventory/${p.id}`,
      })),
      more: "/purchase",
    },
    {
      key: "orders",
      title: "ລໍຖ້າເຄື່ອງເຂົ້າສາງ",
      icon: Clock,
      tone: "text-sky-700 bg-sky-50",
      items: alerts.pendingOrders.map((o) => ({
        key: `order:${o.ref}:${o.status}`,
        title: o.ref,
        sub: `${o.supplierName || "ບໍ່ລະບຸຜູ້ສະໜອງ"} · ${o.status === "partial" ? "ຮັບບໍ່ຄົບ" : "ລໍຖ້າ"}`,
        path: "/purchase",
      })),
      more: "/purchase",
    },
  ];

  const { isVisible, markRead } = useNotificationState(all.flatMap((s) => s.items.map((i) => i.key)));

  // Hidden once opened, or 24 hours after they first appeared.
  const sections = all
    .map((s) => ({ ...s, items: s.items.filter((i) => isVisible(i.key)) }))
    .filter((s) => s.items.length > 0);

  const total = sections.reduce((n, s) => n + s.items.length, 0);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications (${total})`}
        className={`relative rounded-xl p-2.5 transition ${open ? "bg-orange-50 text-accent" : "bg-slate-100 text-slate-500 hover:text-slate-700"}`}
      >
        <Bell size={20} />
        {total > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {total > 99 ? "99+" : total}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-bold text-slate-900">ແຈ້ງເຕືອນ</p>
            {total > 0 ? (
              <button
                type="button"
                onClick={() => markRead(sections.flatMap((s) => s.items.map((i) => i.key)))}
                className="text-xs font-medium text-accent hover:underline"
              >
                ອ່ານທັງໝົດ ({total})
              </button>
            ) : (
              <span className="text-xs text-slate-400">0 ລາຍການ</span>
            )}
          </div>

          <div className="max-h-[70vh] overflow-y-auto">
            {sections.length ? (
              sections.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.key} className="border-b border-slate-100 py-2 last:border-0">
                    <div className="flex items-center gap-2 px-4 py-1.5">
                      <span className={`rounded-lg p-1.5 ${s.tone}`}>
                        <Icon size={14} />
                      </span>
                      <p className="flex-1 text-xs font-semibold text-slate-700">{s.title}</p>
                      <span className="rounded-full bg-slate-100 px-2 text-[11px] text-slate-500">{s.items.length}</span>
                    </div>
                    {s.items.slice(0, 4).map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => go(item.path, [item.key])}
                        className="block w-full px-4 py-1.5 pl-12 text-left hover:bg-orange-50"
                      >
                        <span className="block truncate text-sm text-slate-800">{item.title}</span>
                        <span className="block truncate text-xs text-slate-400">{item.sub}</span>
                      </button>
                    ))}
                    {s.items.length > 4 && (
                      <button
                        type="button"
                        onClick={() => go(s.more, s.items.map((i) => i.key))}
                        className="px-4 py-1 pl-12 text-xs font-medium text-accent hover:underline"
                      >
                        ເບິ່ງທັງໝົດ ({s.items.length})
                      </button>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center gap-2 py-10 text-sm text-slate-400">
                <CircleCheck size={28} className="text-emerald-400" />
                ບໍ່ມີແຈ້ງເຕືອນໃໝ່
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
