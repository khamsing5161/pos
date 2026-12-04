import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Gift, ReceiptText, Search, Truck, UserRound } from "lucide-react";

import useInventory from "../pages/inventory/hooks/useInventory";
import useCustomers from "../pages/customers/useCustomers";
import useSuppliers from "../pages/suppliers/useSuppliers";
import useSales from "../pages/sales/useSales";
import useSettings from "../pages/settings/useSettings";

interface Result {
  key: string;
  group: string;
  title: string;
  sub: string;
  path: string;
  icon: typeof Box;
}

const PER_GROUP = 5;
const compact = (s: string) => s.replace(/[\s-]/g, "").toLowerCase();

/** One search box for products, customers, bills and suppliers (Ctrl+K to focus). */
export default function GlobalSearch() {
  const navigate = useNavigate();
  const { products } = useInventory();
  const { customers, nameOf } = useCustomers();
  const { suppliers } = useSuppliers();
  const { sales } = useSales();
  const { isPageEnabled } = useSettings();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const qc = compact(q);
    const has = (...values: (string | undefined)[]) =>
      values.some((v) => v && (v.toLowerCase().includes(q) || (qc && compact(v).includes(qc))));

    const out: Result[] = [];

    if (isPageEnabled("/inventory")) {
      products
        .filter((p) => p.type === "product" && has(p.name, p.sku, p.barcode, p.partsNumber, p.brand))
        .slice(0, PER_GROUP)
        .forEach((p) =>
          out.push({ key: `p${p.id}`, group: "ສິນຄ້າ", title: p.name, sub: `${p.sku} · ຄົງເຫຼືອ ${p.stock}`, path: `/inventory/${p.id}`, icon: Box })
        );
    }
    if (isPageEnabled("/package")) {
      products
        .filter((p) => p.type === "package" && has(p.name, p.sku, p.barcode))
        .slice(0, PER_GROUP)
        .forEach((p) => out.push({ key: `k${p.id}`, group: "Package", title: p.name, sub: p.sku, path: `/package/${p.id}`, icon: Gift }));
    }
    if (isPageEnabled("/customers")) {
      customers
        .filter((c) => has(c.name, c.code, c.phone, ...c.vehicles.map((v) => v.plate)))
        .slice(0, PER_GROUP)
        .forEach((c) =>
          out.push({ key: `c${c.id}`, group: "ລູກຄ້າ", title: c.name, sub: [c.code, c.phone].filter(Boolean).join(" · "), path: `/customers/${c.id}`, icon: UserRound })
        );
    }
    if (isPageEnabled("/sales")) {
      sales
        .filter((s) => has(s.id, nameOf(s.customerId)))
        .slice(0, PER_GROUP)
        .forEach((s) =>
          out.push({
            key: `s${s.id}`,
            group: "ບິນຂາຍ",
            title: s.id,
            sub: `${nameOf(s.customerId)} · ₭${s.total.toLocaleString("en-US")}${s.balance > 0 ? " · ຄ້າງ" : ""}`,
            path: `/sales/${s.id}`,
            icon: ReceiptText,
          })
        );
    }
    if (isPageEnabled("/suppliers")) {
      suppliers
        .filter((s) => has(s.name, s.id, s.phone))
        .slice(0, PER_GROUP)
        .forEach((s) => out.push({ key: `u${s.id}`, group: "ຜູ້ສະໜອງ", title: s.name, sub: `${s.id} · ${s.phone}`, path: `/suppliers/${s.id}`, icon: Truck }));
    }

    return out;
  }, [query, products, customers, sales, suppliers, nameOf, isPageEnabled]);

  const go = (r?: Result) => {
    if (!r) return;
    navigate(r.path);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter") {
            go(results[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
            inputRef.current?.blur();
          }
        }}
        placeholder="ຄົ້ນຫາ ສິນຄ້າ, ລູກຄ້າ, ບິນ..."
        aria-label="Search"
        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-14 text-sm outline-none transition focus:border-accent focus:bg-white focus:ring-2 focus:ring-orange-100"
      />
      <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-400 sm:block">
        Ctrl K
      </kbd>

      {open && query.trim() && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white py-2 shadow-xl">
          {results.length ? (
            results.map((r, i) => {
              const Icon = r.icon;
              const groupStart = i === 0 || results[i - 1]!.group !== r.group;
              return (
                <div key={r.key}>
                  {groupStart && <p className="px-4 pb-1 pt-2 text-[10px] font-semibold tracking-widest text-slate-400">{r.group}</p>}
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(r)}
                    className={`flex w-full items-center gap-3 px-4 py-2 text-left ${i === active ? "bg-orange-50" : ""}`}
                  >
                    <span className={`rounded-lg p-1.5 ${i === active ? "bg-white text-accent" : "bg-slate-100 text-slate-500"}`}>
                      <Icon size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-slate-900">{r.title}</span>
                      <span className="block truncate text-xs text-slate-400">{r.sub}</span>
                    </span>
                  </button>
                </div>
              );
            })
          ) : (
            <p className="px-4 py-6 text-center text-sm text-slate-400">ບໍ່ພົບຜົນການຄົ້ນຫາ</p>
          )}
        </div>
      )}
    </div>
  );
}
