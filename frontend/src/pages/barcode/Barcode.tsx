import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { clickableRow, rowClick } from "../../utils/rowClick";
import type { ReactNode } from "react";
import {
  Barcode as BarcodeIcon,
  Check,
  CircleCheck,
  Gift,
  Minus,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  ScanLine,
  Search,
  WandSparkles,
  X,
} from "lucide-react";

import useInventory from "../inventory/hooks/useInventory";
import type { InventoryProduct } from "../inventory/types/inventory.types";
import { categoryLabel, money } from "../inventory/utils";
import BarcodeSvg from "./BarcodeSvg";
import useBarcodeRoll from "./useBarcodeRoll";

type Tab = "list" | "print" | "scan";

function StatCard({ title, value, note, tone, icon }: { title: string; value: number; note: string; tone: string; icon: ReactNode }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-4 text-white ${tone}`}>
      <div className="absolute -right-8 -top-6 h-32 w-32 rounded-full bg-white/10" />
      <div className="absolute -bottom-10 right-4 h-24 w-24 rounded-full bg-white/10" />
      <p className="relative flex items-center gap-2 text-sm font-semibold">
        <span className="rounded-md bg-white/25 p-1">{icon}</span>
        {title}
      </p>
      <p className="relative mt-2 text-2xl font-bold">{value}</p>
      <p className="relative text-xs text-white/85">{note}</p>
    </div>
  );
}

function Label({ product }: { product: InventoryProduct }) {
  return (
    <div className="flex w-[50mm] flex-col items-center rounded border border-slate-200 bg-white px-2 py-1.5 text-center">
      <p className="w-full truncate text-[9px] text-slate-600">{product.name}</p>
      <BarcodeSvg value={product.barcode} height={30} width={1.1} className="my-0.5 h-[30px]" />
      <p className="font-mono text-[8px] text-slate-500">{product.barcode}</p>
      <p className="text-[10px] font-bold text-accent">{money(product.price)}</p>
    </div>
  );
}

export default function Barcode() {
  const { products, setBarcode } = useInventory();
  const navigate = useNavigate();
  const openDetail = (p: InventoryProduct) => navigate(p.type === "package" ? `/package/${p.id}` : `/inventory/${p.id}`);

  const [tab, setTab] = useState<Tab>("list");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [editId, setEditId] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [editError, setEditError] = useState("");
  const [copies, setCopies] = useState<Record<number, number>>({});
  const [printing, setPrinting] = useState(false);
  const [printError, setPrintError] = useState("");
  const [scan, setScan] = useState("");
  const [scanResult, setScanResult] = useState<{ code: string; product?: InventoryProduct } | null>(null);
  const scanRef = useRef<HTMLInputElement>(null);

  const withBarcode = products.filter((p) => p.barcode.trim()).length;

  const duplicates = useMemo(() => {
    const seen = new Map<string, number>();
    products.forEach((p) => p.barcode.trim() && seen.set(p.barcode.trim(), (seen.get(p.barcode.trim()) ?? 0) + 1));
    return new Set([...seen].filter(([, n]) => n > 1).map(([code]) => code));
  }, [products]);

  const q = search.trim().toLowerCase();
  const rows = products.filter(
    (p) => !q || [p.name, p.sku, p.barcode].some((v) => String(v ?? "").toLowerCase().includes(q))
  );

  const allChecked = rows.length > 0 && rows.every((p) => selected.includes(p.id));

  const roll = useBarcodeRoll((value) => {
    setDraft(value);
    setEditError("");
  });

  const startEdit = (p: InventoryProduct) => {
    roll.stop();
    setEditId(p.id);
    setDraft(p.barcode);
    setEditError("");
  };

  const cancelEdit = () => {
    roll.stop();
    setEditId(null);
  };

  const saveEdit = () => {
    if (editId === null || roll.rolling) return;
    const error = setBarcode(editId, draft);
    if (error) return setEditError(error);
    setEditId(null);
  };

  const sendToPrint = (ids: number[]) => {
    setCopies((c) => ({ ...c, ...Object.fromEntries(ids.map((id) => [id, Math.max(1, c[id] ?? 0)])) }));
    setPrintError("");
    setTab("print");
  };

  const toPrint = products.filter((p) => (copies[p.id] ?? 0) > 0 && p.barcode.trim());

  const printAll = () => {
    if (!toPrint.length) return setPrintError("ກະລຸນາກຳນົດຈຳນວນຢ່າງໜ້ອຍ 1 ລາຍການ");
    setPrintError("");
    setPrinting(true);
  };

  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    const timer = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);

  useEffect(() => {
    if (tab === "scan") scanRef.current?.focus();
  }, [tab]);

  const runScan = () => {
    const code = scan.trim();
    if (!code) return;
    const lower = code.toLowerCase();
    setScanResult({
      code,
      product: products.find((p) => p.barcode.trim().toLowerCase() === lower || p.sku.toLowerCase() === lower),
    });
    setScan("");
  };

  const tabs: { value: Tab; label: string; icon: typeof Printer }[] = [
    { value: "list", label: "ລາຍການ", icon: BarcodeIcon },
    { value: "print", label: "ພິມສະຕິກເກີ", icon: Printer },
    { value: "scan", label: "ທົດສອບສະແກນ", icon: ScanLine },
  ];

  const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-slate-500";
  const td = "px-4 py-3 text-xs text-slate-600";

  const searchBox = (
    <div className="relative lg:w-80">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="ຄົ້ນຫາສິນຄ້າ, ບາໂຄ້ດ..."
        className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm outline-none focus:border-accent"
      />
    </div>
  );

  return (
    <div className="min-w-0 space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <StatCard title="ສິນຄ້າທັງໝົດ" value={products.length} note="ຈຳນວນສິນຄ້າໃນລະບົບ" tone="bg-gradient-to-r from-blue-600 to-blue-500" icon={<BarcodeIcon size={14} />} />
        <StatCard title="ມີບາໂຄ້ດແລ້ວ" value={withBarcode} note="ສິນຄ້າທີ່ຕັ້ງບາໂຄ້ດແລ້ວ" tone="bg-gradient-to-r from-emerald-600 to-emerald-500" icon={<Check size={14} />} />
        <StatCard
          title="ຍັງບໍ່ມີບາໂຄ້ດ"
          value={products.length - withBarcode}
          note="ສິນຄ້າທີ່ຍັງບໍ່ມີບາໂຄ້ດ"
          tone="bg-gradient-to-r from-amber-500 to-orange-500"
          icon={<BarcodeIcon size={14} />}
        />
      </div>

      <div className="flex gap-1 border-b border-slate-200">
        {tabs.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={`-mb-px flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-medium ${
              tab === value ? "border-accent text-accent" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {tab === "list" && (
        <>
          <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 lg:flex-row lg:items-center">
            {searchBox}
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => sendToPrint(selected.filter((id) => products.find((p) => p.id === id)?.barcode.trim()))}
                className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover lg:ml-auto"
              >
                <Printer size={14} /> ພິມທີ່ເລືອກ ({selected.length})
              </button>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="max-h-[calc(100vh-360px)] min-h-[300px] overflow-auto">
              <table className="w-full min-w-[960px]">
                <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#e2e8f0]">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all"
                        checked={allChecked}
                        onChange={() => setSelected(allChecked ? [] : rows.map((p) => p.id))}
                      />
                    </th>
                    <th className={th}>SKU / ຊື່ສິນຄ້າ</th>
                    <th className={th}>ໝວດ</th>
                    <th className={th}>ບາໂຄ້ດ</th>
                    <th className={th}>ຕົວຢ່າງບາໂຄ້ດ</th>
                    <th className={`${th} text-right`}>ລາຄາຂາຍ</th>
                    <th className={`${th} text-center`}>ຈັດການ</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr
                      key={p.id}
                      onClick={editId === p.id ? undefined : rowClick(() => openDetail(p))}
                      className={`border-t border-slate-100 ${editId === p.id ? "bg-slate-50" : clickableRow}`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.name}`}
                          checked={selected.includes(p.id)}
                          onChange={() =>
                            setSelected((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))
                          }
                        />
                      </td>
                      <td className={td}>
                        <p className="text-sm text-slate-900">{p.name}</p>
                        <p className="font-mono text-[10px] text-slate-400">{p.sku}</p>
                      </td>
                      <td className={td}>
                        {p.type === "package" ? (
                          <span className="flex items-center gap-1 text-accent">
                            <Gift size={12} /> Package
                          </span>
                        ) : (
                          categoryLabel(p.category) || "—"
                        )}
                      </td>
                      <td className={td}>
                        {editId === p.id ? (
                          <div>
                            <div className="flex items-center gap-1.5">
                              <input
                                ref={roll.flashRef}
                                autoFocus
                                readOnly={roll.rolling}
                                value={draft}
                                onChange={(e) => {
                                  setDraft(e.target.value);
                                  setEditError("");
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveEdit();
                                  if (e.key === "Escape") cancelEdit();
                                }}
                                aria-label="Barcode"
                                className={`w-40 rounded-xl border-2 border-accent px-3 py-1.5 font-mono text-xs outline-none ${roll.rolling ? "text-accent" : ""}`}
                              />
                              <button
                                type="button"
                                title="ສ້າງອັດຕະໂນມັດ"
                                onClick={roll.generate}
                                disabled={roll.rolling}
                                className={`p-1 hover:text-accent ${roll.rolling ? "text-accent" : "text-slate-400"}`}
                              >
                                <WandSparkles size={14} className={roll.rolling ? "animate-spin" : ""} />
                              </button>
                              <button type="button" title="ບັນທຶກ" onClick={saveEdit} disabled={roll.rolling} className="p-1 text-emerald-600 disabled:opacity-30">
                                <Check size={15} />
                              </button>
                              <button type="button" title="ຍົກເລີກ" onClick={cancelEdit} className="p-1 text-slate-400">
                                <X size={15} />
                              </button>
                            </div>
                            {editError && <p className="mt-1 text-[10px] text-red-600">{editError}</p>}
                          </div>
                        ) : (
                          <span className="font-mono">
                            {p.barcode || <span className="text-amber-600">ຍັງບໍ່ມີ</span>}
                            {duplicates.has(p.barcode.trim()) && (
                              <span className="ml-2 rounded-full bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] text-amber-700">ຊ້ຳ</span>
                            )}
                          </span>
                        )}
                      </td>
                      <td className={td}>
                        <div className="flex h-9 w-40 items-center overflow-hidden rounded-lg border border-slate-100 bg-white px-2">
                          <BarcodeSvg
                            value={editId === p.id ? draft.trim() : p.barcode}
                            height={26}
                            width={1}
                            className={`h-[26px] ${editId === p.id && roll.rolling ? "opacity-30 blur-[1px]" : ""}`}
                            animateKey={editId === p.id ? roll.doneKey : 0}
                          />
                        </div>
                      </td>
                      <td className={`${td} text-right font-medium text-accent`}>{money(p.price)}</td>
                      <td className={td}>
                        <div className="flex items-center justify-center gap-1 text-slate-400">
                          <button type="button" title="ແກ້ໄຂບາໂຄ້ດ" onClick={() => startEdit(p)} className="p-1 hover:text-accent">
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            title="ພິມສະຕິກເກີ"
                            disabled={!p.barcode.trim()}
                            onClick={() => sendToPrint([p.id])}
                            className="p-1 hover:text-accent disabled:opacity-30"
                          >
                            <Printer size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!rows.length && (
                    <tr>
                      <td colSpan={7} className="py-16 text-center text-sm text-slate-400">
                        ບໍ່ພົບສິນຄ້າ
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">ສະແດງ {rows.length} ລາຍການ</div>
          </div>
        </>
      )}

      {tab === "print" && (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
            <p className="text-sm text-slate-600">ກຳນົດຈຳນວນສະຕິກເກີທີ່ຕ້ອງການພິມຕໍ່ລາຍການ</p>
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              {searchBox}
              {toPrint.length > 0 && (
                <button type="button" onClick={() => setCopies({})} className="flex items-center gap-1 px-2 text-xs text-slate-500 hover:text-accent">
                  <RotateCcw size={12} /> ລ້າງ
                </button>
              )}
              <button
                type="button"
                onClick={printAll}
                className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-white hover:bg-accent-hover"
              >
                <Printer size={14} /> ພິມທັງໝົດ
                {toPrint.length > 0 && ` (${toPrint.reduce((s, p) => s + (copies[p.id] ?? 0), 0)} ແຜ່ນ)`}
              </button>
            </div>
          </div>

          {printError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-xs text-red-600">{printError}</p>}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="max-h-[calc(100vh-360px)] min-h-[300px] overflow-auto">
              <table className="w-full min-w-[860px]">
                <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#e2e8f0]">
                  <tr>
                    <th className={th}>ສິນຄ້າ</th>
                    <th className={th}>ບາໂຄ້ດ</th>
                    <th className={`${th} text-center`}>ຈຳນວນ (ແຜ່ນ)</th>
                    <th className={`${th} text-center`}>ຕົວຢ່າງ</th>
                  </tr>
                </thead>
                <tbody>
                  {rows
                    .filter((p) => p.barcode.trim())
                    .map((p) => {
                      const n = copies[p.id] ?? 0;
                      const setN = (v: number) => setCopies((c) => ({ ...c, [p.id]: Math.max(0, Math.min(999, Math.round(v) || 0)) }));
                      return (
                        <tr
                          key={p.id}
                          onClick={rowClick(() => openDetail(p))}
                          className={`border-t border-slate-100 ${n > 0 ? "bg-orange-50/40" : ""} ${clickableRow}`}
                        >
                          <td className={td}>
                            <p className="text-sm text-slate-900">{p.name}</p>
                            <p className="font-mono text-[10px] text-slate-400">{p.sku}</p>
                          </td>
                          <td className={`${td} font-mono`}>{p.barcode}</td>
                          <td className={td}>
                            <div className="flex items-center justify-center gap-1.5">
                              <button type="button" aria-label="Decrease" onClick={() => setN(n - 1)} className="rounded-md bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200">
                                <Minus size={12} />
                              </button>
                              <input
                                type="number"
                                min="0"
                                aria-label={`${p.name} copies`}
                                value={n}
                                onChange={(e) => setN(Number(e.target.value))}
                                className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-center text-xs outline-none focus:border-accent"
                              />
                              <button type="button" aria-label="Increase" onClick={() => setN(n + 1)} className="rounded-md bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200">
                                <Plus size={12} />
                              </button>
                            </div>
                          </td>
                          <td className={td}>
                            <div className="flex justify-center">
                              <Label product={p} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
              ສະແດງ {rows.filter((p) => p.barcode.trim()).length} ລາຍການ · ສິນຄ້າທີ່ບໍ່ມີບາໂຄ້ດບໍ່ສະແດງ
            </div>
          </div>
        </>
      )}

      {tab === "scan" && (
        <div className="max-w-md space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-orange-50 p-2.5 text-accent">
                <ScanLine size={20} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">ທົດສອບເຄື່ອງສະແກນ</h2>
                <p className="text-xs text-slate-500">ສະແກນ ຫຼື ພິມເລກບາໂຄ້ດ ແລ້ວກົດ Enter</p>
              </div>
            </div>

            <div className="relative mt-4">
              <ScanLine size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                ref={scanRef}
                value={scan}
                onChange={(e) => setScan(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runScan()}
                placeholder="ສະແກນ ຫຼື ພິມເລກບາໂຄ້ດ..."
                className="w-full rounded-xl border-2 border-orange-300 py-2.5 pl-9 pr-3 font-mono text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="mt-4 min-h-[130px] rounded-xl border border-dashed border-slate-200 p-4">
              {!scanResult && (
                <div className="flex h-[100px] flex-col items-center justify-center gap-2 text-xs text-slate-300">
                  <ScanLine size={28} /> ລໍຖ້າການສະແກນ...
                </div>
              )}

              {scanResult?.product && (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                    <CircleCheck size={14} /> ພົບສິນຄ້າ
                  </p>
                  <p className="text-sm font-bold text-slate-900">{scanResult.product.name}</p>
                  <div className="grid grid-cols-2 gap-1 text-xs text-slate-500">
                    <span>SKU</span>
                    <span className="text-right font-mono text-slate-700">{scanResult.product.sku}</span>
                    <span>ລາຄາ</span>
                    <span className="text-right font-semibold text-accent">{money(scanResult.product.price)}</span>
                    {scanResult.product.type === "product" && (
                      <>
                        <span>ຄົງເຫຼືອ</span>
                        <span className="text-right text-slate-700">
                          {scanResult.product.stock} {scanResult.product.unit ?? ""}
                        </span>
                      </>
                    )}
                  </div>
                  <BarcodeSvg value={scanResult.product.barcode} height={36} showText className="mx-auto block" />
                </div>
              )}

              {scanResult && !scanResult.product && (
                <div className="flex h-[100px] flex-col items-center justify-center gap-1 text-xs text-red-500">
                  <X size={24} /> ບໍ່ພົບສິນຄ້າທີ່ມີບາໂຄ້ດ
                  <span className="font-mono text-slate-500">{scanResult.code}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setScanResult(null);
                scanRef.current?.focus();
              }}
              className="mt-3 flex items-center gap-1 text-xs text-slate-400 hover:text-accent"
            >
              <RotateCcw size={12} /> ລ້າງຜົນ
            </button>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-xs font-bold text-slate-900">ລາຍການບາໂຄ້ດທັງໝົດ</h2>
            <div className="max-h-64 overflow-y-auto">
              {products
                .filter((p) => p.barcode.trim())
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setScan(p.barcode);
                      scanRef.current?.focus();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-xs hover:bg-slate-50"
                  >
                    <span className="truncate text-slate-700">{p.name}</span>
                    <span className="font-mono text-slate-500">{p.barcode}</span>
                  </button>
                ))}
            </div>
          </section>
        </div>
      )}

      {printing &&
        createPortal(
          <div className="print-root hidden print:block">
            <div className="flex flex-wrap content-start gap-[2mm] p-[8mm]">
              {toPrint.flatMap((p) =>
                Array.from({ length: copies[p.id] ?? 0 }, (_, i) => (
                  <div key={`${p.id}-${i}`} className="break-inside-avoid">
                    <Label product={p} />
                  </div>
                ))
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
