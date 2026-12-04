import {
  LayoutDashboard,
  ShoppingCart,
  History,
  Warehouse,
  Package,
  Barcode,
  ShoppingBag,
  Users,
  Truck,
  ChartNoAxesColumn,
  Settings,
} from "lucide-react";

export const navigation = [
  {
    title: "ພາບລວມ",
    items: [
      {
        label: "ໜ້າຫຼັກ",
        path: "/",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "ການຈັດການ",
    items: [
      {
        label: "ຂາຍອາໄຫຼ່",
        path: "/pos",
        icon: ShoppingCart,
      },
      {
        label: "ປະຫວັດຂາຍອາໄຫຼ່",
        path: "/sales",
        icon: History,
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
        label: "ຈັດການບາໂຄ້ດ",
        path: "/barcode",
        icon: Barcode,
      },
      {
        label: "ເພີ່ມສະຕ໊ອກສິນຄ້າ",
        path: "/purchase",
        icon: ShoppingBag,
      },
      {
        label: "ລູກຄ້າ",
        path: "/customers",
        icon: Users,
      },
      {
        label: "ຜູ້ສະໜອງ",
        path: "/suppliers",
        icon: Truck,
      },
    ],
  },
  {
    title: "ລະບົບ",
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