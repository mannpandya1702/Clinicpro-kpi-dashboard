import type { DateRange } from "react-day-picker";

export type SpeedRow = {
  bucket: string;
  leads: number;
};

export type FunnelRow = {
  stage: string;
  count: number;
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
  leads: number;
  reached: number;
  booked: number;
  showed: number;

  avgResponseSeconds: number; // 30–60
  leadToBookRate: number;     // 0.23–0.25
  showRate: number;           // 0.50–0.75
  followupsPerLead: number;   // 10–12

  speed: SpeedRow[];          // >5 min always 0
  funnel: FunnelRow[];        // includes "New patient" label
  engagement: EngagementRow[]; // no "Target" line
  reactivation: ReactivationRow[];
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

function daysBetween(a: Date, b: Date) {
  const ms = 1000 * 60 * 60 * 24;
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / ms) + 1);
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function clampToToday(d: Date, today: Date) {
  return d > today ? new Date(today) : d;
}

export function buildDashboardData(clientId: string, range: DateRange, today: Date): DashboardData {
  const seed = hashSeed(clientId);

  const from = range.from ? new Date(range.from) : addDays(today, -29);
  const to = clampToToday(range.to ? new Date(range.to) : new Date(today), today);
  const days = daysBetween(from, to);

  // base leads scale by days (realistic)
  const leadsPerDay = 7 + rand01(seed, 1) * 10; // 7–17/day
  const leads = Math.round(leadsPerDay * days);

  const leadToBookRate = 0.23 + rand01(seed, 2) * 0.02; // 23–25%
  const booked = Math.round(leads * leadToBookRate);

  const showRate = 0.50 + rand01(seed, 3) * 0.25; // 50–75%
  const showed = Math.round(booked * showRate);

  const reachedRate = 0.82 + rand01(seed, 4) * 0.13; // 82–95%
  const reached = Math.round(leads * reachedRate);

  const avgResponseSeconds = Math.round(30 + rand01(seed, 5) * 30); // 30–60 sec

  const followupsPerLead = 10 + rand01(seed, 6) * 2; // 10–12

  // Speed buckets: >5 min MUST be 0
  // Distribute leads among <=5 minutes buckets
  const pUnder1 = 0.55 + rand01(seed, 10) * 0.15; // 55–70%
  const p1to2 = 0.18 + rand01(seed, 11) * 0.10;   // 18–28%
  //const p2to5 = 1 - pUnder1 - p1to2;
  const under1 = Math.round(leads * clamp(pUnder1, 0.5, 0.75));
  const oneToTwo = Math.round(leads * clamp(p1to2, 0.12, 0.3));
  const twoToFive = Math.max(0, leads - under1 - oneToTwo);

  const speed = [
    { bucket: "< 1 min", leads: under1 },
    { bucket: "1–2 min", leads: oneToTwo },
    { bucket: "2–5 min", leads: twoToFive },
    { bucket: "> 5 min", leads: 0 }, // ✅ always 0
  ];

  // Funnel (rename Purchase EST -> New patient)
  const funnel: FunnelRow[] = [
    { stage: "Total patient leads captured", count: leads },
    { stage: "Reached (anytime)", count: reached },
    { stage: "Booked", count: booked },
    { stage: "Showed", count: showed },
    { stage: "New patient", count: Math.max(0, Math.round(showed * (0.72 + rand01(seed, 20) * 0.20))) },
  ];

  // Engagement: ensure calls touches are 6–12 touches per lead
  // Total touches = leads * followupsPerLead
  const totalTouches = Math.round(leads * followupsPerLead);

  // Break touches into channels
  const calls = Math.round(totalTouches * (0.32 + rand01(seed, 30) * 0.10));
  const sms = Math.round(totalTouches * (0.46 + rand01(seed, 31) * 0.10));
  const email = Math.max(0, totalTouches - calls - sms);

  // After-hours patient leads (from transcript 8–11pm)
  const afterHours = Math.round(leads * (0.18 + rand01(seed, 40) * 0.12)); // 18–30%

  const missedInbound = Math.round(leads * (0.06 + rand01(seed, 41) * 0.06)); // 6–12%

  const engagement: EngagementRow[] = [
    {
      activity: "Phone calls placed",
      volume: calls,
      note: `High-touch system enabled • ${followupsPerLead.toFixed(1)} touches per patient lead`,
    },
    {
      activity: "SMS sent",
      volume: sms,
      note: "2-way texting + confirmations + reschedules",
    },
    {
      activity: "Email follow-ups",
      volume: email,
      note: "Nurture sequences + reminders",
    },
    {
      activity: "After-hours patient leads",
      volume: afterHours,
      note: "Leads captured 8PM–11PM (urgent follow-up window)",
    },
    {
      activity: "Missed inbound calls",
      volume: missedInbound,
      note: "No after-hours coverage (automation opportunity)",
    },
  ];

  // Reactivation snapshot
  const dormant = Math.round(600 + rand01(seed, 60) * 1400); // 600–2000
  const contactedDormant = Math.round(dormant * (0.35 + rand01(seed, 61) * 0.25));
  const rebooked = Math.round(contactedDormant * (0.12 + rand01(seed, 62) * 0.12));

  const reactivation: ReactivationRow[] = [
    { metric: "Dormant patient leads (90d+)", value: dormant, note: "Reactivation pool without new ad spend" },
    { metric: "Reactivated contacted", value: contactedDormant, note: "SMS + call win-back sequence" },
    { metric: "Reactivated booked", value: rebooked, note: "Appointments created from dormant pool" },
    { metric: "Reactivation lead→book", value: Math.round((rebooked / Math.max(1, contactedDormant)) * 100), note: "Win-back conversion (%)" },
  ];

  return {
    leads,
    reached,
    booked,
    showed,
    avgResponseSeconds,
    leadToBookRate,
    showRate,
    followupsPerLead,
    speed,
    funnel,
    engagement,
    reactivation,
  };
}
