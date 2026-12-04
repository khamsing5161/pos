import { useContext } from "react";

import { CustomerContext } from "../../context/CustomerContext";

export default function useCustomers() {
  const store = useContext(CustomerContext);
  if (!store) throw new Error("useCustomers must be used inside <CustomerProvider>");
  return store;
}
