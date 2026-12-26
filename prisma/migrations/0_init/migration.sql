CREATE TABLE "instrument" ("symbol" TEXT NOT NULL, "name" TEXT NOT NULL, "sector" TEXT NOT NULL, CONSTRAINT "instrument_pkey" PRIMARY KEY ("symbol"));
CREATE TABLE "daily_price" ("date" DATE NOT NULL, "symbol" TEXT NOT NULL, "open" DECIMAL(14,2) NOT NULL, "high" DECIMAL(14,2) NOT NULL, "low" DECIMAL(14,2) NOT NULL, "close" DECIMAL(14,2) NOT NULL, "volume" BIGINT NOT NULL, CONSTRAINT "daily_price_pkey" PRIMARY KEY ("symbol","date"));
CREATE INDEX "daily_price_date_idx" ON "daily_price"("date");
CREATE TABLE "watchlist" ("symbol" TEXT NOT NULL, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "watchlist_pkey" PRIMARY KEY ("symbol"));
ALTER TABLE "daily_price" ADD CONSTRAINT "daily_price_symbol_fkey" FOREIGN KEY ("symbol") REFERENCES "instrument"("symbol") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "watchlist" ADD CONSTRAINT "watchlist_symbol_fkey" FOREIGN KEY ("symbol") REFERENCES "instrument"("symbol") ON DELETE RESTRICT ON UPDATE CASCADE;
