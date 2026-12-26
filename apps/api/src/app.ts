import cors from "cors";
import express, { ErrorRequestHandler } from "express";
import { PrismaClient, Prisma } from "@prisma/client";
import { z } from "zod";
import { buildBrief, orderBriefs } from "./engine";
import { flagTimeline, sectorStats } from "./insights";

const db = new PrismaClient();
const symbolSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9&-]{1,20}$/, "Invalid symbol");
const dateSchema = z.string().date("Date must be YYYY-MM-DD").optional();
const day = (d: Date) => d.toISOString().slice(0, 10);
class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

export const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? "http://localhost:3000" }));
app.use(express.json());

app.get("/health", (_req, res) => void res.json({ ok: true }));
app.get("/instruments", async (_req, res) => void res.json(await db.instrument.findMany({ orderBy: { symbol: "asc" } })));

const watchlist = async () =>
  (await db.watchlist.findMany({ include: { instrument: true }, orderBy: { createdAt: "asc" } })).map((w) => w.instrument);
app.get("/watchlist", async (_req, res) => void res.json(await watchlist()));

app.post("/watchlist", async (req, res) => {
  const { symbol } = z.object({ symbol: symbolSchema }).parse(req.body);
  if (!(await db.instrument.findUnique({ where: { symbol } }))) throw new HttpError(404, `Unknown symbol ${symbol}`);
  try {
    await db.watchlist.create({ data: { symbol } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      throw new HttpError(409, `${symbol} is already on the watchlist`);
    throw e;
  }
  res.status(201).json({ symbol });
});

app.delete("/watchlist/:symbol", async (req, res) => {
  const symbol = symbolSchema.parse(req.params.symbol);
  const { count } = await db.watchlist.deleteMany({ where: { symbol } });
  if (!count) throw new HttpError(404, `${symbol} is not on the watchlist`);
  res.status(204).end();
});

async function load(query: unknown) {
  let date = dateSchema.parse(query);
  if (!date) {
    const latest = await db.dailyPrice.aggregate({ _max: { date: true } });
    if (!latest._max.date) throw new HttpError(404, "No price data has been imported");
    date = day(latest._max.date);
  } else if (!(await db.dailyPrice.findFirst({ where: { date: new Date(date) } }))) {
    throw new HttpError(404, `No data for ${date}`);
  }
  const items = await db.watchlist.findMany({
    include: { instrument: { include: { prices: { where: { date: { lte: new Date(date) } }, orderBy: { date: "asc" } } } } },
  });
  const stocks = items.map(({ instrument: { prices, ...info } }) => ({
    info, bars: prices.map((p) => ({ date: day(p.date), close: Number(p.close), volume: Number(p.volume) })),
  }));
  const briefs = orderBriefs(stocks.map((s) => buildBrief(s.info, s.bars, date!)));
  return { date, stocks, briefs };
}

app.get("/brief", async (req, res) => {
  const { date, briefs } = await load(req.query.date);
  res.json({ date, briefs });
});

app.get("/insights", async (req, res) => {
  const { date, briefs, stocks } = await load(req.query.date);
  res.json({
    date, briefs, sectors: sectorStats(briefs),
    stocks: stocks.map((s) => ({ symbol: s.info.symbol, bars: s.bars, events: flagTimeline(s.info, s.bars) })),
  });
});

app.use((_req, res) => void res.status(404).json({ error: "Route not found" }));
const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof z.ZodError) return void res.status(400).json({ error: error.issues[0].message });
  const status = error.status ?? 500;
  if (status === 500) console.error(error);
  res.status(status).json({ error: status === 500 ? "Something went wrong" : error.message });
};
app.use(onError);