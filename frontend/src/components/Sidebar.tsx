import { NavLink } from "react-router-dom";
import { ChevronsLeft, ChevronsRight, X } from "lucide-react";

import { navigation } from "../config/navigation";
import useSettings from "../pages/settings/useSettings";
import useAlerts from "./useAlerts";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export default function Sidebar({ isOpen, onClose, collapsed, onToggleCollapsed }: SidebarProps) {
  const { settings, isPageEnabled } = useSettings();
  const alerts = useAlerts();
  const { shop, cashier } = settings;

  // Counts shown next to menu items; red when something is overdue or negative.
  const badges: Record<string, { count: number; urgent: boolean }> = {
    "/inventory": { count: alerts.lowStock.length, urgent: alerts.negativeStock.length > 0 },
    "/purchase": { count: alerts.pendingOrders.length, urgent: false },
    "/sales": { count: alerts.unpaid.length, urgent: alerts.overdue.length > 0 },
  };

  // Collapsing only applies on large screens; the mobile drawer is always full width.
  const slim = collapsed;

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-primary text-white transition-all duration-300 lg:translate-x-0 ${
          slim ? "lg:w-[76px]" : ""
        } ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Shop */}
        <div className={`flex h-20 items-center gap-3 border-b border-white/10 px-5 ${slim ? "lg:justify-center lg:px-0" : ""}`}>
          {shop.logo ? (
            <img src={shop.logo} alt="" className="h-11 w-11 shrink-0 rounded-xl bg-white object-contain p-0.5" />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-lg font-bold">
              {[...shop.name.trim()][0]?.toUpperCase()}
            </div>
          )}

          <div className={`min-w-0 flex-1 ${slim ? "lg:hidden" : ""}`}>
            <h1 className="truncate text-base font-bold tracking-wide">{shop.name}</h1>
            <p className="text-[10px] tracking-widest text-slate-400">AUTO PARTS POS</p>
          </div>

          <button onClick={onClose} className="lg:hidden" aria-label="Close sidebar">
            <X size={22} />
          </button>
        </div>

        {/* Navigation */}
        <nav className={`flex-1 overflow-y-auto py-4 ${slim ? "px-4 lg:px-3" : "px-4"}`}>
          {navigation
            .map((group) => ({ ...group, items: group.items.filter((item) => isPageEnabled(item.path)) }))
            .filter((group) => group.items.length > 0)
            .map((group) => (
              <div key={group.title} className="mb-4">
                <p className={`mb-2 px-3 text-[10px] font-semibold tracking-widest text-slate-400 ${slim ? "lg:hidden" : ""}`}>{group.title}</p>
                {slim && <div className="mx-auto mb-2 hidden h-px w-8 bg-white/10 lg:block" />}

                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const badge = badges[item.path];

                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/"}
                        onClick={onClose}
                        title={slim ? item.label : undefined}
                        className={({ isActive }) =>
                          `relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                            slim ? "lg:justify-center lg:px-0" : ""
                          } ${isActive ? "bg-accent text-white shadow-lg shadow-orange-500/10" : "text-slate-300 hover:bg-white/10 hover:text-white"}`
                        }
                      >
                        <Icon size={20} strokeWidth={1.8} className="shrink-0" />

                        <span className={`flex-1 truncate ${slim ? "lg:hidden" : ""}`}>{item.label}</span>

                        {badge && badge.count > 0 && (
                          <span
                            className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                              badge.urgent ? "bg-red-500 text-white" : "bg-white/15 text-white"
                            } ${slim ? "lg:absolute lg:right-1 lg:top-1 lg:h-4 lg:min-w-4 lg:px-1 lg:text-[9px]" : ""}`}
                          >
                            {badge.count > 99 ? "99+" : badge.count}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
        </nav>

        {/* Cashier + collapse */}
        <div className="border-t border-white/10 p-3">
          <div className={`flex items-center gap-3 rounded-xl bg-white/5 p-2.5 ${slim ? "lg:justify-center lg:bg-transparent lg:p-0" : ""}`}>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold" title={cashier}>
              {[...(cashier || "?")][0]?.toUpperCase()}
            </div>
            <div className={`min-w-0 ${slim ? "lg:hidden" : ""}`}>
              <p className="truncate text-sm font-semibold">{cashier || "—"}</p>
              <p className="text-xs text-slate-400">ພະນັກງານຂາຍ</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={slim ? "Expand sidebar" : "Collapse sidebar"}
            className="mt-2 hidden w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs text-slate-400 hover:bg-white/10 hover:text-white lg:flex"
          >
            {slim ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            <span className={slim ? "lg:hidden" : ""}>ຫຍໍ້ເມນູ</span>
          </button>
        </div>
      </aside>
    </>
  );
}
