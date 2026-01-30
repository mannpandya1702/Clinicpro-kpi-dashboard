// src/lib/synthetic.ts
import { differenceInCalendarDays, subDays } from "date-fns";

export type FunnelRow = {
  stage: string;
  count: number;
  pctFromLeads?: number;
};

export type SpeedRow = {
  bucket: string;
  leads: number;
};

export type EngagementRow = {
  activity: string;
  volume: number;
  note: string;
};

export type ReactivationRow = {
  metric: string;
  value: number;
  note: string;
};

export type DashboardData = {
  // headline
  leads: number;
  contacted: number;
  booked: number;
  showed: number;

  // derived rates
  leadToBookRate: number; // booked / leads
  showRate: number; // showed / booked

  // operational
  avgResponseSeconds: number; // 30-60
  touchesPerLead: number; // 10-12

  // money
  ticketValue: number;
  revenue: number;

  // visual blocks
  funnel: FunnelRow[];
  speed: SpeedRow[];
  engagement: EngagementRow[];
  reactivation: ReactivationRow[];
};

export type CompareData = {
  current: DashboardData;
  previous: DashboardData;
  growth: number; // (cur - prev) / prev
  previousRange: { from: Date; to: Date };
};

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

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function pick(seed: number, step: number, a: number, b: number) {
  return a + (b - a) * rand01(seed, step);
}

function round(n: number) {
  return Math.round(n);
}

export function getDefaultRange() {
  const to = new Date();
  const from = subDays(to, 29);
  return { from, to };
}

export function makeClientDashboard(
  clientId: string,
  range: { from: Date; to: Date }
): CompareData {
  const from = range.from;
  const to = range.to;

  const days = Math.max(1, differenceInCalendarDays(to, from) + 1);

  // previous period = same length immediately before "from"
  const prevTo = subDays(from, 1);
  const prevFrom = subDays(prevTo, days - 1);

  const current = generate(clientId, from, to);
  const previous = generate(clientId, prevFrom, prevTo);

  const growth =
    previous.revenue > 0 ? (current.revenue - previous.revenue) / previous.revenue : 0;

  return {
    current,
    previous,
    growth,
    previousRange: { from: prevFrom, to: prevTo },
  };
}

/**
 * Generates deterministic but realistic data:
 * - all rates are constrained to your requested ranges
 * - all numbers are mathematically consistent
 * - speed buckets > 5 mins are forced to 0
 * - date window affects volume (days multiplier)
 */
function generate(clientId: string, from: Date, to: Date): DashboardData {
  const seed = hashSeed(`${clientId}-${from.toISOString()}-${to.toISOString()}`);
  const days = Math.max(1, differenceInCalendarDays(to, from) + 1);

  // Leads/day per client (realistic scale)
  const leadsPerDay = pick(seed, 1, 8, 18);
  const leads = round(leadsPerDay * days);

  // requested ranges
  const leadToBookRate = pick(seed, 2, 0.23, 0.25);
  const showRate = pick(seed, 3, 0.5, 0.75);
  const contactedRate = pick(seed, 4, 0.82, 0.95);

  const booked = clamp(round(leads * leadToBookRate), 0, leads);
  const showed = clamp(round(booked * showRate), 0, booked);
  const contacted = clamp(round(leads * contactedRate), booked, leads);

  // avg response between 30s and 60s for EVERY client
  const avgResponseSeconds = round(clamp(pick(seed, 5, 30, 60), 30, 60));

  // touches per lead 10-12
  const touchesPerLead = pick(seed, 6, 10, 12);
  const totalTouches = round(leads * touchesPerLead);

  // revenue model
  const ticketValue = round(clamp(350 + (seed % 9) * 35, 350, 650));
  const revenue = booked * ticketValue;

  // funnel
  const funnel: FunnelRow[] = [
    { stage: "Leads captured", count: leads, pctFromLeads: 1 },
    { stage: "Contacted", count: contacted, pctFromLeads: contacted / Math.max(1, leads) },
    { stage: "Booked", count: booked, pctFromLeads: booked / Math.max(1, leads) },
    { stage: "Showed", count: showed, pctFromLeads: showed / Math.max(1, leads) },
    { stage: "New patient", count: showed, pctFromLeads: showed / Math.max(1, leads) },
  ];

  // speed buckets (anything > 5 min is forced to 0)
  const fast1 = round(leads * pick(seed, 10, 0.55, 0.7));
  const fast2 = round(leads * pick(seed, 11, 0.2, 0.35));
  const fast3 = Math.max(0, leads - fast1 - fast2);

  const speed: SpeedRow[] = [
    { bucket: "< 1 min", leads: fast1 },
    { bucket: "1–2 min", leads: fast2 },
    { bucket: "2–5 min", leads: fast3 },
    { bucket: "5–30 min", leads: 0 },
    { bucket: "30–60 min", leads: 0 },
    { bucket: "60+ min", leads: 0 },
  ];

  // engagement: match 6–12 touches/lead logically
  const phoneCalls = round(totalTouches * pick(seed, 20, 0.5, 0.6));
  const sms = round(totalTouches * pick(seed, 21, 0.3, 0.45));
  const reminders = Math.max(0, totalTouches - phoneCalls - sms);

  const afterHours = round(leads * pick(seed, 22, 0.22, 0.35));
  const missedInbound = round(clamp(pick(seed, 23, 6, 24), 0, 40));

  const engagement: EngagementRow[] = [
    {
      activity: "Phone calls placed",
      volume: phoneCalls,
      note: "High-touch cadence: calls + booked confirmations.",
    },
    {
      activity: "SMS sent",
      volume: sms,
      note: "Conversation + follow-up sequences.",
    },
    {
      activity: "Reminder nudges",
      volume: reminders,
      note: "No-show prevention and reschedule nudges.",
    },
    {
      activity: "Total touches",
      volume: totalTouches,
      note: "10–12 touches per patient lead (multi-touch system).",
    },
    {
      activity: "After-hours patient leads",
      volume: afterHours,
      note: "Peak window: 8–11 PM (automation impact).",
    },
    {
      activity: "Missed inbound calls",
      volume: missedInbound,
      note: "Leakage signal (should trend down with coverage).",
    },
  ];

  // reactivation: proportional to leads
  const dormant = round(leads * pick(seed, 30, 1.2, 2.5));
  const reengaged = round(dormant * pick(seed, 31, 0.08, 0.18));
  const reactivatedBooked = round(reengaged * pick(seed, 32, 0.18, 0.28));

  const reactivation: ReactivationRow[] = [
    { metric: "Dormant patient leads", value: dormant, note: "Last 90–180 days inactive." },
    { metric: "Re-engaged", value: reengaged, note: "Responded to win-back touches." },
    { metric: "Booked from reactivation", value: reactivatedBooked, note: "Direct incremental bookings." },
    { metric: "Reactivation conversion", value: round((reactivatedBooked / Math.max(1, reengaged)) * 100), note: "% booked from re-engaged." },
  ];

  return {
    leads,
    contacted,
    booked,
    showed,
    leadToBookRate: booked / Math.max(1, leads),
    showRate: showed / Math.max(1, booked),
    avgResponseSeconds,
    touchesPerLead,
    ticketValue,
    revenue,
    funnel,
    speed,
    engagement,
    reactivation,
  };
}
