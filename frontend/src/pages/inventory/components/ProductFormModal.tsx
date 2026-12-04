import { useMemo, useState } from "react";
import { ImagePlus, Plus, Trash2, WandSparkles, X } from "lucide-react";

import useInventory from "../hooks/useInventory";
import { readImage } from "../../../utils/image";
import useBarcodeRoll from "../../barcode/useBarcodeRoll";
import { levelMarkup } from "../../customers/options";
import type { InventoryProduct, ProductInput, StockLocation } from "../types/inventory.types";
import { categoriesOf, categoryLabel, vehicleTypes } from "../utils";

interface Props {
  product?: InventoryProduct;
  onClose: () => void;
  /** Called with the saved product's SKU. */
  onSaved?: (sku: string) => void;
}

// Level prices aren't stored: they are always the retail price plus the customer level's %.
const levels = (["level1", "level2", "level3", "level4"] as const).map((level) => levelMarkup[level]);

type NumberField = "cost" | "price" | "wholesalePrice" | "minStock";

const input =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-accent focus:ring-2 focus:ring-orange-100";
const label = "mb-1.5 block truncate text-xs font-medium text-slate-600";

const unique = (values: (string | undefined)[]) =>
  [...new Set(values.map((v) => v?.trim()).filter((v): v is string => Boolean(v)))].sort();

