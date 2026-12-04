import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeftRight,
  Boxes,
  CircleCheck,
  ClipboardList,
  Database,
  Download,
  ImagePlus,
  LayoutGrid,
  Lock,
  Package as PackageIcon,
  ReceiptText,
  RotateCcw,
  Settings2,
  Store,
  Receipt,
  Trash2,
  TriangleAlert,
  Truck,
  Upload,
  Users,
  X,
} from "lucide-react";

import { navigation } from "../../config/navigation";
import { ALWAYS_ON } from "../../context/SettingsContext";
import type { ShopInfo } from "../../context/SettingsContext";
import { readImage } from "../../utils/image";
import { Toggle } from "../package/components";
import useSettings from "./useSettings";

type Tab = "pages" | "shop" | "sales" | "data";

const STORAGE_PREFIX = "flowpos-";
const STORAGE_LIMIT = 5 * 1024 * 1024; // typical browser localStorage quota

const input =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-accent focus:ring-2 focus:ring-orange-100";
const label = "mb-1.5 block text-xs font-medium text-slate-600";

const appKeys = () => Object.keys(localStorage).filter((k) => k.startsWith(STORAGE_PREFIX));

// ---------- Reload helpers ----------
// Stores keep their data in memory, so changes made straight to storage need a reload.
// These bring the user back to Settings › data with a message afterwards.

const FLASH_KEY = "flowpos-flash";

let pendingFlash: string | null = (() => {
  try {
    const text = sessionStorage.getItem(FLASH_KEY);
    sessionStorage.removeItem(FLASH_KEY);
    return text;
  } catch {
    return null;
  }
})();

function reloadToData(message: string) {
  try {
    sessionStorage.setItem("flowpos-return", "/settings");
    sessionStorage.setItem(FLASH_KEY, message);
  } catch {
    // session storage blocked: reload still works, it just lands on home
  }
  window.location.reload();
}

// ---------- Data sections ----------

const KEYS = {
  products: "flowpos-inventory-products-v1",
  movements: "flowpos-inventory-movements-v1",
  orders: "flowpos-purchase-orders-v1",
  sales: "flowpos-sales-v1",
  customers: "flowpos-customers-v1",
  suppliers: "flowpos-suppliers-v1",
  settings: "flowpos-settings-v1",
};

