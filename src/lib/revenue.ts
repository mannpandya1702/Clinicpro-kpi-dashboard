import type { DateRange } from "react-day-picker";

function hashSeed(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function rand01(seed: number, step: number) {
  const x = Math.sin(seed * 999 + step * 1234.567) * 10000;
  return x - Math.floor(x);
}

function clampDate(d: Date, today: Date) {
  return d > today ? new Date(today) : d;
}

function daysBetween(a: Date, b: Date) {
  const ms = 1000 * 60 * 60 * 24;
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / ms) + 1);
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export type RevenuePoint = { label: string; revenue: number };

export function getRevenueGrowthPct(clientId: string) {
  const seed = hashSeed(clientId);
  return 0.40 + rand01(seed, 1) * 0.03; // ✅ 40%–43%
}

export function buildRevenueSeries(clientId: string, range: DateRange, today: Date) {
  const seed = hashSeed(clientId);
  const from = range.from ? new Date(range.from) : addDays(today, -29);
  const to = clampDate(range.to ? new Date(range.to) : new Date(today), today);

  const len = daysBetween(from, to);

  // previous period
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(len - 1));

  const baseDaily = 900 + rand01(seed, 10) * 1100;

  const mkSeries = (start: Date, days: number, dailyBase: number) => {
    const pts: RevenuePoint[] = [];
    let total = 0;

    for (let i = 0; i < days; i++) {
      const d = addDays(start, i);
      const weekday = d.getDay();
      const weekFactor = weekday === 0 ? 0.85 : weekday === 6 ? 0.92 : weekday === 5 ? 1.08 : 1.0;
      const noise = 0.92 + rand01(seed, 100 + i) * 0.16;

      const revenue = Math.round(dailyBase * weekFactor * noise);
      total += revenue;

      pts.push({
        label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        revenue,
      });
    }

    return { pts, total };
  };

  const prev = mkSeries(prevFrom, len, baseDaily);

  // ✅ current always higher by 40–43%
  const growth = getRevenueGrowthPct(clientId);
  const curr = mkSeries(from, len, baseDaily * (1 + growth));

  return {
    growthPct: growth,
    previousTotal: prev.total,
    currentTotal: curr.total,
    previousSeries: prev.pts,
    currentSeries: curr.pts,
  };
}