export default function ProductFormModal({ product, onClose, onSaved }: Props) {
  const { products, nextSku, addProduct, updateProduct } = useInventory();
  const editing = Boolean(product);

  const [form, setForm] = useState(() => ({
    image: product?.image ?? "",
    sku: product?.sku ?? nextSku(),
    partsNumber: product?.partsNumber ?? "",
    barcode: product?.barcode ?? "",
    name: product?.name ?? "",
    category: product?.category ?? "",
    brand: product?.brand ?? "",
    model: product?.model ?? "",
    grade: product?.grade ?? "",
    vehicleYear: product?.vehicleYear ?? "",
    vehicleType: product?.vehicleType ?? "",
    unit: product?.unit ?? "",
  }));

  const [numbers, setNumbers] = useState<Record<NumberField, string>>(() => ({
    cost: String(product?.cost ?? ""),
    price: String(product?.price ?? ""),
    wholesalePrice: String(product?.wholesalePrice ?? ""),
    minStock: String(product?.minStock ?? 5),
  }));

  const [locations, setLocations] = useState<StockLocation[]>(
    () => product?.locations?.map((l) => ({ ...l })) ?? [{ name: "", quantity: 0 }]
  );

  const [error, setError] = useState("");
  const roll = useBarcodeRoll((barcode) => setForm((f) => ({ ...f, barcode })));

  const options = useMemo(
    () => ({
      categories: categoriesOf(products),
      brands: unique(products.map((p) => p.brand)),
      grades: unique(products.map((p) => p.grade)),
      units: unique(["ອັນ", "ກ່ອງ", "ຄູ່", "ຊຸດ", "ແກັນ", "ລິດ", "ເສັ້ນ", "ໜ່ວຍ", "EA", ...products.map((p) => p.unit)]),
      locations: unique(products.flatMap((p) => p.locations?.map((l) => l.name) ?? [])),
    }),
    [products]
  );

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const setNum = (key: NumberField) => (e: { target: { value: string } }) =>
    setNumbers((n) => ({ ...n, [key]: e.target.value }));

  const num = (key: NumberField) => {
    const n = Number(numbers[key]);
    return numbers[key].trim() !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
  };

  const cost = num("cost") ?? 0;
  const price = num("price") ?? 0;
  const profit = price - cost;

  const handleImage = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("ກະລຸນາເລືອກໄຟລ໌ຮູບພາບ");
    try {
      const image = await readImage(file);
      setForm((f) => ({ ...f, image }));
      setError("");
    } catch {
      setError("ອ່ານຮູບບໍ່ໄດ້");
    }
  };

  const submit = () => {
    const data: ProductInput = {
      ...form,
      oem: product?.oem ?? "",
      image: form.image || undefined,
      locations: locations
        .map((l) => ({ name: l.name.trim(), quantity: Math.max(0, Math.round(Number(l.quantity) || 0)) }))
        .filter((l) => l.name),
      cost: num("cost"),
      price,
      wholesalePrice: num("wholesalePrice"),
      minStock: Math.round(num("minStock") ?? 0),
      priceLevel1: undefined,
      priceLevel2: undefined,
      priceLevel3: undefined,
      priceLevel4: undefined,
    };

    const result = product ? updateProduct(product.id, data) : addProduct(data);
    if (result) return setError(result);
    onSaved?.(data.sku.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-bold text-accent">{editing ? "ແກ້ໄຂສິນຄ້າ" : "ເພີ່ມສິນຄ້າໃໝ່"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5">
          <div className="grid gap-4 md:grid-cols-[110px_1fr]">
            <label className="relative flex h-[110px] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400 hover:border-orange-300">
              {form.image ? (
                <>
                  <img src={form.image} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setForm((f) => ({ ...f, image: "" }));
                    }}
                    className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-slate-500"
                    aria-label="Remove image"
                  >
                    <X size={12} />
                  </button>
                </>
              ) : (
                <>
                  <ImagePlus size={22} />
                  ຮູບສິນຄ້າ
                </>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImage(e.target.files?.[0])} />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={label}>
                  ລະຫັດສິນຄ້າ (SKU) <span className="text-accent">*</span>
                </label>
                <input className={input} value={form.sku} onChange={set("sku")} />
              </div>
              <div>
                <label className={label}>PartsNumber</label>
                <input className={input} value={form.partsNumber} onChange={set("partsNumber")} placeholder="12345-001-000" />
              </div>
              <div>
                <label className={label}>ບາໂຄດ</label>
                <div className="relative">
                  <input
                    ref={roll.flashRef}
                    className={`${input} pr-9 font-mono ${roll.rolling ? "text-accent!" : ""}`}
                    readOnly={roll.rolling}
                    value={form.barcode}
                    onChange={set("barcode")}
                    placeholder="8850000123456"
                  />
                  <button
                    type="button"
                    title="ສ້າງບາໂຄດອັດຕະໂນມັດ"
                    onClick={roll.generate}
                    disabled={roll.rolling}
                    className={`absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 hover:bg-orange-50 hover:text-accent ${roll.rolling ? "text-accent" : "text-slate-400"}`}
                  >
                    <WandSparkles size={14} className={roll.rolling ? "animate-spin" : ""} />
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className={label}>
                  ຊື່ສິນຄ້າ <span className="text-accent">*</span>
                </label>
                <input className={input} value={form.name} onChange={set("name")} placeholder="ນ້ຳມັນ 10W40 1L" />
              </div>
              <div>
                <label className={label}>ໝວດໝູ່</label>
                <input className={input} list="pf-categories" value={form.category} onChange={set("category")} placeholder="ເລືອກໝວດ" />
                <datalist id="pf-categories">
                  {options.categories.map((c) => (
                    <option key={c} value={c}>
                      {categoryLabel(c)}
                    </option>
                  ))}
                </datalist>
              </div>

              <div className="sm:col-span-2">
                <label className={label}>ຍີ່ຫໍ້ (Brand)</label>
                <input className={input} list="pf-brands" value={form.brand} onChange={set("brand")} placeholder="Castrol, Shell..." />
                <datalist id="pf-brands">
                  {options.brands.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className={label}>ລຸ້ນທີ່ໃຊ້ໄດ້</label>
                <input className={input} value={form.model} onChange={set("model")} placeholder="Honda Wave, Yamaha Fino..." />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className={label}>ປະເພດເກຍ</label>
              <input className={input} list="pf-grades" value={form.grade} onChange={set("grade")} placeholder="1.5L, 15W-50..." />
              <datalist id="pf-grades">
                {options.grades.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            <div>
              <label className={label}>ລົດປີ</label>
              <input className={input} value={form.vehicleYear} onChange={set("vehicleYear")} placeholder="2015-2023" />
            </div>
            <div>
              <label className={label}>ປະເພດລົດ</label>
              <select className={input} value={form.vehicleType} onChange={set("vehicleType")}>
                <option value="">ເລືອກ...</option>
                {vehicleTypes.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">ບ່ອນຈັດເກັບ ແລະ ຈຳນວນຕໍ່ບ່ອນຈັດເກັບ (ຖ້າແຍກເກັບຫຼາຍບ່ອນ)</span>
              <button
                type="button"
                onClick={() => setLocations((l) => [...l, { name: "", quantity: 0 }])}
                className="flex items-center gap-1 text-xs font-medium text-accent"
              >
                <Plus size={13} /> ເພີ່ມບ່ອນ
              </button>
            </div>

            <div className="space-y-2">
              {locations.map((loc, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className={`${input} flex-1`}
                    list="pf-locations"
                    value={loc.name}
                    placeholder="A1-03..."
                    onChange={(e) =>
                      setLocations((l) => l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
                    }
                  />
                  <input
                    type="number"
                    min="0"
                    aria-label="Quantity at location"
                    className={`${input.replace("w-full ", "")} w-24 shrink-0 text-right`}
                    value={loc.quantity}
                    onChange={(e) =>
                      setLocations((l) => l.map((x, j) => (j === i ? { ...x, quantity: Number(e.target.value) } : x)))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setLocations((l) => l.filter((_, j) => j !== i))}
                    className="shrink-0 rounded-lg px-2 text-slate-300 hover:text-accent"
                    aria-label="Remove location"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <datalist id="pf-locations">
              {options.locations.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-7">
            <div>
              <label className={label}>ຫົວໜ່ວຍ</label>
              <input className={input} list="pf-units" value={form.unit} onChange={set("unit")} placeholder="ອັນ, ຊຸດ..." />
              <datalist id="pf-units">
                {options.units.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>
            <div>
              <label className={label}>ເຕືອນສະຕ໊ອກ</label>
              <input type="number" min="0" className={input} value={numbers.minStock} onChange={setNum("minStock")} />
            </div>
            <div>
              <label className={label}>ຄົງເຫຼືອ</label>
              <input readOnly className={`${input} bg-slate-50 font-semibold`} value={product?.stock ?? 0} />
              <p className="mt-1 text-[10px] leading-tight text-slate-400">ແກ້ໄຂໄດ້ຜ່ານ ເພີ່ມສາງ ຫຼື ກວດສະຕ໊ອກ ເທົ່ານັ້ນ</p>
            </div>
            <div>
              <label className={label}>ລາຄາຊື້</label>
              <input type="number" min="0" className={input} value={numbers.cost} onChange={setNum("cost")} placeholder="0" />
            </div>
            <div>
              <label className={label}>ລາຄາຂາຍຍ່ອຍ</label>
              <input type="number" min="0" className={input} value={numbers.price} onChange={setNum("price")} placeholder="0" />
            </div>
            <div>
              <label className={label}>ລາຄາຂາຍສົ່ງ</label>
              <input
                type="number"
                min="0"
                className={input}
                value={numbers.wholesalePrice}
                onChange={setNum("wholesalePrice")}
                placeholder="0"
              />
            </div>

            {levels.map((pct, i) => (
              <div key={pct}>
                <label className={label} title={`ລາຄາຂາຍຍ່ອຍ +${pct}% (ຄິດອັດຕະໂນມັດ)`}>
                  ລະດັບ {i + 1} <span className="text-accent">(+{pct}% ລາຄາຂາຍຍ່ອຍ)</span>
                </label>
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700">
                  {Math.round((price * (100 + pct)) / 100).toLocaleString("en-US")}
                </div>
              </div>
            ))}

            <div>
              <label className={label}>ກຳໄລ</label>
              <div
                className={`rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm font-semibold ${
                  profit >= 0 ? "text-green-600" : "text-accent"
                }`}
              >
                {profit >= 0 ? "+" : ""}
                {profit.toLocaleString("en-US")}
              </div>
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
            {editing ? "ບັນທຶກ" : "ເພີ່ມສິນຄ້າ"}
          </button>
        </footer>
      </div>
    </div>
  );
}
