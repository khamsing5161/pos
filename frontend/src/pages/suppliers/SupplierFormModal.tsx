import { useState } from "react";
import { Camera, X } from "lucide-react";

import { readImage } from "../../utils/image";
import { Toggle } from "../package/components";
import useSuppliers from "./useSuppliers";
import type { Supplier, SupplierInput } from "./types";

const input =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-accent focus:ring-2 focus:ring-orange-100";
const label = "mb-1.5 block text-sm font-medium text-slate-700";

export default function SupplierFormModal({ supplier, onClose }: { supplier?: Supplier; onClose: () => void }) {
  const { saveSupplier } = useSuppliers();
  const [form, setForm] = useState<SupplierInput>(() => ({
    name: supplier?.name ?? "",
    phone: supplier?.phone ?? "",
    email: supplier?.email ?? "",
    address: supplier?.address ?? "",
    note: supplier?.note ?? "",
    photo: supplier?.photo ?? "",
    active: supplier?.active ?? true,
  }));
  const [error, setError] = useState("");

  const set = (key: keyof SupplierInput) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = () => {
    const result = saveSupplier({ ...form, photo: form.photo || undefined }, supplier?.id);
    if (result) return setError(result);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <header className="flex items-center justify-between bg-gradient-to-r from-primary to-slate-600 px-6 py-5 text-white">
          <h2 className="text-base font-bold">{supplier ? "ແກ້ໄຂຜູ້ສະໜອງ" : "ເພີ່ມຜູ້ສະໜອງ"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 hover:bg-white/20">
            <X size={20} />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="text-center">
              <label className="relative flex h-[120px] w-[120px] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400 hover:border-orange-300">
                {form.photo ? (
                  <>
                    <img src={form.photo} alt="" className="h-full w-full object-contain" />
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={(e) => {
                        e.preventDefault();
                        setForm((f) => ({ ...f, photo: "" }));
                      }}
                      className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 text-slate-500"
                    >
                      <X size={12} />
                    </button>
                  </>
                ) : (
                  <>
                    <Camera size={22} />
                    ຮູບພາບ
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
                      const photo = await readImage(file);
                      setForm((f) => ({ ...f, photo }));
                    } catch {
                      setError("ອ່ານຮູບບໍ່ໄດ້");
                    }
                  }}
                />
              </label>
              <p className="mt-2 text-[11px] text-slate-400">ຄລິກເພື່ອເລືອກ</p>
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <label className={label}>
                  ຊື່ຜູ້ສະໜອງ <span className="text-accent">*</span>
                </label>
                <input className={input} value={form.name} onChange={set("name")} placeholder="ຊື່ຜູ້ສະໜອງ" />
              </div>
              <div>
                <label className={label}>
                  ເບີໂທ <span className="text-accent">*</span>
                </label>
                <input className={input} type="tel" value={form.phone} onChange={set("phone")} placeholder="020-xxxx-xxxx" />
              </div>
              <div>
                <label className={label}>ອີເມວ</label>
                <input className={input} type="email" value={form.email} onChange={set("email")} placeholder="name@example.com" />
              </div>
            </div>
          </div>

          <div>
            <label className={label}>ທີ່ຢູ່</label>
            <input className={input} value={form.address} onChange={set("address")} placeholder="ບ້ານ, ເມືອງ, ແຂວງ" />
          </div>

          <div>
            <label className={label}>ໝາຍເຫດ</label>
            <textarea rows={3} className={input} value={form.note} onChange={set("note")} />
          </div>

          <div className="flex items-center gap-3">
            <Toggle checked={form.active} onChange={(active) => setForm((f) => ({ ...f, active }))} label="ໃຊ້ງານ" />
            <span className="text-sm text-slate-600">{form.active ? "ໃຊ້ງານ" : "ປິດໃຊ້ງານ"}</span>
          </div>
        </div>

        <footer className="flex flex-col gap-2 px-6 pb-5 pt-2 sm:flex-row sm:items-center sm:justify-end">
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 sm:mr-auto">
              {error}
            </p>
          )}
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
            ຍົກເລີກ
          </button>
          <button type="button" onClick={submit} className="rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
            {supplier ? "ບັນທຶກ" : "ເພີ່ມ"}
          </button>
        </footer>
      </div>
    </div>
  );
}
