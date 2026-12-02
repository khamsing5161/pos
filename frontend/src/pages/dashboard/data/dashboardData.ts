export const salesData = [
  { day: "ຈັນ", sales: 6500000, profit: 1800000 },
  { day: "ອັງຄານ", sales: 8800000, profit: 2400000 },
  { day: "ພຸດ", sales: 7300000, profit: 2100000 },
  { day: "ພະຫັດ", sales: 11000000, profit: 3200000 },
  { day: "ສຸກ", sales: 9500000, profit: 2800000 },
  { day: "ເສົາ", sales: 12000000, profit: 3500000 },
  { day: "ອາທິດ", sales: 8500000, profit: 2450000 },
];

export const bestSellingProducts = [
  { id: 1, name: "Oil Filter", sold: 85 },
  { id: 2, name: "Brake Pads", sold: 70 },
  { id: 3, name: "Spark Plug", sold: 55 },
  { id: 4, name: "Air Filter", sold: 40 },
  { id: 5, name: "Engine Oil", sold: 35 },
];

export const lowStockProducts = [
  {
    id: 1,
    sku: "BP-001",
    name: "Brake Pads",
    stock: 2,
    minStock: 10,
  },
  {
    id: 2,
    sku: "OF-002",
    name: "Oil Filter",
    stock: 5,
    minStock: 15,
  },
  {
    id: 3,
    sku: "CB-003",
    name: "Car Battery",
    stock: 3,
    minStock: 10,
  },
  {
    id: 4,
    sku: "FF-004",
    name: "Fuel Filter",
    stock: 4,
    minStock: 10,
  },
];

export const recentSales = [
  {
    id: "INV-001",
    customer: "Walk-in",
    total: 850000,
    payment: "Cash",
    status: "completed",
    time: "09:30",
  },
  {
    id: "INV-002",
    customer: "Garage A",
    total: 1250000,
    payment: "Transfer",
    status: "completed",
    time: "10:15",
  },
  {
    id: "INV-003",
    customer: "Walk-in",
    total: 350000,
    payment: "Cash",
    status: "completed",
    time: "11:20",
  },
  {
    id: "INV-004",
    customer: "Garage B",
    total: 2450000,
    payment: "Transfer",
    status: "pending",
    time: "13:45",
  },
];

export const formatCurrency = (value: number) =>
  `${value.toLocaleString("en-US")} ₭`;