import {
  MemoryRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import MainLayout from "./layouts/MainLayout";

import Dashboard from "./pages/dashboard/Dashboard";
import POS from "./pages/pos/POS";
import SettingsProvider from "./context/SettingsContext";
import InventoryProvider from "./context/InventoryContext";
import CustomerProvider from "./context/CustomerContext";
import SupplierProvider from "./context/SupplierContext";
import SalesProvider from "./context/SalesContext";
import SalesHistory from "./pages/sales/SalesHistory";
import SaleDetail from "./pages/sales/SaleDetail";
import SupplierDetail from "./pages/suppliers/SupplierDetail";
import Customers from "./pages/customers/Customers";
import CustomerDetail from "./pages/customers/CustomerDetail";
import Inventory from "./pages/inventory/Inventory";
import StockCount from "./pages/inventory/StockCount";
import StockIn from "./pages/inventory/StockIn";
import ProductDetail from "./pages/inventory/ProductDetail";
import Package from "./pages/package/Package";
import PackageDetail from "./pages/package/PackageDetail";
import Barcode from "./pages/barcode/Barcode";
import Purchase from "./pages/purchase/Purchase";
import Suppliers from "./pages/suppliers/Suppliers";
import Reports from "./pages/reports/Reports";
import Settings from "./pages/settings/Settings";

// After a reload started from settings (restore / delete data), reopen that page instead of home.
const startPath = (() => {
  try {
    const path = sessionStorage.getItem("flowpos-return");
    sessionStorage.removeItem("flowpos-return");
    return path?.startsWith("/") ? path : "/";
  } catch {
    return "/";
  }
})();

export default function App() {
  return (
    <SettingsProvider>
    <InventoryProvider>
    <CustomerProvider>
    <SupplierProvider>
    <SalesProvider>
    <MemoryRouter initialEntries={[startPath]}>
      <Routes>
        <Route path="/" element={<MainLayout />}>

          <Route index element={<Dashboard />} />

          <Route path="pos" element={<POS />} />
          <Route path="sales" element={<SalesHistory />} />
          <Route path="sales/:id" element={<SaleDetail />} />

          <Route path="inventory" element={<Inventory />} />
          <Route path="inventory/count" element={<StockCount />} />
          <Route path="inventory/stock-in" element={<StockIn />} />
          <Route path="inventory/:id" element={<ProductDetail />} />

          <Route path="package" element={<Package />} />
          <Route path="package/:id" element={<PackageDetail />} />
          <Route path="barcode" element={<Barcode />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />

          <Route path="purchase" element={<Purchase />} />

          <Route path="suppliers" element={<Suppliers />} />
          <Route path="suppliers/:id" element={<SupplierDetail />} />

          <Route path="reports" element={<Reports />} />

          <Route path="settings" element={<Settings />} />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Route>
      </Routes>
    </MemoryRouter>
    </SalesProvider>
    </SupplierProvider>
    </CustomerProvider>
    </InventoryProvider>
    </SettingsProvider>
  );
}