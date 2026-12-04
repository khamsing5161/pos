import { useState } from "react";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";
import { Camera, Car, ImagePlus, Paperclip, Pencil, Plus, Trash2, X } from "lucide-react";

import { readImage } from "../../utils/image";
import useCustomers from "./useCustomers";
import { carBrands, carColors, gearTypes, genderLabels, markupOf, priceLevels, provinces, years } from "./options";
import type { Customer, CustomerInput, Gender, PriceLevel, Vehicle } from "./types";

interface Props {
  customer?: Customer;
  onClose: () => void;
  onSaved?: (id: string) => void;
}

const input =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-accent focus:ring-2 focus:ring-orange-100";
const label = "mb-1.5 block text-xs font-medium text-slate-700";

const emptyVehicle = (): Vehicle => ({
  id: crypto.randomUUID(),
  photo: "",
  plateProvince: "",
  plate: "",
  brand: "",
  model: "",
  year: "",
  color: "",
  gear: "",
  engineNo: "",
  chassisNo: "",
  mileage: "",
  note: "",
  documents: [],
});

function PhotoBox({
  value,
  onChange,
  onError,
  size,
  text,
  icon,
}: {
  value: string;
  onChange: (value: string) => void;
  onError: (message: string) => void;
  size: string;
  text: string;
  icon: ReactNode;
}) {
  return (
    <label
      className={`${size} relative flex shrink-0 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400 hover:border-orange-300`}
    >
      {value ? (
        <>
          <img src={value} alt="" className="h-full w-full object-cover" />
          <button
            type="button"
            aria-label="Remove photo"
            onClick={(e) => {
              e.preventDefault();
              onChange("");
            }}
            className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 text-slate-500"
          >
            <X size={12} />
          </button>
        </>
      ) : (
        <>
          {icon}
          {text}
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
          if (!file.type.startsWith("image/")) return onError("ກະລຸນາເລືອກໄຟລ໌ຮູບພາບ");
          try {
            onChange(await readImage(file));
          } catch {
            onError("ອ່ານຮູບບໍ່ໄດ້");
          }
        }}
      />
    </label>
  );
}

