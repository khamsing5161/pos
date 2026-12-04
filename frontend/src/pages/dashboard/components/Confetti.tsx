import { useMemo } from "react";
import type { CSSProperties } from "react";

const PALETTE = ["#F97316", "#FACC15", "#22C55E", "#3B82F6", "#EC4899", "#A855F7", "#F8FAFC"];

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * One-shot confetti: two party-popper cannons fire from the bottom corners, then a rain
 * falls from the top. Remount (change `key`) to fire again.
 */
export default function Confetti({ accent }: { accent: string }) {
  const pieces = useMemo(() => {
    const colors = [...PALETTE, accent, accent, accent];
    const pick = () => colors[Math.floor(Math.random() * colors.length)];
    const shape = () => (Math.random() < 0.3 ? "9999px" : "1px");

    const cannon = (side: "left" | "right") =>
      Array.from({ length: 34 }, () => {
        const dir = side === "left" ? 1 : -1;
        return {
          className: "confetti-pop",
          style: {
            [side]: "2%",
            bottom: "4px",
            width: rand(5, 9),
            height: rand(8, 13),
            background: pick(),
            borderRadius: shape(),
            "--dx": `${dir * rand(60, 420)}px`,
            "--dy": `${-rand(110, 200)}px`,
            "--rot": `${rand(-900, 900)}deg`,
            animationDelay: `${rand(0, 0.25)}s`,
            animationDuration: `${rand(1.8, 2.8)}s`,
          } as CSSProperties,
        };
      });

    const rain = Array.from({ length: 60 }, () => ({
      className: "confetti-rain",
      style: {
        left: `${rand(0, 100)}%`,
        top: "-14px",
        width: rand(5, 8),
        height: rand(8, 12),
        background: pick(),
        borderRadius: shape(),
        "--sway": `${rand(-40, 40)}px`,
        "--rot": `${rand(-720, 720)}deg`,
        animationDelay: `${rand(0.3, 1.6)}s`,
        animationDuration: `${rand(2.2, 3.4)}s`,
      } as CSSProperties,
    }));

    return [...cannon("left"), ...cannon("right"), ...rain];
  }, [accent]);

  return (
    <div className="confetti pointer-events-none absolute inset-0 z-40 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span key={i} className={`absolute ${p.className}`} style={p.style} />
      ))}
    </div>
  );
}
