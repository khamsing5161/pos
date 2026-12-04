import { Link } from "react-router-dom";
import { ArrowUpRight, Package, ShoppingBag, ShoppingCart, Users, Warehouse } from "lucide-react";

import useSettings from "../../settings/useSettings";

const actions = [
  { title: "ຂາຍອາໄຫຼ່", sub: "ເປີດບິນໃໝ່", path: "/pos", icon: ShoppingCart, style: "bg-orange-50 text-orange-600 group-hover:bg-orange-500" },
  { title: "ສາງສິນຄ້າ", sub: "ເບິ່ງສະຕ໊ອກ", path: "/inventory", icon: Warehouse, style: "bg-blue-50 text-blue-600 group-hover:bg-blue-600" },
  { title: "ເພີ່ມສະຕ໊ອກສິນຄ້າ", sub: "ຮັບເຄື່ອງເຂົ້າ", path: "/purchase", icon: ShoppingBag, style: "bg-green-50 text-green-600 group-hover:bg-green-600" },
  { title: "ລູກຄ້າ", sub: "ຂໍ້ມູນ & ໜີ້", path: "/customers", icon: Users, style: "bg-sky-50 text-sky-600 group-hover:bg-sky-600" },
  { title: "Package", sub: "ຊຸດສິນຄ້າ", path: "/package", icon: Package, style: "bg-purple-50 text-purple-600 group-hover:bg-purple-600" },
];

export default function QuickActions({ delay = 0 }: { delay?: number }) {
  const { isPageEnabled } = useSettings();
  const visible = actions.filter((action) => isPageEnabled(action.path)).slice(0, 4);

  if (!visible.length) return null;

  return (
    <section>
      <h2 className="reveal mb-4 text-base font-bold" style={{ ["--d" as string]: `${delay}ms` }}>
        ເມນູດ່ວນ
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {visible.map((action, i) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.path}
              to={action.path}
              className="lift reveal group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-300"
              style={{ ["--d" as string]: `${delay + 60 + i * 70}ms` }}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:rotate-[-8deg] group-hover:scale-110 group-hover:text-white ${action.style}`}
              >
                <Icon size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{action.title}</p>
                <p className="truncate text-xs text-slate-400">{action.sub}</p>
              </div>

              <ArrowUpRight
                size={17}
                className="text-slate-400 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange-600"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
