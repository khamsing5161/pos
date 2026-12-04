import { useContext } from "react";

import { SupplierContext } from "../../context/SupplierContext";

export default function useSuppliers() {
  const store = useContext(SupplierContext);
  if (!store) throw new Error("useSuppliers must be used inside <SupplierProvider>");
  return store;
}
