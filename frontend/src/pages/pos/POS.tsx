
import { useEffect, useState } from "react";

import {
  PackageSearch,
  X,
} from "lucide-react";

import usePOS from "./hooks/usePOS";
import useCustomers from "../customers/useCustomers";
import useSettings from "../settings/useSettings";

import ProductFilter from "./components/ProductFilter";
import ProductFormModal from "../inventory/components/ProductFormModal";
import ProductCard from "./components/ProductCard";
import Cart from "./components/Cart";
import PaymentModal from "./components/PaymentModal";
import ReceiptModal from "./components/ReceiptModal";

import type { Product } from "./types/pos.types";


export default function POS() {
  const pos = usePOS();

  // ==============================
  // FILTER STATE
  // ==============================

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [brand, setBrand] = useState("All");
  const [model, setModel] = useState("All");

  // ==============================
  // CUSTOMER STATE
  // ==============================

  const [customerId, setCustomerId] =
    useState("walkin");

  const { findCustomer } = useCustomers();
  // No login system yet, so every sale is recorded under the cashier set in settings.
  const { settings } = useSettings();

  const customerLevel =
    findCustomer(customerId)?.priceLevel ?? "retail";

  // Re-price only when the level changes; pos.setPriceLevel is recreated every render.
  useEffect(() => {
    pos.setPriceLevel(customerLevel);
  }, [customerLevel]);

  // ==============================
  // PAYMENT STATE
  // ==============================

  const [showPayment, setShowPayment] =
    useState(false);

  const [message, setMessage] = useState("");

  const [addingProduct, setAddingProduct] =
    useState(false);

  // ==============================
  // AVAILABLE MODELS
  // ==============================

  const models = Array.from(
    new Set(
      pos.products
        .filter(
          (product) =>
            brand === "All" ||
            product.brand === brand
        )
        .map((product) => product.model)
        .filter(
          (value) =>
            Boolean(value) && value !== "All"
        )
    )
  );

  // ==============================
  // FILTER PRODUCTS
  // ==============================

  const keyword = search.trim().toLowerCase();

  const filteredProducts = pos.products.filter(
    (product) => {
      const matchesSearch = [
        product.name,
        product.sku,
        product.barcode,
        product.oem,
        (product as { partsNumber?: string }).partsNumber,
        product.brand,
        product.model,
      ].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(keyword)
      );

      const matchesCategory =
        category === "All" ||
        product.category === category;

      const matchesBrand =
        brand === "All" ||
        product.brand === brand;

      const matchesModel =
        model === "All" ||
        product.model === model;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesBrand &&
        matchesModel
      );
    }
  );

  // ==============================
  // RESET FILTERS
  // ==============================

  const resetFilters = () => {
    setSearch("");
    setCategory("All");
    setBrand("All");
    setModel("All");
    setMessage("");
  };

  // ==============================
  // CHANGE BRAND
  // ==============================

  const handleBrandChange = (value: string) => {
    setBrand(value);
    setModel("All");
  };

  // ==============================
  // ADD TO CART
  // ==============================

  const handleAdd = (product: Product) => {
    const success = pos.addToCart(product);

    setMessage(
      success
        ? ""
        : "ຈຳນວນສິນຄ້າໃນສາງບໍ່ພຽງພໍ"
    );
  };

  // ==============================
  // SCAN BARCODE
  // ==============================

  const handleScan = () => {
    const code = search.trim().toLowerCase();

    if (!code) return;

    const product = pos.products.find(
      (item) =>
        String(item.barcode ?? "")
          .toLowerCase() === code ||
        String(item.sku ?? "")
          .toLowerCase() === code
    );

    if (!product) {
      setMessage("ບໍ່ພົບລະຫັດສິນຄ້າ");
      return;
    }

    const success = pos.addToCart(product);

    if (success) {
      setSearch("");
      setMessage("");
    } else {
      setMessage(
        "ຈຳນວນສິນຄ້າໃນສາງບໍ່ພຽງພໍ"
      );
    }
  };

  // ==============================
  // UPDATE QUANTITY
  // ==============================

  const handleQuantity = (
    id: number,
    quantity: number
  ) => {
    const success = pos.updateQuantity(
      id,
      quantity
    );

    setMessage(
      success
        ? ""
        : "ຈຳນວນສິນຄ້າໃນສາງບໍ່ພຽງພໍ"
    );
  };

  // ==============================
  // CLEAR CART
  // ==============================

  const handleClearCart = () => {
    pos.clearCart();
    setCustomerId("walkin");
    setMessage("");
  };

  // ==============================
  // OPEN PAYMENT
  // ==============================

  const handleOpenPayment = () => {
    if (!pos.cart.length) return;

    setMessage("");
    setShowPayment(true);
  };

  // ==============================
  // RENDER
  // ==============================

  return (
    <div className="min-w-0 space-y-5">

      {/* ERROR MESSAGE */}

      {message && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
        >
          <span>{message}</span>

          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Close message"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* MAIN POS LAYOUT */}

      <div
        className="
          grid grid-cols-1
          items-start gap-5
          xl:grid-cols-[minmax(0,1fr)_480px]
          2xl:grid-cols-[minmax(0,1fr)_minmax(550px,42%)]
        "
      >

        {/* PRODUCT SECTION */}

        <div className="min-w-0 space-y-4">

          {/* PRODUCT FILTER */}

          <ProductFilter
            search={search}
            setSearch={setSearch}
            category={category}
            setCategory={setCategory}
            brand={brand}
            setBrand={handleBrandChange}
            model={model}
            setModel={setModel}
            models={models}
            onScan={handleScan}
            priceLevel={pos.priceLevel}
            onPriceLevel={pos.setPriceLevel}
            onAddProduct={() => setAddingProduct(true)}
          />

          {addingProduct && (
            <ProductFormModal onClose={() => setAddingProduct(false)} />
          )}

          {/* PRODUCT HEADER */}

          <div className="flex items-center justify-between">

            <h2 className="font-bold text-[#14243A]">
              ລາຍການສິນຄ້າ
            </h2>

            <span className="text-xs text-slate-500">
              {filteredProducts.length} ລາຍການ
            </span>

          </div>

          {/* PRODUCT GRID */}

          {filteredProducts.length > 0 ? (
            <div
              className="
                grid grid-cols-1 gap-3
                sm:grid-cols-2
                md:grid-cols-3
                xl:grid-cols-2
                2xl:grid-cols-3
              "
            >
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  availableStock={
                    pos.getAvailableStock(product)
                  }
                  onAdd={handleAdd}
                />
              ))}
            </div>
          ) : (

            /* EMPTY PRODUCT */

            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-20 text-slate-400">

              <PackageSearch
                size={50}
                strokeWidth={1.2}
              />

              <p className="mt-4 text-sm">
                ບໍ່ພົບສິນຄ້າ
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 text-sm font-semibold text-[#F97316]"
              >
                ລ້າງການຄົ້ນຫາ
              </button>

            </div>
          )}

        </div>

        {/* CART SECTION */}

        <div className="min-w-0 xl:sticky xl:top-24">

          <Cart
            cart={pos.cart}
            subtotal={pos.subtotal}
            discount={pos.safeDiscount}
            vat={pos.vat}
            total={pos.total}
            itemCount={pos.itemCount}

            customerId={customerId}
            onCustomerChange={setCustomerId}

            getAvailableStock={
              pos.getAvailableStock
            }
            holdCar={Boolean(pos.receipt)}

            onQuantity={handleQuantity}

            onRemove={(id) => {
              pos.removeFromCart(id);
              setMessage("");
            }}

            onClear={handleClearCart}

            onPayment={handleOpenPayment}
          />

        </div>

      </div>

      {/* PAYMENT MODAL */}

      {showPayment && (
        <PaymentModal
          cart={pos.cart}
          subtotal={pos.subtotal}
          discount={pos.safeDiscount}
          vat={pos.vat}
          total={pos.total}

          customerId={customerId}
          cashierName={settings.cashier}

          onDiscount={pos.setDiscount}
          onCustomerChange={setCustomerId}

          onClose={() => {
            setShowPayment(false);
          }}

          onConfirm={(payment) => {

            const success =
              pos.checkout(payment, settings.cashier);

            if (success === true) {
              setShowPayment(false);
              setCustomerId("walkin");
              setMessage("");
            }

            return success;
          }}
        />
      )}

      {/* RECEIPT MODAL */}

      {pos.receipt && (
        <ReceiptModal
          receipt={pos.receipt}
          onClose={() =>
            pos.setReceipt(null)
          }
        />
      )}

    </div>
  );
}
