
import { useEffect, useRef, useState } from "react";

import {
  UserRound,
  RotateCcw,
  Plus,
  Minus,
  Trash2,
  ChevronDown,
  ChevronRight,
  Search,
  TriangleAlert,
  UserPlus,
} from "lucide-react";

import type { CartItem } from "../types/pos.types";
import useCustomers from "../../customers/useCustomers";
import useInventory from "../../inventory/hooks/useInventory";
import useSettings from "../../settings/useSettings";
import CustomerFormModal from "../../customers/CustomerFormModal";
import { genderLabels, initials } from "../../customers/options";
import { WALK_IN, WALK_IN_NAME } from "../../../context/CustomerContext";
import CartCar, { type CarMode } from "./CartCar";

// =====================================
// PROPS
// =====================================

interface Props {
  cart: CartItem[];
  subtotal: number;
  discount: number;
  vat: number;
  total: number;
  itemCount: number;

  customerId: string;
  onCustomerChange: (value: string) => void;

  onQuantity: (id: number, quantity: number) => void;
  onRemove: (id: number) => void;
  onClear: () => void;
  onPayment: () => void;

  getAvailableStock: (
    product: CartItem["product"]
  ) => number;

  /** While true (receipt on screen) the car waits off-screen and drives in afterwards. */
  holdCar?: boolean;
}

// =====================================
// CATEGORY
// =====================================

const categoryNames: Record<string, string> = {
  Filter: "ກອງ",
  Brake: "ລະບົບເບຣກ",
  Engine: "ເຄື່ອງຈັກ",
  Oil: "ນ້ຳມັນເຄື່ອງ",
  Electrical: "ລະບົບໄຟ",
  Package: "ຊຸດສິນຄ້າ",
};

interface CartRow {
  key: string;
  name: string;
  sub: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  free: boolean;
  cost: number;
  stockLeft: number;
}

// =====================================
// FORMAT MONEY
// =====================================

const formatNumber = (value: number) => {
  return (
    Number.isFinite(value) ? value : 0
  ).toLocaleString("en-US");
};

const formatMoney = (value: number) => {
  return `₭${formatNumber(value)}`;
};

// =====================================
// CART COMPONENT
// =====================================

