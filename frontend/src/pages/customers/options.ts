import type { Gender, PriceLevel } from "./types";

export const provinces = [
  "ນະຄອນຫຼວງວຽງຈັນ",
  "ຜົ້ງສາລີ",
  "ຫຼວງນ້ຳທາ",
  "ອຸດົມໄຊ",
  "ບໍ່ແກ້ວ",
  "ຫຼວງພະບາງ",
  "ຫົວພັນ",
  "ໄຊຍະບູລີ",
  "ຊຽງຂວາງ",
  "ວຽງຈັນ",
  "ບໍລິຄຳໄຊ",
  "ຄຳມ່ວນ",
  "ສະຫວັນນະເຂດ",
  "ສາລະວັນ",
  "ເຊກອງ",
  "ຈຳປາສັກ",
  "ອັດຕະປື",
  "ໄຊສົມບູນ",
];

export const genderLabels: Record<Exclude<Gender, "">, string> = {
  male: "ຊາຍ",
  female: "ຍິງ",
  other: "ອື່ນໆ",
};

/** Percent added to the cart total (before VAT) for each customer level. */
export const levelMarkup: Record<PriceLevel, number> = {
  retail: 0,
  wholesale: 0,
  level1: 10,
  level2: 15,
  level3: 20,
  level4: 25,
};

export const markupOf = (customer?: { priceLevel?: PriceLevel }) =>
  levelMarkup[customer?.priceLevel ?? "retail"] ?? 0;

export const priceLevels: { value: PriceLevel; label: string }[] = [
  { value: "retail", label: "ລາຄາປົກກະຕິ (ບໍ່ກຳນົດ)" },
  { value: "wholesale", label: "ລາຄາຂາຍສົ່ງ" },
  { value: "level1", label: "ລາຄາລະດັບ 1 (+10%)" },
  { value: "level2", label: "ລາຄາລະດັບ 2 (+15%)" },
  { value: "level3", label: "ລາຄາລະດັບ 3 (+20%)" },
  { value: "level4", label: "ລາຄາລະດັບ 4 (+25%)" },
];

export const carBrands = [
  "Toyota",
  "Honda",
  "Isuzu",
  "Mitsubishi",
  "Nissan",
  "Ford",
  "Mazda",
  "Hyundai",
  "Kia",
  "Suzuki",
  "Chevrolet",
  "Yamaha",
  "Mercedes-Benz",
  "BMW",
  "Lexus",
];

export const carColors = ["ຂາວ", "ດຳ", "ເງິນ", "ເທົາ", "ແດງ", "ຟ້າ", "ນ້ຳເງິນ", "ຂຽວ", "ເຫຼືອງ", "ສົ້ມ", "ນ້ຳຕານ", "ອື່ນໆ"];

export const gearTypes = ["ອໍໂຕ້", "ທຳມະດາ", "CVT", "DCT"];

export const years = Array.from({ length: new Date().getFullYear() - 1979 }, (_, i) => String(new Date().getFullYear() + 1 - i));

export const initials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  const letters = parts.length > 1 ? [...parts[0]!][0]! + [...parts[1]!][0]! : [...name.trim()].slice(0, 2).join("");
  return letters.toUpperCase();
};
