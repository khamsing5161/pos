import { useContext } from "react";

import { InventoryContext } from "../../../context/InventoryContext";

export default function useInventory() {
  const store = useContext(InventoryContext);
  if (!store) throw new Error("useInventory must be used inside <InventoryProvider>");
  return store;
}
