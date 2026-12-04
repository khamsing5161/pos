import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Minus, PackagePlus, Plus, RotateCcw, Search, Trash2 } from "lucide-react";

import useInventory from "./hooks/useInventory";
import useSuppliers from "../suppliers/useSuppliers";
import { CategoryTabs, ProductTile, filterProducts } from "./components/Shared";
import ProductFormModal from "./components/ProductFormModal";
import type { InventoryProduct, StockInCurrency } from "./types/inventory.types";
import { categoriesOf, money } from "./utils";

interface Line {
  productId: number;
  quantity: number;
  cost: string;
}

const currencies: StockInCurrency[] = ["LAK", "THB", "USD", "CNY"];

/** Router state other pages can pass when opening stock-in. */
export interface StockInState {
  ids?: number[];
  qty?: Record<number, number>;
  returnTo?: string;
}

const lineFor = (p: InventoryProduct, currency: StockInCurrency): Line => ({
  productId: p.id,
  quantity: 1,
  cost: currency === "LAK" && p.cost ? String(p.cost) : "",
});

export default function StockIn() {
  const navigate = useNavigate();
  const location = useLocation();
  const { products, stockIn } = useInventory();
  const { suppliers } = useSuppliers();

  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [pending, setPending] = useState(false);
  const [currency, setCurrency] = useState<StockInCurrency>("LAK");
  const [rate, setRate] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const stockProducts = useMemo(() => products.filter((p) => p.type === "product"), [products]);
  const categories = useMemo(() => categoriesOf(stockProducts), [stockProducts]);
  const activeSuppliers = suppliers.filter((s) => s.active);

  const [lines, setLines] = useState<Line[]>(() => {
    const state = location.state as StockInState | null;
    const ids = state?.ids ?? [];
    return stockProducts
      .filter((p) => ids.includes(p.id))
      .map((p) => ({ ...lineFor(p, "LAK"), quantity: Math.max(1, Math.round(state?.qty?.[p.id] ?? 1)) }));
  });

  const returnTo = (location.state as StockInState | null)?.returnTo;

  const [addingProduct, setAddingProduct] = useState(false);
  const [newSku, setNewSku] = useState<string | null>(null);

  const visible = filterProducts(stockProducts, category, search);

  // A product created from this page joins the stock-in list once the store has it.
  useEffect(() => {
    if (!newSku) return;
    const created = stockProducts.find((p) => p.sku === newSku);
    if (!created) return;
    setLines((l) => (l.some((x) => x.productId === created.id) ? l : [...l, lineFor(created, currency)]));
    setNewSku(null);
  }, [newSku, stockProducts, currency]);

  const add = (p: InventoryProduct) =>
    setLines((l) =>
      l.some((x) => x.productId === p.id)
        ? l.map((x) => (x.productId === p.id ? { ...x, quantity: x.quantity + 1 } : x))
        : [...l, lineFor(p, currency)]
    );

  const update = (id: number, patch: Partial<Line>) =>
    setLines((l) => l.map((x) => (x.productId === id ? { ...x, ...patch } : x)));

  const total = lines.reduce((sum, l) => sum + l.quantity * (Number(l.cost) || 0), 0);

  const save = () => {
    if (!lines.length) return setError("ກະລຸນາເລືອກສິນຄ້າ");
    if (lines.some((l) => !Number.isInteger(l.quantity) || l.quantity <= 0)) return setError("ຈຳນວນຕ້ອງຫຼາຍກວ່າ 0");
    if (lines.some((l) => !Number.isFinite(Number(l.cost)) || Number(l.cost) < 0)) return setError("ລາຄາທຶນບໍ່ຖືກຕ້ອງ");

    const r = Number(rate);
    if (currency !== "LAK" && !(r > 0)) return setError(`ກະລຸນາປ້ອນອັດຕາແລກປ່ຽນ (1 ${currency} = ? LAK)`);

    if (pending && !supplierId) return setError("ການສັ່ງຊື້ລໍຖ້າເຄື່ອງ ຕ້ອງເລືອກຜູ້ສະໜອງ");

    const supplier = suppliers.find((s) => s.id === supplierId);

    stockIn(
      {
        supplierId: supplier?.id,
        supplier: supplier?.name ?? "",
        currency,
        rate: currency === "LAK" ? 1 : r,
        note: note.trim(),
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, cost: Number(l.cost) || 0 })),
      },
      !pending
    );
    navigate(returnTo ?? (supplier ? `/suppliers/${supplier.id}` : "/inventory"));
  };

  return (
    <div className="min-w-0 space-y-3">
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <button type="button" onClick={() => navigate(returnTo ?? "/inventory")} className="flex items-center gap-1 hover:text-accent">
          <ArrowLeft size={13} /> ລາຍການສິນຄ້າ
        </button>
        <span>/</span>
        <span className="font-medium text-slate-700">ເພີ່ມສາງ</span>
      </nav>

      <div className="grid gap-4 xl:grid-cols-[1fr_480px]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <div className="min-w-0 md:flex-1">
              <CategoryTabs categories={categories} value={category} onChange={setCategory} />
            </div>
            <div className="relative md:w-60">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ຄົ້ນຫາ..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm outline-none focus:border-accent"
              />
            </div>
            <button
              type="button"
              onClick={() => setAddingProduct(true)}
              className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-dashed border-orange-300 bg-white px-3 py-2 text-sm font-medium text-accent hover:bg-orange-50"
            >
              <Plus size={15} /> ເພີ່ມສິນຄ້າໃໝ່
            </button>
          </div>

          {addingProduct && (
            <ProductFormModal onClose={() => setAddingProduct(false)} onSaved={setNewSku} />
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {visible.map((p) => {
              const line = lines.find((l) => l.productId === p.id);
              return (
                <ProductTile
                  key={p.id}
                  product={p}
                  selected={Boolean(line)}
                  badge={line ? line.quantity : undefined}
                  showPrice
                  onClick={() => add(p)}
                />
              );
            })}
            {!visible.length && <p className="col-span-full py-16 text-center text-sm text-slate-400">ບໍ່ພົບສິນຄ້າ</p>}
          </div>
        </div>

        <aside className="flex min-h-[500px] flex-col rounded-2xl border border-slate-200 bg-white xl:sticky xl:top-24 xl:max-h-[calc(100vh-120px)]">
          <div className="space-y-3 border-b border-slate-100 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-accent">ເພີ່ມສິນຄ້າເຂົ້າສາງ</h2>
              <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-accent">{lines.length} ລາຍການ</span>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500">ຜູ້ສະໜອງ</label>
              <select
                aria-label="Supplier"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
              >
                <option value="">ຜູ້ສະໜອງ...</option>
                {activeSuppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.phone}
                  </option>
                ))}
              </select>
              {!activeSuppliers.length && (
                <button type="button" onClick={() => navigate("/suppliers")} className="mt-1 text-[11px] text-accent hover:underline">
                  ຍັງບໍ່ມີຜູ້ສະໜອງ — ເພີ່ມຢູ່ໜ້າຜູ້ສະໜອງ
                </button>
              )}
            </div>

            <div className="flex rounded-xl bg-slate-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => setPending(false)}
                className={`flex-1 rounded-lg py-1.5 font-medium ${!pending ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"}`}
              >
                ຮັບເຂົ້າສາງທັນທີ
              </button>
              <button
                type="button"
                onClick={() => setPending(true)}
                className={`flex-1 rounded-lg py-1.5 font-medium ${pending ? "bg-white text-amber-700 shadow-sm" : "text-slate-500"}`}
              >
                ສັ່ງຊື້ (ລໍຖ້າເຄື່ອງ)
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500">ສະກຸນເງິນ</label>
              <div className="flex flex-wrap items-center gap-2">
                {currencies.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCurrency(c)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-medium ${
                      currency === c ? "border-accent bg-accent text-white" : "border-slate-200 text-slate-500"
                    }`}
                  >
                    {c}
                  </button>
                ))}

                {currency !== "LAK" && (
                  <input
                    type="number"
                    min="0"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    placeholder={`1 ${currency} = ? LAK`}
                    className="w-36 rounded-xl border border-slate-200 px-3 py-1.5 text-right text-xs outline-none focus:border-accent"
                  />
                )}
              </div>
            </div>

            {lines.length > 0 && (
              <button type="button" onClick={() => setLines([])} className="ml-auto flex items-center gap-1 text-xs text-accent">
                <RotateCcw size={12} /> ລ້າງທັງໝົດ
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-2">
            {!lines.length && <p className="py-16 text-center text-xs text-slate-400">ກົດເລືອກສິນຄ້າທາງຊ້າຍເພື່ອເພີ່ມເຂົ້າສາງ</p>}

            {lines.map((line) => {
              const p = stockProducts.find((x) => x.id === line.productId);
              if (!p) return null;

              return (
                <div key={line.productId} className="flex items-center gap-2 border-b border-slate-50 py-2.5 text-xs">
                  <p className="min-w-0 flex-1 text-slate-800" title={p.name}>
                    {p.name}
                  </p>

                  <div className="flex items-center rounded-full border border-slate-200">
                    <button
                      type="button"
                      aria-label="Decrease"
                      onClick={() => update(p.id, { quantity: Math.max(1, line.quantity - 1) })}
                      className="px-2 py-1 text-slate-400"
                    >
                      <Minus size={12} />
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={line.quantity}
                      onChange={(e) => update(p.id, { quantity: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
                      className="w-10 bg-transparent text-center font-semibold outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase"
                      onClick={() => update(p.id, { quantity: line.quantity + 1 })}
                      className="px-2 py-1 text-slate-400"
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <span className="w-8 shrink-0 text-[10px] text-slate-400">{p.unit}</span>

                  <input
                    type="number"
                    min="0"
                    value={line.cost}
                    onChange={(e) => update(p.id, { cost: e.target.value })}
                    placeholder="ລາຄາທຶນ"
                    className="w-24 rounded-full bg-slate-100 px-3 py-1.5 text-right outline-none focus:ring-1 focus:ring-orange-100"
                  />

                  <span className="w-24 shrink-0 text-right font-semibold text-slate-900">
                    {money(line.quantity * (Number(line.cost) || 0), currency)}
                  </span>

                  <button
                    type="button"
                    aria-label="Remove"
                    onClick={() => setLines((l) => l.filter((x) => x.productId !== p.id))}
                    className="text-slate-300 hover:text-accent"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>

          <footer className="space-y-3 border-t border-slate-100 p-4">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ໝາຍເຫດ..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <div className="flex items-center justify-between text-sm font-bold text-accent">
              <span>{lines.length} ລາຍການ</span>
              <span>{money(total, currency)}</span>
            </div>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => navigate(returnTo ?? "/inventory")}
                className="rounded-xl border border-slate-200 py-2.5 text-sm text-accent hover:bg-orange-50"
              >
                ຍົກເລີກ
              </button>
              <button
                type="button"
                onClick={save}
                disabled={!lines.length}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-40"
              >
                <PackagePlus size={15} /> ບັນທຶກ
              </button>
            </div>
          </footer>
        </aside>
      </div>
    </div>
  );
}
