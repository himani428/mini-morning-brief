"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import type { Brief, Instrument } from "../../../api/src/engine";
import { api } from "@/lib/api";
import { exportCsv } from "@/lib/format";

export default function Palette({ onTheme }: { onTheme: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [stocks, setStocks] = useState<Instrument[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!open) return;
    setQuery(""); setIndex(0); setError("");
    api<Instrument[]>("/watchlist").then(setStocks).catch((e) => setError(e.message));
  }, [open]);

  const isDate = /^\d{4}-\d{2}-\d{2}$/.test(query);
  const commands = [
    { label: "Go to Morning Brief", run: () => router.push("/") },
    { label: "Go to Watchlist", run: () => router.push("/watchlist") },
    { label: "Go to Insights", run: () => router.push("/insights") },
    { label: "Switch theme", run: onTheme },
    { label: "Export latest brief as CSV", run: () => api<{ date: string; briefs: Brief[] }>("/brief").then((d) => exportCsv(d.date, d.briefs)) },
    ...stocks.map((s) => ({ label: `Open ${s.symbol}, ${s.name}`, run: () => location.assign(`/?stock=${encodeURIComponent(s.symbol)}`) })),
  ].filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));
  if (isDate) commands.push({ label: `Show brief for ${query}`, run: () => location.assign(`/?date=${query}`) });
  const run = (i: number) => { if (commands[i]) { setOpen(false); commands[i].run(); } };

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Search and commands (Ctrl+K)" className="p-3"><Search size={18} /></button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-30 bg-black/60 p-4 pt-24 text-base" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div onClick={(e) => e.stopPropagation()} initial={{ y: -12 }} animate={{ y: 0 }} className="mx-auto max-w-lg rounded-xl border p-2" style={{ background: "var(--bg)", borderColor: "var(--line)" }}>
              <input autoFocus value={query} aria-label="Command" placeholder="Search stocks, pages, or type a date YYYY-MM-DD" className="field w-full"
                onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    setIndex((index + (e.key === "ArrowDown" ? 1 : commands.length - 1)) % (commands.length || 1));
                  }
                  if (e.key === "Enter") run(index);
                }} />
              <ul className="mt-2 max-h-72 overflow-y-auto">
                {commands.map((c, i) => (
                  <li key={c.label}><button ref={i === index ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined} onClick={() => run(i)}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm ${i === index ? "bg-neutral-500/25" : ""}`}>{c.label}</button></li>
                ))}
              </ul>
              {(error || !commands.length) && <p className="muted p-3 text-sm">{error || "No matches"}</p>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
