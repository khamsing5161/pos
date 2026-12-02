import {
  LayoutDashboard,
  ShoppingCart,
  Warehouse,
  Package,
  ShoppingBag,
  Truck,
  ChartNoAxesColumn,
  Settings,
} from "lucide-react";

export const navigation = [
  {
    title: "OVERVIEW",
    items: [
      {
        label: "ໜ້າຫຼັກ",
        path: "/",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      {
        label: "ຂາຍອາໄຫຼ່",
        path: "/pos",
        icon: ShoppingCart,
      },
      {
        label: "ສາງສິນຄ້າ",
        path: "/inventory",
        icon: Warehouse,
      },
      {
        label: "Package",
        path: "/package",
        icon: Package,
      },
      {
        label: "ຈັດຊື້ສິນຄ້າ",
        path: "/purchase",
        icon: ShoppingBag,
      },
      {
        label: "ຜູ້ສະໜອງ",
        path: "/suppliers",
        icon: Truck,
      },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      {
        label: "ລາຍງານ",
        path: "/reports",
        icon: ChartNoAxesColumn,
      },
      {
        label: "ຕັ້ງຄ່າ",
        path: "/settings",
        icon: Settings,
      },
    ],
  },
];