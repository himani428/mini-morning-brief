"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { animate, AnimatePresence, motion } from "framer-motion";
import { Download, RefreshCw } from "lucide-react";
import type { Brief } from "../../../api/src/engine";
import { api } from "@/lib/api";
import { amount, exportCsv, FLAG, money, percent, tone } from "@/lib/format";
import Drawer from "./drawer";
import Spark from "./spark";

const FILTERS: Record<string, (b: Brief) => boolean> = {
  All: () => true,
  Critical: (b) => b.flags.some((f) => f.level === "CRITICAL"),
  Caution: (b) => b.flags.some((f) => f.level === "CAUTION"),
  "No alerts": (b) => b.status === "OK" && !b.flags.length,
  Gainers: (b) => (b.change ?? 0) > 0,
  Losers: (b) => (b.change ?? 0) < 0,
};

function Count({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => animate(0, to, { duration: 0.7, onUpdate: (v) => setN(Math.round(v)) }).stop, [to]);
  return <>{n}</>;
}

export default function BriefPage() {
  const [picked, setPicked] = useState<string>();
  const [data, setData] = useState<{ date: string; briefs: Brief[] }>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [sector, setSector] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Brief>();

  useEffect(() => setPicked(new URLSearchParams(location.search).get("date") ?? ""), []);

  const load = useCallback(() => {
    if (picked === undefined) return;
    setLoading(true);
    setError("");
    api<{ date: string; briefs: Brief[] }>(`/brief${picked && `?date=${picked}`}`)
      .then((d) => {
        setData(d);
        const symbol = new URLSearchParams(location.search).get("stock");
        if (symbol) { setOpen(d.briefs.find((b) => b.symbol === symbol)); history.replaceState(null, "", location.pathname); }
      })
      .catch((e) => { setData(undefined); setError(e.message); })
      .finally(() => setLoading(false));
  }, [picked]);
  useEffect(load, [load]);
  const close = useCallback(() => setOpen(undefined), []);

  const all = data?.briefs ?? [];
  const shown = all.filter((b) => FILTERS[filter](b) && (!sector || b.sector === sector) &&
    `${b.symbol} ${b.name}`.toLowerCase().includes(query.toLowerCase()));
  const moved = all.filter((b) => b.change !== null).sort((a, b) => b.change! - a.change!);
  const movers = [["Top gainer", moved.find((b) => b.change! > 0)], ["Top loser", [...moved].reverse().find((b) => b.change! < 0)]] as const;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold tracking-tighter sm:text-6xl">Morning Brief</h1>
          <p className="muted mt-1">
            {data ? `Sample end-of-day data as of ${new Date(data.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}` : "Sample end-of-day data"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="date" aria-label="Brief date" value={picked || data?.date || ""} onChange={(e) => setPicked(e.target.value)} className="field" />
          <button onClick={load} aria-label="Refresh" className="field"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /></button>
          <button disabled={!shown.length} onClick={() => exportCsv(data!.date, shown)} className="field flex items-center gap-2 disabled:opacity-40"><Download size={16} />Export CSV</button>
        </div>
      </header>

      {error && <p role="alert" className="panel mt-6 p-4">{error}</p>}
      {!data && loading && <div className="mt-6 grid gap-4 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="panel h-48 animate-pulse" />)}</div>}

      {data && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <section className="panel col-span-2 p-6 lg:row-span-2">
              <h2 className="muted text-sm">Market breadth</h2>
              <p className="my-4 flex flex-wrap items-baseline gap-x-10">
                {(["Gainers", "Losers"] as const).map((k) => (
                  <span key={k} className="flex items-baseline gap-4">
                    <span className={`text-6xl font-semibold sm:text-7xl ${k === "Gainers" ? "text-emerald-500" : "text-rose-500"}`}><Count to={moved.filter(FILTERS[k]).length} /></span>
                    <span className="muted text-xl tracking-wide">{k === "Gainers" ? "up" : "down"}</span>
                  </span>
                ))}
              </p>
              <div className="flex h-2 gap-1 overflow-hidden rounded">
                {(["Gainers", "Losers"] as const).map((k) => <motion.div key={k} initial={{ flexGrow: 0 }} animate={{ flexGrow: moved.filter(FILTERS[k]).length }} transition={{ duration: 1 }} className={k === "Gainers" ? "bg-emerald-500" : "bg-rose-500"} />)}
              </div>
              <div className="mt-4 flex flex-wrap gap-8">
                {movers.map(([label, b]) => b && <button key={label} onClick={() => setOpen(b)} className="text-left"><span className="muted block text-sm">{label}</span><span className="text-xl font-semibold">{b.symbol}</span> <span className={tone(b.change)}>{percent(b.change)}</span></button>)}
              </div>
            </section>
            {["All", "Critical", "Caution", "No alerts"].map((key) => (
              <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)} className={`panel p-4 text-left ${filter === key ? "!border-current" : ""}`}>
                <span className="muted text-sm">{key === "All" ? "Stocks tracked" : key}</span>
                <span className={`block text-4xl font-semibold ${key === "Critical" ? "text-red-500" : key === "Caution" ? "text-amber-500" : ""}`}><Count to={all.filter(FILTERS[key]).length} /></span>
              </button>
            ))}
          </div>

          <div className="my-4" />
          <div className="mb-4 flex flex-wrap gap-2">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search symbol or company" aria-label="Search" className="field grow" />
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter" className="field">{Object.keys(FILTERS).map((k) => <option key={k}>{k}</option>)}</select>
            <select value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector" className="field">
              <option value="">All sectors</option>{[...new Set(all.map((b) => b.sector))].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>

          {!all.length && <p className="panel p-6">Your watchlist is empty. <Link href="/watchlist" className="underline">Add stocks</Link></p>}
          {all.length > 0 && !shown.length && <p className="muted">No stocks match these filters.</p>}

          <motion.div layout className="grid gap-4 lg:grid-cols-2">
            <AnimatePresence>
              {shown.map((b, i) => (
                <motion.button layout key={b.symbol} onClick={() => setOpen(b)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}
                  exit={{ opacity: 0, scale: 0.96 }} whileHover={{ y: -4 }} className="panel min-w-0 overflow-hidden p-5 text-left">
                  <div className="flex justify-between gap-3">
                    <div><h2 className="text-xl font-bold">{b.symbol}</h2><p className="muted text-sm">{b.name}, {b.sector}</p></div>
                    <div className="text-right">
                      <p className="text-2xl font-semibold">{money(b.close)}</p>
                      {b.change !== null && <p className={`text-sm ${tone(b.change)}`}>{amount(b)! > 0 ? "+" : ""}{amount(b)!.toFixed(2)} ({percent(b.change)})</p>}
                    </div>
                  </div>
                  <div className="-mx-5 my-3 h-28">
                    <Spark stock={b} delay={i * 150} />
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-medium">
                    {b.flags.map((f) => <span key={f.label} className={`rounded-md px-2 py-1 ${FLAG[f.level]}`}>{f.level.toLowerCase()}: {f.label}</span>)}
                  </div>
                  <p className="my-3 text-sm">{b.sentence}</p>
                  <p className="muted text-xs">Volume {b.volumeRatio?.toFixed(1) ?? "–"}×, 20-day high {money(b.high20)}, low {money(b.low20)}</p>
                </motion.button>
              ))}
            </AnimatePresence>
          </motion.div>
        </>
      )}
      <AnimatePresence>{open && <Drawer stock={open} onClose={close} />}</AnimatePresence>
    </>
  );
}
