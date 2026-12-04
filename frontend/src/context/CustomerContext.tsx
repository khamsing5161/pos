import { createContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { Customer, CustomerInput } from "../pages/customers/types";

const CUSTOMERS_KEY = "flowpos-customers-v1";

export const WALK_IN = "walkin";
export const WALK_IN_NAME = "ລູກຄ້າທົ່ວໄປ";

export interface CustomerStore {
  customers: Customer[];
  nameOf: (id: string) => string;
  findCustomer: (id: string) => Customer | undefined;
  /** Returns the saved customer's id, or an error message. */
  saveCustomer: (input: CustomerInput, id?: string) => { id: string } | { error: string };
  deleteCustomer: (id: string) => void;
  importCustomers: (rows: CustomerInput[]) => { added: number; updated: number };
}

export const CustomerContext = createContext<CustomerStore | null>(null);

// Keeps the ids "1"/"2" that earlier sales history already references.
const seed = (): Customer[] => [
  {
    id: "1",
    code: "CUS-00000001",
    name: "Garage A",
    type: "company",
    company: "Garage A",
    gender: "",
    phone: "",
    email: "",
    province: "",
    district: "",
    village: "",
    priceLevel: "retail",
    note: "",
    vehicles: [],
    createdAt: new Date().toISOString(),
  },
  {
    id: "2",
    code: "CUS-00000002",
    name: "Garage B",
    type: "company",
    company: "Garage B",
    gender: "",
    phone: "",
    email: "",
    province: "",
    district: "",
    village: "",
    priceLevel: "retail",
    note: "",
    vehicles: [],
    createdAt: new Date().toISOString(),
  },
];

function load<T>(key: string, fallback: () => T[]): T[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    if (Array.isArray(data)) return data as T[];
  } catch {
    // storage unavailable or corrupt
  }
  return fallback();
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota exceeded (photos) or storage blocked
  }
}

const newCode = () => `CUS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
const digits = (phone: string) => phone.replace(/\D/g, "");

export default function CustomerProvider({ children }: { children: ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>(() => load(CUSTOMERS_KEY, seed));

  useEffect(() => save(CUSTOMERS_KEY, customers), [customers]);

  const findCustomer = (id: string) => customers.find((c) => c.id === id);
  const nameOf = (id: string) => (id === WALK_IN ? WALK_IN_NAME : (findCustomer(id)?.name ?? id));

  const saveCustomer = (input: CustomerInput, id?: string) => {
    const name = input.name.trim();
    if (!name) return { error: "ກະລຸນາປ້ອນຊື່ ແລະ ນາມສະກຸນ" };
    if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return { error: "ອີເມວບໍ່ຖືກຕ້ອງ" };

    const phone = digits(input.phone);
    if (phone) {
      const duplicate = customers.find((c) => c.id !== id && digits(c.phone) === phone);
      if (duplicate) return { error: `ເບີໂທຊ້ຳກັບ ${duplicate.name} (${duplicate.code})` };
    }

    const clean: CustomerInput = {
      ...input,
      name,
      phone: input.phone.trim(),
      email: input.email.trim(),
      company: input.type === "company" ? input.company.trim() : "",
      gender: input.type === "company" ? "" : input.gender,
    };

    if (id) {
      setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...clean, updatedAt: new Date().toISOString() } : c)));
      return { id };
    }

    const code = newCode();
    setCustomers((prev) => [{ ...clean, id: code, code, createdAt: new Date().toISOString() }, ...prev]);
    return { id: code };
  };

  const deleteCustomer = (id: string) => setCustomers((prev) => prev.filter((c) => c.id !== id));

  const importCustomers = (rows: CustomerInput[]) => {
    let added = 0;
    let updated = 0;
    const next = [...customers];

    for (const row of rows) {
      if (!row.name.trim()) continue;
      const phone = digits(row.phone);
      const index = phone ? next.findIndex((c) => digits(c.phone) === phone) : -1;

      if (index >= 0) {
        next[index] = { ...next[index]!, ...row, vehicles: next[index]!.vehicles, updatedAt: new Date().toISOString() };
        updated++;
      } else {
        const code = newCode();
        next.unshift({ ...row, id: code, code, createdAt: new Date().toISOString() });
        added++;
      }
    }

    setCustomers(next);
    return { added, updated };
  };


  return (
    <CustomerContext.Provider
      value={{ customers, nameOf, findCustomer, saveCustomer, deleteCustomer, importCustomers }}
    >
      {children}
    </CustomerContext.Provider>
  );
}
