import { useContext } from "react";

import { SettingsContext } from "../../context/SettingsContext";

export default function useSettings() {
  const store = useContext(SettingsContext);
  if (!store) throw new Error("useSettings must be used inside <SettingsProvider>");
  return store;
}
