CREATE TABLE IF NOT EXISTS stock_locations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE
);
CREATE TABLE IF NOT EXISTS stock_operations (
  log_id TEXT PRIMARY KEY REFERENCES inventory_log(id),
  operation TEXT NOT NULL,
  location TEXT NOT NULL,
  destination TEXT NOT NULL DEFAULT '',
  amount_milli INTEGER NOT NULL,
  change_milli INTEGER NOT NULL,
  request TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS stock_log_item ON inventory_log(item_id);
