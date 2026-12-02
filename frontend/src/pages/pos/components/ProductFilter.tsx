import { Search, Barcode } from "lucide-react";

interface Props {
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
            placeholder="ຄົ້ນຫາຊື່, SKU, OEM, Barcode..."
            className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-accent"
          />
        </div>

        <button
          onClick={onScan}
          aria-label="Add scanned barcode"
          className="rounded-xl bg-primary p-3 text-white"
        >
          <Barcode size={23} />
        </button>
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