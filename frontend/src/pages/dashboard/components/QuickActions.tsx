import { Link } from "react-router-dom";
import {
  ShoppingCart,
  Warehouse,
  Package,
  ShoppingBag,
  ArrowUpRight,
} from "lucide-react";

const actions = [
  {
    title: "ຂາຍອາໄຫຼ່",
    path: "/pos",
    icon: ShoppingCart,
    style: "bg-orange-50 text-orange-600",
  },
  {
    title: "ສາງສິນຄ້າ",
    path: "/inventory",
    icon: Warehouse,
    style: "bg-blue-50 text-blue-600",
  },
  {
    title: "Package",
    path: "/package",
    icon: Package,
    style: "bg-purple-50 text-purple-600",
  },
  {
    title: "ເພີ່ມສະຕ໊ອກສິນຄ້າ",
    path: "/purchase",
    icon: ShoppingBag,
    style: "bg-green-50 text-green-600",
  },
];

export default function QuickActions() {
  return (
    <section>
      <h2 className="mb-4 text-base font-bold">
        ເມນູດ່ວນ
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.path}
              to={action.path}
              className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-orange-400 hover:shadow-sm"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${action.style}`}
              >
                <Icon size={22} />
              </div>

              <span className="flex-1 text-sm font-semibold">
                {action.title}
              </span>

              <ArrowUpRight
                size={17}
                className="text-slate-400 transition-colors group-hover:text-orange-600"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}