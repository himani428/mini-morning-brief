import { expect, it } from "vitest";
import { buildBrief } from "../src/engine";
import { flagTimeline, sectorStats } from "../src/insights";

const d = (i: number) => new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10);
const bars = (last: number) => Array.from({ length: 21 }, (_, i) => ({ date: d(i), close: i === 20 ? last : 100, volume: 100 }));
const info = { symbol: "A", name: "A", sector: "S" };

it("lists only dates with flags, using engine rules", () => {
  const events = flagTimeline(info, bars(106));
  expect(events.map((e) => e.date)).toEqual([d(20)]);
  expect(events[0].flags.map((f) => f.label)).toEqual(["Large move", "New 20-day high"]);
});
it("averages known changes per sector", () => {
  const briefs = [106, 98].map((c) => buildBrief(info, bars(c), d(20)));
  briefs.push(buildBrief(info, [], d(20)));
  expect(sectorStats(briefs)).toEqual([{ sector: "S", avgChange: 2, up: 1, down: 1, avgVolumeRatio: 1 }]);
});