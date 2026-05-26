import { useEffect, useRef, useState } from "react";

export type Point = { timestamp: Date; value: number };

type LiveSeriesOpts = {
  points?: number;
  intervalMs?: number;
  base: number;
  jitter?: number;
  trend?: number;
  min?: number;
  max?: number;
};

export function useLiveSeries({
  points = 60,
  intervalMs = 1000,
  base,
  jitter = base * 0.1,
  trend = 0,
  min = 0,
  max = Number.POSITIVE_INFINITY,
}: LiveSeriesOpts) {
  const seed = useRef<Point[]>(seedSeries(points, intervalMs, base, jitter, min, max));
  const [series, setSeries] = useState<Point[]>(seed.current);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSeries((prev) => {
        const last = prev[prev.length - 1];
        const next: Point = {
          timestamp: new Date(),
          value: clamp(last.value + trend + (Math.random() - 0.5) * jitter, min, max),
        };
        return [...prev.slice(1), next];
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, jitter, trend, min, max]);

  return series;
}

function seedSeries(
  n: number,
  intervalMs: number,
  base: number,
  jitter: number,
  min: number,
  max: number,
): Point[] {
  const now = Date.now();
  return Array.from({ length: n }, (_, i) => ({
    timestamp: new Date(now - (n - i) * intervalMs),
    value: clamp(base + (Math.random() - 0.5) * jitter, min, max),
  }));
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function useCountUp(target: number, durationMs = 700) {
  const [val, setVal] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    const from = fromRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(from + (target - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return val;
}

const RANGE_TO_FROM: Record<string, string> = {
  "15M": "now() - 15m",
  "1H": "now() - 1h",
  "6H": "now() - 6h",
  "24H": "now() - 24h",
  "7D": "now() - 7d",
  Custom: "now() - 24h",
};

export function rangeToTimeframe(range: string): { start: string; end: string } {
  return { start: RANGE_TO_FROM[range] ?? "now() - 24h", end: "now()" };
}

export function useNowTicker(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