export default function Cart({
  cart,
  subtotal,
  discount,
  vat,
  total,
  itemCount,

  customerId,
  onCustomerChange,

  onQuantity,
  onRemove,
  onClear,
  onPayment,
  getAvailableStock,
  holdCar = false,
}: Props) {
  const [showCustomers, setShowCustomers] =
    useState(false);

  const [customerSearch, setCustomerSearch] =
    useState("");

  const { customers: saved } = useCustomers();
  const { products } = useInventory();
  const { settings } = useSettings();

  const customers = [
    { id: WALK_IN, name: WALK_IN_NAME, phone: "" },
    ...saved,
  ];

  const selectedCustomer = customers.find(
    (customer) => customer.id === customerId
  );

  const selectedSaved = saved.find(
    (customer) => customer.id === customerId
  );

  const [addingCustomer, setAddingCustomer] =
    useState(false);

  // Empty-cart car: drives off when the first item goes in,
  // drives back in when the cart is emptied (sale paid or cleared).
  // "away" = cart emptied while the receipt is open; the car waits to drive in.
  const [carMode, setCarMode] = useState<CarMode | "away" | null>(
    cart.length ? null : "idle"
  );
  const prevCount = useRef(cart.length);

  useEffect(() => {
    const prev = prevCount.current;
    prevCount.current = cart.length;
    if (prev === 0 && cart.length > 0) setCarMode("leaving");
    else if (prev > 0 && cart.length === 0) setCarMode(holdCar ? "away" : "arriving");
  }, [cart.length, holdCar]);

  useEffect(() => {
    if (!holdCar && carMode === "away") setCarMode("arriving");
  }, [holdCar, carMode]);

  useEffect(() => {
    if (carMode !== "leaving") return;
    const timer = setTimeout(() => setCarMode(null), 450);
    return () => clearTimeout(timer);
  }, [carMode]);

  const customerQuery = customerSearch.trim().toLowerCase();
  const compact = (s: string) => s.replace(/[\s-]/g, "").toLowerCase();

  // Matches name, code, phone (ignoring spaces/dashes) or any vehicle plate.
  const customerOptions = customers.filter((c) => {
    if (!customerQuery) return true;
    const q = compact(customerQuery);
    const plates = "vehicles" in c ? c.vehicles.map((v) => v.plate) : [];
    const code = "code" in c ? c.code : "";
    return (
      c.name.toLowerCase().includes(customerQuery) ||
      compact(code).includes(q) ||
      (q !== "" && compact(c.phone).includes(q)) ||
      plates.some((p) => compact(p).includes(q))
    );
  });

  // Stock still free after everything in the cart, per stocked product.
  const required: Record<number, number> = {};
  for (const { product, quantity } of cart) {
    for (const part of product.type === "package" ? product.items ?? [] : [{ productId: product.id, quantity: 1 }]) {
      required[part.productId] = (required[part.productId] ?? 0) + part.quantity * quantity;
    }
  }
  const stockLeft = (id: number) =>
    (products.find((p) => p.id === id)?.stock ?? 0) - (required[id] ?? 0);

  // A package is shown as one row per product inside it. Paid rows split the
  // package price by their normal price; free rows cost the customer nothing.
  const rowsFor = (item: CartItem): CartRow[] => {
    const { product, quantity } = item;

    if (product.type !== "package") {
      const unit = products.find((p) => p.id === product.id)?.unit;
      return [
        {
          key: String(product.id),
          name: product.name,
          sub: [product.sku, product.brand, product.model].filter(Boolean).join(" · "),
          quantity,
          unit: unit || "ອັນ",
          unitPrice: product.price,
          free: false,
          cost: 0,
          stockLeft: stockLeft(product.id),
        },
      ];
    }

    const parts = (product.items ?? []).map((c) => ({ ...c, info: products.find((p) => p.id === c.productId) }));
    const paid = parts.filter((c) => !c.free);
    const paidNormal = paid.reduce((s, c) => s + (c.info?.price ?? 0) * c.quantity, 0);

    let allocated = 0;
    return parts.map((c, i) => {
      let share = 0;
      if (!c.free) {
        const isLast = c === paid[paid.length - 1];
        share = isLast
          ? product.price - allocated
          : Math.round(
              paidNormal > 0
                ? (product.price * (c.info?.price ?? 0) * c.quantity) / paidNormal
                : product.price / paid.length
            );
        allocated += share;
      }

      return {
        key: `${product.id}-${i}`,
        name: `${product.name} · ${c.info?.name ?? "ສິນຄ້າຖືກລົບ"}${c.free ? " (ແຖມ)" : ""}`,
        sub: "",
        quantity: c.quantity * quantity,
        unit: c.info?.unit || "ອັນ",
        unitPrice: c.quantity ? share / c.quantity : 0,
        free: Boolean(c.free),
        cost: (c.info?.cost ?? 0) * c.quantity * quantity,
        stockLeft: stockLeft(c.productId),
      };
    });
  };

  // =====================================
  // GROUP PRODUCTS
  // =====================================

  const groupedCart = cart.reduce<
    Record<string, CartItem[]>
  >((groups, item) => {
    // Packages are listed under the category of their first product.
    const firstPart =
      item.product.type === "package"
        ? products.find((p) => p.id === item.product.items?.[0]?.productId)
        : undefined;

    const category =
      firstPart?.category || item.product.category || "Other";

    if (!groups[category]) {
      groups[category] = [];
    }

    groups[category].push(item);

    return groups;
  }, Object.create(null));

  // =====================================
  // RETURN
  // =====================================

  return (
    <section
      className="
        flex min-h-[480px] min-w-0
        flex-col rounded-3xl
        border border-slate-200
        bg-white shadow-sm
        xl:h-[calc(100dvh-120px)]
      "
    >
      {/* =================================
          CART HEADER
      ================================= */}

      <div
        className="
          shrink-0 rounded-t-3xl
          border-b border-slate-200
          bg-white p-4
        "
      >
        {/* Title */}

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-accent">
            ກະຕ່າ
          </h2>

          <span
            className="
              rounded-full bg-orange-50
              px-4 py-1.5 text-sm
              font-medium text-accent
            "
          >
            {cart.length} ລາຍການ
          </span>
        </div>

        {/* Customer Select */}

        <div className="relative">
          <button
            type="button"
            aria-expanded={showCustomers}
            onClick={() =>
              setShowCustomers((prev) => !prev)
            }
            className="
              flex w-full items-center gap-3
              rounded-2xl border border-dashed
              border-slate-200
              px-4 py-3.5 text-left
              text-sm text-slate-500
              transition-colors
              hover:border-orange-300
            "
          >
            {selectedSaved?.photo ? (
              <img
                src={selectedSaved.photo}
                alt=""
                className="h-8 w-8 shrink-0 rounded-full object-cover"
              />
            ) : selectedSaved ? (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-50 text-xs font-bold text-accent">
                {initials(selectedSaved.name).slice(0, 1)}
              </span>
            ) : (
              <UserRound
                size={18}
                className="shrink-0 text-slate-400"
              />
            )}

            <span className="min-w-0 flex-1">
              <span className="block truncate">
                {selectedCustomer?.name ||
                  "ເລືອກລູກຄ້າ"}
              </span>
              {selectedSaved?.phone && (
                <span className="block truncate text-xs text-slate-400">
                  {selectedSaved.phone}
                </span>
              )}
            </span>

            <ChevronDown
              size={16}
              className={`
                shrink-0 transition-transform
                ${
                  showCustomers
                    ? "rotate-180"
                    : ""
                }
              `}
            />
          </button>

          {/* Customer Dropdown */}

          {showCustomers && (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              <div className="border-b border-slate-100 p-3">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    autoFocus
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="ຄົ້ນຫາ ຊື່, ເບີໂທ, ທະບຽນລົດ..."
                    className="w-full rounded-xl bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-orange-100"
                  />
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto">
                {customerOptions.map((customer) => {
                  const saved = "code" in customer ? customer : undefined;
                  const plates = saved?.vehicles.map((v) => v.plate).filter(Boolean).join(", ");
                  const badge = !saved
                    ? ""
                    : saved.type === "company"
                      ? "ນິຕິບຸກຄົນ"
                      : saved.gender
                        ? genderLabels[saved.gender]
                        : "";

                  return (
                    <button
                      type="button"
                      key={customer.id}
                      onClick={() => {
                        onCustomerChange(customer.id);
                        setShowCustomers(false);
                        setCustomerSearch("");
                      }}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-orange-50/60 ${
                        customerId === customer.id ? "bg-orange-50/70" : ""
                      }`}
                    >
                      {saved?.photo ? (
                        <img src={saved.photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-sm font-bold text-accent">
                          {saved ? initials(customer.name).slice(0, 1) : <UserRound size={17} />}
                        </span>
                      )}

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-800">{customer.name}</span>
                        <span className="block truncate text-xs text-slate-400">
                          {saved ? [saved.code, saved.phone, plates].filter(Boolean).join(" · ") : "ບໍ່ລະບຸລູກຄ້າ"}
                        </span>
                      </span>

                      {badge && (
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] ${
                            saved?.type === "company"
                              ? "bg-slate-100 text-slate-600"
                              : saved?.gender === "female"
                                ? "bg-pink-50 text-pink-600"
                                : "bg-blue-50 text-blue-600"
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                      <ChevronRight size={15} className="shrink-0 text-slate-300" />
                    </button>
                  );
                })}

                {!customerOptions.length && (
                  <p className="px-4 py-6 text-center text-xs text-slate-400">ບໍ່ພົບລູກຄ້າ</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowCustomers(false);
                  setAddingCustomer(true);
                }}
                className="flex w-full items-center gap-2 border-t border-slate-100 px-4 py-3.5 text-sm font-medium text-accent hover:bg-orange-50/60"
              >
                <UserPlus size={16} /> ເພີ່ມລູກຄ້າໃໝ່
              </button>
            </div>
          )}

          {addingCustomer && (
            <CustomerFormModal
              onClose={() => setAddingCustomer(false)}
              onSaved={(id) => {
                onCustomerChange(id);
                setCustomerSearch("");
              }}
            />
          )}
        </div>

        {/* Clear Cart */}

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={onClear}
            className="
              flex items-center gap-2
              text-sm text-accent
              transition-colors
              hover:text-accent
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            <RotateCcw size={15} />

            ລ້າງທັງໝົດ
          </button>
        </div>
      </div>

      {/* =================================
          CART BODY
      ================================= */}

      <div
        className="
          relative
          min-h-[250px] flex-1
          overflow-y-auto overflow-x-hidden
          px-4 py-3
          xl:min-h-0
        "
      >
        {/* The car drives off over the first items, then fades away */}
        {cart.length > 0 && carMode === "leaving" && (
          <div className="car-overlay pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white">
            <CartCar mode="leaving" />
          </div>
        )}

        {/* Empty Cart */}

        {cart.length === 0 ? (
          <div
            className="
              flex min-h-[240px] h-full
              flex-col items-center
              justify-center
            "
          >
            <div className={carMode === "away" ? "invisible" : ""}>
              <CartCar mode={carMode === "arriving" ? "arriving" : "idle"} />
            </div>
          </div>
        ) : (
          Object.entries(groupedCart).map(
            ([category, items]) => {
              const categoryTotal = items.reduce(
                (sum, item) =>
                  sum +
                  item.product.price *
                    item.quantity,
                0
              );

              return (
                <div
                  key={category}
                  className="mb-5"
                >
                  {/* Category Header */}

                  <div
                    className="
                      flex items-center
                      justify-between gap-2
                      border-b border-slate-100
                      pb-3
                    "
                  >
                    <h3 className="text-sm font-semibold text-orange-600">
                      {categoryNames[category] ||
                        category}
                    </h3>

                    <span className="whitespace-nowrap text-sm font-semibold text-slate-500">
                      {formatMoney(categoryTotal)}
                    </span>
                  </div>

                  {/* Product List */}

                  {items.flatMap((item) =>
                    rowsFor(item).map((row) => (
                      <div
                        key={row.key}
                        className={`border-b border-slate-100 py-3 ${
                          row.free ? "-mx-2 rounded-lg border-l-2 border-l-orange-400 bg-orange-50/60 px-2" : ""
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                          {/* Product Information */}

                          <div className="min-w-[130px] flex-1">
                            <h4 className="break-words text-sm font-medium leading-relaxed text-slate-800">
                              {row.name}
                            </h4>
                            {row.sub && (
                              <p className="mt-0.5 break-words text-xs text-slate-400">
                                {row.sub}
                              </p>
                            )}
                          </div>

                          {/* Quantity Control (package rows change the package count) */}

                          <div className="flex shrink-0 items-center rounded-full border border-slate-200">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => onQuantity(item.product.id, item.quantity - 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-orange-50 hover:text-accent"
                            >
                              <Minus size={14} />
                            </button>

                            <span className="min-w-7 px-1 text-center text-sm font-semibold text-slate-800">
                              {row.quantity}
                            </span>

                            <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={getAvailableStock(item.product) <= 0}
                              onClick={() => onQuantity(item.product.id, item.quantity + 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-orange-50 hover:text-accent disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <span className="shrink-0 text-xs text-slate-400">{row.unit}</span>
                          <span className="text-xs text-slate-300">×</span>

                          {/* Unit Price */}

                          <div
                            className={`min-w-[88px] shrink-0 rounded-full px-4 py-2 text-right text-sm font-medium ${
                              row.free ? "bg-slate-100/70 text-slate-400" : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {formatNumber(Math.round(row.unitPrice))}
                          </div>

                          {/* Line Total */}

                          <span className="ml-auto whitespace-nowrap text-sm font-bold text-slate-900">
                            {formatMoney(Math.round(row.unitPrice * row.quantity))}
                          </span>

                          <button
                            type="button"
                            aria-label="Remove product"
                            onClick={() => onRemove(item.product.id)}
                            className="shrink-0 rounded-lg p-2 text-slate-300 transition-colors hover:bg-orange-50 hover:text-accent"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        {/* Warnings */}

                        {(row.stockLeft <= 0 || row.free) && (
                          <div className="mt-1.5 space-y-0.5 text-right text-xs">
                            {row.stockLeft <= 0 && (
                              <p className="text-orange-600">
                                ເກີນສະຕ໊ອກ (ເຫຼືອ {Math.max(0, row.stockLeft)})
                              </p>
                            )}
                            {row.free && (
                              <p className="flex items-center justify-end gap-1 text-orange-600">
                                <TriangleAlert size={12} /> ຕົ້ນທຶນ: {formatMoney(row.cost)}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              );
            }
          )
        )}
      </div>

      {/* =================================
          CART FOOTER
      ================================= */}

      <div
        className="
          shrink-0 space-y-3
          rounded-b-3xl
          border-t border-slate-200
          bg-white p-4
        "
      >
        {/* Subtotal */}

        <div className="flex items-center justify-between gap-2 text-sm text-slate-500">
          <span>ລວມ</span>

          <span>
            {formatMoney(subtotal)}
          </span>
        </div>

        {/* Discount */}

        {discount > 0 && (
          <div className="flex items-center justify-between gap-2 text-sm text-green-600">
            <span>ສ່ວນຫຼຸດ</span>

            <span>
              -{formatMoney(discount)}
            </span>
          </div>
        )}

        {/* VAT */}

        <div className="flex items-center justify-between gap-2 text-sm text-slate-500">
          <span>VAT {settings.vatRate}%</span>

          <span>
            {formatMoney(vat)}
          </span>
        </div>

        {/* Grand Total */}

        <div
          className="
            flex flex-wrap items-center
            justify-between gap-2
            border-t border-slate-200
            pt-3
          "
        >
          <span className="text-lg font-bold text-accent">
            ລວມທັງໝົດ
          </span>

          <span className="text-xl font-bold text-accent">
            {formatMoney(total)}
          </span>
        </div>

        {/* Payment Button */}

        <button
          type="button"
          disabled={
            cart.length === 0 ||
            itemCount === 0
          }
          onClick={onPayment}
          className="
            flex min-h-[60px] w-full
            items-center justify-center
            rounded-2xl bg-accent
            px-4 py-4
            text-base font-bold text-white
            transition-all duration-200
            hover:bg-[#C8191F]
            active:scale-[0.99]
            disabled:cursor-not-allowed
            disabled:opacity-40
          "
        >
          ຊຳລະເງິນ
        </button>
      </div>
    </section>
  );
}
