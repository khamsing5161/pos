import { Link, useLocation } from "react-router-dom";
import { CalendarDays, Menu } from "lucide-react";

import { navigation } from "../config/navigation";
import useSettings from "../pages/settings/useSettings";
import GlobalSearch from "./GlobalSearch";
import Notifications from "./Notifications";

interface TopbarProps {
  onMenuClick: () => void;
}

const laoMonths = ["ມັງກອນ", "ກຸມພາ", "ມີນາ", "ເມສາ", "ພຶດສະພາ", "ມິຖຸນາ", "ກໍລະກົດ", "ສິງຫາ", "ກັນຍາ", "ຕຸລາ", "ພະຈິກ", "ທັນວາ"];
const laoDays = ["ອາທິດ", "ຈັນ", "ອັງຄານ", "ພຸດ", "ພະຫັດ", "ສຸກ", "ເສົາ"];

export default function Topbar({ onMenuClick }: TopbarProps) {
  const { pathname } = useLocation();
  const { settings } = useSettings();

  const currentPage = navigation
    .flatMap((group) => group.items)
    .find((item) => item.path === pathname || (item.path !== "/" && pathname.startsWith(`${item.path}/`)));

  const now = new Date();
  const today = `${laoDays[now.getDay()]}, ${now.getDate()} ${laoMonths[now.getMonth()]} ${now.getFullYear()}`;
  const cashier = settings.cashier || "—";

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-4 border-b border-slate-200 bg-white px-4 md:px-6">
      {/* Left */}
      <div className="flex min-w-0 items-center gap-3">
        <button onClick={onMenuClick} className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" aria-label="Open sidebar">
          <Menu size={24} />
        </button>

        <div className="min-w-0">
          <h2 className="truncate text-base font-bold md:text-lg">{currentPage?.label || settings.shop.name}</h2>
          <p className="hidden truncate text-xs text-slate-400 sm:block">{settings.shop.name}</p>
        </div>
      </div>

      {/* Search */}
      <div className="hidden flex-1 justify-center md:flex">
        <GlobalSearch />
      </div>

      {/* Right */}
      <div className="ml-auto flex items-center gap-3 md:ml-0">
        <div className="hidden items-center gap-2 whitespace-nowrap text-sm text-slate-500 xl:flex">
          <CalendarDays size={17} />
          {today}
        </div>

        <Notifications />

        <div className="h-8 w-px bg-slate-200" />

        <Link to="/settings" title="ຕັ້ງຄ່າພະນັກງານຂາຍ" className="flex items-center gap-3 rounded-xl p-1 pr-2 hover:bg-slate-50">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
            {[...cashier][0]?.toUpperCase()}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-slate-900">{cashier}</p>
            <p className="text-xs text-slate-400">ພະນັກງານຂາຍ</p>
          </div>
        </Link>
      </div>
    </header>
  );
}
