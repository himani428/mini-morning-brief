"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import type { Brief, Instrument } from "../../../../api/src/engine";
import { api } from "@/lib/api";
import { money, percent, tone } from "@/lib/format";

export default function WatchlistPage() {
  const [all, setAll] = useState<Instrument[]>([]);
  const [watched, setWatched] = useState<Instrument[]>();
  const [briefs, setBriefs] = useState<Brief[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [a, w] = await Promise.all([api<Instrument[]>("/instruments"), api<Instrument[]>("/watchlist")]);
    setAll(a);
    setWatched(w);
    if (a.length) setBriefs((await api<{ briefs: Brief[] }>("/brief")).briefs);
  }, []);
  useEffect(() => { load().catch((e) => setError(e.message)); }, [load]);

  async function change(symbol: string, add: boolean) {
    setBusy(true);
    setError("");
    try {
      if (add) await api("/watchlist", { method: "POST", body: JSON.stringify({ symbol }) });
      else await api(`/watchlist/${encodeURIComponent(symbol)}`, { method: "DELETE" });
      setRemoved(add ? "" : symbol);
      await load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  const matches = all.filter((s) => !watched?.some((w) => w.symbol === s.symbol) &&
    `${s.symbol} ${s.name} ${s.sector}`.toLowerCase().includes(query.toLowerCase()));
  const sectors = [...new Set(watched?.map((s) => s.sector))];

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Watchlist</h1>
      <p className="muted mt-1">{watched?.length ?? 0} tracked, {briefs.filter((b) => b.flags.length).length} with alerts</p>
      {error && <p role="alert" className="panel mt-4 p-4">{error}</p>}

      <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (query && matches[0] && !busy) { change(matches[0].symbol, true); setQuery(""); } }}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search symbol, company or sector, then press Enter" aria-label="Search stocks" className="field w-full !py-3" />
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        <AnimatePresence>
          {matches.map((s) => (
            <motion.button layout key={s.symbol} disabled={busy} onClick={() => change(s.symbol, true)} title={`${s.name}, ${s.sector}`}
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} whileTap={{ scale: 0.92 }}
              className="field flex items-center gap-2 hover:!border-blue-400"><Plus size={14} />{s.symbol}</motion.button>
          ))}
        </AnimatePresence>
        {watched && !matches.length && <p className="muted text-sm">No more matching stocks</p>}
      </div>

      {watched && !watched.length && <p className="panel mt-6 p-6">No stocks yet. Add one above.</p>}
      <ul className="mt-6 space-y-3">
        <AnimatePresence>
          {watched?.map((s) => {
            const b = briefs.find((x) => x.symbol === s.symbol);
            return (
              <motion.li layout key={s.symbol} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} whileHover={{ y: -2 }}
                className="panel flex items-center gap-4 p-4">
                <div className="min-w-0 flex-1"><p className="font-bold">{s.symbol}</p><p className="muted truncate text-sm">{s.name}, {s.sector}</p></div>
                {b && <div className="text-right"><p>{money(b.close)}</p><p className={`text-sm ${tone(b.change)}`}>{percent(b.change)}</p></div>}
                {b && <p className="muted hidden w-24 text-sm sm:block">{b.flags.length ? `${b.flags.length} alert${b.flags.length > 1 ? "s" : ""}` : "No alerts"}</p>}
                <button disabled={busy} onClick={() => change(s.symbol, false)} aria-label={`Remove ${s.symbol}`} className="p-2 hover:text-rose-500"><Trash2 size={17} /></button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {!!sectors.length && (
        <section className="panel mt-6 p-5">
          <h2 className="mb-3 font-semibold">Sectors</h2>
          {sectors.map((name) => {
            const count = watched!.filter((s) => s.sector === name).length;
            return (
              <div key={name} className="mb-2 text-sm">
                <p className="flex justify-between"><span>{name}</span><span>{count}</span></p>
                <motion.div className="h-1.5 rounded bg-blue-400" initial={{ width: 0 }} animate={{ width: `${(count / watched!.length) * 100}%` }} />
              </div>
            );
          })}
        </section>
      )}

      {removed && (
        <div role="status" className="fixed bottom-4 right-4 z-10 flex gap-4 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-xl">
          Removed {removed}
          <button disabled={busy} onClick={() => change(removed, true)} className="font-semibold text-blue-300">Undo</button>
          <button onClick={() => setRemoved("")}>Dismiss</button>
        </div>
      )}
    </>
  );
}
