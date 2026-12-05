"use client";
export function Kpi({ label, value, sub, help, tone }: { label: string; value: string; sub?: string; help: string; tone?: "red" | "sea" }) {
  return (
    <div className="card p-5 flex flex-col">
      <div className="text-xs font-semibold uppercase tracking-wider text-ink-3">{label}</div>
      <div className={`num text-2xl font-semibold mt-2 ${tone === "red" ? "text-plim-600" : tone === "sea" ? "text-sea-700" : "text-ink"}`}>{value}</div>
      {sub && <div className="num text-xs text-ink-3 mt-1">{sub}</div>}
      <p className="text-xs mt-3 leading-relaxed text-ink-3">{help}</p>
    </div>
  );
}

