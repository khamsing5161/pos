
import { useState } from "react";

import {
  UserRound,
  RotateCcw,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  ChevronDown,
} from "lucide-react";

import type { CartItem } from "../types/pos.types";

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

// =====================================
// MOCK CUSTOMERS
// =====================================

const customers = [
  {
    id: "walkin",
    name: "ລູກຄ້າທົ່ວໄປ",
  },
  {
    id: "1",
    name: "Garage A",
  },
  {
    id: "2",
    name: "Garage B",
  },
];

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
}: Props) {
  const [showCustomers, setShowCustomers] =
    useState(false);

  // Selected Customer

  const selectedCustomer = customers.find(
    (customer) => customer.id === customerId
  );

  // =====================================
  // GROUP PRODUCTS
  // =====================================

  const groupedCart = cart.reduce<
    Record<string, CartItem[]>
  >((groups, item) => {
    const category =
      item.product.category || "Other";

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
        border border-red-100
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
          border-b border-red-100
          bg-white p-4
        "
      >
        {/* Title */}

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#E21D23]">
            ກະຕ່າ
          </h2>

          <span
            className="
              rounded-full bg-red-50
              px-4 py-1.5 text-sm
              font-medium text-red-600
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
              hover:border-red-300
            "
          >
            <UserRound
              size={18}
              className="shrink-0 text-slate-400"
            />

            <span className="flex-1 truncate">
              {selectedCustomer?.name ||
                "ເລືອກລູກຄ້າ"}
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
            <div
              className="
                absolute left-0 right-0
                top-full z-50 mt-2
                rounded-xl border
                border-slate-200
                bg-white p-2 shadow-lg
              "
            >
              {customers.map((customer) => (
                <button
                  type="button"
                  key={customer.id}
                  onClick={() => {
                    onCustomerChange(customer.id);
                    setShowCustomers(false);
                  }}
                  className={`
                    block w-full rounded-lg
                    px-4 py-3 text-left text-sm
                    transition-colors
                    hover:bg-red-50
                    ${
                      customerId === customer.id
                        ? "bg-red-50 text-red-600"
                        : "text-slate-600"
                    }
                  `}
                >
                  {customer.name}
                </button>
              ))}
            </div>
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
              text-sm text-red-400
              transition-colors
              hover:text-red-600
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
          min-h-[250px] flex-1
          overflow-y-auto
          px-4 py-3
          xl:min-h-0
        "
      >
        {/* Empty Cart */}

        {cart.length === 0 ? (
          <div
            className="
              flex min-h-[240px] h-full
              flex-col items-center
              justify-center text-slate-400
            "
          >
            <div className="rounded-full bg-slate-50 p-6">
              <ShoppingCart
                size={44}
                strokeWidth={1.2}
              />
            </div>

            <p className="mt-4 text-sm font-medium">
              ຍັງບໍ່ມີສິນຄ້າ
            </p>

            <p className="mt-1 text-center text-xs text-slate-400">
              ເລືອກສິນຄ້າເພື່ອເລີ່ມການຂາຍ
            </p>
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

                  {items.map((item) => {
                    const product = item.product;

                    const lineTotal =
                      product.price * item.quantity;

                    const available =
                      getAvailableStock(product);

                    return (
                      <div
                        key={product.id}
                        className="
                          border-b border-slate-100
                          py-4
                        "
                      >
                        <div
                          className="
                            flex flex-wrap
                            items-center gap-x-3
                            gap-y-3
                          "
                        >
                          {/* Product Information */}

                          <div className="min-w-[130px] flex-1">
                            <h4
                              className="
                                break-words
                                text-sm font-medium
                                leading-relaxed
                                text-slate-800
                              "
                            >
                              {product.name}
                            </h4>

                            <p
                              className="
                                mt-1 break-words
                                text-xs text-slate-400
                              "
                            >
                              {[
                                product.sku,
                                product.brand,
                                product.model,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>

                            {product.type ===
                              "package" && (
                              <span
                                className="
                                  mt-1 inline-block
                                  rounded-md
                                  bg-orange-50
                                  px-2 py-1
                                  text-[10px]
                                  text-orange-600
                                "
                              >
                                Package
                              </span>
                            )}
                          </div>

                          {/* Quantity Control */}

                          <div
                            className="
                              flex shrink-0
                              items-center
                              rounded-full
                              border border-slate-200
                            "
                          >
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() =>
                                onQuantity(
                                  product.id,
                                  item.quantity - 1
                                )
                              }
                              className="
                                flex h-8 w-8
                                items-center
                                justify-center
                                rounded-full
                                text-slate-400
                                hover:bg-red-50
                                hover:text-red-600
                              "
                            >
                              <Minus size={14} />
                            </button>

                            <span
                              className="
                                min-w-7 px-1
                                text-center
                                text-sm font-semibold
                                text-slate-800
                              "
                            >
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={available <= 0}
                              onClick={() =>
                                onQuantity(
                                  product.id,
                                  item.quantity + 1
                                )
                              }
                              className="
                                flex h-8 w-8
                                items-center
                                justify-center
                                rounded-full
                                text-slate-400
                                hover:bg-red-50
                                hover:text-red-600
                                disabled:cursor-not-allowed
                                disabled:opacity-30
                              "
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          {/* Unit */}

                          <span className="shrink-0 text-xs text-slate-400">
                            {product.type ===
                            "package"
                              ? "ຊຸດ"
                              : "ອັນ"}
                          </span>

                          <span className="text-xs text-slate-300">
                            ×
                          </span>

                          {/* Unit Price */}

                          <div
                            className="
                              shrink-0 rounded-full
                              bg-slate-100
                              px-4 py-2
                              text-sm font-medium
                              text-slate-700
                            "
                          >
                            {formatNumber(
                              product.price
                            )}
                          </div>

                          {/* Line Total */}

                          <span
                            className="
                              ml-auto whitespace-nowrap
                              text-sm font-bold
                              text-slate-900
                            "
                          >
                            {formatMoney(lineTotal)}
                          </span>

                          {/* Remove Product */}

                          <button
                            type="button"
                            aria-label="Remove product"
                            onClick={() =>
                              onRemove(product.id)
                            }
                            className="
                              shrink-0 rounded-lg
                              p-2 text-slate-300
                              transition-colors
                              hover:bg-red-50
                              hover:text-red-600
                            "
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        {/* Stock Warning */}

                        {available <= 0 && (
                          <p
                            className="
                              mt-2 text-right
                              text-xs text-orange-600
                            "
                          >
                            ເຖິງຈຳນວນສະຕັອກສູງສຸດແລ້ວ
                          </p>
                        )}
                      </div>
                    );
                  })}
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
          border-t border-red-100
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
          <span>VAT 10%</span>

          <span>
            {formatMoney(vat)}
          </span>
        </div>

        {/* Grand Total */}

        <div
          className="
            flex flex-wrap items-center
            justify-between gap-2
            border-t border-red-100
            pt-3
          "
        >
          <span className="text-lg font-bold text-[#E21D23]">
            ລວມທັງໝົດ
          </span>

          <span className="text-xl font-bold text-[#E21D23]">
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
            rounded-2xl bg-[#E21D23]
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
