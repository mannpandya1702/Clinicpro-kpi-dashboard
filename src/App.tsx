import { useMemo, useRef, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import {
  Clock,
  Target,
  CalendarCheck,
  TrendingUp,
  PhoneMissed,
  Sparkles,
  Timer,
} from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import ClientSelect from "./components/ClientSelect";
import type { Client } from "./components/ClientSelect";
import DateRangePicker from "./components/DateRangePicker";
import type { DateRange } from "react-day-picker";
import { buildRevenueSeries } from "./lib/revenue";
import { buildDashboardData } from "./lib/dashboardData";

function fmtSeconds(s: number) {
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}m ${sec}s`;
}

function pct(x: number) {
  return `${(x * 100).toFixed(1)}%`;
}

function GlassCard({
  title,
  value,
  sub,
  icon,
  badge,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  badge?: { label: string; tone: "good" | "warn" | "bad" | "info" };
}) {
  const badgeCls =
    badge?.tone === "good"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : badge?.tone === "warn"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : badge?.tone === "bad"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-sky-50 text-sky-700 border-sky-200";

  return (
    <div className="rounded-2xl bg-cp-card backdrop-blur-xl border border-cp-border shadow-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="text-xs text-cp-muted">{title}</div>
            {badge ? (
              <span className={`text-[11px] px-2 py-0.5 rounded-full border ${badgeCls}`}>
                {badge.label}
              </span>
            ) : null}
          </div>
          <div className="mt-2 text-2xl font-semibold text-cp-text">{value}</div>
          <div className="mt-1 text-xs text-cp-muted">{sub}</div>
        </div>
        <div className="h-10 w-10 rounded-xl bg-white border border-cp-border shadow-soft flex items-center justify-center">
          {icon}
        </div>
      </div>
    </div>
  );
}

function OnboardingPanel() {
  return (
    <div className="rounded-2xl bg-white/70 border border-sky-200 shadow-card p-10 text-center">
      <div className="mx-auto h-16 w-16 rounded-full bg-sky-50 border border-sky-200 flex items-center justify-center">
        <Timer className="text-sky-600" />
      </div>

      <div className="mt-5 text-lg font-semibold text-cp-text">Onboarding in Progress</div>
      <div className="mt-2 text-sm text-cp-muted">
        This client is currently being onboarded. Patient lead data will appear here once the AI agents
        are activated and processing patient leads.
      </div>
    </div>
  );
}

export default function App() {
  const clients: Client[] = [
  { id: "Sullivan",  name: "Dr. Sullivan",     integration: "Jane App",  status: "Active" },
  { id: "Hoffman",   name: "Dr. Hoffman",      integration: "Jane App",  status: "Active" },
  { id: "Dinh",  name: "Dr. Dinh",         integration: "Mindbody",  status: "Active" },
  { id: "Westrick",   name: "Dr. Westrick",     integration: "Jane App",  status: "Onboarding" },
  { id: "L. Woodward",  name: "Dr. L. Woodward",  integration: "Acuity",    status: "Active" },
  { id: "McReynolds",    name: "Dr. McReynolds",   integration: "Jane App",  status: "Active" },
  { id: "Watson",    name: "Dr. Watson",       integration: "Mindbody",  status: "Active" },
  { id: "Grubb",    name: "Dr. C. Grubb",     integration: "Jane App",  status: "Active" },
  { id: "Vercollone", name: "Dr. Vercollone",   integration: "Acuity",    status: "Active" },
  { id: "Anderson",    name: "Dr. Anderson",     integration: "Jane App",  status: "Paused" },
  { id: "Young",   name: "Dr. M. Young",     integration: "Mindbody",  status: "Active" },
  { id: "Gawlick",    name: "Dr. M. Gawlick",   integration: "Jane App",  status: "Active" },
];

  const [selectedClient, setSelectedClient] = useState<Client>(clients[0]);

  const today = useMemo(() => new Date(), []);
  const [range, setRange] = useState<DateRange>(() => {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - 29);
    return { from, to };
  });

  // main dashboard data changes with date range + client
  const data = useMemo(() => {
    if (selectedClient.status !== "Active") return null;
    return buildDashboardData(selectedClient.id, range, today);
  }, [selectedClient.id, selectedClient.status, range, today]);

  // revenue series changes with date range + client (Active only)
  const revenue = useMemo(() => {
    if (selectedClient.status !== "Active") return null;
    if (!range.from) return null;
    return buildRevenueSeries(selectedClient.id, range, today);
  }, [selectedClient.id, selectedClient.status, range, today]);

  // PDF export (captures dashboard area)
  const exportRef = useRef<HTMLDivElement | null>(null);

  async function exportPdf() {
    if (!exportRef.current) return;
    const canvas = await html2canvas(exportRef.current, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL("image/png");

    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let y = 0;
    let remaining = imgHeight;

    pdf.addImage(imgData, "PNG", 0, y, imgWidth, imgHeight);
    remaining -= pageHeight;

    while (remaining > 0) {
      pdf.addPage();
      y = -((imgHeight - remaining));
      pdf.addImage(imgData, "PNG", 0, y, imgWidth, imgHeight);
      remaining -= pageHeight;
    }

    pdf.save(`clinicpro-${selectedClient.id}-dashboard.pdf`);
  }

  return (
    <div className="min-h-screen bg-cp-bg">
      {/* Header */}
      <div className="sticky top-0 z-30">
        <div className="backdrop-blur-xl bg-white/55 border-b border-cp-border shadow-soft">
          <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* logo */}
              <div className="h-10 w-10 rounded-full bg-white border border-cp-border shadow-soft overflow-hidden">
                <img src="/brand/logo.png" alt="ClinicPro" className="h-full w-full object-cover" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold text-cp-text">ClinicPro</div>
                <div className="text-xs text-cp-muted">AI Growth Dashboard</div>
              </div>
            </div>

            <button
              onClick={exportPdf}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-cp-blue to-cp-purple text-white text-sm font-semibold shadow-card hover:opacity-95"
            >
              Export Report → PDF
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div ref={exportRef} className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {/* Top row */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="text-[11px] tracking-[0.25em] text-cp-muted uppercase">Performance Overview</div>
            <div className="text-4xl font-semibold text-cp-text">{selectedClient.name}</div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Date filtering */}
              <DateRangePicker value={range} onChange={setRange} />

              {/* Comparison window (Active only) */}
              {selectedClient.status === "Active" && revenue ? (
                <div className="rounded-2xl bg-white/75 backdrop-blur-xl border border-cp-border shadow-soft px-4 py-2.5 min-w-[280px]">
                  <div className="text-[11px] tracking-[0.2em] text-cp-muted uppercase">Comparison window</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <div className="text-lg font-semibold text-cp-text">
                      +{Math.round(revenue.growthPct * 100)}%
                    </div>
                    <div className="text-xs text-cp-muted">growth vs previous period</div>
                  </div>
                  <div className="text-xs text-cp-muted mt-1">
                    ${revenue.previousTotal.toLocaleString()} →{" "}
                    <span className="text-cp-text font-semibold">${revenue.currentTotal.toLocaleString()}</span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* pills */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span
                className={`text-xs px-3 py-1 rounded-full border ${
                  selectedClient.status === "Active"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : selectedClient.status === "Paused"
                    ? "bg-slate-50 text-slate-700 border-slate-200"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                {selectedClient.status}
              </span>

              <span className="text-xs px-3 py-1 rounded-full border bg-white/70 border-cp-border text-cp-muted">
                {selectedClient.integration}
              </span>

              {selectedClient.status === "Active" ? (
                <span className="text-xs px-3 py-1 rounded-full border bg-white/70 border-cp-border text-cp-muted">
                  Last sync 12 min ago
                </span>
              ) : null}
            </div>
          </div>

          <ClientSelect clients={clients} value={selectedClient} onChange={setSelectedClient} />
        </div>

        {/* Onboarding */}
        {selectedClient.status === "Onboarding" ? (
          <OnboardingPanel />
        ) : selectedClient.status !== "Active" ? (
          <div className="rounded-2xl bg-white/70 border border-cp-border shadow-card p-8 text-center text-cp-muted">
            This client is paused. Reactivate to view patient lead performance.
          </div>
        ) : !data || !revenue ? (
          <div className="rounded-2xl bg-white/70 border border-cp-border shadow-card p-8 text-center text-cp-muted">
            Loading dashboard…
          </div>
        ) : (
          <>
            {/* Patient conversion health */}
            <div className="space-y-3">
              <div className="text-[11px] tracking-[0.25em] text-cp-muted uppercase">Highlights</div>
              <div className="text-lg font-semibold text-cp-text">Patient conversion health</div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <GlassCard
                  title="Avg response time"
                  value={fmtSeconds(data.avgResponseSeconds)}
                  sub="Target: under 5 min"
                  badge={{ label: "Good", tone: "good" }}
                  icon={<Clock size={18} className="text-emerald-600" />}
                />
                <GlassCard
                  title="Patient lead to book rate"
                  value={pct(data.leadToBookRate)}
                  sub="Target: 20–40%"
                  badge={{ label: "On Track", tone: "info" }}
                  icon={<Target size={18} className="text-sky-600" />}
                />
                <GlassCard
                  title="Show rate"
                  value={pct(data.showRate)}
                  sub="Booked → showed"
                  badge={{ label: "Healthy", tone: "good" }}
                  icon={<CalendarCheck size={18} className="text-emerald-600" />}
                />
                <GlassCard
                  title="Avg follow-ups"
                  value={`${data.followupsPerLead.toFixed(1)} / lead`}
                  sub="Target: 10–12 touches"
                  badge={{ label: "High-touch", tone: "warn" }}
                  icon={<TrendingUp size={18} className="text-amber-600" />}
                />
              </div>
            </div>

            {/* Patient Lead pipeline totals */}
            <div className="space-y-3">
              <div className="text-[11px] tracking-[0.25em] text-cp-muted uppercase">Volume</div>
              <div className="text-lg font-semibold text-cp-text">Patient Lead pipeline totals</div>

              <div className="rounded-2xl bg-cp-card backdrop-blur-xl border border-cp-border shadow-card p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div>
                    <div className="text-2xl font-semibold text-cp-text">{data.leads}</div>
                    <div className="text-sm text-cp-muted mt-1">Total patient leads</div>
                    <div className="text-xs text-cp-muted mt-1">Inbound + follow-up</div>
                  </div>
                  <div>
                    <div className="text-2xl font-semibold text-cp-text">{data.reached}</div>
                    <div className="text-sm text-cp-muted mt-1">Contacted</div>
                    <div className="text-xs text-cp-muted mt-1">Patient leads reached</div>
                  </div>
                  <div>
                    <div className="text-2xl font-semibold text-cp-text">{data.booked}</div>
                    <div className="text-sm text-cp-muted mt-1">Booked</div>
                    <div className="text-xs text-cp-muted mt-1">Appointments created</div>
                  </div>
                  <div>
                    <div className="text-2xl font-semibold text-cp-text">
                      {data.engagement.find((x) => x.activity === "After-hours patient leads")?.volume ?? "—"}
                    </div>
                    <div className="text-sm text-cp-muted mt-1">After-hours patient leads</div>
                    <div className="text-xs text-cp-muted mt-1">Evenings 8–11 PM</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Revenue chart BELOW pipeline totals */}
            <div className="rounded-2xl bg-cp-card backdrop-blur-xl border border-cp-border shadow-card p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-lg font-semibold text-cp-text">Revenue trend</div>
                  <div className="text-sm text-cp-muted">Current window vs previous window</div>
                </div>
                <div className="text-xs px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                  +{Math.round(revenue.growthPct * 100)}% growth
                </div>
              </div>

              <div className="mt-5 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={revenue.currentSeries.map((p, i) => ({
                      label: p.label,
                      current: p.revenue,
                      previous: revenue.previousSeries[i]?.revenue ?? 0,
                    }))}
                  >
                    <CartesianGrid stroke="rgba(14,22,48,0.10)" strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fill: "#5B647A", fontSize: 12 }} />
                    <YAxis tick={{ fill: "#5B647A" }} />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(255,255,255,0.95)",
                        border: "1px solid rgba(14,22,48,0.10)",
                        borderRadius: 14,
                      }}
                    />
                    <Line type="monotone" dataKey="previous" strokeWidth={2} stroke="#94A3B8" dot={false} />
                    <Line type="monotone" dataKey="current" strokeWidth={3} stroke="#5B7CFF" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Operations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Speed-to-patient-lead */}
              <div className="rounded-2xl bg-cp-card backdrop-blur-xl border border-cp-border shadow-card p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-lg font-semibold text-cp-text">Speed-to-patient-lead</div>
                    <div className="text-sm text-cp-muted">Response time breakdown</div>
                  </div>
                  <div className="text-xs px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700">
                    avg {fmtSeconds(data.avgResponseSeconds)}
                  </div>
                </div>

                <div className="mt-5 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.speed.map((s) => ({ bucket: s.bucket, Leads: s.leads }))}>
                      <CartesianGrid stroke="rgba(14,22,48,0.10)" strokeDasharray="3 3" />
                      <XAxis dataKey="bucket" tick={{ fill: "#5B647A", fontSize: 12 }} />
                      <YAxis tick={{ fill: "#5B647A" }} />
                      <Tooltip
                        contentStyle={{
                          background: "rgba(255,255,255,0.95)",
                          border: "1px solid rgba(14,22,48,0.10)",
                          borderRadius: 14,
                        }}
                      />
                      <Bar dataKey="Leads" fill="#22C55E" radius={[10, 10, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
                  <div className="font-semibold">After-hours patient leads (8PM–11PM)</div>
                  <div className="text-xs text-amber-800 mt-1">
                    High urgency window — automation prevents revenue leakage.
                  </div>
                </div>
              </div>

              {/* Patient Reactivation Opportunity */}
              <div className="rounded-2xl bg-cp-card backdrop-blur-xl border border-cp-border shadow-card p-6">
                <div className="text-lg font-semibold text-cp-text">Patient Reactivation Opportunity</div>
                <div className="text-sm text-cp-muted">Dormant patient leads ready for win-back</div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  {data.reactivation.slice(0, 4).map((r) => (
                    <div key={r.metric} className="rounded-xl bg-white/80 border border-cp-border p-4">
                      <div className="text-xs text-cp-muted">{r.metric}</div>
                      <div className="mt-2 text-2xl font-semibold text-cp-text">{r.value}</div>
                      <div className="mt-1 text-xs text-cp-muted">{r.note}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Patient Conversion Funnel */}
            <div className="rounded-2xl bg-cp-card backdrop-blur-xl border border-cp-border shadow-card p-6">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-white border border-cp-border shadow-soft flex items-center justify-center">
                  <Sparkles size={16} className="text-cp-blue" />
                </div>
                <div>
                  <div className="text-lg font-semibold text-cp-text">Patient Conversion Funnel</div>
                  <div className="text-sm text-cp-muted">
                    Total patient leads → reached → booked → showed → new patient
                  </div>
                </div>
              </div>

              <div className="mt-6 h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.funnel.map((f) => ({
                      Stage: f.stage,
                      Count: f.count,
                    }))}
                  >
                    <CartesianGrid stroke="rgba(14,22,48,0.10)" strokeDasharray="3 3" />
                    <XAxis dataKey="Stage" tick={{ fill: "#5B647A", fontSize: 12 }} />
                    <YAxis tick={{ fill: "#5B647A" }} />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(255,255,255,0.95)",
                        border: "1px solid rgba(14,22,48,0.10)",
                        borderRadius: 14,
                      }}
                    />
                    <Bar dataKey="Count" fill="#5B7CFF" radius={[10, 10, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Patient lead Engagement */}
            <div className="rounded-2xl bg-cp-card backdrop-blur-xl border border-cp-border shadow-card p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-lg font-semibold text-cp-text">
                    Patient lead Engagement (Calls / SMS / Follow-ups)
                  </div>
                  <div className="text-sm text-cp-muted">
                    Multi-touch system: 6–12 touches per patient lead + reactivation
                  </div>
                </div>
                <div className="text-xs px-3 py-1 rounded-full bg-white/70 border border-cp-border text-cp-muted">
                  Current window
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.engagement.map((row) => (
                  <div key={row.activity} className="rounded-xl bg-white/80 border border-cp-border p-4">
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-cp-text">{row.activity}</div>
                      <div className="text-sm font-semibold text-cp-text">{row.volume}</div>
                    </div>
                    <div className="text-xs text-cp-muted mt-1">{row.note}</div>
                    {/* ✅ Target line removed */}
                  </div>
                ))}
              </div>
            </div>

            <div className="py-6 text-center text-xs text-cp-muted">
              Built to stop revenue leakage first: speed + follow-up + reactivation.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
