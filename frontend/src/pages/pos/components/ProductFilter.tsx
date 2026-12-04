import { Search, Barcode, Plus } from "lucide-react";

import type { PriceLevel } from "../../customers/types";

const priceTabs: { value: PriceLevel; label: string }[] = [
  { value: "retail", label: "ຂາຍຍ່ອຍ" },
  { value: "wholesale", label: "ຂາຍສົ່ງ" },
  { value: "level1", label: "ລະດັບ 1" },
  { value: "level2", label: "ລະດັບ 2" },
  { value: "level3", label: "ລະດັບ 3" },
  { value: "level4", label: "ລະດັບ 4" },
];

interface Props {
  priceLevel: PriceLevel;
  onPriceLevel: (value: PriceLevel) => void;
  onAddProduct: () => void;
  search: string;
  setSearch: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  brand: string;
  setBrand: (value: string) => void;
  model: string;
  setModel: (value: string) => void;
  models: string[];
  onScan: () => void;
}

const categories = [
  { value: "All", label: "ທັງໝົດ" },
  { value: "Filter", label: "ກອງ" },
  { value: "Brake", label: "ລະບົບເບຣກ" },
  { value: "Engine", label: "ເຄື່ອງຈັກ" },
  { value: "Oil", label: "ນ້ຳມັນ" },
  { value: "Electrical", label: "ລະບົບໄຟ" },
  { value: "Package", label: "Package" },
];

export default function ProductFilter({
  search,
  setSearch,
  category,
  setCategory,
  brand,
  setBrand,
  model,
  setModel,
  models,
  onScan,
  priceLevel,
  onPriceLevel,
  onAddProduct,
}: Props) {
  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            size={20}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onScan();
            }}
            placeholder="ຄົ້ນຫາ ຊື່, SKU, PartsNumber ຫຼື ສະແກນ Barcode..."
            className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-orange-100"
          />
        </div>

        <button
          onClick={onScan}
          aria-label="Add scanned barcode"
          className="rounded-xl bg-primary p-3 text-white"
        >
          <Barcode size={23} />
        </button>

        <button
          type="button"
          onClick={onAddProduct}
          className="flex shrink-0 items-center gap-1.5 rounded-xl border border-dashed border-orange-300 px-4 py-3 text-sm font-medium text-accent hover:bg-orange-50"
        >
          <Plus size={16} /> ເພີ່ມໃໝ່
        </button>
      </div>

      <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {priceTabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => onPriceLevel(tab.value)}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
              priceLevel === tab.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <select
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setModel("All");
          }}
          className="rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none"
        >
          <option value="All">ທຸກຍີ່ຫໍ້ລົດ</option>
          <option value="Toyota">Toyota</option>
          <option value="Honda">Honda</option>
          <option value="Isuzu">Isuzu</option>
          <option value="Universal">Universal</option>
        </select>

        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none"
        >
          <option value="All">ທຸກລຸ້ນລົດ</option>

          {models.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((item) => (
          <button
            key={item.value}
            onClick={() => setCategory(item.value)}
            className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
              category === item.value
                ? "bg-primary text-white"
                : "bg-slate-100 text-slate-600 hover:bg-orange-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

    </div>
  );
}