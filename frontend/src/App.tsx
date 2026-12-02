import {
  MemoryRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import MainLayout from "./layouts/MainLayout";

import Dashboard from "./pages/dashboard/Dashboard";
import POS from "./pages/pos/POS";
import Inventory from "./pages/inventory/Inventory";
import Package from "./pages/package/Package";
import Purchase from "./pages/purchase/Purchase";
import Suppliers from "./pages/suppliers/Suppliers";
import Reports from "./pages/reports/Reports";
import Settings from "./pages/settings/Settings";

export default function App() {
  return (
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<MainLayout />}>

          <Route index element={<Dashboard />} />

          <Route path="pos" element={<POS />} />

          <Route path="inventory" element={<Inventory />} />

          <Route path="package" element={<Package />} />

          <Route path="purchase" element={<Purchase />} />

          <Route path="suppliers" element={<Suppliers />} />

          <Route path="reports" element={<Reports />} />

          <Route path="settings" element={<Settings />} />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Route>
      </Routes>
    </MemoryRouter>
  );
}