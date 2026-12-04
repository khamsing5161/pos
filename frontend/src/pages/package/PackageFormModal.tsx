import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, Trash2, WandSparkles, X } from "lucide-react";

import useInventory from "../inventory/hooks/useInventory";
import type { InventoryProduct, PackageType } from "../inventory/types/inventory.types";
import { getLocalDate } from "../pos/types/pos.types";
import { packagePricing, packageTypes } from "./utils";
import BarcodeSvg from "../barcode/BarcodeSvg";
import useBarcodeRoll from "../barcode/useBarcodeRoll";

interface Props {
  pkg?: InventoryProduct;
  onClose: () => void;
}

interface PickedItem {
  productId: number;
  quantity: number;
}

const input =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-accent focus:ring-2 focus:ring-orange-100";
const label = "mb-1.5 block text-xs font-medium text-slate-700";
const money = (n: number) => `₭${n.toLocaleString("en-US")}`;

function ProductPicker({
  products,
  value,
  onChange,
}: {
  products: InventoryProduct[];
  value: PickedItem[];
  onChange: (value: PickedItem[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const q = query.trim().toLowerCase();
  const matches = products.filter(
    (p) => !q || [p.name, p.sku, p.barcode].some((v) => String(v ?? "").toLowerCase().includes(q))
  );

  const toggle = (id: number) =>
    onChange(value.some((v) => v.productId === id) ? value.filter((v) => v.productId !== id) : [...value, { productId: id, quantity: 1 }]);

  return (
    <div ref={ref} className="space-y-2">
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="ຄົ້ນຫາ ແລະ ຕິກເລືອກສິນຄ້າ..."
          className={`${input} pl-9 pr-9`}
        />
        <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />

        {open && (
          <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
            {matches.map((p) => (
              <label key={p.id} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-xs hover:bg-orange-50">
                <input type="checkbox" checked={value.some((v) => v.productId === p.id)} onChange={() => toggle(p.id)} />
                <span className="min-w-0 flex-1 truncate text-slate-800">{p.name}</span>
                <span className="font-mono text-[10px] text-slate-400">{p.sku}</span>
                <span className="w-20 text-right text-accent">{money(p.price)}</span>
              </label>
            ))}
            {!matches.length && <p className="px-3 py-4 text-center text-xs text-slate-400">ບໍ່ພົບສິນຄ້າ</p>}
          </div>
        )}
      </div>

      {value.length > 0 && (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
          {value.map((v) => {
            const p = products.find((x) => x.id === v.productId);
            if (!p) return null;
            return (
              <div key={v.productId} className="flex items-center gap-2 px-3 py-2 text-xs">
                <span className="min-w-0 flex-1 truncate text-slate-800">{p.name}</span>
                <span className="text-slate-400">{money(p.price)} ×</span>
                <input
                  type="number"
                  min="1"
                  aria-label={`${p.name} quantity`}
                  value={v.quantity}
                  onChange={(e) =>
                    onChange(
                      value.map((x) =>
                        x.productId === v.productId ? { ...x, quantity: Math.max(1, Math.round(Number(e.target.value) || 1)) } : x
                      )
                    )
                  }
                  className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-right outline-none focus:border-accent"
                />
                <button type="button" onClick={() => toggle(v.productId)} className="text-slate-300 hover:text-accent" aria-label="Remove">
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function PackageFormModal({ pkg, onClose }: Props) {
  const { products, savePackage } = useInventory();
  const stockProducts = products.filter((p) => p.type === "product");

  const [name, setName] = useState(pkg?.name ?? "");
  const [barcode, setBarcode] = useState(pkg?.barcode ?? "");
  const [type, setType] = useState<PackageType>(pkg?.packageType ?? "buyget");
  const [main, setMain] = useState<PickedItem[]>(
    () => pkg?.items?.filter((i) => !i.free).map(({ productId, quantity }) => ({ productId, quantity })) ?? []
  );
  const [free, setFree] = useState<PickedItem[]>(
    () => pkg?.items?.filter((i) => i.free).map(({ productId, quantity }) => ({ productId, quantity })) ?? []
  );
  const [discountType, setDiscountType] = useState<"percent" | "amount">(pkg?.discountType ?? "percent");
  const [discountValue, setDiscountValue] = useState(pkg?.discountValue ? String(pkg.discountValue) : "");
  const [startDate, setStartDate] = useState(pkg?.startDate ?? getLocalDate());
  const [endDate, setEndDate] = useState(pkg?.endDate ?? "");
  const [usesPerCycle, setUsesPerCycle] = useState(String(pkg?.usesPerCycle ?? 1));
  const [cycleDays, setCycleDays] = useState(String(pkg?.cycleDays ?? 30));
  const [usageLimit, setUsageLimit] = useState(pkg?.usageLimit ? String(pkg.usageLimit) : "");
  const [error, setError] = useState("");
  const roll = useBarcodeRoll(setBarcode);

  const items = [
    ...main.map((i) => ({ ...i, free: false })),
    ...(type === "buyget" ? free.map((i) => ({ ...i, free: true })) : []),
  ];

  const pricing = packagePricing(
    { items, packageType: type, discountType, discountValue: Number(discountValue) || 0, price: 0 },
    products
  );

  const submit = () => {
    const result = savePackage(
      {
        name,
        barcode,
        packageType: type,
        items,
        discountType,
        discountValue: discountValue.trim() === "" ? 0 : Number(discountValue),
        startDate,
        endDate,
        usesPerCycle: Number(usesPerCycle),
        cycleDays: Number(cycleDays),
        usageLimit: usageLimit.trim() === "" ? undefined : Math.round(Number(usageLimit)),
      },
      pkg?.id
    );
    if (result) return setError(result);
    onClose();
  };

  const required = <span className="text-accent">*</span>;
  const hint = <span className="ml-1 text-[10px] font-normal text-slate-400">(ສາມາດເລືອກຫຼາຍລາຍການໄດ້)</span>;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-bold text-accent">{pkg ? "ແກ້ໄຂ Package" : "ເພີ່ມ Package"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5">
          <div>
            <label className={label}>ຊື່ Package {required}</label>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="ຊື້ນ້ຳມັນ ແຖມກອງອາກາດ" />
          </div>

          <div>
            <label className={label}>ບາໂຄ້ດ</label>
            <div className="flex gap-2">
              <input
                ref={roll.flashRef}
                className={`${input} font-mono ${roll.rolling ? "text-accent!" : ""}`}
                readOnly={roll.rolling}
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="8850000123456"
              />
              <button
                type="button"
                onClick={roll.generate}
                disabled={roll.rolling}
                className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-accent hover:bg-orange-50"
              >
                <WandSparkles size={14} className={roll.rolling ? "animate-spin" : ""} /> ສ້າງອັດຕະໂນມັດ
              </button>
            </div>
            {barcode.trim() && (
              <div className="mt-2 flex h-[62px] items-center justify-center rounded-xl border border-slate-100 bg-slate-50/60 px-3">
                <BarcodeSvg
                  value={barcode.trim()}
                  height={36}
                  showText
                  className={`transition duration-200 ${roll.rolling ? "opacity-30 blur-[1px]" : ""}`}
                  animateKey={roll.doneKey}
                />
              </div>
            )}
          </div>

          <div>
            <label className={label}>ປະເພດ Package {required}</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {packageTypes.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={`rounded-xl border py-2.5 text-sm font-medium ${
                    type === t.value ? "border-accent bg-accent text-white" : "border-slate-200 text-slate-600 hover:border-orange-300"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={label}>
              {type === "buyget" ? "ສິນຄ້າຫຼັກ (ຕ້ອງຊື້)" : "ສິນຄ້າໃນ Package"} {required}
              {hint}
            </label>
            <ProductPicker products={stockProducts} value={main} onChange={setMain} />
          </div>

          {type === "buyget" && (
            <div>
              <label className={label}>
                ສິນຄ້າແຖມ {required}
                {hint}
              </label>
              <ProductPicker products={stockProducts} value={free} onChange={setFree} />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>ປະເພດສ່ວນຫຼຸດ</label>
              <select
                className={input}
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "percent" | "amount")}
              >
                <option value="percent">% ສ່ວນຫຼຸດ</option>
                <option value="amount">₭ ຈຳນວນເງິນ</option>
              </select>
            </div>
            <div>
              <label className={label}>ສ່ວນຫຼຸດ ({discountType === "percent" ? "%" : "₭"})</label>
              <input
                type="number"
                min="0"
                max={discountType === "percent" ? 100 : undefined}
                className={input}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          {type === "campaign" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={label}>ວັນເລີ່ມ {required}</label>
                <input type="date" className={input} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div>
                <label className={label}>ວັນສິ້ນສຸດ {required}</label>
                <input type="date" className={input} value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>
          )}

          {type === "monthly" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={label}>ຈຳນວນຄັ້ງທີ່ໃຊ້ໄດ້ / ຮອບ {required}</label>
                <input type="number" min="1" className={input} value={usesPerCycle} onChange={(e) => setUsesPerCycle(e.target.value)} />
              </div>
              <div>
                <label className={label}>ໄລຍະໝູນວຽນ (ວັນ) {required}</label>
                <input type="number" min="1" className={input} value={cycleDays} onChange={(e) => setCycleDays(e.target.value)} />
              </div>
            </div>
          )}

          <div>
            <label className={label}>ຈຳກັດຈຳນວນ (ວ່າງໄວ້ = ບໍ່ຈຳກັດ)</label>
            <input
              type="number"
              min="1"
              className={input}
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="ບໍ່ຈຳກັດ"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>ລາຄາລວມປົກກະຕິ</span>
              <span className="font-semibold text-slate-700">{money(pricing.normal)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-slate-500">
              <span>ລາຄາຫຼັງຫຼຸດ</span>
              <span className="font-bold text-accent">{money(pricing.price)}</span>
            </div>
          </div>
        </div>

        <footer className="flex flex-col gap-2 border-t border-slate-200 px-5 py-3 sm:flex-row sm:items-center sm:justify-end">
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 sm:mr-auto">
              {error}
            </p>
          )}
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-accent hover:bg-orange-50">
            ຍົກເລີກ
          </button>
          <button type="button" onClick={submit} className="rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover">
            ບັນທຶກ
          </button>
        </footer>
      </div>
    </div>
  );
}
