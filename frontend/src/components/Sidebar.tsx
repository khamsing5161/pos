import { NavLink } from "react-router-dom";
import {
  Wrench,
  X,
  ChevronRight,
  CircleUserRound,
} from "lucide-react";

import { navigation } from "../config/navigation";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({
  isOpen,
  onClose,
}: SidebarProps) {
  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-[260px] flex-col
          bg-primary text-white
          transition-transform duration-300
          lg:translate-x-0
          ${
            isOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >
        {/* Logo */}
        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent">
            <Wrench size={23} />
          </div>

          <div className="flex-1">
            <h1 className="text-lg font-bold tracking-wide">
              AUTO PARTS
            </h1>

            <p className="text-[10px] tracking-widest text-slate-400">
              POS MANAGEMENT
            </p>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={22} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-4 py-4">
          {navigation.map((group) => (
            <div
              key={group.title}
              className="mb-4"
            >
              <p className="mb-2 px-3 text-[10px] font-semibold tracking-widest text-slate-400">
                {group.title}
              </p>

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/"}
                      onClick={onClose}
                      className={({ isActive }) => `
                        flex items-center gap-3
                        rounded-lg px-3 py-2.5
                        text-sm font-medium
                        transition-all duration-200
                        ${
                          isActive
                            ? "bg-accent text-white shadow-lg shadow-orange-500/10"
                            : "text-slate-300 hover:bg-white/10 hover:text-white"
                        }
                      `}
                    >
                      <Icon
                        size={20}
                        strokeWidth={1.8}
                      />

                      <span className="flex-1">
                        {item.label}
                      </span>

                      <ChevronRight
                        size={14}
                        className="opacity-50"
                      />
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User Profile */}
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
              <CircleUserRound size={23} />
            </div>

            <div>
              <p className="text-sm font-semibold">
                Administrator
              </p>

              <p className="text-xs text-slate-400">
                Store Manager
              </p>
            </div>
          </div>

          <p className="mt-2 text-center text-[10px] text-slate-500">
            Auto Parts POS © 2026
          </p>
        </div>
      </aside>
    </>
  );
}