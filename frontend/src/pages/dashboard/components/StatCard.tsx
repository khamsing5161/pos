import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

import { useCountUp } from "../data/dashboardData";

interface StatCardProps {
  title: string;
  value: number;
  format: (value: number) => string;
  description: string;
  icon: LucideIcon;
  /** Tailwind text colour for the icon and accents. */
  color: string;
  iconBg: string;
  /** Stroke colour for the sparkline. */
  stroke?: string;
  /** Percent change vs. the previous period; null hides the chip. */
  change?: number | null;
  spark?: number[];
  to?: string;
  delay?: number;
}

function Sparkline({ values, stroke, delay }: { values: number[]; stroke: string; delay: number }) {
  const w = 120;
  const h = 36;
  const max = Math.max(...values, 1);
  const step = w / Math.max(values.length - 1, 1);
  const pts = values.map((v, i) => [i * step, h - 3 - (v / max) * (h - 6)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;
  const id = `spark-${stroke.replace("#", "")}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-28" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.25" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} className="reveal" style={{ ["--d" as string]: `${delay + 500}ms` }} />
      <path
        d={line}
        pathLength={1}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="draw-line"
        style={{ ["--d" as string]: `${delay + 200}ms` }}
      />
    </svg>
  );
}

export default function StatCard({
  title,
  value,
  format,
  description,
  icon: Icon,
  color,
  iconBg,
  stroke = "#F97316",
  change,
  spark,
  to,
  delay = 0,
}: StatCardProps) {
  const shown = useCountUp(value, 1300, delay);
  const up = (change ?? 0) >= 0;

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <div
          className={`wiggle flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${iconBg} ${color}`}
        >
          <Icon size={23} strokeWidth={1.8} />
        </div>
      </div>

      <h2 className="mt-3 break-words text-2xl font-bold tracking-tight text-primary tabular-nums">{format(shown)}</h2>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="min-w-0 space-y-1.5">
          {change != null && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                up ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
              }`}
            >
              {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {up ? "+" : ""}
              {change.toFixed(1)}%
            </span>
          )}
          <p className="truncate text-xs text-slate-500">{description}</p>
        </div>

        {spark && spark.some((v) => v > 0) && <Sparkline values={spark} stroke={stroke} delay={delay} />}
      </div>
    </>
  );

  const cls = "lift group reveal block rounded-2xl border border-slate-200 bg-white p-5 hover:border-orange-300";
  const style = { ["--d" as string]: `${delay}ms` };

  return to ? (
    <Link to={to} className={cls} style={style}>
      {body}
    </Link>
  ) : (
    <div className={cls} style={style}>
      {body}
    </div>
  );
}