function VehicleEditor({
  vehicle,
  onChange,
  onRemove,
  onDone,
  onError,
}: {
  vehicle: Vehicle;
  onChange: (v: Vehicle) => void;
  onRemove: () => void;
  onDone: () => void;
  onError: (message: string) => void;
}) {
  const set = (key: keyof Vehicle) => (e: { target: { value: string } }) => onChange({ ...vehicle, [key]: e.target.value });

  const attach = async (files: FileList | null) => {
    if (!files?.length) return;
    const docs = await Promise.all(
      [...files].map(async (f) => ({
        name: f.name,
        image: f.type.startsWith("image/") ? await readImage(f, 800).catch(() => "") : "",
      }))
    );
    onChange({ ...vehicle, documents: [...vehicle.documents, ...docs] });
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 p-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-accent">ຂໍ້ມູນລົດ</p>
        <button type="button" onClick={onRemove} aria-label="Remove vehicle" className="text-slate-300 hover:text-accent">
          <Trash2 size={14} />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[110px_1fr]">
        <div>
          <span className={label}>ຮູບລົດ</span>
          <PhotoBox
            value={vehicle.photo}
            onChange={(photo) => onChange({ ...vehicle, photo })}
            onError={onError}
            size="h-[110px] w-[110px]"
            text="ເພີ່ມຮູບ"
            icon={<ImagePlus size={18} />}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>ແຂວງທະບຽນ</label>
            <select className={input} value={vehicle.plateProvince} onChange={set("plateProvince")}>
              <option value="">-- ເລືອກແຂວງ --</option>
              {provinces.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>ທະບຽນ</label>
            <input className={input} value={vehicle.plate} onChange={set("plate")} placeholder="ກກ 1234" />
          </div>
          <div>
            <label className={label}>ຍີ່ຫໍ້</label>
            <input className={input} list="vehicle-brands" value={vehicle.brand} onChange={set("brand")} placeholder="Toyota" />
          </div>
          <div>
            <label className={label}>ລຸ້ນ</label>
            <input className={input} value={vehicle.model} onChange={set("model")} placeholder="Camry" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label}>ປີ</label>
          <select className={input} value={vehicle.year} onChange={set("year")}>
            <option value="">ເລືອກ...</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>ສີ</label>
          <select className={input} value={vehicle.color} onChange={set("color")}>
            <option value="">ເລືອກ...</option>
            {carColors.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>ປະເພດເກຍ</label>
          <select className={input} value={vehicle.gear} onChange={set("gear")}>
            <option value="">ເລືອກ...</option>
            {gearTypes.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>ເລກຈັກ</label>
          <input className={input} value={vehicle.engineNo} onChange={set("engineNo")} placeholder="ABC123..." />
        </div>
        <div>
          <label className={label}>ເລກຖັງ</label>
          <input className={input} value={vehicle.chassisNo} onChange={set("chassisNo")} placeholder="XYZ789..." />
        </div>
        <div>
          <label className={label}>ໄລຍະທາງ (km)</label>
          <input type="number" min="0" className={input} value={vehicle.mileage} onChange={set("mileage")} placeholder="0" />
        </div>
      </div>

      <div>
        <label className={label}>ໝາຍເຫດ</label>
        <textarea rows={2} className={input} value={vehicle.note} onChange={set("note")} />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700">ເອກະສານລົດ</span>
          <label className="flex cursor-pointer items-center gap-1 text-xs text-accent">
            <Paperclip size={12} /> ແນບເອກະສານ
            <input
              type="file"
              multiple
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                attach(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        {vehicle.documents.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {vehicle.documents.map((d, i) => (
              <span key={i} className="flex items-center gap-1.5 rounded-lg bg-slate-100 py-1 pl-1 pr-2 text-[11px] text-slate-600">
                {d.image ? <img src={d.image} alt="" className="h-6 w-6 rounded object-cover" /> : <Paperclip size={12} className="ml-1" />}
                <span className="max-w-[120px] truncate">{d.name}</span>
                <button
                  type="button"
                  aria-label="Remove document"
                  onClick={() => onChange({ ...vehicle, documents: vehicle.documents.filter((_, j) => j !== i) })}
                  className="text-slate-400 hover:text-accent"
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={onDone} className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover">
          ບັນທຶກລົດ
        </button>
      </div>
    </div>
  );
}

export default function CustomerFormModal({ customer, onClose, onSaved }: Props) {
  const { saveCustomer } = useCustomers();

  const [form, setForm] = useState<CustomerInput>(() => ({
    name: customer?.name ?? "",
    type: customer?.type ?? "person",
    company: customer?.company ?? "",
    gender: customer?.gender ?? "male",
    phone: customer?.phone ?? "",
    email: customer?.email ?? "",
    province: customer?.province ?? "",
    district: customer?.district ?? "",
    village: customer?.village ?? "",
    priceLevel: customer?.priceLevel ?? "retail",
    note: customer?.note ?? "",
    photo: customer?.photo ?? "",
    vehicles: customer?.vehicles?.map((v) => ({ ...v, documents: [...v.documents] })) ?? [],
  }));
  const [openVehicle, setOpenVehicle] = useState<string | null>(null);
  const [error, setError] = useState("");

  const set = (key: keyof CustomerInput) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const updateVehicle = (v: Vehicle) => setForm((f) => ({ ...f, vehicles: f.vehicles.map((x) => (x.id === v.id ? v : x)) }));

  const addVehicle = () => {
    const v = emptyVehicle();
    setForm((f) => ({ ...f, vehicles: [...f.vehicles, v] }));
    setOpenVehicle(v.id);
  };

  const submit = () => {
    const result = saveCustomer({ ...form, photo: form.photo || undefined }, customer?.id);
    if ("error" in result) return setError(result.error);
    onSaved?.(result.id);
    onClose();
  };

  // Portaled to <body> so parent stacking contexts (e.g. the sticky cart) can't put it under the top bar.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <header className="flex items-center justify-between bg-gradient-to-r from-primary to-slate-600 px-5 py-4 text-white">
          <h2 className="text-sm font-bold">{customer ? "ແກ້ໄຂລູກຄ້າ" : "ເພີ່ມລູກຄ້າໃໝ່"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 hover:bg-white/20">
            <X size={18} />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5">
          <div className="flex gap-4">
            <div className="text-center">
              <PhotoBox
                value={form.photo ?? ""}
                onChange={(photo) => setForm((f) => ({ ...f, photo }))}
                onError={setError}
                size="h-[88px] w-[88px]"
                text="ຮູບພາບ"
                icon={<Camera size={18} />}
              />
              <p className="mt-1 text-[10px] text-slate-400">ກົດເພື່ອເລືອກ</p>
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <label className={label}>
                  ຊື່ ແລະ ນາມສະກຸນ <span className="text-accent">*</span>
                </label>
                <input className={input} value={form.name} onChange={set("name")} placeholder="ຊື່ ແລະ ນາມສະກຸນ" />
              </div>
              <div>
                <label className={label}>ເບີໂທ</label>
                <input className={input} type="tel" value={form.phone} onChange={set("phone")} placeholder="020 XXXX XXXX" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>ປະເພດ</label>
              <select className={input} value={form.type} onChange={set("type")}>
                <option value="person">ບຸກຄົນ</option>
                <option value="company">ນິຕິບຸກຄົນ</option>
              </select>
            </div>
            {form.type === "company" ? (
              <div>
                <label className={label}>ບໍລິສັດ</label>
                <input className={input} value={form.company} onChange={set("company")} placeholder="ຊື່ບໍລິສັດ" />
              </div>
            ) : (
              <div>
                <label className={label}>ເພດ</label>
                <select className={input} value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as Gender }))}>
                  {Object.entries(genderLabels).map(([value, text]) => (
                    <option key={value} value={value}>
                      {text}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className={label}>ອີເມວ</label>
              <input className={input} type="email" value={form.email} onChange={set("email")} placeholder="name@email.com" />
            </div>
            <div>
              <label className={label}>ແຂວງ</label>
              <select className={input} value={form.province} onChange={set("province")}>
                <option value="">-- ເລືອກແຂວງ --</option>
                {provinces.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>ເມືອງ</label>
              <input className={input} value={form.district} onChange={set("district")} placeholder="ໄຊເສດຖາ..." />
            </div>
            <div>
              <label className={label}>ບ້ານ</label>
              <input className={input} value={form.village} onChange={set("village")} placeholder="ບ້ານ..." />
            </div>
            <div>
              <label className={label}>ລະດັບລາຄາ</label>
              <select
                className={input}
                value={form.priceLevel}
                onChange={(e) => setForm((f) => ({ ...f, priceLevel: e.target.value as PriceLevel }))}
              >
                {priceLevels.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[10px] text-slate-400">
                {markupOf(form) > 0
                  ? `ໜ້າຂາຍຈະບວກ ${markupOf(form)}% ເຂົ້າລາຄາສິນຄ້າທຸກລາຍການ`
                  : "ໜ້າຂາຍຈະໃຊ້ລາຄານີ້ອັດຕະໂນມັດເມື່ອເລືອກລູກຄ້ານີ້"}
              </p>
            </div>
          </div>

          <div>
            <label className={label}>ໝາຍເຫດ</label>
            <textarea rows={3} className={input} value={form.note} onChange={set("note")} />
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Car size={14} /> ລົດ
              </span>
              <button
                type="button"
                onClick={addVehicle}
                className="flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
              >
                <Plus size={12} /> ເພີ່ມລົດ
              </button>
            </div>

            {!form.vehicles.length && (
              <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                ຍັງບໍ່ມີລົດ — ກົດ "ເພີ່ມລົດ" ເພື່ອເພີ່ມ
              </p>
            )}

            {form.vehicles.map((v) =>
              openVehicle === v.id ? (
                <VehicleEditor
                  key={v.id}
                  vehicle={v}
                  onChange={updateVehicle}
                  onRemove={() => setForm((f) => ({ ...f, vehicles: f.vehicles.filter((x) => x.id !== v.id) }))}
                  onDone={() => setOpenVehicle(null)}
                  onError={setError}
                />
              ) : (
                <div key={v.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5">
                  {v.photo ? (
                    <img src={v.photo} alt="" className="h-10 w-10 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-300">
                      <Car size={18} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="font-semibold text-slate-800">
                      {[v.brand, v.model, v.year].filter(Boolean).join(" ") || "ລົດ"}
                    </p>
                    <p className="text-slate-400">
                      {[v.plateProvince, v.plate].filter(Boolean).join(" ") || "ບໍ່ມີທະບຽນ"}
                      {v.documents.length > 0 && ` · ເອກະສານ ${v.documents.length}`}
                    </p>
                  </div>
                  <button type="button" aria-label="Edit vehicle" onClick={() => setOpenVehicle(v.id)} className="p-1 text-slate-400 hover:text-accent">
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove vehicle"
                    onClick={() => setForm((f) => ({ ...f, vehicles: f.vehicles.filter((x) => x.id !== v.id) }))}
                    className="p-1 text-slate-400 hover:text-accent"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )
            )}
            <datalist id="vehicle-brands">
              {carBrands.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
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
    </div>,
    document.body
  );
}
