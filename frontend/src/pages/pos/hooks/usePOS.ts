
import { useState } from "react";

import useInventory from "../../inventory/hooks/useInventory";
import useSales from "../../sales/useSales";
import useSettings from "../../settings/useSettings";
import { packageStatus, soldCount } from "../../package/utils";
import type { PriceLevel } from "../../customers/types";
import { levelMarkup } from "../../customers/options";
import type { InventoryProduct } from "../../inventory/types/inventory.types";


import {
  calculatePayment,
} from "../types/pos.types";

import type {
  Product,
  CartItem,
  Receipt,
  PaymentInput,
} from "../types/pos.types";


export default function usePOS() {

  // ============================
  // STATE
  // ============================

  const { products, movements, recordSale } =
    useInventory();

  const isPackageOpen = (id: number) => {
    const pkg = products.find((p) => p.id === id);
    return Boolean(pkg && packageStatus(pkg, movements) === "active");
  };

  // Remaining sales allowed by the package's usage limit.
  const packageRemaining = (id: number) => {
    const pkg = products.find((p) => p.id === id);
    if (!pkg?.usageLimit) return Infinity;
    return Math.max(0, pkg.usageLimit - soldCount(id, movements));
  };

  const { nextReceiptId, addSale } = useSales();
  const { settings } = useSettings();

  const [priceLevel, setPriceLevelState] =
    useState<PriceLevel>("retail");

  // Customer price levels fall back to the retail price when a level isn't set.
  const pricedAt = (
    product: Product,
    level: PriceLevel
  ): Product => {
    const base = products.find(
      (p) => p.id === product.id
    ) as InventoryProduct | undefined;

    if (!base) return product;

    // Levels 1–4 raise every price (packages too) by the level's percentage.
    const markup = levelMarkup[level];
    if (markup > 0) {
      return { ...base, price: Math.round((base.price * (100 + markup)) / 100) };
    }

    if (base.type === "package" || level !== "wholesale") return base;

    return base.wholesalePrice && base.wholesalePrice > 0
      ? { ...base, price: base.wholesalePrice }
      : base;
  };

  const saleProducts = products
    .filter(
      (p) => p.type !== "package" || isPackageOpen(p.id)
    )
    .map((p) => pricedAt(p, priceLevel));

  const [cart, setCart] =
    useState<CartItem[]>([]);

  const [discount, setDiscount] =
    useState(0);

  const [receipt, setReceipt] =
    useState<Receipt | null>(null);

  // ============================
  // REQUIRED STOCK
  // ============================

  const getRequiredStock = (
    items: CartItem[]
  ) => {
    const required: Record<number, number> = {};

    items.forEach(({ product, quantity }) => {
      if (product.type === "package") {
        product.items?.forEach((item) => {
          required[item.productId] =
            (required[item.productId] || 0) +
            item.quantity * quantity;
        });
      } else {
        required[product.id] =
          (required[product.id] || 0) +
          quantity;
      }
    });

    return required;
  };

  // ============================
  // VALIDATE STOCK
  // ============================

  const isStockValid = (
    items: CartItem[]
  ) => {
    const validItems = items.every(
      ({ product, quantity }) =>
        Number.isInteger(quantity) &&
        quantity > 0 &&
        (
          product.type !== "package" ||
          (
            Boolean(product.items?.length) &&
            product.items!.every(
              (item) =>
                Number.isInteger(item.quantity) &&
                item.quantity > 0 &&
                products.some(
                  (p) =>
                    p.id === item.productId &&
                    p.type === "product"
                )
            )
          )
        )
    );

    if (!validItems) return false;

    const packagesOk = items.every(
      ({ product, quantity }) =>
        product.type !== "package" ||
        (isPackageOpen(product.id) &&
          quantity <= packageRemaining(product.id))
    );

    if (!packagesOk) return false;

    const required =
      getRequiredStock(items);

    return Object.entries(required).every(
      ([id, quantity]) => {
        const product = products.find(
          (p) => p.id === Number(id)
        );

        return Boolean(
          product &&
          product.stock >= quantity
        );
      }
    );
  };

  // ============================
  // AVAILABLE STOCK
  // ============================

  const getAvailableStock = (
    product: Product
  ) => {
    const currentProduct = products.find(
      (p) => p.id === product.id
    );

    if (!currentProduct) return 0;

    const required =
      getRequiredStock(cart);

    if (currentProduct.type === "package") {

      if (
        !currentProduct.items?.length ||
        !isPackageOpen(currentProduct.id)
      ) {
        return 0;
      }

      const inCart =
        cart.find(
          (item) => item.product.id === currentProduct.id
        )?.quantity ?? 0;

      const limitLeft =
        packageRemaining(currentProduct.id) - inCart;

      const components: Record<number, number> = {};

      for (const item of currentProduct.items) {

        if (
          !Number.isInteger(item.quantity) ||
          item.quantity <= 0
        ) {
          return 0;
        }

        components[item.productId] =
          (components[item.productId] || 0) +
          item.quantity;
      }

      return Math.max(
        0,
        Math.min(
          limitLeft,
          ...Object.entries(components).map(
            ([id, quantity]) => {
              const component = products.find(
                (p) =>
                  p.id === Number(id) &&
                  p.type === "product"
              );

              if (!component) return 0;

              const available =
                component.stock -
                (required[Number(id)] || 0);

              return Math.floor(
                available / quantity
              );
            }
          )
        )
      );
    }

    return Math.max(
      0,
      currentProduct.stock -
        (required[currentProduct.id] || 0)
    );
  };

  // ============================
  // ADD TO CART
  // ============================

  const addToCart = (
    product: Product
  ) => {
    const currentProduct = products.find(
      (p) => p.id === product.id
    );

    if (!currentProduct) return false;

    if (
      getAvailableStock(currentProduct) <= 0
    ) {
      return false;
    }

    const existing = cart.find(
      (item) =>
        item.product.id === currentProduct.id
    );

    const nextCart = existing
      ? cart.map((item) =>
          item.product.id === currentProduct.id
            ? {
                ...item,
                quantity: item.quantity + 1,
              }
            : item
        )
      : [
          ...cart,
          {
            product: pricedAt(currentProduct, priceLevel),
            quantity: 1,
          },
        ];

    if (!isStockValid(nextCart)) {
      return false;
    }

    setCart(nextCart);

    return true;
  };

  // ============================
  // UPDATE QUANTITY
  // ============================

  const updateQuantity = (
    id: number,
    quantity: number
  ) => {
    if (!Number.isInteger(quantity)) {
      return false;
    }

    if (
      !cart.some(
        (item) => item.product.id === id
      )
    ) {
      return false;
    }

    if (quantity <= 0) {

      const nextCart = cart.filter(
        (item) => item.product.id !== id
      );

      setCart(nextCart);

      if (!nextCart.length) {
        setDiscount(0);
      }

      return true;
    }

    const nextCart = cart.map((item) =>
      item.product.id === id
        ? { ...item, quantity }
        : item
    );

    if (!isStockValid(nextCart)) {
      return false;
    }

    setCart(nextCart);

    return true;
  };

  // ============================
  // REMOVE PRODUCT
  // ============================

  const removeFromCart = (
    id: number
  ) => {
    const nextCart = cart.filter(
      (item) => item.product.id !== id
    );

    setCart(nextCart);

    if (!nextCart.length) {
      setDiscount(0);
    }
  };

  // ============================
  // CLEAR CART
  // ============================

  const clearCart = () => {
    setCart([]);
    setDiscount(0);
  };

  // ============================
  // SUBTOTAL
  // ============================

  const subtotal = cart.reduce(
    (sum, item) =>
      sum +
      item.product.price *
        item.quantity,
    0
  );

  // ============================
  // DISCOUNT
  // ============================

  const safeDiscount = Math.min(
    subtotal,
    Math.max(
      0,
      Number.isFinite(discount)
        ? Math.round(discount)
        : 0
    )
  );

  // ============================
  // VAT
  // ============================

  const taxableAmount =
    subtotal - safeDiscount;

  const vatRate = settings.vatRate;

  const vat = Math.round(
    (taxableAmount * vatRate) / 100
  );

  const total =
    taxableAmount + vat;

  const itemCount = cart.reduce(
    (sum, item) =>
      sum + item.quantity,
    0
  );

  // ============================
  // CHECKOUT
  // ============================

  const monthlyError = (
    customerId: string
  ): string | null => {
    for (const { product, quantity } of cart) {
      const pkg = products.find((p) => p.id === product.id);
      if (pkg?.packageType !== "monthly") continue;

      if (customerId === "walkin") {
        return `Package ລາຍເດືອນ "${pkg.name}" ຕ້ອງເລືອກລູກຄ້າ`;
      }

      const since =
        Date.now() - (pkg.cycleDays ?? 30) * 86_400_000;

      const used = movements
        .filter(
          (m) =>
            m.type === "sale" &&
            m.productId === pkg.id &&
            m.customerId === customerId &&
            new Date(m.date).getTime() >= since
        )
        .reduce((sum, m) => sum + Math.abs(m.quantity), 0);

      const allowed = pkg.usesPerCycle ?? 1;

      if (used + quantity > allowed) {
        return `"${pkg.name}" ໃຊ້ໄດ້ ${allowed} ຄັ້ງ / ${pkg.cycleDays ?? 30} ວັນ (ໃຊ້ໄປແລ້ວ ${used})`;
      }
    }

    return null;
  };

  const checkout = (
    payment: PaymentInput,
    cashier = ""
  ): true | string => {

    if (!cart.length) {
      return "ບໍ່ມີສິນຄ້າໃນກະຕ່າ";
    }

    if (!isStockValid(cart)) {
      return "ສິນຄ້າໃນສາງ ຫຼື ຈຳນວນ Package ບໍ່ພຽງພໍ";
    }

    const packageError = monthlyError(payment.customerId);

    if (packageError) {
      return packageError;
    }

    const result = calculatePayment(
      total,
      payment
    );

    if (!result.valid) {
      return "ກະລຸນາກວດສອບຂໍ້ມູນການຊຳລະ";
    }

    const isDebt =
      payment.paymentType === "debt";

    const isCredit =
      payment.paymentType !== "full";

    const usesCash =
      !isDebt &&
      payment.paymentMethod !== "transfer";

    const usesTransfer =
      !isDebt &&
      payment.paymentMethod !== "cash";

    // ==========================
    // CREATE RECEIPT
    // ==========================

    const newReceipt: Receipt = {

      id: nextReceiptId(),

      date: new Date().toISOString(),

      customerId: payment.customerId,

      items: cart.map((item) => ({
        ...item,

        product: {
          ...item.product,

          ...(item.product.items
            ? {
                items:
                  item.product.items.map(
                    (component) => ({
                      ...component,
                    })
                  ),
              }
            : {}),
        },
      })),

      // Price

      subtotal,
      discount: safeDiscount,
      vatRate,
      vat,
      total,

      // Payment

      paymentType: payment.paymentType,

      paymentMethod: payment.paymentMethod,

      paymentStatus: result.paymentStatus,

      // Currency

      currency: usesCash
        ? payment.currency
        : "LAK",

      exchangeRate:
        usesCash &&
        payment.currency !== "LAK"
          ? payment.exchangeRate
          : 1,

      // Cash

      cashAmount: usesCash
        ? payment.cashAmount
        : 0,

      cashLAK: result.cashLAK,

      // Transfer

      transferAmount: result.transferLAK,

      // Summary

      received: result.received,

      change: result.change,

      balance: result.balance,

      // Due Date

      dueDate: isCredit
        ? payment.dueDate
        : undefined,

      // Payment Proof

      proofName: usesTransfer
        ? payment.proofName
        : undefined,

      proofImage: usesTransfer
        ? payment.proofImage
        : undefined,
    };

    // ==========================
    // DEDUCT STOCK
    // ==========================

    const required =
      getRequiredStock(cart);

    const packageLines = cart
      .filter((item) => item.product.type === "package")
      .map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        unitPrice: item.product.price,
      }));

    recordSale(
      newReceipt.id,
      [
        ...Object.entries(required).map(
          ([id, quantity]) => ({
            productId: Number(id),
            quantity,
            unitPrice:
              products.find(
                (p) => p.id === Number(id)
              )?.price ?? 0,
          })
        ),
        ...packageLines,
      ],
      payment.customerId
    );

    // ==========================
    // SAVE RECEIPT
    // ==========================

    addSale(newReceipt, cashier);
    setReceipt(newReceipt);

    clearCart();

    return true;
  };

  // ============================
  // RETURN
  // ============================

  const setPriceLevel = (level: PriceLevel) => {
    setPriceLevelState(level);
    setCart((prev) =>
      prev.map((item) => ({
        ...item,
        product: pricedAt(item.product, level),
      }))
    );
  };

  return {
    products: saleProducts,
    priceLevel,
    setPriceLevel,
    cart,

    discount,
    safeDiscount,
    setDiscount,

    subtotal,
    taxableAmount,
    vatRate,
    vat,
    total,
    itemCount,

    receipt,
    setReceipt,

    getAvailableStock,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,

    checkout,
  };
}
