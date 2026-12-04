import { useEffect, useRef, useState } from "react";
import { generateBarcode } from "../package/utils";

const DURATION = 650;
const TICK = 40;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const randomDigits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

/**
 * Generates a new barcode with a slot-machine effect: the digits spin and lock in from
 * left to right before landing on the real (valid) code.
 * `doneKey` goes up each time a code lands, so previews can play their "draw" animation.
 */
export default function useBarcodeRoll(setValue: (value: string) => void) {
  const [rolling, setRolling] = useState(false);
  const [doneKey, setDoneKey] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  /** Attach to the input: it glows orange when the code lands. */
  const flashRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const generate = () => {
    window.clearInterval(timer.current);
    const final = generateBarcode();

    const land = () => {
      window.clearInterval(timer.current);
      setValue(final);
      setRolling(false);
      setDoneKey((k) => k + 1);
      if (!prefersReducedMotion())
        flashRef.current?.animate(
          [
            { boxShadow: "0 0 0 0 rgb(249 115 22 / 0.6)", transform: "scale(1.03)" },
            { boxShadow: "0 0 0 10px rgb(249 115 22 / 0)", transform: "scale(1)" },
          ],
          { duration: 600, easing: "ease-out" }
        );
    };

    if (prefersReducedMotion()) return land();

    const start = performance.now();
    setRolling(true);
    setValue(randomDigits(final.length));
    timer.current = window.setInterval(() => {
      const t = (performance.now() - start) / DURATION;
      if (t >= 1) return land();
      const locked = Math.floor(t * final.length);
      setValue(final.slice(0, locked) + randomDigits(final.length - locked));
    }, TICK);
  };

  /** Cancel a roll in progress (e.g. the edit was closed). */
  const stop = () => {
    window.clearInterval(timer.current);
    setRolling(false);
  };

  return { generate, stop, rolling, doneKey, flashRef };
}
