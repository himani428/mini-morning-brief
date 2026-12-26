export type Level = "CRITICAL" | "CAUTION" | "INFO";
export type Instrument = { symbol: string; name: string; sector: string };
export type Bar = { date: string; close: number; volume: number };
export type Flag = { level: Level; label: string };
export type Brief = Instrument & {
  status: "OK" | "NOT_ENOUGH_HISTORY" | "NO_TRADE";
  close: number | null; change: number | null; volumeRatio: number | null;
  high20: number | null; low20: number | null;
  flags: Flag[]; sentence: string; history: Bar[];
};

// Removes float noise so exact 2% / 5% boundaries are not missed.
const clean = (n: number) => Math.round(n * 1e8) / 1e8;
const rupee = (n: number) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function flagsFor(change: number, ratio: number | null, close: number, high: number, low: number): Flag[] {
  const flags: Flag[] = [];
  const size = Math.abs(change);
  if (size >= 5) flags.push({ level: "CRITICAL", label: "Large move" });
  else if (size >= 2) flags.push({ level: "CAUTION", label: "Notable move" });
  if (ratio !== null && ratio >= 2) flags.push({ level: "CAUTION", label: "Volume spike" });
  if (close > high) flags.push({ level: "INFO", label: "New 20-day high" });
  if (close < low) flags.push({ level: "INFO", label: "New 20-day low" });
  return flags;
}

function sentenceFor(symbol: string, close: number, change: number, ratio: number | null) {
  const move = change === 0 ? "unchanged" : `${change > 0 ? "up" : "down"} ${Math.abs(change).toFixed(2)}%`;
  const volume = ratio === null ? "" : `, on ${ratio.toFixed(1)} times its 20-day average volume`;
  return `${symbol} closed at ${rupee(close)}, ${move}${volume}.`;
}

export function buildBrief(instrument: Instrument, bars: Bar[], date: string): Brief {
  const history = bars.filter((b) => b.date <= date).sort((a, b) => a.date.localeCompare(b.date));
  const today = history.at(-1);
  const traded = today?.date === date;
  const base: Brief = {
    ...instrument, status: traded ? "NOT_ENOUGH_HISTORY" : "NO_TRADE",
    close: traded ? today!.close : null, change: null, volumeRatio: null, high20: null, low20: null,
    flags: [], sentence: traded ? "Not enough history" : "No trade on this date", history: history.slice(-30),
  };
  if (!traded || history.length < 21) return base;

  const previous = history.slice(-21, -1);
  const closes = previous.map((b) => b.close);
  const prevClose = closes.at(-1)!;
  const average = previous.reduce((sum, b) => sum + b.volume, 0) / previous.length;
  const change = clean(((today!.close - prevClose) / prevClose) * 100);
  const volumeRatio = average > 0 ? clean(today!.volume / average) : null;
  const high20 = Math.max(...closes);
  const low20 = Math.min(...closes);
  return {
    ...base, status: "OK", change, volumeRatio, high20, low20,
    flags: flagsFor(change, volumeRatio, today!.close, high20, low20),
    sentence: sentenceFor(instrument.symbol, today!.close, change, volumeRatio),
  };
}

const WEIGHT: Record<Level, number> = { CRITICAL: 3, CAUTION: 2, INFO: 1 };
const rank = (b: Brief) => Math.max(0, ...b.flags.map((f) => WEIGHT[f.level]));
const size = (b: Brief) => (b.change === null ? -1 : Math.abs(b.change));

export const orderBriefs = (briefs: Brief[]) =>
  [...briefs].sort((a, b) => rank(b) - rank(a) || size(b) - size(a) || a.symbol.localeCompare(b.symbol));
