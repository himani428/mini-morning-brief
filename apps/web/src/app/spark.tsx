"use client";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import type { Brief } from "../../../api/src/engine";
import { money } from "@/lib/format";

export const direction = (change: number | null) => `rgb(var(--${!change ? "info" : change > 0 ? "up" : "down"}))`;

// Line ends in the day's direction colour; dashed lines mark the 20-day high and low.
export default function Spark({ stock: s, delay }: { stock: Brief; delay: number }) {
  const color = direction(s.change);
  const id = `spark-${s.symbol}`;
  return (
    <ResponsiveContainer>
      <AreaChart data={s.history} margin={{ top: 8, right: 10, bottom: 4, left: 0 }}>
        <defs>
          <linearGradient id={`${id}-line`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="rgb(var(--info))" /><stop offset="1" stopColor={color} /></linearGradient>
          <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0.35} /><stop offset="1" stopColor={color} stopOpacity={0} /></linearGradient>
        </defs>
        <YAxis hide domain={["dataMin", "dataMax"]} />
        <Tooltip contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)" }} formatter={(v) => money(Number(v))} labelFormatter={(i) => s.history[Number(i)]?.date} />
        {s.high20 !== null && <ReferenceLine y={s.high20} stroke="var(--muted)" strokeDasharray="3 5" strokeOpacity={0.6} />}
        {s.low20 !== null && <ReferenceLine y={s.low20} stroke="var(--muted)" strokeDasharray="3 5" strokeOpacity={0.6} />}
        <Area type="monotone" dataKey="close" name="Close" stroke={`url(#${id}-line)`} strokeWidth={2.5} fill={`url(#${id}-fill)`}
          animationDuration={2000} animationBegin={delay}
          dot={({ cx, cy, index }) => index === s.history.length - 1
            ? <g key={index}><circle className="pulse" cx={cx} cy={cy} r={4} fill={color} /><circle cx={cx} cy={cy} r={3.5} fill={color} /></g>
            : <g key={index} />} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
