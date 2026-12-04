
import { useState } from "react";

import {
  X,
  Wallet,
  Banknote,
  Landmark,
  CreditCard,
  ImagePlus,
  CheckCircle2,
  ReceiptText,
  ArrowLeftRight,
} from "lucide-react";

import {
  calculatePayment,
  getLocalDate,
  isValidDueDate,
} from "../types/pos.types";

import type {
  CartItem,
  PaymentInput,
  PaymentType,
  PaymentMethod,
  Currency,
} from "../types/pos.types";

import useCustomers from "../../customers/useCustomers";
import { readImage } from "../../../utils/image";
import useSettings from "../../settings/useSettings";

// ==============================
// PROPS
// ==============================

interface Props {
  cart: CartItem[];

  subtotal: number;
  discount: number;
  vat: number;
  total: number;

  customerId: string;
  cashierName?: string;

  onDiscount: (value: number) => void;
  onCustomerChange: (id: string) => void;
  onClose: () => void;
  onConfirm: (payment: PaymentInput) => true | string;
}

// ==============================
// CONSTANTS
// ==============================

const formatMoney = (value: number) =>
  `₭${(
    Number.isFinite(value) ? value : 0
  ).toLocaleString("en-US")}`;

const categoryNames: Record<string, string> = {
  Filter: "ກອງ",
  Brake: "ລະບົບເບຣກ",
  Engine: "ເຄື່ອງຈັກ",
  Oil: "ນ້ຳມັນເຄື່ອງ",
  Electrical: "ລະບົບໄຟ",
  Package: "ຊຸດສິນຄ້າ",
};

const paymentTypes: {
  value: PaymentType;
  label: string;
}[] = [
  {
    value: "full",
    label: "ຈ່າຍເຕັມບິນ",
  },
  {
    value: "partial",
    label: "ແບ່ງຈ່າຍ",
  },
  {
    value: "debt",
    label: "ຕິດໜີ້",
  },
];

const paymentMethods = [
  {
    value: "cash" as const,
    label: "ເງິນສົດ",
    icon: Banknote,
  },
  {
    value: "transfer" as const,
    label: "ເງິນໂອນ",
    icon: Landmark,
  },
  {
    value: "mixed" as const,
    label: "ທັງສອງ",
    icon: CreditCard,
  },
];

const currencies: Currency[] = [
  "LAK",
  "THB",
  "USD",
];

const currencySymbols: Record<Currency, string> = {
  LAK: "₭",
  THB: "฿",
  USD: "$",
};

// Rounded up so the converted cash never falls short of the LAK total.
const toForeign = (lak: number, rate: number) =>
  rate > 0 ? Math.ceil(lak / rate) : 0;

const formatForeign = (
  value: number,
  currency: Currency
) =>
  `${currencySymbols[currency]}${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

// ==============================
// CSS CLASSES
// ==============================

const inputClass = `
  w-full min-w-0 rounded-xl
  border border-slate-200
  bg-white px-3 py-2.5
  text-sm text-slate-700
  outline-none
  focus:border-accent
  focus:ring-2 focus:ring-orange-100
  disabled:bg-slate-50
  disabled:text-slate-400
`;

const labelClass = `
  mb-2 block text-xs
  font-medium text-slate-600
`;

const optionClass = (
  active: boolean
) => `
  flex min-h-[40px]
  items-center justify-center
  gap-2 rounded-xl border
  px-2 py-2 text-xs
  transition-colors
  disabled:cursor-not-allowed
  disabled:opacity-50
  ${
    active
      ? "border-accent bg-accent font-semibold text-white"
      : "border-slate-200 bg-white text-slate-600 hover:bg-orange-50"
  }
