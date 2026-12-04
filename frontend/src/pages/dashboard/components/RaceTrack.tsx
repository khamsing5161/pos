import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Check, Crown, Flag, Pencil, Play, RotateCcw, Trophy } from "lucide-react";

import { ORANGE, SuperCar, type Paint } from "../../pos/components/CartCar";
import Confetti from "./Confetti";

const CARS: { name: string; paint: Paint; dot: string }[] = [
  { name: "ສົ້ມ", paint: ORANGE, dot: "bg-orange-500" },
  { name: "ຟ້າ", paint: { body: "#2563EB", highlight: "#93C5FD", shade: "#1E3A8A" }, dot: "bg-blue-600" },
  { name: "ຂຽວ", paint: { body: "#16A34A", highlight: "#86EFAC", shade: "#14532D" }, dot: "bg-green-600" },
  { name: "ເຫຼືອງ", paint: { body: "#EAB308", highlight: "#FEF08A", shade: "#854D0E" }, dot: "bg-yellow-500" },
];

const DISTANCES = [200, 400, 800, 1000] as const;
type Distance = (typeof DISTANCES)[number];
/** Rough race length (s) per distance; the track is one visible width per 100 m. */
const SECONDS: Record<Distance, number> = { 200: 6, 400: 9, 800: 14, 1000: 17 };
const STORE_KEY = "flowpos-race-v1";
const MAX_NAME = 16;
const START_X = 36; // px: where the cars' rear sits on the grid (after the lane number)
const FINISH_FROM_END = 0.14; // finish line, as a share of one screen from the end of the track
const MEDALS = ["🥇", "🥈", "🥉", "4"];

interface RaceSettings {
  meters: Distance;
  names: string[];
}

const loadSettings = (): RaceSettings => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    return {
      meters: DISTANCES.includes(saved.meters) ? saved.meters : 400,
      names: CARS.map((_, i) => (typeof saved.names?.[i] === "string" ? saved.names[i].slice(0, MAX_NAME) : "")),
    };
  } catch {
    return { meters: 400, names: CARS.map(() => "") };
  }
};

type Phase = "idle" | "countdown" | "racing" | "done";
interface Result {
  car: number;
  time: number;
}

