import { useMemo, useRef, useState } from "react";
import { ChevronDown, Search, Check } from "lucide-react";

export type Client = {
  id: string;
  name: string;
  integration: string;
  status: "Active" | "Onboarding" | "Paused";
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("");
}

function statusStyle(status: Client["status"]) {
  if (status === "Active") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (status === "Paused") return "bg-slate-50 text-slate-700 border-slate-200";
  return "bg-amber-50 text-amber-800 border-amber-200";
}

export default function ClientSelect({
  clients,
  value,
  onChange,
}: {
  clients: Client[];
  value: Client;
  onChange: (c: Client) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return clients;
    return clients.filter((c) => c.name.toLowerCase().includes(query));
  }, [clients, q]);

  return (
    <div className="relative w-full max-w-[420px]">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full rounded-2xl bg-white/75 backdrop-blur-xl border border-cp-border shadow-soft px-4 py-3
                   hover:bg-white/85 transition flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="h-10 w-10 rounded-full bg-gradient-to-br from-cp-blue to-cp-purple text-white
                       flex items-center justify-center font-semibold shadow-card shrink-0"
          >
            {initials(value.name)}
          </div>

          <div className="min-w-0 text-left">
            <div className="flex items-center gap-2 min-w-0">
              <div className="text-sm font-semibold text-cp-text truncate">{value.name}</div>
              <span className={`text-[11px] px-2 py-0.5 rounded-full border ${statusStyle(value.status)}`}>
                {value.status}
              </span>
            </div>
            <div className="text-xs text-cp-muted truncate mt-0.5">{value.integration} • Client dashboard</div>
          </div>
        </div>

        <ChevronDown
          className={`shrink-0 text-cp-muted transition ${open ? "rotate-180" : ""}`}
          size={18}
        />
      </button>

      {open ? (
        <>
          <div
            className="absolute right-0 mt-3 w-full rounded-2xl bg-white/92 backdrop-blur-xl
                       border border-cp-border shadow-card overflow-hidden z-50"
          >
            <div className="p-3 border-b border-cp-border">
              <div className="flex items-center gap-2 rounded-xl bg-white border border-cp-border px-3 py-2">
                <Search className="text-cp-muted" size={16} />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search clients…"
                  className="w-full bg-transparent outline-none text-sm text-cp-text placeholder:text-cp-muted"
                />
              </div>
            </div>

            <div className="max-h-[360px] overflow-auto p-2">
              {filtered.length === 0 ? (
                <div className="p-4 text-sm text-cp-muted">No clients found.</div>
              ) : (
                filtered.map((c) => {
                  const active = c.id === value.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onChange(c);
                        setOpen(false);
                        setQ("");
                      }}
                      className={`w-full rounded-xl px-3 py-2.5 flex items-center justify-between gap-3
                                  transition text-left hover:bg-slate-50 ${active ? "bg-slate-50" : ""}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-9 w-9 rounded-full bg-gradient-to-br from-cp-blue to-cp-purple text-white
                                     flex items-center justify-center font-semibold shadow-soft shrink-0"
                        >
                          {initials(c.name)}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="text-sm font-semibold text-cp-text truncate">{c.name}</div>
                            <span className={`text-[11px] px-2 py-0.5 rounded-full border ${statusStyle(c.status)}`}>
                              {c.status}
                            </span>
                          </div>
                          <div className="text-xs text-cp-muted truncate mt-0.5">{c.integration}</div>
                        </div>
                      </div>

                      {active ? (
                        <div className="h-8 w-8 rounded-full bg-white border border-cp-border flex items-center justify-center">
                          <Check size={16} className="text-cp-blue" />
                        </div>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-3 border-t border-cp-border text-[11px] text-cp-muted flex items-center justify-between">
              <span>{clients.length} clients</span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setQ("");
                }}
                className="px-3 py-1 rounded-full bg-white border border-cp-border hover:bg-slate-50 transition"
              >
                Close
              </button>
            </div>
          </div>

          <button
            aria-label="Close"
            onClick={() => {
              setOpen(false);
              setQ("");
            }}
            className="fixed inset-0 z-40 cursor-default"
            style={{ background: "transparent" }}
          />
        </>
      ) : null}
    </div>
  );
}
