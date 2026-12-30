CREATE TABLE IF NOT EXISTS stock_cards (
  item_id TEXT PRIMARY KEY REFERENCES inventory_items(id),
  details TEXT NOT NULL,
  mark TEXT NOT NULL,
  rev INTEGER NOT NULL,
  stamp TEXT NOT NULL
);
