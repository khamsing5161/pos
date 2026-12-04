export type CarMode = "idle" | "leaving" | "arriving";

const CARBON = "#111827";

export interface Paint {
  body: string;
  highlight: string;
  shade: string;
}

export const ORANGE: Paint = { body: "#F97316", highlight: "#FDBA74", shade: "#C2410C" };

/** Wedge supercar, facing right (the way it drives). Shared by the empty cart and the dashboard race. */
export function SuperCar({ paint = ORANGE, className = "h-auto w-full overflow-visible" }: { paint?: Paint; className?: string }) {
  const wheel = (cx: number) => (
    <g className="car-wheel" style={{ transformOrigin: `${cx}px 40px` }}>
      <circle cx={cx} cy={40} r={10} fill="#0B0F17" />
      <circle cx={cx} cy={40} r={7.2} fill="#1F2937" />
      {[0, 72, 144, 216, 288].map((deg) => (
        <path
          key={deg}
          d={`M${cx - 1.3} 40 L${cx - 0.9} 33.2 L${cx + 0.9} 33.2 L${cx + 1.3} 40 Z`}
          fill="#0B0F17"
          transform={`rotate(${deg} ${cx} 40)`}
        />
      ))}
      <circle cx={cx} cy={40} r={1.8} fill="#374151" />
    </g>
  );

  // Orange brake caliper peeking through the spokes (does not spin).
  const caliper = (cx: number) => <path d={`M${cx - 5.5} 36 A6.8 6.8 0 0 1 ${cx - 1} 33.3`} stroke={paint.body} strokeWidth={2.4} fill="none" />;

  return (
    <svg viewBox="-26 0 188 54" className={className} aria-hidden>
      {/* shadow */}
      <ellipse cx="80" cy="50.5" rx="78" ry="2.4" fill="#0F172A" opacity="0.12" />

      {/* speed streaks (while driving) */}
      <g className="car-speed" stroke="#94A3B8" strokeLinecap="round">
        <path d="M-24 14 H-4" strokeWidth="1.4" />
        <path d="M-20 24 H0" strokeWidth="2" />
        <path d="M-26 33 H-8" strokeWidth="1.6" />
        <path d="M-16 41 H-2" strokeWidth="1.2" />
      </g>

      <g className="car-body">
        {/* rear wing */}
        <path d="M17 20 L15 12.5 M25 18.5 L23.5 12" stroke={CARBON} strokeWidth="1.8" />
        <path d="M3 11 L31 9.6 L31.5 12 L5 13.6 Z" fill={CARBON} />

        {/* wheel wells */}
        <circle cx="36" cy="40" r="12.2" fill={CARBON} />
        <circle cx="124" cy="40" r="12.2" fill={CARBON} />

        {/* body */}
        <path
          d="M158 34 Q151 29.5 133 26.5 L110 21.5 Q97 11 82 9.6 L66 9.6 Q51 10.5 38 17 L16 21 L7 23 L4.5 31 L7 40 L23.6 40 A12.4 12.4 0 0 1 48.4 40 L111.6 40 A12.4 12.4 0 0 1 136.4 40 L156 40 Q159.5 38 158 34 Z"
          fill={paint.body}
        />

        {/* shoulder highlight + lower shade */}
        <path d="M128 27 Q100 22.5 70 22.5 Q50 22.8 30 21.5" stroke={paint.highlight} strokeWidth="1.1" fill="none" opacity="0.9" />
        <path d="M50 36 L110 36" stroke={paint.shade} strokeWidth="1" opacity="0.6" />

        {/* glass */}
        <path d="M107 21.6 Q96 13 83 11.8 L68 11.8 Q59 12.3 52 15.6 L57 21.8 Z" fill={CARBON} />
        <path d="M86 12.2 L84 21.7" stroke={paint.body} strokeWidth="1.6" />
        <path d="M100 16.5 L95 20.5" stroke="white" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />

        {/* engine cover louvres */}
        <path d="M30 17.4 L48 13.2 M27 18.6 L45 14.6 M24 19.6 L42 15.8" stroke={CARBON} strokeWidth="0.9" opacity="0.8" />

        {/* big side air scoop */}
        <path d="M73 24.5 L54 22.5 Q47.5 30 51.5 37 L61 37 Q58.5 30 73 24.5 Z" fill={CARBON} />

        {/* mirror */}
        <path d="M101 20.5 L106.5 18.6 L107.5 20.6 L102.5 21.6 Z" fill={CARBON} />

        {/* side skirt, front splitter, rear diffuser */}
        <path d="M49 40 L111 40 L108.5 37.6 L52 37.6 Z" fill={CARBON} />
        <path d="M137 40 L157 40 L159 38.2 L141 38.2 Z" fill={CARBON} />
        <path d="M140 33.5 L152 32 L150 35.5 L141 36 Z" fill={CARBON} />
        <path d="M4.5 32 L17 32.5 L15 40 L7 40 Z" fill={CARBON} />

        {/* lights */}
        <path d="M137 28.6 L151 30.6" stroke="#FEF9C3" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M6 24.6 L13 23.2" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {wheel(36)}
      {wheel(124)}
      {caliper(36)}
      {caliper(124)}

      {/* exhaust puffs (while driving) */}
      <g className="car-puffs" fill="#CBD5E1">
        <circle cx="2" cy="36" r="3" />
        <circle cx="-2" cy="33" r="2.2" />
      </g>
    </svg>
  );
}

export default function CartCar({ mode }: { mode: CarMode }) {
  return (
    <div className={`cart-car cart-car--${mode} flex flex-col items-center`}>
      <div className="relative w-52 overflow-visible">
        <div className="car-move">
          <SuperCar />
        </div>
        {/* road */}
        <div className="car-road mt-0.5 h-0.5 w-full rounded-full" />
      </div>

      <p className="car-text mt-4 text-sm font-medium text-slate-400">ຍັງບໍ່ມີສິນຄ້າ</p>
      <p className="car-text mt-1 text-center text-xs text-slate-400">ເລືອກສິນຄ້າເພື່ອເລີ່ມການຂາຍ</p>
    </div>
  );
}
