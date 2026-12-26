import type { Brief, Level } from "../../../api/src/engine";

export const money = (n: number | null) =>
  n === null ? "–" : "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const percent = (n: number | null) => (n === null ? "–" : `${n > 0 ? "+" : ""}${n.toFixed(2)}%`);
export const tone = (n: number | null) => (!n ? "muted" : n > 0 ? "text-emerald-500" : "text-rose-500");
export const FLAG: Record<Level, string> = {
  CRITICAL: "bg-red-500/15 text-red-500", CAUTION: "bg-amber-500/15 text-amber-500", INFO: "bg-sky-500/15 text-sky-500",
};
export const amount = (b: Brief) => (b.change === null ? null : b.close! - b.history.at(-2)!.close);

export function exportCsv(date: string, briefs: Brief[]) {
  const rows = [["Date", "Symbol", "Close", "Change %", "Alerts", "Brief"],
    ...briefs.map((b) => [date, b.symbol, b.close, b.change?.toFixed(2), b.flags.map((f) => f.label).join("; "), b.sentence])];
  const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  link.download = `morning-brief-${date}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}
