
import { useState } from "react";

import {
  products as initialProducts,
} from "../data/products";

import {
  calculatePayment,
} from "../types/pos.types";

import type {
  Product,
  CartItem,
  Receipt,
  PaymentInput,
} from "../types/pos.types";

const VAT_RATE = 0.1;

export default function usePOS() {

  // ============================
  // STATE
  // ============================

  const [products, setProducts] =
    useState<Product[]>(initialProducts);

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

      if (!currentProduct.items?.length) {
        return 0;
      }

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
            product: currentProduct,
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

  const vat = Math.round(
    taxableAmount * VAT_RATE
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

  const checkout = (
    payment: PaymentInput
  ): boolean => {

    if (!cart.length) {
      return false;
    }

    if (!isStockValid(cart)) {
      return false;
    }

    const result = calculatePayment(
      total,
      payment
    );

    if (!result.valid) {
      return false;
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

      id: `INV-${crypto
        .randomUUID()
        .slice(0, 8)
        .toUpperCase()}`,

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
    };

    // ==========================
    // DEDUCT STOCK
    // ==========================

    const required =
      getRequiredStock(cart);

    setProducts((prev) =>
      prev.map((product) =>
        product.type === "product"
          ? {
              ...product,

              stock:
                product.stock -
                (required[product.id] || 0),
            }
          : product
      )
    );

    // ==========================
    // SAVE RECEIPT
    // ==========================

    setReceipt(newReceipt);

    clearCart();

    return true;
  };

  // ============================
  // RETURN
  // ============================

  return {
    products,
    cart,

    discount,
    safeDiscount,
    setDiscount,

    subtotal,
    taxableAmount,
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
