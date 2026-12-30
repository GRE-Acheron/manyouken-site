CREATE TABLE IF NOT EXISTS work_weekdays (
  item_id TEXT PRIMARY KEY REFERENCES schedule_templates(id),
  weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6)
);

CREATE TABLE IF NOT EXISTS manager_todos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1)),
  archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1))
);
