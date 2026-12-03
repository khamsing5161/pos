import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

const isEan13 = (value: string) => {
  if (!/^\d{13}$/.test(value)) return false;
  const sum = [...value.slice(0, 12)].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(value[12]);
};

export default function BarcodeSvg({
  value,
  height = 34,
  width = 1.3,
  showText = false,
  className = "",
}: {
  value: string;
  height?: number;
  width?: number;
  showText?: boolean;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ref.current || !value) return;
    const options = { height, width, displayValue: showText, margin: 0, fontSize: 11, background: "transparent" };
    try {
      JsBarcode(ref.current, value, { ...options, format: isEan13(value) ? "EAN13" : "CODE128" });
    } catch {
      // Characters Code 128 can't encode: draw nothing rather than crash.
      ref.current.innerHTML = "";
    }
  }, [value, height, width, showText]);

  if (!value) return <span className="text-[11px] text-slate-300">—</span>;
  return <svg ref={ref} className={`max-w-full ${className}`} role="img" aria-label={`Barcode ${value}`} />;
}
