"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Brief, Level } from "../../../../api/src/engine";
import type { Insights } from "../../../../api/src/insights";
import { api } from "@/lib/api";
import { FLAG, money, percent, tone } from "@/lib/format";
import Drawer from "../drawer";

const TABS = ["Heatmap", "Screener", "Sectors", "Timeline"];
const EMPTY = { q: "", sector: "", level: "", change: "", ratio: "", min: "", max: "" };
const COLUMNS = [["symbol", "Symbol"], ["sector", "Sector"], ["close", "Price"], ["change", "Change"], ["volumeRatio", "Volume ratio"]] as const;

export default function InsightsPage() {
  const [data, setData] = useState<Insights>();
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState(TABS[0]);
  const [f, setF] = useState(EMPTY);
  const [sort, setSort] = useState<{ key: keyof Brief; dir: number }>({ key: "change", dir: -1 });
  const [presets, setPresets] = useState<Record<string, typeof EMPTY>>({});
  const [name, setName] = useState("");
  const [level, setLevel] = useState("");
  const [open, setOpen] = useState<Brief>();
  const close = useCallback(() => setOpen(undefined), []);

  useEffect(() => {
    let stale = false;
    setError("");
    api<Insights>(`/insights${date && `?date=${date}`}`)
      .then((d) => !stale && setData(d))
      .catch((e) => !stale && setError(e.message));
    return () => { stale = true; };
  }, [date]);
  useEffect(() => { try { setPresets(JSON.parse(localStorage.getItem("presets") ?? "{}")); } catch {} }, []);
  const save = () => {
    const next = { ...presets, [name.trim()]: f };
    setPresets(next); setName("");
    try { localStorage.setItem("presets", JSON.stringify(next)); } catch {}
  };

  const all = data?.briefs ?? [];
  const rows = all.filter((b) =>
    `${b.symbol} ${b.name}`.toLowerCase().includes(f.q.toLowerCase()) &&
    (!f.sector || b.sector === f.sector) &&
    (!f.level || b.flags.some((x) => x.level === f.level)) &&
    (!f.change || (b.change !== null && Math.abs(b.change) >= +f.change)) &&
    (!f.ratio || (b.volumeRatio !== null && b.volumeRatio >= +f.ratio)) &&
    (!f.min || (b.close !== null && b.close >= +f.min)) &&
    (!f.max || (b.close !== null && b.close <= +f.max)))
    .sort((a, b) => sort.dir * (typeof a[sort.key] === "string"
      ? String(a[sort.key]).localeCompare(String(b[sort.key]))
      : Number(a[sort.key] ?? -Infinity) - Number(b[sort.key] ?? -Infinity) || 0));
  const events = (data?.stocks ?? []).flatMap((s) => s.events.map((e) => ({ ...e, symbol: s.symbol })))
    .filter((e) => !level || e.flags.some((x) => x.level === level))
    .sort((a, b) => b.date.localeCompare(a.date) || a.symbol.localeCompare(b.symbol));
  const volumes = new Map(data?.stocks.map((s) => [s.symbol, s.bars.find((b) => b.date === data.date)?.volume ?? 0]));
  const levels = (value: string, set: (v: string) => void) => (
    <select aria-label="Flag level" value={value} onChange={(e) => set(e.target.value)} className="field">
      <option value="">All levels</option>{(["CRITICAL", "CAUTION", "INFO"] as Level[]).map((l) => <option key={l}>{l}</option>)}
    </select>
  );

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-bold tracking-tight">Insights</h1>
        <input type="date" aria-label="Date" value={date || data?.date || ""} onChange={(e) => setDate(e.target.value)} className="field" />
      </header>
      <div className="my-5 flex flex-wrap gap-2">
        {TABS.map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className={`field ${tab === t ? "!border-current font-semibold" : ""}`}>{t}</button>)}
      </div>
      {error && <p role="alert" className="panel p-4">{error}</p>}
      {!data && !error && <div className="panel h-64 animate-pulse" />}
      {data && !all.length && <p className="panel p-6">Add stocks on the Watchlist page to see insights.</p>}

      {!!all.length && !error && (
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          {tab === "Heatmap" && (
            <>
              <p className="muted mb-2 text-sm">Colour shows daily change. Width shows traded volume.</p>
              <div className="flex flex-wrap gap-1">
                {all.map((b) => (
                  <motion.button layout key={b.symbol} onClick={() => setOpen(b)} whileHover={{ scale: 1.03 }}
                    style={{ flexGrow: Math.sqrt(volumes.get(b.symbol) ?? 0) || 1,
                      background: b.change ? `rgb(var(--${b.change > 0 ? "up" : "down"}) / ${Math.min(0.15 + Math.abs(b.change) / 14, 0.6)})` : "var(--panel)" }}
                    className="group relative h-32 basis-32 rounded-lg p-3 text-left hover:z-10">
                    <b>{b.symbol}</b><span className="block">{percent(b.change)}</span>
                    <span className="panel pointer-events-none absolute left-0 top-full z-10 hidden w-48 p-3 text-xs group-hover:block group-focus-visible:block" style={{ background: "var(--bg)" }}>
                      {b.symbol}, {b.sector}<br />{money(b.close)} ({percent(b.change)})<br />Volume ratio {b.volumeRatio?.toFixed(1) ?? "–"}
                    </span>
                  </motion.button>
                ))}
              </div>
            </>
          )}

          {tab === "Screener" && (
            <>
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                {([["q", "Symbol or company"], ["change", "Min. move %"], ["ratio", "Min. volume ratio"], ["min", "Min. price"], ["max", "Max. price"]] as const).map(([key, label]) => (
                  <input key={key} type={key === "q" ? "text" : "number"} min={0} aria-label={label} placeholder={label} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className="field min-w-0" />
                ))}
                <select aria-label="Sector" value={f.sector} onChange={(e) => setF({ ...f, sector: e.target.value })} className="field">
                  <option value="">All sectors</option>{data!.sectors.map((s) => <option key={s.sector}>{s.sector}</option>)}
                </select>
                {levels(f.level, (v) => setF({ ...f, level: v }))}
                <button onClick={() => setF(EMPTY)} className="field">Reset filters</button>
              </div>
              <div className="my-3 flex flex-wrap gap-2">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Preset name" aria-label="Preset name" className="field" />
                <button disabled={!name.trim()} onClick={save} className="field disabled:opacity-40">Save preset</button>
                {Object.entries(presets).map(([key, value]) => <button key={key} onClick={() => setF(value)} className="field">{key}</button>)}
              </div>
              <div className="panel overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-sm">
                  <thead><tr>{COLUMNS.map(([key, label]) => (
                    <th key={key} aria-sort={sort.key === key ? (sort.dir > 0 ? "ascending" : "descending") : "none"} className="p-3">
                      <button onClick={() => setSort({ key, dir: sort.key === key ? -sort.dir : 1 })}>{label} {sort.key === key ? (sort.dir > 0 ? "↑" : "↓") : ""}</button>
                    </th>))}</tr></thead>
                  <tbody>{rows.map((b) => (
                    <tr key={b.symbol} className="border-t hover:bg-neutral-500/10" style={{ borderColor: "var(--line)" }}>
                      <td className="p-3"><button onClick={() => setOpen(b)} className="font-bold underline">{b.symbol}</button></td>
                      <td className="p-3">{b.sector}</td><td className="p-3">{money(b.close)}</td>
                      <td className={`p-3 ${tone(b.change)}`}>{percent(b.change)}</td><td className="p-3">{b.volumeRatio?.toFixed(2) ?? "–"}</td>
                    </tr>))}</tbody>
                </table>
                {!rows.length && <p className="muted p-4">No stocks match these filters.</p>}
              </div>
            </>
          )}

          {tab === "Sectors" && (
            <div className="grid gap-4 lg:grid-cols-2">
              {([["avgChange", "Average daily change (%)"], ["avgVolumeRatio", "Average volume ratio"], ["up", "Stocks up"], ["down", "Stocks down"]] as const).map(([key, label]) => (
                <section key={key} className="panel min-w-0 p-4">
                  <h2 className="mb-2 font-semibold">{label}</h2>
                  <div style={{ height: data!.sectors.length * 34 + 40 }}>
                    <ResponsiveContainer>
                      <BarChart data={data!.sectors} layout="vertical">
                        <XAxis type="number" stroke="var(--muted)" fontSize={11} />
                        <YAxis type="category" dataKey="sector" width={110} stroke="var(--muted)" fontSize={11} />
                        <Tooltip cursor={false} contentStyle={{ background: "var(--bg)" }} formatter={(v) => Number(v).toFixed(2)} />
                        <Bar dataKey={key} name={label} radius={[0, 4, 4, 0]} animationDuration={1400}>
                          {data!.sectors.map((s) => <Cell key={s.sector} fill={`rgb(var(--${key === "up" ? "up" : key === "down" ? "down" : key === "avgVolumeRatio" ? "info" : (s.avgChange ?? 0) < 0 ? "down" : "up"}))`} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              ))}
            </div>
          )}

          {tab === "Timeline" && (
            <>
              {levels(level, setLevel)}
              {!events.length && <p className="muted mt-3">No flags for this selection.</p>}
              <ul className="mt-3 space-y-2">
                {events.map((e) => (
                  <li key={e.symbol + e.date}>
                    <a href={`/?date=${e.date}&stock=${e.symbol}`} className="panel block p-4">
                      <b>{e.symbol}</b> <span className="muted text-sm">{e.date}</span>
                      <span className="my-1 flex flex-wrap gap-2 text-xs">{e.flags.map((x) => <span key={x.label} className={`rounded px-2 py-1 ${FLAG[x.level]}`}>{x.level.toLowerCase()}: {x.label}</span>)}</span>
                      <span className="text-sm">{e.sentence}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </motion.div>
      )}
      <AnimatePresence>{open && <Drawer stock={open} onClose={close} />}</AnimatePresence>
    </>
  );
}
