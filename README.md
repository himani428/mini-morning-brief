# Mini Morning Brief
A factual pre-market brief for a watchlist of stocks.

**Stack:** Next.js, Tailwind, Framer Motion, Recharts; Express, Zod, Prisma, PostgreSQL; Python import; Vitest.

**Folders:** `apps/api/src` (engine.ts = rules, app.ts = API), `apps/web/src` (pages), `prisma` (schema, migrations), `scripts` (import).

## Run
With Docker: `docker compose up --build`, then open http://localhost:3000. This migrates and imports the sample sheet. Add stocks on the Watchlist page.

Without Docker (Node 22, Python 3.10+, PostgreSQL):
```sh
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/brief
npm install && npx prisma generate && npm run migrate
pip install -r scripts/requirements.txt
python scripts/import_data.py            # or pass a local CSV path
npm run dev
```
Environment variables are listed in `.env.example`. Tests: `npm test`.

## Bad rows
Each is logged with its line number and reason, then skipped: missing field, invalid date, non-numeric value, price <= 0, negative or fractional volume, inconsistent OHLC. For a repeated symbol and date, the last valid row in the file wins (treated as a correction). Upserts keep re-runs free of duplicates. A re-run does not delete rows that were removed from the CSV.

## Rules
- "Previous 20 days" are the stock's own 20 trading days before the brief date.
- Fewer than 21 days: "Not enough history", no flags. No row on that date: "No trade on this date", no flags.
- Thresholds use unrounded values (float noise removed), so 1.999% shows as 2.00% but is not flagged.
- Order: highest flag level, absolute change, symbol.

## API
| Route | Result |
|---|---|
| GET /health | status |
| GET /instruments | all stocks |
| GET /watchlist | watched stocks |
| POST /watchlist `{"symbol":"X"}` | 201; 400 invalid, 404 unknown, 409 duplicate |
| DELETE /watchlist/:symbol | 204; 404 |
| GET /insights?date=YYYY-MM-DD | briefs, sector stats, price history and flag timeline |
| GET /brief?date=YYYY-MM-DD | brief (latest by default); 400, 404 |

## Deploy
1. Neon or Supabase: create a database, then run `npm run migrate` and the import with its `DATABASE_URL`.
2. Render web service (repo root). Build: `npm install --include=dev && npx prisma generate && npm run build -w api`. Start: `npm start -w api`. Set `DATABASE_URL` and `CORS_ORIGIN` (your Vercel URL).
3. Vercel: root directory `apps/web`, enable access to files outside it, set `NEXT_PUBLIC_API_URL` to the Render URL.

## Design decisions
The engine is pure functions, so rules are testable without a database. Briefs are computed on request, which is enough for this data size. The watchlist is single-user. Colour is reserved for flags.

## Limitations and next steps
No auth, caching or API integration tests. The brief loads all prior prices for watched stocks. Next: CI, a sector summary, limiting the price query.

## Time spent
_Fill in your own before submitting._