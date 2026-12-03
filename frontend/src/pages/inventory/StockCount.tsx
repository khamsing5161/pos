import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ClipboardCheck, Equal, Minus, Plus, RotateCcw, Search, X } from "lucide-react";

import useInventory from "./hooks/useInventory";
import { CategoryTabs, ProductTile, filterProducts } from "./components/Shared";
import type { AdjustmentMode } from "./types/inventory.types";
import { categoriesOf } from "./utils";

interface Line {
  productId: number;
  mode: AdjustmentMode;
  quantity: string;
  reason: string;
}

const modes: { value: AdjustmentMode; label: string; icon: typeof Minus; active: string }[] = [
  { value: "subtract", label: "ຫັກອອກ", icon: Minus, active: "bg-rose-500 text-white" },
  { value: "add", label: "ເພີ່ມ", icon: Plus, active: "bg-emerald-600 text-white" },
  { value: "set", label: "ກຳນົດຍອດ", icon: Equal, active: "bg-sky-600 text-white" },
];

const reasons: Record<AdjustmentMode, string[]> = {
  subtract: ["ຊຳລຸດ / ສູນຫາຍ", "ເສຍຫາຍ / ແຕກຫັກ", "ປັບຍອດກວດນັບ"],
  add: ["ລູກຄ້າຄືນ / ຮັບຄືນ", "ປັບຍອດກວດນັບ"],
  set: ["ປັບຍອດກວດນັບ"],
};

const newLine = (productId: number): Line => ({ productId, mode: "subtract", quantity: "1", reason: "" });

export default function StockCount() {
  const navigate = useNavigate();
  const location = useLocation();
  const { products, adjustStock } = useInventory();

  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [lines, setLines] = useState<Line[]>(() => {
    const ids: number[] = (location.state as { ids?: number[] } | null)?.ids ?? [];
    return ids.map(newLine);
  });

  const stockProducts = useMemo(() => products.filter((p) => p.type === "product"), [products]);
  const categories = useMemo(() => categoriesOf(stockProducts), [stockProducts]);
  const visible = filterProducts(stockProducts, category, search);

  const toggle = (id: number) =>
    setLines((l) => (l.some((x) => x.productId === id) ? l.filter((x) => x.productId !== id) : [...l, newLine(id)]));

  const update = (id: number, patch: Partial<Line>) =>
    setLines((l) => l.map((x) => (x.productId === id ? { ...x, ...patch } : x)));

  const preview = (line: Line, stock: number) => {
    const q = Number(line.quantity);
    if (line.quantity.trim() === "" || !Number.isFinite(q)) return null;
    return line.mode === "set" ? q : line.mode === "add" ? stock + q : stock - q;
  };

  const save = () => {
    const ready = lines.filter((l) => l.quantity.trim() !== "");
    if (!ready.length) return setError("ກະລຸນາປ້ອນຈຳນວນຢ່າງໜ້ອຍ 1 ລາຍການ");

    if (ready.some((l) => !Number.isInteger(Number(l.quantity)) || Number(l.quantity) < 0)) {
      return setError("ຈຳນວນຕ້ອງເປັນເລກຖ້ວນ ແລະ ບໍ່ຕິດລົບ");
    }

    adjustStock(
      ready.map((l) => ({ productId: l.productId, mode: l.mode, quantity: Number(l.quantity), reason: l.reason })),
      note.trim()
    );
    navigate("/inventory");
  };

  return (
    <div className="min-w-0 space-y-3">
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <button type="button" onClick={() => navigate("/inventory")} className="flex items-center gap-1 hover:text-accent">
          <ArrowLeft size={13} /> ລາຍການສິນຄ້າ
        </button>
        <span>/</span>
        <span className="font-medium text-slate-700">ກວດສະຕ໊ອກ</span>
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
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {visible.map((p) => (
              <ProductTile
                key={p.id}
                product={p}
                selected={lines.some((l) => l.productId === p.id)}
                onClick={() => toggle(p.id)}
              />
            ))}
            {!visible.length && <p className="col-span-full py-16 text-center text-sm text-slate-400">ບໍ່ພົບສິນຄ້າ</p>}
          </div>
        </div>

        <aside className="flex min-h-[500px] flex-col rounded-2xl border border-slate-200 bg-white xl:sticky xl:top-24 xl:max-h-[calc(100vh-120px)]">
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-accent">
              <ClipboardCheck size={16} /> ກວດສະຕ໊ອກ
            </h2>
            <div className="flex items-center gap-3 text-xs">
              {lines.length > 0 && (
                <button type="button" onClick={() => setLines([])} className="flex items-center gap-1 text-accent">
                  <RotateCcw size={12} /> ລ້າງທັງໝົດ
                </button>
              )}
              <span className="rounded-full bg-orange-50 px-2.5 py-1 font-medium text-accent">{lines.length} ລາຍການ</span>
            </div>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {!lines.length && (
              <p className="py-16 text-center text-xs text-slate-400">ກົດເລືອກສິນຄ້າທາງຊ້າຍເພື່ອກວດນັບ</p>
            )}

            {lines.map((line) => {
              const p = stockProducts.find((x) => x.id === line.productId);
              if (!p) return null;
              const after = preview(line, p.stock);

              return (
                <div key={line.productId} className="relative rounded-xl border border-slate-200 p-3">
                  <button
                    type="button"
                    onClick={() => toggle(p.id)}
                    className="absolute right-2 top-2 text-slate-300 hover:text-accent"
                    aria-label="Remove"
                  >
                    <X size={14} />
                  </button>

                  <p className="pr-6 text-sm font-semibold text-slate-900">{p.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {p.sku} · ຄົງເຫຼືອ {p.stock} {p.unit}
                  </p>

                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="flex shrink-0 overflow-hidden rounded-xl border border-slate-200">
                      {modes.map(({ value, label, icon: Icon, active }) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() =>
                            update(p.id, {
                              mode: value,
                              reason: reasons[value].includes(line.reason) ? line.reason : "",
                            })
                          }
                          className={`flex items-center gap-1 whitespace-nowrap px-2.5 py-2 text-xs font-medium ${
                            line.mode === value ? active : "text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          <Icon size={12} /> {label}
                        </button>
                      ))}
                    </div>

                    <input
                      type="number"
                      min="0"
                      value={line.quantity}
                      onChange={(e) => update(p.id, { quantity: e.target.value })}
                      placeholder="ຈຳນວນ"
                      className="w-0 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-right text-sm font-semibold outline-none focus:border-accent focus:ring-2 focus:ring-orange-100"
                    />
                    <span className="shrink-0 text-xs text-slate-400">{p.unit}</span>

                    {after !== null && (
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                          after < 0 ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {p.stock} → {after} {p.unit}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {reasons[line.mode].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => update(p.id, { reason: line.reason === r ? "" : r })}
                        className={`rounded-full border px-2.5 py-1 text-[10px] ${
                          line.reason === r ? "border-accent bg-orange-50 text-accent" : "border-slate-200 text-slate-500"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <footer className="space-y-2 border-t border-slate-100 p-3">
            <label className="block text-[11px] font-medium text-slate-500">ໝາຍເຫດ</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ເຊັ່ນ ແກ້ວແຕກ 5 ແກ້ວ, ກວດນັບປະຈຳເດືອນ..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <p className="text-[11px] text-slate-400">ທັງໝົດ {lines.length} ລາຍການ</p>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => navigate("/inventory")}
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
                <ClipboardCheck size={15} /> ບັນທຶກ
              </button>
            </div>
          </footer>
        </aside>
      </div>
    </div>
  );
}
