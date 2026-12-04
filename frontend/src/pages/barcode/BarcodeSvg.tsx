import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";
import { prefersReducedMotion } from "./useBarcodeRoll";

const isEan13 = (value: string) => {
  if (!/^\d{13}$/.test(value)) return false;
  const sum = [...value.slice(0, 12)].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(value[12]);
};

const SVG_NS = "http://www.w3.org/2000/svg";

/** Bars grow up from the left, then a red scanner laser sweeps across. */
function playDraw(svg: SVGSVGElement) {
  const width = parseFloat(svg.getAttribute("width") ?? "0");
  const height = parseFloat(svg.getAttribute("height") ?? "0");
  if (!width || !height) return;

  const bars = [...svg.querySelectorAll("rect")].filter((r) => r.style.fill !== "transparent" && r.getAttribute("fill") !== "transparent");
  const spread = 420;
  bars.forEach((bar, i) => {
    bar.style.transformBox = "fill-box";
    bar.style.transformOrigin = "50% 100%";
    bar.animate(
      [
        { transform: "scaleY(0)", opacity: 0 },
        { transform: "scaleY(1.15)", opacity: 1, offset: 0.7 },
        { transform: "scaleY(1)", opacity: 1 },
      ],
      { duration: 300, delay: (i / Math.max(1, bars.length - 1)) * spread, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" }
    );
  });

  svg.querySelectorAll("text").forEach((text) =>
    text.animate([{ opacity: 0, transform: "translateY(3px)" }, { opacity: 1, transform: "none" }], {
      duration: 250,
      delay: spread + 150,
      fill: "backwards",
    })
  );

  const laser = document.createElementNS(SVG_NS, "g");
  laser.setAttribute("pointer-events", "none");
  const glow = document.createElementNS(SVG_NS, "rect");
  Object.entries({ x: "-6", y: "-2", width: "8", height: String(height + 4), fill: "#EF4444", opacity: "0.18" }).forEach(([k, v]) =>
    glow.setAttribute(k, v)
  );
  const beam = document.createElementNS(SVG_NS, "rect");
  Object.entries({ x: "0", y: "-2", width: "1.6", height: String(height + 4), fill: "#EF4444" }).forEach(([k, v]) => beam.setAttribute(k, v));
  laser.append(glow, beam);
  svg.append(laser);

  laser
    .animate(
      [
        { transform: "translateX(0)", opacity: 0 },
        { opacity: 1, offset: 0.1 },
        { transform: `translateX(${width}px)`, opacity: 1, offset: 0.85 },
        { transform: `translateX(${width}px)`, opacity: 0 },
      ],
      { duration: spread + 380, delay: 120, easing: "ease-in-out", fill: "both" }
    )
    .finished.then(() => laser.remove(), () => laser.remove());
}

export default function BarcodeSvg({
  value,
  height = 34,
  width = 1.3,
  showText = false,
  className = "",
  animateKey = 0,
}: {
  value: string;
  height?: number;
  width?: number;
  showText?: boolean;
  className?: string;
  /** Bump this number to play the "draw" animation on the current value. */
  animateKey?: number;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const played = useRef(animateKey);
  const lastValue = useRef(value);

  useEffect(() => {
    // Only animate when a new code actually landed, not when the key just started being passed in.
    const fresh = animateKey > played.current && value !== lastValue.current;
    played.current = animateKey;
    lastValue.current = value;
    if (!ref.current || !value) return;
    const options = { height, width, displayValue: showText, margin: 0, fontSize: 11, background: "transparent" };
    try {
      JsBarcode(ref.current, value, { ...options, format: isEan13(value) ? "EAN13" : "CODE128" });
    } catch {
      // Characters Code 128 can't encode: draw nothing rather than crash.
      ref.current.innerHTML = "";
      return;
    }
    if (fresh && !prefersReducedMotion()) playDraw(ref.current);
  }, [value, height, width, showText, animateKey]);

  if (!value) return <span className="text-[11px] text-slate-300">—</span>;
  return <svg ref={ref} className={`max-w-full overflow-visible ${className}`} role="img" aria-label={`Barcode ${value}`} />;
}
