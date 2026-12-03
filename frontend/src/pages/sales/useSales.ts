import { useContext } from "react";

import { SalesContext } from "../../context/SalesContext";

export default function useSales() {
  const store = useContext(SalesContext);
  if (!store) throw new Error("useSales must be used inside <SalesProvider>");
  return store;
}