`;

// ==============================
// COMPONENT
// ==============================

export default function PaymentModal({
  cart,
  subtotal,
  discount,
  vat,
  total,
  customerId,
  cashierName = "Sing",
  onDiscount,
  onCustomerChange,
  onClose,
  onConfirm,
}: Props) {

  const { customers, nameOf } = useCustomers();
  const { settings } = useSettings();

  // ============================
  // STATE
  // ============================

  const [paymentType, setPaymentType] =
    useState<PaymentType>("full");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cash");

  const [currency, setCurrency] =
    useState<Currency>("LAK");

  const [exchangeRate, setExchangeRate] =
    useState("1");

  const [cashAmount, setCashAmount] =
    useState(String(total));

  const [transferAmount, setTransferAmount] =
    useState("0");

  const [discountType, setDiscountType] =
    useState<"amount" | "percent">("amount");

  const [discountValue, setDiscountValue] =
    useState(String(discount));

  const [dueDate, setDueDate] =
    useState(() => getLocalDate(30));

  const [proof, setProof] =
    useState<File | null>(null);

  const [proofImage, setProofImage] =
    useState("");

  const [error, setError] =
    useState("");

  // ============================
  // PAYMENT CONDITIONS
  // ============================

  const isDebt =
    paymentType === "debt";

  const isPartial =
    paymentType === "partial";

  const isCredit =
    isDebt || isPartial;

  const usesCash =
    !isDebt &&
    paymentMethod !== "transfer";

  const usesTransfer =
    !isDebt &&
    paymentMethod !== "cash";

  // ============================
  // PAYMENT INPUT
  // ============================

  const payment: PaymentInput = {
    customerId,
    paymentType,
    paymentMethod,

    currency: usesCash
      ? currency
      : "LAK",

    exchangeRate:
      usesCash && currency !== "LAK"
        ? Number(exchangeRate)
        : 1,

    cashAmount: usesCash
      ? Number(cashAmount)
      : 0,

    transferAmount: usesTransfer
      ? Number(transferAmount)
      : 0,

    dueDate: isCredit
      ? dueDate
      : undefined,

    proofName: usesTransfer
      ? proof?.name
      : undefined,

    proofImage: usesTransfer && proofImage
      ? proofImage
      : undefined,
  };

  const result = calculatePayment(
    total,
    payment
  );

  // ============================
  // GROUP PRODUCTS
  // ============================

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

  let rowNumber = 0;

  // ============================
  // PAYMENT TYPE
  // ============================

  const handlePaymentType = (
    type: PaymentType
  ) => {
    setPaymentType(type);
    setError("");

    if (type !== "full") {
      setCashAmount("0");
      setTransferAmount("0");
      setDueDate(getLocalDate(30));
    } else {
      setCashAmount(
        paymentMethod === "cash" &&
        currency === "LAK"
          ? String(total)
          : "0"
      );

      setTransferAmount(
        paymentMethod === "transfer"
          ? String(total)
          : "0"
      );
    }

    if (type === "debt") {
      setPaymentMethod("cash");
      setCurrency("LAK");
      setExchangeRate("1");
      setProof(null);
      setProofImage("");
    }
  };

  // ============================
  // PAYMENT METHOD
  // ============================

  const handleMethod = (
    method: PaymentMethod
  ) => {
    if (isDebt) return;

    setPaymentMethod(method);
    setError("");

    setCashAmount(
      method === "cash" &&
      paymentType === "full" &&
      currency === "LAK"
        ? String(total)
        : "0"
    );

    setTransferAmount(
      method === "transfer" &&
      paymentType === "full"
        ? String(total)
        : "0"
    );

    if (method === "cash") {
      setProof(null);
      setProofImage("");
    }
  };

  // ============================
  // DISCOUNT
  // ============================

  const handleDiscount = (
    value: string,
    type: "amount" | "percent"
  ) => {
    const raw = Number(value);

    const number = Number.isFinite(raw)
      ? Math.max(0, raw)
      : 0;

    const amount =
      type === "percent"
        ? subtotal *
          Math.min(number, 100) / 100
        : number;

    const safeDiscount = Math.min(
      subtotal,
      Math.round(amount)
    );

    setDiscountType(type);
    setDiscountValue(value);

    onDiscount(safeDiscount);

    const taxable =
      subtotal - safeDiscount;

    const nextTotal =
      taxable +
      Math.round((taxable * settings.vatRate) / 100);

    if (paymentType === "full") {
      if (paymentMethod === "cash") {
        setCashAmount(
          String(
            currency === "LAK"
              ? nextTotal
              : toForeign(nextTotal, Number(exchangeRate))
          )
        );
      }

      if (paymentMethod === "transfer") {
        setTransferAmount(
          String(nextTotal)
        );
      }
    }

    setError("");
  };

  // ============================
  // CURRENCY
  // ============================

  const handleCurrency = (
    value: Currency
  ) => {
    if (isDebt) return;

    setCurrency(value);

    setExchangeRate(
      value === "LAK" ? "1" : ""
    );

    setCashAmount(
      value === "LAK" &&
      paymentType === "full" &&
      paymentMethod === "cash"
        ? String(total)
        : "0"
    );

    setError("");
  };

  const handleExchangeRate = (
    value: string
  ) => {
    setExchangeRate(value);

    if (
      paymentType === "full" &&
      paymentMethod === "cash"
    ) {
      setCashAmount(
        String(toForeign(total, Number(value)))
      );
    }

    setError("");
  };

  const foreignTotal =
    currency !== "LAK"
      ? toForeign(total, Number(exchangeRate))
      : 0;

  // ============================
  // CONFIRM PAYMENT
  // ============================

  const handleConfirm = () => {
    setError("");

    if (!cart.length) {
      setError(
        "ບໍ່ມີສິນຄ້າໃນກະຕ່າ"
      );
      return;
    }

    if (
      isCredit &&
      (
        !customerId.trim() ||
        customerId === "walkin"
      )
    ) {
      setError(
        "ກະລຸນາເລືອກລູກຄ້າກ່ອນແບ່ງຈ່າຍ ຫຼື ຕິດໜີ້"
      );
      return;
    }

    if (
      isCredit &&
      !isValidDueDate(dueDate)
    ) {
      setError(
        "ກະລຸນາກວດສອບວັນທີນັດຈ່າຍ"
      );
      return;
    }

    if (
      isPartial &&
      result.received <= 0
    ) {
      setError(
        "ກະລຸນາປ້ອນເງິນທີ່ຮັບກ່ອນ"
      );
      return;
    }

    if (
      isPartial &&
      result.received >= total
    ) {
      setError(
        "ຈຳນວນເງິນແບ່ງຈ່າຍຕ້ອງໜ້ອຍກວ່າຍອດທັງໝົດ"
      );
      return;
    }

    if (!result.valid) {
      setError(
        "ກະລຸນາກວດສອບຂໍ້ມູນການຊຳລະ"
      );
      return;
    }

    const success = onConfirm(payment);

    if (success !== true) {
      setError(success);
    }
  };

  // ============================
  // RENDER
  // ============================

  return (
    <div
      className="
        fixed inset-0 z-[100]
        flex items-center justify-center
        bg-black/40 p-2
        backdrop-blur-[2px]
        sm:p-4
      "
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="ຊຳລະເງິນ"
        className="
          flex h-[96dvh] w-full
          max-w-[1500px]
          flex-col overflow-hidden
          rounded-2xl border
          border-white bg-white
          shadow-2xl
        "
      >

        {/* =====================
            HEADER
        ===================== */}

        <header
          className="
            flex shrink-0
            items-center justify-between
            bg-gradient-to-r
            from-primary
            to-slate-600
            px-5 py-3
            text-white
          "
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/20 p-3">
              <Wallet size={22} />
            </div>

            <div>
              <h2 className="text-base font-bold">
                ຊຳລະເງິນ
              </h2>

              <p className="text-xs text-white/90">
                {nameOf(customerId)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment"
            className="rounded-lg p-2 hover:bg-white/20"
          >
            <X size={20} />
          </button>
        </header>

        {/* =====================
            BODY
        ===================== */}

        <div
          className="
            grid min-h-0 flex-1
            grid-cols-1 gap-4
            overflow-y-auto p-3
            lg:grid-cols-[minmax(0,1.75fr)_minmax(340px,1fr)]
            lg:overflow-hidden
            lg:p-4
          "
        >

          {/* ===================
              LEFT: ORDER LIST
          =================== */}

          <div
            className="
              flex min-h-[260px]
              min-w-0 flex-col
              overflow-hidden
              rounded-2xl
              border border-slate-200
              lg:min-h-0
            "
          >
            <h3 className="px-4 pt-4 text-sm font-semibold text-slate-600">
              ລາຍການ
            </h3>

            <div className="min-h-0 flex-1 overflow-auto">

              <table className="w-full text-left">

                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-slate-100 text-xs text-slate-400">

                    <th className="px-4 py-3 font-normal">
                      ລຳດັບ
                    </th>

                    <th className="px-2 py-3 font-normal">
                      ລາຍການ
                    </th>

                    <th className="px-3 py-3 text-center font-normal">
                      ຈຳນວນ
                    </th>

                    <th className="px-4 py-3 text-right font-normal">
                      ລາຄາລວມ
                    </th>

                  </tr>
                </thead>

                {Object.entries(groupedCart).map(
                  ([category, items]) => (
                    <tbody key={category}>

                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 pt-4 text-xs font-semibold text-orange-600"
                        >
                          {categoryNames[category] ||
                            category}
                        </td>
                      </tr>

                      {items.map((item) => {
                        rowNumber += 1;

                        return (
                          <tr
                            key={item.product.id}
                            className="text-sm text-slate-600"
                          >
                            <td className="px-4 py-3 text-xs text-slate-400">
                              {rowNumber}
                            </td>

                            <td className="px-2 py-3">
                              <p className="font-medium">
                                {item.product.name}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {item.product.sku}
                                {" · "}
                                {item.product.model}
                              </p>
                            </td>

                            <td className="px-3 py-3 text-center">
                              {item.quantity}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">
                              {formatMoney(
                                item.product.price *
                                  item.quantity
                              )}
                            </td>
                          </tr>
                        );
                      })}

                    </tbody>
                  )
                )}

              </table>
            </div>

            <div className="flex shrink-0 items-center justify-between border-t border-slate-100 px-4 py-4 text-sm font-bold text-slate-800">
              <span>
                ລວມທັງໝົດ
              </span>

              <span>
                {formatMoney(subtotal)}
              </span>
            </div>
          </div>

          {/* ===================
              RIGHT: PAYMENT
          =================== */}

          <div className="min-w-0 space-y-3 lg:overflow-y-auto lg:pr-1">

            {/* Cashier */}

            <div>
              <label className={labelClass}>
                ພະນັກງານຂາຍ
              </label>

              <input
                value={cashierName}
                readOnly
                className={inputClass}
              />
            </div>

            {/* Payment Type */}

            <div>
              <label className={labelClass}>
                ປະເພດການຊຳລະ
              </label>

              <div className="grid grid-cols-3 gap-2">

                {paymentTypes.map((type) => (
                  <button
                    type="button"
                    key={type.value}
                    className={optionClass(
                      paymentType === type.value
                    )}
                    onClick={() =>
                      handlePaymentType(type.value)
                    }
                  >
                    {type.label}
                  </button>
                ))}

              </div>
            </div>

            {/* =================
                PARTIAL / DEBT
            ================= */}

            {isCredit && (
              <div className="space-y-3">

                {/* Credit Customer */}

                <div>
                  <label className={labelClass}>
                    ລູກຄ້າ <span className="text-accent">*</span>
                  </label>

                  <select
                    aria-label="Credit customer"
                    value={customerId === "walkin" ? "" : customerId}
                    onChange={(e) => {
                      onCustomerChange(e.target.value || "walkin");
                      setError("");
                    }}
                    className={inputClass}
                  >
                    <option value="">-- ເລືອກລູກຄ້າ --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.phone ? ` · ${c.phone}` : ""}
                      </option>
                    ))}
                  </select>

                  {customerId === "walkin" && (
                    <p className="mt-2 text-[11px] text-accent">
                      ແບ່ງຈ່າຍ ແລະ ຕິດໜີ້ ຕ້ອງເລືອກລູກຄ້າກ່ອນ
                    </p>
                  )}
                </div>

                {/* Credit Information */}

                <div
                  className={`
                    flex items-start gap-3
                    rounded-xl p-3
                    ${
                      isPartial
                        ? "bg-indigo-50"
                        : "bg-orange-50"
                    }
                  `}
                >
                  {isPartial ? (
                    <Landmark
                      size={18}
                      className="mt-0.5 shrink-0 text-indigo-500"
                    />
                  ) : (
                    <ReceiptText
                      size={18}
                      className="mt-0.5 shrink-0 text-orange-500"
                    />
                  )}

                  <p className="text-xs leading-relaxed text-slate-600">
                    ຍອດ{" "}

                    <strong>
                      {formatMoney(result.balance)}
                    </strong>

                    {" "}ຈະຖືກບັນທຶກເປັນ

                    {isPartial
                      ? "ລາຍການແບ່ງຈ່າຍ"
                      : "ລາຍການຕິດໜີ້"}

                    {" "}ໃຫ້ລູກຄ້າຊຳລະພາຍຫຼັງ
                  </p>
                </div>

                {/* Due Date */}

                <div>
                  <label className={labelClass}>
                    ວັນທີຈ່າຍຄັ້ງຕໍ່ໄປ
                  </label>

                  <input
                    type="date"
                    value={dueDate}
                    min={getLocalDate()}
                    required
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      setError("");
                    }}
                    className={inputClass}
                  />

                  <p className="mt-2 text-[11px] text-slate-400">
                    ຄ່າເລີ່ມຕົ້ນ +30 ວັນຈາກມື້ນີ້
                    — ແກ້ໄຂໄດ້ຕາມຕ້ອງການ
                  </p>
                </div>

              </div>
            )}

            {/* Payment Method */}

            <div>
              <label className={labelClass}>
                ວິທີຊຳລະ
              </label>

              <div className="grid grid-cols-3 gap-2">

                {paymentMethods.map((method) => {
                  const Icon = method.icon;

                  return (
                    <button
                      type="button"
                      key={method.value}
                      disabled={isDebt}
                      onClick={() =>
                        handleMethod(method.value)
                      }
                      className={optionClass(
                        paymentMethod === method.value
                      )}
                    >
                      <Icon size={15} />

                      {method.label}
                    </button>
                  );
                })}

              </div>
            </div>

            {/* Discount */}

            <div>
              <label className={labelClass}>
                ສ່ວນຫຼຸດເປັນເງິນ
              </label>

              <div className="mb-2 flex flex-wrap gap-2">

                {[5, 10, 20].map((percent) => (
                  <button
                    type="button"
                    key={percent}
                    onClick={() =>
                      handleDiscount(
                        String(percent),
                        "percent"
                      )
                    }
                    className="rounded-full border border-slate-200 px-3 py-1 text-xs text-accent hover:bg-orange-50"
                  >
                    {percent}%
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    handleDiscount(
                      "50000",
                      "amount"
                    )
                  }
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs text-accent hover:bg-orange-50"
                >
                  50,000₭
                </button>

              </div>

              <div className="flex items-center gap-2">

                <div className="flex shrink-0 rounded-xl border border-slate-200 bg-orange-50 p-1">

                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType("amount");
                      setDiscountValue(
                        String(discount)
                      );
                    }}
                    className={`
                      rounded-lg px-3 py-2 text-xs
                      ${
                        discountType === "amount"
                          ? "bg-accent text-white"
                          : "text-slate-500"
                      }
                    `}
                  >
                    ກີບ
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType("percent");

                      setDiscountValue(
                        subtotal > 0
                          ? String(
                              Number(
                                (
                                  discount /
                                  subtotal *
                                  100
                                ).toFixed(2)
                              )
                            )
                          : "0"
                      );
                    }}
                    className={`
                      rounded-lg px-3 py-2 text-xs
                      ${
                        discountType === "percent"
                          ? "bg-accent text-white"
                          : "text-slate-500"
                      }
                    `}
                  >
                    %
                  </button>

                </div>

                <div className="relative min-w-0 flex-1">

                  <input
                    type="number"
                    min="0"
                    max={
                      discountType === "percent"
                        ? 100
                        : subtotal
                    }
                    value={discountValue}
                    onChange={(e) =>
                      handleDiscount(
                        e.target.value,
                        discountType
                      )
                    }
                    className={`${inputClass} pr-9 text-right`}
                  />

                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    {discountType === "percent"
                      ? "%"
                      : "₭"}
                  </span>

                </div>
              </div>

              <p className="mt-2 text-xs text-slate-400">
                ສູງສຸດ {formatMoney(subtotal)}
              </p>
            </div>

            {/* VAT */}

            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-3 text-sm text-slate-600">

              <span>
                ອາກອນ (VAT {settings.vatRate}%)
              </span>

              <strong>
                {formatMoney(vat)}
              </strong>

            </div>

            {/* Total */}

            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-3 text-sm font-bold text-slate-800">

              <span>
                ຍອດທີ່ຕ້ອງຊຳລະ
              </span>

              <div className="text-right">
                <div>
                  {formatMoney(total)}
                </div>

                {usesCash && foreignTotal > 0 && (
                  <div className="text-xs font-normal text-slate-400">
                    ≈ {formatForeign(foreignTotal, currency)}
                  </div>
                )}
              </div>

            </div>

            {/* Currency */}

            {(usesCash || isDebt) && (
              <div>

                <label className={labelClass}>
                  ສະກຸນເງິນ
                </label>

                <div className="flex gap-2">

                  {currencies.map((value) => (
                    <button
                      type="button"
                      key={value}
                      disabled={isDebt}
                      onClick={() =>
                        handleCurrency(value)
                      }
                      className={`
                        rounded-full border
                        px-4 py-2 text-xs
                        font-medium
                        disabled:opacity-50
                        ${
                          currency === value
                            ? "border-accent bg-accent text-white"
                            : "border-slate-200 text-slate-500"
                        }
                      `}
                    >
                      {value}
                    </button>
                  ))}

                </div>

              </div>
            )}

            {/* Exchange Rate */}

            {usesCash && currency !== "LAK" && (
              <div>

                <label className={`${labelClass} flex items-center gap-1.5`}>
                  <ArrowLeftRight size={13} />
                  RATE (1 {currency} = ? LAK)
                </label>

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={exchangeRate}
                  onChange={(e) =>
                    handleExchangeRate(e.target.value)
                  }
                  className={`${inputClass} text-right`}
                />

                <p className="mt-1.5 text-right text-xs text-slate-400">
                  ຍອດທີ່ຕ້ອງຈ່າຍ ≈ {formatForeign(foreignTotal, currency)}
                </p>

              </div>
            )}

            {/* Cash Amount */}

            {(usesCash || isDebt) && (
              <div>

                <label className={labelClass}>
                  ຈຳນວນເງິນສົດ ({currency})
                </label>

                <div className="relative">

                  <Banknote
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="number"
                    min="0"
                    step={
                      currency === "LAK"
                        ? 1
                        : 0.01
                    }
                    disabled={isDebt}
                    value={
                      isDebt
                        ? "0"
                        : cashAmount
                    }
                    onChange={(e) =>
                      setCashAmount(e.target.value)
                    }
                    className={`${inputClass} pl-10 text-right font-semibold`}
                  />

                </div>

                {usesCash && currency !== "LAK" && (
                  <p className="mt-2 text-xs text-slate-500">
                    ≈ {formatMoney(result.cashLAK)}
                  </p>
                )}

              </div>
            )}

            {/* Transfer Amount */}

            {usesTransfer && (
              <div>

                <label className={labelClass}>
                  ຈຳນວນເງິນໂອນ (LAK)
                </label>

                <input
                  type="number"
                  min="0"
                  value={transferAmount}
                  onChange={(e) =>
                    setTransferAmount(
                      e.target.value
                    )
                  }
                  className={`${inputClass} text-right font-semibold`}
                />

              </div>
            )}

            {/* Payment Proof */}

            <div className="rounded-xl border border-slate-200 p-3">

              <p className="mb-3 text-xs font-medium text-slate-500">
                ແນບສະລິບການໂອນ

                <span className="ml-2 text-[10px] text-slate-400">
                  ບໍ່ບັງຄັບ
                </span>
              </p>

              {proof ? (
                <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3">

                  {proofImage ? (
                    <img
                      src={proofImage}
                      alt="Transfer slip"
                      className="h-12 w-12 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <ImagePlus
                      size={18}
                      className="shrink-0 text-green-600"
                    />
                  )}

                  <span className="min-w-0 flex-1 truncate text-xs">
                    {proof.name}
                  </span>

                  <button
                    type="button"
                    aria-label="Remove proof"
                    onClick={() => {
                      setProof(null);
                      setProofImage("");
                    }}
                  >
                    <X
                      size={16}
                      className="text-accent"
                    />
                  </button>

                </div>
              ) : (
                <label
                  className={`
                    flex h-12 w-12
                    items-center justify-center
                    rounded-xl border
                    border-dashed border-slate-300
                    text-slate-400
                    ${
                      usesTransfer
                        ? "cursor-pointer hover:bg-orange-50"
                        : "cursor-not-allowed opacity-40"
                    }
                  `}
                >
                  <ImagePlus size={20} />

                  <input
                    type="file"
                    accept="image/*"
                    disabled={!usesTransfer}
                    className="hidden"
                    onChange={async (e) => {
                      const file =
                        e.target.files?.[0];

                      e.target.value = "";

                      if (!file) return;

                      if (
                        !file.type.startsWith("image/")
                      ) {
                        setError(
                          "ກະລຸນາເລືອກໄຟລ໌ຮູບພາບ"
                        );
                        return;
                      }

                      if (
                        file.size > 5 * 1024 * 1024
                      ) {
                        setError(
                          "ຂະໜາດໄຟລ໌ບໍ່ເກີນ 5 MB"
                        );
                        return;
                      }

                      setProof(file);
                      setError("");

                      try {
                        setProofImage(await readImage(file, 1000));
                      } catch {
                        setProofImage("");
                      }
                    }}
                  />

                </label>
              )}

            </div>

            {/* Balance */}

            <div className="rounded-2xl bg-orange-50 px-4 py-5 text-center">

              <p className="text-xs text-slate-500">
                {result.balance === 0
                  ? "ເງິນທອນ"
                  : "ຍອດຄ້າງຊຳລະ"}
              </p>

              <h3
                className={`
                  mt-2 text-2xl font-bold
                  ${
                    result.balance === 0
                      ? "text-green-600"
                      : "text-red-600"
                  }
                `}
              >
                {formatMoney(
                  result.balance === 0
                    ? result.change
                    : result.balance
                )}
              </h3>

              {result.balance === 0 && (
                <p className="mt-2 text-xs text-slate-400">
                  ຮັບຄົບແລ້ວ
                  {result.roundedOff > 0 &&
                    ` · ປັດເສດ ${formatMoney(result.roundedOff)} ອອກ`}
                </p>
              )}

            </div>

          </div>
        </div>

        {/* =====================
            FOOTER
        ===================== */}

        <footer className="flex shrink-0 flex-col items-stretch gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-end">

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600 sm:mr-auto"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!cart.length}
            className="
              flex min-h-[42px]
              w-full items-center
              justify-center gap-2
              rounded-xl bg-accent
              px-5 py-3 text-sm
              font-semibold text-white
              hover:bg-accent-hover
              disabled:opacity-40
              sm:w-auto
            "
          >
            <CheckCircle2 size={17} />

            <span>
              ຢືນຢັນ & ພິມໃບບິນ
            </span>

            <span>
              · {formatMoney(
                Math.min(
                  total,
                  result.received
                )
              )}
            </span>

          </button>

        </footer>

      </section>
    </div>
  );
}
