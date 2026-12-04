import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import useSettings from "../pages/settings/useSettings";

const COLLAPSED_KEY = "flowpos-ui-sidebar-collapsed";

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, c ? "0" : "1");
      } catch {
        // storage blocked: the choice just won't be remembered
      }
      return !c;
    });

  const { pathname } = useLocation();
  const { isPageEnabled } = useSettings();

  // A page switched off in settings (and its sub-pages) sends you back home.
  const section = `/${pathname.split("/")[1] ?? ""}`;
  const blocked = !isPageEnabled(section);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
      />

      <div className={`min-h-screen min-w-0 transition-[margin] duration-300 ${collapsed ? "lg:ml-[76px]" : "lg:ml-[260px]"}`}>
        <Topbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="p-4 md:p-6">{blocked ? <Navigate to="/" replace /> : <Outlet />}</main>
      </div>
    </div>
  );
}