export default function RaceTrack({ delay = 0 }: { delay?: number }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState(3);
  const [results, setResults] = useState<Result[]>([]);
  const [viewW, setViewW] = useState(0);
  const [raceNo, setRaceNo] = useState(0); // remounts the confetti each race
  const [settings, setSettings] = useState(loadSettings);
  const [editingNames, setEditingNames] = useState(false);
  const { meters, names } = settings;

  const trackRef = useRef<HTMLElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const carRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const frame = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(settings));
    } catch {
      // storage blocked: settings just last for this visit
    }
  }, [settings]);

  /** The driver's name, or the car's colour when no name was given. */
  const driver = (i: number) => names[i].trim() || `ລົດ${CARS[i].name}`;

  const worldW = viewW * (meters / 100);
  const finishX = worldW - viewW * FINISH_FROM_END;
  const startLineX = (carW: number) => START_X + carW + 3;

  // Track width decides the world size; re-measure on resize (only matters before a race).
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => setViewW(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    []
  );

  const carWidth = () => (carRefs.current[0]?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 112;

  const draw = (xs: number[], cam: number) => {
    if (worldRef.current) worldRef.current.style.transform = `translateX(${-cam}px)`;
    const carW = carWidth();
    const span = finishX - carW - START_X;
    xs.forEach((x, i) => {
      const car = carRefs.current[i];
      if (car) car.style.transform = `translateX(${x}px)`;
      const dot = dotRefs.current[i];
      if (dot) dot.style.left = `${Math.min(100, Math.max(0, ((x - START_X) / span) * 100))}%`;
    });
  };

  const run = () => {
    if (!viewW) return;
    const carW = carWidth();
    const stopX = worldW - carW - (viewW < 640 ? 30 : 70);
    const maxCam = worldW - viewW;
    const base = (finishX - carW - START_X) / SECONDS[meters];

    // Each car gets a little "talent", then its target speed keeps changing so the lead swaps.
    const cars = CARS.map(() => ({
      x: START_X,
      v: 0,
      target: 0,
      nextChange: 0,
      talent: 0.95 + Math.random() * 0.1,
      done: false,
    }));
    const finished: Result[] = [];
    let cam = 0;
    let startTime = 0;
    let last = 0;

    const tick = (now: number) => {
      if (!startTime) startTime = last = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      cars.forEach((car, i) => {
        if (!car.done) {
          if (now >= car.nextChange) {
            car.target = base * car.talent * (0.72 + Math.random() * 0.6);
            car.nextChange = now + 300 + Math.random() * 700;
          }
          car.v += (car.target - car.v) * Math.min(1, dt * 2.5);
          car.x += car.v * dt;
          if (car.x + carW >= finishX) {
            car.done = true;
            finished.push({ car: i, time: (now - startTime) / 1000 });
            setResults([...finished]);
          }
        } else {
          car.v *= Math.max(0, 1 - dt * 4); // brake after the line
          car.x += car.v * dt;
        }
        car.x = Math.min(car.x, stopX);
      });

      // Camera follows the leader, keeping it ahead of centre so the chasers stay in view.
      const leader = Math.max(...cars.map((c) => c.x));
      const target =
        finished.length === CARS.length ? maxCam : Math.min(maxCam, Math.max(0, leader + carW - viewW * 0.68));
      cam += (target - cam) * Math.min(1, dt * 6);
      draw(cars.map((c) => c.x), cam);

      if (finished.length === CARS.length && cars.every((c) => c.v < 4 || c.x >= stopX) && maxCam - cam < 1) {
        setPhase("done");
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };

    frame.current = requestAnimationFrame(tick);
  };

  const start = () => {
    if (phase === "countdown" || phase === "racing") return;
    cancelAnimationFrame(frame.current);
    draw(CARS.map(() => START_X), 0);
    setResults([]);
    setRaceNo((n) => n + 1);
    setCount(3);
    setPhase("countdown");
    timers.current = [
      window.setTimeout(() => setCount(2), 700),
      window.setTimeout(() => setCount(1), 1400),
      window.setTimeout(() => {
        setCount(0);
        setPhase("racing");
        run();
      }, 2100),
    ];
  };

  const reset = () => {
    cancelAnimationFrame(frame.current);
    timers.current.forEach((t) => window.clearTimeout(t));
    draw(CARS.map(() => START_X), 0);
    setResults([]);
    setPhase("idle");
  };

  // A new distance changes the track, so the cars go back to the grid.
  const chooseDistance = (m: Distance) => {
    if (m === meters) return;
    reset();
    setSettings((s) => ({ ...s, meters: m }));
  };

  const setName = (i: number, value: string) =>
    setSettings((s) => ({ ...s, names: s.names.map((n, k) => (k === i ? value.slice(0, MAX_NAME) : n)) }));

  const rankOf = (car: number) => results.findIndex((r) => r.car === car);
  const winnerIndex = results[0]?.car;
  const winner = winnerIndex === undefined ? null : CARS[winnerIndex];
  const busy = phase === "countdown" || phase === "racing";
  const ready = phase === "idle" || phase === "done";
  const raceSpan = finishX - startLineX(carWidth());

  return (
    <div className="reveal space-y-2" style={{ "--d": `${delay}ms` } as CSSProperties}>
      {/* header: distance, driver names, mini-map */}
      <div className="space-y-2 px-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-slate-800">
            <Flag size={15} className="text-accent" /> FlowPOS Racing
          </p>

          <div role="radiogroup" aria-label="ໄລຍະທາງ" className="flex rounded-xl bg-slate-200/70 p-0.5">
            {DISTANCES.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={meters === m}
                disabled={busy}
                onClick={() => chooseDistance(m)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:cursor-not-allowed ${
                  meters === m ? "bg-white text-accent shadow-sm" : "text-slate-500 hover:text-slate-800 disabled:opacity-50"
                }`}
              >
                {m}m
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => setEditingNames((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              editingNames ? "border-accent bg-accent text-white" : "border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:text-accent"
            }`}
          >
            {editingNames ? <Check size={13} /> : <Pencil size={13} />}
            {editingNames ? "ແລ້ວໆ" : "ຊື່ຜູ້ຂັບ"}
          </button>
        </div>

        {editingNames && !busy && (
          <div style={{ "--d": "0ms" } as CSSProperties}
            className="reveal grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3 lg:grid-cols-4">
            {CARS.map((car, i) => (
              <label key={car.name} className="flex items-center gap-2 rounded-xl border border-slate-200 px-2.5 py-1.5 focus-within:border-accent">
                <span className="w-4 shrink-0 text-center text-[11px] font-bold text-slate-400">{i + 1}</span>
                <span className={`h-3 w-3 shrink-0 rounded-full ${car.dot}`} />
                <input
                  value={names[i]}
                  maxLength={MAX_NAME}
                  onChange={(e) => setName(i, e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && setEditingNames(false)}
                  placeholder={`ລົດ${car.name}`}
                  aria-label={`ຊື່ຜູ້ຂັບລົດ${car.name}`}
                  className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </label>
            ))}
          </div>
        )}

        <div className="relative mx-2 h-2 rounded-full bg-slate-200">
          <div className="race-checker absolute inset-y-0 right-0 w-2 rounded-r-full" />
          {CARS.map((car, i) => (
            <span
              key={car.name}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              title={driver(i)}
              className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white ${car.dot}`}
              style={{ left: "0%", zIndex: 4 - i }}
            />
          ))}
        </div>
      </div>

      <section
        ref={trackRef}
        role="button"
        tabIndex={0}
        aria-label={ready ? "ເລີ່ມການແຂ່ງຂັນ" : "ກຳລັງແຂ່ງ"}
        onClick={start}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            start();
          }
        }}
        className={`race-track relative h-[208px] select-none overflow-hidden rounded-2xl bg-[#1E293B] shadow-inner outline-none focus-visible:ring-4 focus-visible:ring-orange-300 ${
          ready ? "cursor-pointer" : ""
        } ${phase === "racing" ? "is-racing" : ""}`}
      >
        {/* The whole track (several screens long); the camera slides it left. */}
        <div ref={worldRef} className="absolute inset-y-0 left-0 will-change-transform" style={{ width: worldW || "100%" }}>
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff0d_1px,transparent_1px)] [background-size:6px_6px]" />
          <div className="race-curb absolute inset-x-0 top-0 h-2" />
          <div className="race-curb absolute inset-x-0 bottom-0 h-2" />

          {/* distance boards every 100 m */}
          {viewW > 0 &&
            Array.from({ length: meters / 100 - 1 }, (_, k) => {
              const m = (k + 1) * 100;
              return (
                <div
                  key={m}
                  className="absolute inset-y-2 flex flex-col items-center justify-between"
                  style={{ left: startLineX(carWidth()) + (raceSpan * m) / meters }}
                >
                  <span className="mt-0.5 rounded bg-white/85 px-1 text-[9px] font-bold text-slate-700">{m}m</span>
                  <div className="w-px flex-1 bg-white/15" />
                  <span className="mb-0.5 rounded bg-white/85 px-1 text-[9px] font-bold text-slate-700">{m}m</span>
                </div>
              );
            })}

          <div className="race-checker absolute inset-y-2 w-2 opacity-40" style={{ left: startLineX(carWidth()) }} />
          <div className="race-checker absolute inset-y-2 w-4" style={{ left: finishX || "86%" }} />
          <span
            className="absolute top-2.5 z-[1] flex items-center gap-1 text-[9px] font-semibold uppercase tracking-widest text-white/50"
            style={{ left: (finishX || 0) + 22 }}
          >
            <Flag size={11} /> Finish
          </span>

          {/* lanes, one car each */}
          {CARS.map((car, i) => (
            <div key={car.name} className="absolute inset-x-0 h-12" style={{ top: 8 + i * 48 }}>
              {i < CARS.length - 1 && <div className="race-lane absolute inset-x-0 bottom-0 h-[2px]" />}
              <div
                ref={(el) => {
                  carRefs.current[i] = el;
                }}
                className="absolute inset-y-0 left-0 flex items-center will-change-transform"
                style={{ transform: `translateX(${START_X}px)` }}
              >
                <div className={`race-car relative w-20 sm:w-28 ${rankOf(i) === 0 && phase === "done" ? "race-winner" : ""}`}>
                  <SuperCar paint={car.paint} />
                  <span className="absolute -top-2.5 left-1/2 max-w-[120%] -translate-x-1/2 truncate whitespace-nowrap rounded bg-[#0F172A]/75 px-1 text-[9px] font-semibold leading-[13px] text-white">
                    {driver(i)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* lane numbers + finishing places stay fixed on screen */}
        {CARS.map((car, i) => {
          const rank = rankOf(i);
          const result = results[rank];
          return (
            <div key={car.name} className="pointer-events-none absolute inset-x-0 h-12" style={{ top: 8 + i * 48 }}>
              {rank === 0 && phase === "done" && <div className="race-spot absolute inset-0" />}
              <span className="absolute left-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded bg-[#0F172A]/80 text-[10px] font-bold text-white/70">
                {i + 1}
              </span>
              {result && (
                <span
                  className={`race-badge absolute right-1.5 top-1/2 z-20 flex -translate-y-1/2 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold shadow ${
                    rank === 0 ? "bg-yellow-400 text-yellow-950" : "bg-white/90 text-slate-700"
                  }`}
                >
                  <span>{MEDALS[rank]}</span>
                  <span className="max-sm:hidden">{result.time.toFixed(2)}s</span>
                </span>
              )}
            </div>
          );
        })}

        {/* start prompt */}
        {phase === "idle" && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#0F172A]/35">
            <span className="race-cta flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-900/40">
              <Play size={16} fill="currentColor" /> ກົດເພື່ອເລີ່ມການແຂ່ງຂັນ
            </span>
          </div>
        )}

        {/* countdown lights */}
        {phase === "countdown" && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#0F172A]/40">
            <div className="flex items-center gap-3 rounded-2xl bg-[#0F172A] px-5 py-3 shadow-xl">
              {[3, 2, 1].map((n) => (
                <span
                  key={n}
                  className={`h-6 w-6 rounded-full border-2 border-slate-700 transition-colors duration-150 ${
                    count <= n ? "bg-red-500 shadow-[0_0_14px_#EF4444]" : "bg-slate-800"
                  }`}
                />
              ))}
              <span key={count} className="race-count ml-2 w-6 text-center text-2xl font-black text-white">
                {count}
              </span>
            </div>
          </div>
        )}

        {phase === "racing" && results.length === 0 && (
          <span className="race-go pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 text-4xl font-black text-green-400 drop-shadow-[0_0_12px_#22C55E]">
            GO!
          </span>
        )}

        {/* winner celebration */}
        {phase === "done" && winner && (
          <>
            <Confetti key={raceNo} accent={winner.paint.body} />

            <div className="race-celebrate pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-1.5 bg-[#0F172A]/60 px-3">
              <p className="race-title flex items-center gap-2 text-lg font-black text-white sm:text-xl">
                <Trophy size={22} className="race-trophy text-yellow-400" />
                <span className={`inline-block h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white ${winner.dot}`} />
                <span className="max-w-[45vw] truncate">{driver(winnerIndex!)}</span> ຊະນະ!
                <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-bold text-yellow-950">
                  {results[0].time.toFixed(2)}s
                </span>
              </p>

              {/* podium: 2nd, 1st, 3rd */}
              <div className="flex items-end gap-1.5">
                {[1, 0, 2].map((place) => {
                  const r = results[place];
                  if (!r) return null;
                  const car = CARS[r.car];
                  const step = ["h-11 bg-gradient-to-b from-yellow-300 to-yellow-500 text-yellow-950", "h-8 bg-gradient-to-b from-slate-200 to-slate-400 text-slate-700", "h-6 bg-gradient-to-b from-orange-300 to-orange-600 text-orange-950"][place];
                  return (
                    <div
                      key={place}
                      className="race-step flex w-20 flex-col items-center sm:w-24"
                      style={{ "--d": `${[250, 450, 650][place]}ms` } as CSSProperties}
                    >
                      {place === 0 && <Crown size={18} className="race-crown -mb-0.5 text-yellow-400" fill="currentColor" />}
                      <div className={`race-car ${place === 0 ? "race-champion w-16 sm:w-20" : "w-14 sm:w-16"}`}>
                        <SuperCar paint={car.paint} />
                      </div>
                      <span className="mb-0.5 max-w-full truncate text-[10px] font-semibold text-white/90">{driver(r.car)}</span>
                      <div className={`flex w-full items-center justify-center rounded-t-md text-sm font-black shadow-inner ${step}`}>
                        {place + 1}
                      </div>
                    </div>
                  );
                })}
              </div>

              <span className="race-again flex items-center gap-1 text-[11px] text-white/70">
                <RotateCcw size={11} /> ກົດເພື່ອແຂ່ງອີກຄັ້ງ
              </span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
