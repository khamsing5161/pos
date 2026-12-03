import { useLocation } from "react-router-dom";

import {
  Menu,
  Bell,
  CalendarDays,
  CircleUserRound,
} from "lucide-react";

import { navigation } from "../config/navigation";

interface TopbarProps {
  onMenuClick: () => void;
}

export default function Topbar({
  onMenuClick,
}: TopbarProps) {
  const location = useLocation();

  const currentPage = navigation
    .flatMap((group) => group.items)
    .find(
      (item) =>
        item.path === location.pathname ||
        (item.path !== "/" &&
          location.pathname.startsWith(`${item.path}/`))
    );

  const today = new Intl.DateTimeFormat("lo-LA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6">

      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu size={24} />
        </button>

        <div>
          <h2 className="text-base font-bold md:text-lg">
            {currentPage?.label || "Auto Parts POS"}
          </h2>

          <p className="hidden text-xs text-slate-400 sm:block">
            Auto Parts Management System
          </p>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 text-sm text-slate-500 xl:flex">
          <CalendarDays size={17} />
          {today}
        </div>

        {/* Notification UI */}
        <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
          <Bell size={21} />
        </div>

        <div className="h-8 w-px bg-slate-200" />

        {/* Profile */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white">
            <CircleUserRound size={23} />
          </div>

          <div className="hidden md:block">
            <p className="text-sm font-semibold">
              Admin
            </p>

            <p className="text-xs text-slate-400">
              Administrator
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}