import { describe, expect, it } from "vitest";
import { Bar, buildBrief, orderBriefs } from "../src/engine";

const d = (i: number) => new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10);
function brief(close: number, volume = 100, symbol = "AAA", previous = 20) {
  const bars: Bar[] = Array.from({ length: previous }, (_, i) => ({ date: d(i), close: 100, volume: 100 }));
  bars.push({ date: d(previous), close, volume });
  return buildBrief({ symbol, name: symbol, sector: "X" }, bars.reverse(), d(previous));
}
const labels = (b: ReturnType<typeof brief>) => b.flags.map((f) => f.label);

describe("brief engine", () => {
  it("calculates facts from the previous 20 days only", () => {
    expect(brief(103, 260)).toMatchObject({ close: 103, change: 3, volumeRatio: 2.6, high20: 100, low20: 100 });
  });
  it.each([
    [101.99, ["New 20-day high"]],
    [102, ["Notable move", "New 20-day high"]],
    [98, ["Notable move", "New 20-day low"]],
    [104.99, ["Notable move", "New 20-day high"]],
    [105, ["Large move", "New 20-day high"]],
    [95, ["Large move", "New 20-day low"]],
    [100, []],
  ])("flags a close of %s", (close, expected) => expect(labels(brief(close))).toEqual(expected));
  it("flags volume at exactly 2.0, not below", () => {
    expect(labels(brief(100, 200))).toEqual(["Volume spike"]);
    expect(labels(brief(100, 199))).toEqual([]);
  });
  it("supports several flags and writes the sentence", () => {
    const b = brief(94, 250);
    expect(labels(b)).toEqual(["Large move", "Volume spike", "New 20-day low"]);
    expect(b.sentence).toBe("AAA closed at ₹94.00, down 6.00%, on 2.5 times its 20-day average volume.");
    expect(brief(103).sentence).toContain("up 3.00%");
  });
  it("needs 21 trading days", () => {
    expect(brief(120, 500, "AAA", 19)).toMatchObject({ status: "NOT_ENOUGH_HISTORY", change: null, flags: [] });
  });
  it("handles a symbol that did not trade", () => {
    expect(buildBrief({ symbol: "A", name: "A", sector: "X" }, [], d(0)).status).toBe("NO_TRADE");
  });
  it("orders by level, then size of move, then symbol", () => {
    const list = [brief(100, 100, "NONE"), brief(101, 100, "INFO"), brief(103, 100, "C3"),
      brief(96, 100, "C4"), brief(106, 100, "CRIT"), brief(103, 100, "B3")];
    expect(orderBriefs(list).map((b) => b.symbol)).toEqual(["CRIT", "C4", "B3", "C3", "INFO", "NONE"]);
  });
});