const readList = (key: string): { type?: string }[] => {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const writeList = (key: string, list: unknown[]) => localStorage.setItem(key, JSON.stringify(list));

interface DataSection {
  id: string;
  title: string;
  note: string;
  icon: typeof Store;
  key: string;
  /** Items in this section; null when it is not a list (settings). */
  count: () => number | null;
  clear: () => void;
}

const sections: DataSection[] = [
  {
    id: "products",
    title: "ສິນຄ້າ",
    note: "ລົບສິນຄ້າທັງໝົດ ລວມທັງ Package ແລະ ບາໂຄ້ດ — ບິນເກົ່າຍັງຢູ່",
    icon: Boxes,
    key: KEYS.products,
    count: () => readList(KEYS.products).filter((p) => p.type !== "package").length,
    clear: () => writeList(KEYS.products, []),
  },
  {
    id: "packages",
    title: "Package",
    note: "ລົບສະເພາະຊຸດສິນຄ້າ — ສິນຄ້າໃນສາງຍັງຢູ່",
    icon: PackageIcon,
    key: KEYS.products,
    count: () => readList(KEYS.products).filter((p) => p.type === "package").length,
    clear: () => writeList(KEYS.products, readList(KEYS.products).filter((p) => p.type !== "package")),
  },
  {
    id: "movements",
    title: "ປະຫວັດເຄື່ອນໄຫວສະຕ໊ອກ",
    note: "ລາຍການ ເຂົ້າ / ອອກ / ປັບສະຕ໊ອກ — ຈຳນວນສະຕ໊ອກປັດຈຸບັນບໍ່ປ່ຽນ",
    icon: ArrowLeftRight,
    key: KEYS.movements,
    count: () => readList(KEYS.movements).length,
    clear: () => writeList(KEYS.movements, []),
  },
  {
    id: "orders",
    title: "ໃບສັ່ງຊື້ / ເພີ່ມສະຕ໊ອກ",
    note: "ລວມໃບທີ່ລໍຖ້າຮັບ — ເຄື່ອງທີ່ຮັບເຂົ້າສາງແລ້ວຍັງຢູ່",
    icon: ClipboardList,
    key: KEYS.orders,
    count: () => readList(KEYS.orders).length,
    clear: () => writeList(KEYS.orders, []),
  },
  {
    id: "sales",
    title: "ບິນຂາຍ ແລະ ການຊຳລະ",
    note: "ລວມ ສະລິບໂອນ ແລະ ໜີ້ຄ້າງ — ສະຕ໊ອກທີ່ຂາຍອອກແລ້ວບໍ່ຄືນ",
    icon: ReceiptText,
    key: KEYS.sales,
    count: () => readList(KEYS.sales).length,
    clear: () => writeList(KEYS.sales, []),
  },
  {
    id: "customers",
    title: "ລູກຄ້າ",
    note: "ລວມ ລົດ ແລະ ລະດັບລາຄາ — ບິນເກົ່າຈະສະແດງລະຫັດແທນຊື່",
    icon: Users,
    key: KEYS.customers,
    count: () => readList(KEYS.customers).length,
    clear: () => writeList(KEYS.customers, []),
  },
  {
    id: "suppliers",
    title: "ຜູ້ສະໜອງ",
    note: "ລາຍຊື່ຜູ້ສະໜອງ — ໃບສັ່ງຊື້ເກົ່າຍັງຢູ່",
    icon: Truck,
    key: KEYS.suppliers,
    count: () => readList(KEYS.suppliers).length,
    clear: () => writeList(KEYS.suppliers, []),
  },
  {
    id: "settings",
    title: "ຕັ້ງຄ່າ",
    note: "ຂໍ້ມູນຮ້ານ, ໂລໂກ້, VAT, ໜ້າເປີດ/ປິດ ກັບເປັນຄ່າເລີ່ມຕົ້ນ",
    icon: Settings2,
    key: KEYS.settings,
    count: () => null,
    clear: () => localStorage.removeItem(KEYS.settings),
  },
];

const sizeText = (key: string) => {
  const bytes = (localStorage.getItem(key)?.length ?? 0) * 2;
  return bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

function ClearSections() {
  const [picked, setPicked] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");

  const rows = sections.map((s) => ({ ...s, n: s.count() }));
  const chosen = rows.filter((r) => picked.includes(r.id));
  const toggle = (id: string) => {
    setConfirming(false);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const run = () => {
    // "ສິນຄ້າ" already removes packages, so skip the package step when both are chosen.
    const list = picked.includes("products") ? chosen.filter((r) => r.id !== "packages") : chosen;
    list.forEach((r) => r.clear());
    reloadToData(`ລົບຂໍ້ມູນແລ້ວ: ${chosen.map((r) => r.title).join(", ")}`);
  };

  return (
    <Card title="ລົບຂໍ້ມູນແຕ່ລະສ່ວນ" note="ເລືອກສ່ວນທີ່ຕ້ອງການລົບ — ສ່ວນອື່ນຍັງຢູ່ຄືເກົ່າ. ສຳຮອງກ່ອນທຸກຄັ້ງ">
      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
        {rows.map((r) => {
          const Icon = r.icon;
          const empty = r.n === 0;
          const on = picked.includes(r.id);

          return (
            <label
              key={r.id}
              className={`flex items-center gap-3 px-4 py-3 transition-colors ${
                empty ? "cursor-not-allowed opacity-50" : on ? "cursor-pointer bg-red-50/60" : "cursor-pointer hover:bg-slate-50"
              }`}
            >
              <input
                type="checkbox"
                checked={on}
                disabled={empty}
                onChange={() => toggle(r.id)}
                className="h-4 w-4 shrink-0 accent-red-600"
                aria-label={`ເລືອກ ${r.title}`}
              />
              <span className={`rounded-lg p-2 ${on ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-500"}`}>
                <Icon size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-800">{r.title}</span>
                <span className="block text-xs text-slate-500">{r.note}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-semibold text-slate-700">{r.n === null ? "—" : `${r.n.toLocaleString("en-US")} ລາຍການ`}</span>
                {r.id !== "packages" && <span className="block text-[11px] text-slate-400">{sizeText(r.key)}</span>}
              </span>
            </label>
          );
        })}
      </div>

      {!confirming ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPicked(picked.length ? [] : rows.filter((r) => r.n !== 0 && r.id !== "settings").map((r) => r.id))}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            {picked.length ? "ຍົກເລີກການເລືອກ" : "ເລືອກທຸກຂໍ້ມູນ (ຍົກເວັ້ນຕັ້ງຄ່າ)"}
          </button>
          <button
            type="button"
            disabled={!picked.length}
            onClick={() => {
              setTyped("");
              setConfirming(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            <Trash2 size={16} /> ລົບທີ່ເລືອກ{picked.length ? ` (${picked.length})` : ""}
          </button>
        </div>
      ) : (
        <div role="alertdialog" aria-label="ຢືນຢັນການລົບ" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-red-700">
            <TriangleAlert size={16} /> ລົບຂໍ້ມູນເຫຼົ່ານີ້ຖາວອນ — ກູ້ຄືນບໍ່ໄດ້ຖ້າບໍ່ມີໄຟລ໌ສຳຮອງ
          </p>
          <ul className="mt-2 space-y-0.5 text-xs text-red-700">
            {chosen.map((r) => (
              <li key={r.id}>
                • {r.title}
                {r.n !== null && ` — ${r.n.toLocaleString("en-US")} ລາຍການ`}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && typed.trim() === "ລົບ" && run()}
              placeholder='ພິມ "ລົບ" ເພື່ອຢືນຢັນ'
              aria-label="ພິມ ລົບ ເພື່ອຢືນຢັນ"
              className={`${input} max-w-56 border-red-200`}
            />
            <button
              type="button"
              disabled={typed.trim() !== "ລົບ"}
              onClick={run}
              className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ລົບເລີຍ
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-xl px-4 py-2.5 text-sm text-slate-600 hover:bg-white">
              ຍົກເລີກ
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-bold text-slate-900">{title}</h2>
      {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SavedNote({ show }: { show: boolean }) {
  return show ? (
    <span className="flex items-center gap-1 text-xs text-emerald-600">
      <CircleCheck size={14} /> ບັນທຶກແລ້ວ
    </span>
  ) : null;
}

function PagesTab() {
  const { isPageEnabled, setPageEnabled } = useSettings();

  return (
    <Card title="ໜ້າທີ່ໃຊ້ງານ" note="ປິດໜ້າທີ່ບໍ່ໃຊ້ — ໜ້າທີ່ປິດຈະຫາຍຈາກເມນູ ແລະ ເປີດບໍ່ໄດ້. ຂໍ້ມູນຍັງຢູ່ຄືເກົ່າ ເປີດຄືນໄດ້ທຸກເວລາ.">
      <div className="space-y-5">
        {navigation.map((group) => (
          <div key={group.title}>
            <p className="mb-2 text-[10px] font-semibold tracking-widest text-slate-400">{group.title}</p>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {group.items.map((item) => {
                const Icon = item.icon;
                const locked = ALWAYS_ON.includes(item.path);
                const on = isPageEnabled(item.path);
                return (
                  <div key={item.path} className={`flex items-center gap-3 px-4 py-3 ${on ? "" : "bg-slate-50"}`}>
                    <span className={`rounded-lg p-2 ${on ? "bg-orange-50 text-accent" : "bg-slate-100 text-slate-400"}`}>
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-medium ${on ? "text-slate-900" : "text-slate-400"}`}>{item.label}</p>
                      <p className="text-[11px] text-slate-400">{on ? "ເປີດໃຊ້ງານ" : "ປິດ — ບໍ່ສະແດງໃນເມນູ"}</p>
                    </div>
                    {locked ? (
                      <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-500">
                        <Lock size={11} /> ເປີດຕະຫຼອດ
                      </span>
                    ) : (
                      <Toggle checked={on} onChange={(v) => setPageEnabled(item.path, v)} label={`ເປີດ/ປິດ ${item.label}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ShopTab() {
  const { settings, updateShop } = useSettings();
  const [form, setForm] = useState<ShopInfo>(settings.shop);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof ShopInfo) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setSaved(false);
  };

  const save = () => {
    if (!form.name.trim()) return setError("ກະລຸນາປ້ອນຊື່ຮ້ານ");
    updateShop({ ...form, name: form.name.trim() });
    setError("");
    setSaved(true);
  };

  return (
    <Card title="ຂໍ້ມູນຮ້ານ" note="ສະແດງຢູ່ຫົວໃບຮັບເງິນ">
      <div className="grid gap-5 md:grid-cols-[140px_1fr]">
        <div>
          <span className={label}>ໂລໂກ້</span>
          <label className="relative flex h-32 w-32 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400 hover:border-orange-300">
            {form.logo ? (
              <>
                <img src={form.logo} alt="" className="h-full w-full object-contain" />
                <button
                  type="button"
                  aria-label="Remove logo"
                  onClick={(e) => {
                    e.preventDefault();
                    setForm((f) => ({ ...f, logo: "" }));
                    setSaved(false);
                  }}
                  className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 text-slate-500"
                >
                  <X size={12} />
                </button>
              </>
            ) : (
              <>
                <ImagePlus size={22} />
                ເລືອກຮູບ
              </>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (!file.type.startsWith("image/")) return setError("ກະລຸນາເລືອກໄຟລ໌ຮູບພາບ");
                try {
                  const logo = await readImage(file, 300);
                  setForm((f) => ({ ...f, logo }));
                  setSaved(false);
                  setError("");
                } catch {
                  setError("ອ່ານຮູບບໍ່ໄດ້");
                }
              }}
            />
          </label>
          <p className="mt-1.5 text-[10px] text-slate-400">ບໍ່ມີໂລໂກ້ = ໃຊ້ຕົວອັກສອນທຳອິດ</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={label}>
              ຊື່ຮ້ານ <span className="text-red-500">*</span>
            </label>
            <input className={input} value={form.name} onChange={set("name")} />
          </div>
          <div>
            <label className={label}>ເບີໂທ</label>
            <input className={input} value={form.phone} onChange={set("phone")} />
          </div>
          <div>
            <label className={label}>ເລກປະຈຳຕົວຜູ້ເສຍພາສີ</label>
            <input className={input} value={form.taxId} onChange={set("taxId")} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>ທີ່ຢູ່</label>
            <input className={input} value={form.address} onChange={set("address")} placeholder="ບ້ານ, ເມືອງ, ແຂວງ" />
          </div>
          <div>
            <label className={label}>ເວລາເປີດ</label>
            <input className={input} value={form.hours} onChange={set("hours")} />
          </div>
          <div>
            <label className={label}>ຂໍ້ຄວາມທ້າຍໃບບິນ</label>
            <input className={input} value={form.receiptFooter} onChange={set("receiptFooter")} />
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
        {error && <p role="alert" className="mr-auto text-xs text-red-600">{error}</p>}
        <SavedNote show={saved} />
        <button type="button" onClick={save} className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
          ບັນທຶກ
        </button>
      </div>
    </Card>
  );
}

function SalesTab() {
  const { settings, updateSettings } = useSettings();
  const [vat, setVat] = useState(String(settings.vatRate));
  const [cashier, setCashier] = useState(settings.cashier);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const save = () => {
    const rate = Number(vat);
    if (vat.trim() === "" || !Number.isFinite(rate) || rate < 0 || rate > 100) return setError("VAT ຕ້ອງຢູ່ລະຫວ່າງ 0 - 100%");
    if (!cashier.trim()) return setError("ກະລຸນາປ້ອນຊື່ພະນັກງານຂາຍ");
    updateSettings({ vatRate: rate, cashier: cashier.trim() });
    setError("");
    setSaved(true);
  };

  return (
    <Card title="ການຂາຍ" note="ໃຊ້ກັບບິນໃໝ່ — ບິນເກົ່າຍັງໃຊ້ VAT ຕາມເວລາທີ່ຂາຍ">
      <div className="grid max-w-xl gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>ອາກອນ VAT (%)</label>
          <div className="flex gap-1.5">
            {[0, 7, 10].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setVat(String(r));
                  setSaved(false);
                }}
                className={`rounded-lg border px-3 text-xs font-medium ${
                  Number(vat) === r && vat !== "" ? "border-accent bg-orange-50 text-accent" : "border-slate-200 text-slate-500"
                }`}
              >
                {r}%
              </button>
            ))}
            <input
              type="number"
              min="0"
              max="100"
              step="any"
              aria-label="VAT percent"
              value={vat}
              onChange={(e) => {
                setVat(e.target.value);
                setSaved(false);
              }}
              className={`${input} text-right`}
            />
          </div>
        </div>
        <div>
          <label className={label}>ພະນັກງານຂາຍ</label>
          <input
            className={input}
            value={cashier}
            onChange={(e) => {
              setCashier(e.target.value);
              setSaved(false);
            }}
          />
          <p className="mt-1 text-[10px] text-slate-400">ບັນທຶກໃນທຸກບິນ (ຍັງບໍ່ມີລະບົບເຂົ້າສູ່ລະບົບ)</p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
        {error && <p role="alert" className="mr-auto text-xs text-red-600">{error}</p>}
        <SavedNote show={saved} />
        <button type="button" onClick={save} className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
          ບັນທຶກ
        </button>
      </div>
    </Card>
  );
}

function DataTab() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(() =>
    pendingFlash ? { ok: true, text: pendingFlash } : null
  );

  // Show the after-reload message once only.
  useEffect(() => {
    pendingFlash = null;
  }, []);

  const used = appKeys().reduce((s, k) => s + (localStorage.getItem(k)?.length ?? 0) * 2, 0);
  const percent = Math.min(100, Math.round((used / STORAGE_LIMIT) * 100));

  const backup = () => {
    const data = Object.fromEntries(appKeys().map((k) => [k, localStorage.getItem(k)]));
    const blob = new Blob([JSON.stringify({ app: "flowpos", version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flowpos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ ok: true, text: "ດາວໂຫຼດໄຟລ໌ສຳຮອງແລ້ວ — ເກັບໄວ້ບ່ອນປອດໄພ" });
  };

  const restore = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const data = parsed?.data;
      if (parsed?.app !== "flowpos" || !data || typeof data !== "object") throw new Error("not a backup");
      const keys = Object.keys(data).filter((k) => k.startsWith(STORAGE_PREFIX) && typeof data[k] === "string");
      if (!keys.length) throw new Error("empty");
      if (!window.confirm(`ກູ້ຄືນຂໍ້ມູນຈາກໄຟລ໌ນີ້? ຂໍ້ມູນປັດຈຸບັນຈະຖືກແທນທີ່ (${keys.length} ສ່ວນ)`)) return;
      appKeys().forEach((k) => localStorage.removeItem(k));
      keys.forEach((k) => localStorage.setItem(k, data[k]));
      reloadToData("ກູ້ຄືນຂໍ້ມູນຈາກໄຟລ໌ສຳຮອງແລ້ວ");
    } catch {
      setMessage({ ok: false, text: "ໄຟລ໌ບໍ່ຖືກຕ້ອງ — ກະລຸນາເລືອກໄຟລ໌ສຳຮອງຂອງ FlowPOS" });
    }
  };

  const reset = () => {
    const typed = window.prompt('ລົບຂໍ້ມູນທັງໝົດ (ສິນຄ້າ, ບິນ, ລູກຄ້າ, ຜູ້ສະໜອງ, ຕັ້ງຄ່າ) ແລະ ກັບໄປຂໍ້ມູນຕົວຢ່າງ?\nພິມ "ລົບ" ເພື່ອຢືນຢັນ');
    if (typed?.trim() !== "ລົບ") return;
    appKeys().forEach((k) => localStorage.removeItem(k));
    reloadToData("ລົບຂໍ້ມູນທັງໝົດແລ້ວ — ກັບໄປໃຊ້ຂໍ້ມູນຕົວຢ່າງ");
  };

  return (
    <div className="space-y-5">
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            message.ok ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-600"
          }`}
        >
          {message.ok ? <CircleCheck size={16} /> : <TriangleAlert size={16} />}
          <span className="flex-1">{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} aria-label="ປິດ" className="opacity-60 hover:opacity-100">
            <X size={15} />
          </button>
        </p>
      )}

      <Card title="ບ່ອນເກັບຂໍ້ມູນ" note="ຂໍ້ມູນທັງໝົດເກັບໃນ browser ຂອງເຄື່ອງນີ້ — ລ້າງ browser ແລ້ວຂໍ້ມູນຈະຫາຍ, ຄວນສຳຮອງເປັນປະຈຳ">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>ໃຊ້ໄປແລ້ວ {(used / 1024 / 1024).toFixed(2)} MB ຈາກປະມານ 5 MB</span>
          <span className={percent > 80 ? "font-semibold text-red-600" : ""}>{percent}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${percent > 80 ? "bg-red-500" : "bg-accent"}`} style={{ width: `${Math.max(2, percent)}%` }} />
        </div>
      </Card>

      <Card title="ສຳຮອງ ແລະ ກູ້ຄືນ">
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={backup} className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
            <Download size={16} /> ສຳຮອງຂໍ້ມູນ
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-orange-300"
          >
            <Upload size={16} /> ກູ້ຄືນຈາກໄຟລ໌
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              restore(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      </Card>

      <ClearSections />

      <Card title="ລົບຂໍ້ມູນທັງໝົດ" note="ລົບທຸກສ່ວນ ແລະ ກັບໄປໃຊ້ຂໍ້ມູນຕົວຢ່າງ — ໃຊ້ເມື່ອຕ້ອງການເລີ່ມໃໝ່">
        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100"
        >
          <RotateCcw size={16} /> ລົບຂໍ້ມູນທັງໝົດ
        </button>
      </Card>
    </div>
  );
}

export default function Settings() {
  const [tab, setTab] = useState<Tab>(() => (pendingFlash ? "data" : "pages"));

  const tabs: { value: Tab; label: string; icon: typeof Store }[] = [
    { value: "pages", label: "ໜ້າທີ່ໃຊ້", icon: LayoutGrid },
    { value: "shop", label: "ຂໍ້ມູນຮ້ານ", icon: Store },
    { value: "sales", label: "ການຂາຍ", icon: Receipt },
    { value: "data", label: "ຂໍ້ມູນ & ສຳຮອງ", icon: Database },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map(({ value, label: text, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium ${
              tab === value ? "border-accent text-accent" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Icon size={15} /> {text}
          </button>
        ))}
      </div>

      {tab === "pages" && <PagesTab />}
      {tab === "shop" && <ShopTab />}
      {tab === "sales" && <SalesTab />}
      {tab === "data" && <DataTab />}
    </div>
  );
}
