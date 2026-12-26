import { Bar, Brief, buildBrief, Instrument } from "./engine";

export type FlagEvent = Pick<Brief, "flags" | "sentence"> & { date: string };
export type SectorStat = { sector: string; avgChange: number | null; up: number; down: number; avgVolumeRatio: number | null };
export type Insights = {
  date: string; briefs: Brief[]; sectors: SectorStat[];
  stocks: { symbol: string; bars: Bar[]; events: FlagEvent[] }[];
};

export const flagTimeline = (info: Instrument, bars: Bar[]): FlagEvent[] =>
  bars.map((bar) => ({ date: bar.date, ...buildBrief(info, bars, bar.date) }))
    .filter((b) => b.flags.length)
    .map(({ date, flags, sentence }) => ({ date, flags, sentence }))
    .sort((a, b) => b.date.localeCompare(a.date));

const average = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
};

export const sectorStats = (briefs: Brief[]): SectorStat[] =>
  [...new Set(briefs.map((b) => b.sector))].sort().map((sector) => {
    const list = briefs.filter((b) => b.sector === sector);
    return {
      sector,
      avgChange: average(list.map((b) => b.change)),
      up: list.filter((b) => (b.change ?? 0) > 0).length,
      down: list.filter((b) => (b.change ?? 0) < 0).length,
      avgVolumeRatio: average(list.map((b) => b.volumeRatio)),
    };
  });