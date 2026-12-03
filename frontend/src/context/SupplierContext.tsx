import { createContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { Supplier, SupplierInput } from "../pages/suppliers/types";

const SUPPLIERS_KEY = "flowpos-suppliers-v1";

export interface SupplierStore {
  suppliers: Supplier[];
  findSupplier: (id: string) => Supplier | undefined;
  saveSupplier: (input: SupplierInput, id?: string) => string | null;
  deleteSupplier: (id: string) => void;
}

export const SupplierContext = createContext<SupplierStore | null>(null);

function load(): Supplier[] {
  try {
    const data = JSON.parse(localStorage.getItem(SUPPLIERS_KEY) ?? "null");
    if (Array.isArray(data)) return data as Supplier[];
  } catch {
    // storage unavailable or corrupt
  }
  return [];
}

const digits = (phone: string) => phone.replace(/\D/g, "");

export default function SupplierProvider({ children }: { children: ReactNode }) {
  const [suppliers, setSuppliers] = useState<Supplier[]>(load);

  useEffect(() => {
    try {
      localStorage.setItem(SUPPLIERS_KEY, JSON.stringify(suppliers));
    } catch {
      // quota exceeded (photos) or storage blocked
    }
  }, [suppliers]);

  const findSupplier = (id: string) => suppliers.find((s) => s.id === id);

  const saveSupplier = (input: SupplierInput, id?: string) => {
    const name = input.name.trim();
    const phone = input.phone.trim();
    if (!name) return "ກະລຸນາປ້ອນຊື່ຜູ້ສະໜອງ";
    if (!digits(phone)) return "ກະລຸນາປ້ອນເບີໂທ";
    if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return "ອີເມວບໍ່ຖືກຕ້ອງ";

    const duplicate = suppliers.find(
      (s) => s.id !== id && (s.name.trim().toLowerCase() === name.toLowerCase() || digits(s.phone) === digits(phone))
    );
    if (duplicate) return `ຊື່ ຫຼື ເບີໂທຊ້ຳກັບ ${duplicate.name} (${duplicate.id})`;

    const clean = { ...input, name, phone, email: input.email.trim(), address: input.address.trim() };

    if (id) {
      setSuppliers((prev) => prev.map((s) => (s.id === id ? { ...s, ...clean, updatedAt: new Date().toISOString() } : s)));
    } else {
      setSuppliers((prev) => {
        const max = prev.reduce((n, s) => Math.max(n, Number(/^SP-(\d+)$/.exec(s.id)?.[1] ?? 0)), 0);
        return [{ ...clean, id: `SP-${String(max + 1).padStart(5, "0")}`, createdAt: new Date().toISOString() }, ...prev];
      });
    }
    return null;
  };

  const deleteSupplier = (id: string) => setSuppliers((prev) => prev.filter((s) => s.id !== id));

  return (
    <SupplierContext.Provider value={{ suppliers, findSupplier, saveSupplier, deleteSupplier }}>
      {children}
    </SupplierContext.Provider>
  );
}
