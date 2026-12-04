import { createContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

const SETTINGS_KEY = "flowpos-settings-v1";

/** Pages that can never be switched off, so the shop can't lock itself out. */
export const ALWAYS_ON = ["/", "/settings"];

export interface ShopInfo {
  name: string;
  phone: string;
  taxId: string;
  hours: string;
  address: string;
  /** Resized logo image (data URL); empty shows the first letter of the name. */
  logo: string;
  receiptFooter: string;
}

export interface Settings {
  /** Page path → enabled. Missing paths are enabled. */
  pages: Record<string, boolean>;
  shop: ShopInfo;
  /** VAT percent added to sales. */
  vatRate: number;
  cashier: string;
}

export const defaultSettings: Settings = {
  pages: {},
  shop: {
    name: "phonthun",
    phone: "96225558",
    taxId: "5468541651",
    hours: "ຈັນ - ສຸກ: 08:00 - 20:00",
    address: "",
    logo: "",
    receiptFooter: "ຂອບໃຈທີ່ໃຊ້ບໍລິການ",
  },
  vatRate: 10,
  cashier: "Sing",
};

export interface SettingsStore {
  settings: Settings;
  isPageEnabled: (path: string) => boolean;
  setPageEnabled: (path: string, enabled: boolean) => void;
  updateShop: (shop: Partial<ShopInfo>) => void;
  updateSettings: (patch: Partial<Omit<Settings, "pages" | "shop">>) => void;
}

export const SettingsContext = createContext<SettingsStore | null>(null);

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null");
    if (saved && typeof saved === "object") {
      return { ...defaultSettings, ...saved, shop: { ...defaultSettings.shop, ...saved.shop }, pages: { ...saved.pages } };
    }
  } catch {
    // storage unavailable or corrupt: use defaults
  }
  return defaultSettings;
}

export default function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // quota exceeded (logo) or storage blocked
    }
  }, [settings]);

  const isPageEnabled = (path: string) => ALWAYS_ON.includes(path) || settings.pages[path] !== false;

  const setPageEnabled = (path: string, enabled: boolean) => {
    if (ALWAYS_ON.includes(path)) return;
    setSettings((s) => ({ ...s, pages: { ...s.pages, [path]: enabled } }));
  };

  const updateShop = (shop: Partial<ShopInfo>) => setSettings((s) => ({ ...s, shop: { ...s.shop, ...shop } }));

  const updateSettings = (patch: Partial<Omit<Settings, "pages" | "shop">>) => setSettings((s) => ({ ...s, ...patch }));

  return (
    <SettingsContext.Provider value={{ settings, isPageEnabled, setPageEnabled, updateShop, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}
