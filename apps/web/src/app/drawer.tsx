"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { Bar, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Brief } from "../../../api/src/engine";
import type { Insights } from "../../../api/src/insights";
import { api } from "@/lib/api";
import { direction } from "./spark";
import { money, percent, tone } from "@/lib/format";

const tip = { background: "var(--bg)", border: "1px solid var(--line)" };

// Trading days shown; 1D is the previous close and the selected day.
const RANGES: Record<string, number> = { "1D": 2, "5D": 5, "1M": 22, "3M": 66 };

export default function Drawer({ stock: s, onClose }: { stock: Brief; onClose: () => void }) {
  const [range, setRange] = useState("1M");
  const [bars, setBars] = useState(s.history);
  useEffect(() => {
    api<Insights>(`/insights?date=${s.history.at(-1)?.date}`)
      .then((d) => setBars(d.stocks.find((x) => x.symbol === s.symbol)?.bars ?? s.history))
      .catch(() => {});
  }, [s]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-20 bg-black/60" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.aside role="dialog" aria-modal="true" aria-label={s.name} onClick={(e) => e.stopPropagation()}
        initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "tween" }}
        className="ml-auto h-full w-full max-w-lg overflow-y-auto border-l p-6" style={{ background: "var(--bg)", borderColor: "var(--line)" }}>
        <button autoFocus onClick={onClose} aria-label="Close" className="float-right p-2"><X /></button>
        <h2 className="text-2xl font-bold">{s.symbol}</h2>
        <p className="muted">{s.name}, {s.sector}</p>
        <p className="mt-4 text-4xl font-semibold">{money(s.close)} <span className={`text-lg ${tone(s.change)}`}>{percent(s.change)}</span></p>
        <p className="panel my-4 p-4">{s.sentence}</p>
        <p className="muted text-sm">20-day range: {money(s.low20)} to {money(s.high20)}</p>
        <div className="mt-6 flex gap-2">
          {Object.keys(RANGES).map((key) => <button key={key} aria-pressed={range === key} onClick={() => setRange(key)} className={`field ${range === key ? "!border-current" : ""}`}>{key}</button>)}
        </div>
        <div className="mt-3 h-64">
          <ResponsiveContainer>
            <ComposedChart data={bars.slice(-RANGES[range])}>
              <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} stroke="var(--muted)" fontSize={11} minTickGap={24} />
              <YAxis yAxisId="price" hide domain={["dataMin", "dataMax"]} />
              <YAxis yAxisId="volume" hide domain={[0, (max: number) => max * 4]} />
              <Tooltip contentStyle={tip} formatter={(v, name) => name === "Close" ? money(Number(v)) : Number(v).toLocaleString("en-IN")} />
              <Bar yAxisId="volume" dataKey="volume" name="Volume" fill="rgb(var(--info))" opacity={0.45} animationDuration={1200} />
              <Line yAxisId="price" dataKey="close" name="Close" stroke={direction(s.change)} strokeWidth={2.5} dot={false} animationDuration={1600} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </motion.aside>
    </motion.div>
  );
}
