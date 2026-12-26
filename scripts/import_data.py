"""Load the sample CSV into PostgreSQL. Usage: python import_data.py [file-or-url]"""
import csv, io, logging, os, sys, urllib.request
from datetime import datetime
from decimal import Decimal

SHEET = "https://docs.google.com/spreadsheets/d/17tg5B1KewKy6khCKqIcUc-s8dcbr5ugDN1pW_F8msoY/export?format=csv"
FIELDS = ["date", "symbol", "name", "sector", "open", "high", "low", "close", "volume"]
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")


def read_text(source):
    if source.startswith("http"):
        with urllib.request.urlopen(source, timeout=30) as response:
            return response.read().decode("utf-8-sig")
    with open(source, encoding="utf-8-sig") as file:
        return file.read()


def parse(row):
    """Return a clean row, or raise ValueError with the reason it is invalid."""
    values = {key: (row.get(key) or "").strip() for key in FIELDS}
    missing = [key for key, value in values.items() if not value]
    if missing:
        raise ValueError(f"missing {', '.join(missing)}")
    try:
        values["date"] = datetime.strptime(values["date"], "%Y-%m-%d").date()
    except ValueError:
        raise ValueError("invalid date")
    try:
        for key in ("open", "high", "low", "close", "volume"):
            values[key] = Decimal(values[key])
            if not values[key].is_finite():
                raise ArithmeticError
    except ArithmeticError:
        raise ValueError("invalid number")
    if min(values[k] for k in ("open", "high", "low", "close")) <= 0:
        raise ValueError("price is zero or negative")
    if values["volume"] < 0 or values["volume"] != int(values["volume"]):
        raise ValueError("volume is negative or not a whole number")
    if values["high"] < max(values["open"], values["close"], values["low"]) or \
       values["low"] > min(values["open"], values["close"]):
        raise ValueError("inconsistent open/high/low/close")
    values["symbol"] = values["symbol"].upper()
    return values


def clean_rows(text):
    reader = csv.DictReader(io.StringIO(text))
    if not set(FIELDS) <= set(reader.fieldnames or []):
        sys.exit("Not the expected CSV. Check the sheet is public or pass a local file.")
    rows, skipped = {}, 0
    for line, raw in enumerate(reader, start=2):
        try:
            row = parse(raw)
        except ValueError as error:
            logging.warning("line %d skipped: %s", line, error)
            skipped += 1
            continue
        key = (row["symbol"], row["date"])
        if key in rows:  # the later row is treated as a correction
            logging.warning("line %d replaces an earlier duplicate of %s %s", line, *key)
            skipped += 1
        rows[key] = row
    return list(rows.values()), skipped


def save(rows):
    import psycopg
    url = os.environ["DATABASE_URL"].split("?")[0]
    with psycopg.connect(url) as conn, conn.cursor() as cur:
        cur.executemany(
            "INSERT INTO instrument VALUES (%(symbol)s,%(name)s,%(sector)s) "
            "ON CONFLICT (symbol) DO UPDATE SET name=EXCLUDED.name, sector=EXCLUDED.sector", rows)
        cur.executemany(
            "INSERT INTO daily_price (date,symbol,open,high,low,close,volume) VALUES "
            "(%(date)s,%(symbol)s,%(open)s,%(high)s,%(low)s,%(close)s,%(volume)s) "
            "ON CONFLICT (symbol,date) DO UPDATE SET open=EXCLUDED.open, high=EXCLUDED.high, "
            "low=EXCLUDED.low, close=EXCLUDED.close, volume=EXCLUDED.volume", rows)


if __name__ == "__main__":
    good, bad = clean_rows(read_text(sys.argv[1] if len(sys.argv) > 1 else SHEET))
    save(good)
    logging.info("rows imported: %d, rows skipped: %d", len(good), bad)
