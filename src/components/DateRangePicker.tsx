import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { DayPicker } from "react-day-picker";
import type { DateRange } from "react-day-picker";
import "react-day-picker/dist/style.css";

function fmt(d: Date) {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function clampRangeToToday(range: DateRange | undefined, today: Date): DateRange | undefined {
  if (!range) return range;

  const from = range.from ? new Date(range.from) : undefined;
  let to = range.to ? new Date(range.to) : undefined;

  if (to && to > today) to = new Date(today);

  if (from && to && from > to) {
    const newFrom = new Date(today);
    newFrom.setDate(today.getDate() - 6);
    return { from: newFrom, to: new Date(today) };
  }

  return { from, to };
}

export default function DateRangePicker({
  value,
  onChange,
}: {
  value: DateRange;
  onChange: (r: DateRange) => void;
}) {
  const today = useMemo(() => new Date(), []);
  const [open, setOpen] = useState(false);

  const label = useMemo(() => {
    const safe = clampRangeToToday(value, today) || value;
    if (!safe?.from) return "Select dates";
    if (!safe.to) return fmt(safe.from);
    return `${fmt(safe.from)} — ${fmt(safe.to)}`;
  }, [value, today]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-3 rounded-2xl bg-white/75 backdrop-blur-xl border border-cp-border shadow-soft px-4 py-2.5
                   hover:bg-white/85 transition"
      >
        <div className="h-10 w-10 rounded-xl bg-white border border-cp-border shadow-soft flex items-center justify-center">
          <CalendarDays size={16} className="text-cp-blue" />
        </div>

        <div className="text-left leading-tight">
          <div className="text-[11px] tracking-[0.2em] text-cp-muted uppercase">Date filtering</div>
          <div className="text-sm font-semibold text-cp-text">{label}</div>
        </div>
      </button>

      {open ? (
        <>
          <div
            className="absolute right-0 mt-3 z-50 w-[360px] rounded-2xl bg-white/95 backdrop-blur-xl
                       border border-cp-border shadow-card p-3"
          >
            <div className="text-xs text-cp-muted px-2 pb-2">
              Choose a reporting window
            </div>

            <DayPicker
              mode="range"
              selected={clampRangeToToday(value, today)}
              onSelect={(r) => {
                const safe = clampRangeToToday(r, today);
                if (safe?.from) onChange({ from: safe.from, to: safe.to });
              }}
              numberOfMonths={2}
              disabled={{ after: today }}   // ✅ cannot select future
              toMonth={today}               // ✅ cannot navigate into future months
              captionLayout="dropdown"
              fromYear={today.getFullYear() - 2}
              toYear={today.getFullYear()}  // ✅ cannot choose future year
            />

            <div className="mt-2 flex justify-end gap-2">
              <button
                className="px-3 py-1.5 rounded-full border border-cp-border bg-white hover:bg-slate-50 text-sm"
                onClick={() => setOpen(false)}
              >
                Done
              </button>
            </div>
          </div>

          <button
            aria-label="Close"
            className="fixed inset-0 z-40 cursor-default"
            style={{ background: "transparent" }}
            onClick={() => setOpen(false)}
          />
        </>
      ) : null}
    </div>
  );
}
