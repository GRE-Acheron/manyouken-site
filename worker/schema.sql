-- 万葉軒 v3 · D1 schema（单环境：Workers + D1 + R2）
-- 约定：所有 JSON 字段以 TEXT 存（D1 无 JSONB），由 Worker 读写时 parse/stringify
-- 所有 *_at 为 ISO8601 UTC 字符串；date 为 'YYYY-MM-DD'；ym 为 'YYYY-MM'

/* ============ 内容域 ============ */

CREATE TABLE IF NOT EXISTS categories (
  id      TEXT PRIMARY KEY,
  sort    INTEGER NOT NULL DEFAULT 100,
  name    TEXT NOT NULL,              -- {ja,en,zh-CN,...}
  note    TEXT,                       -- 分类说明
  visible INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS subcategories (
  id    TEXT PRIMARY KEY,
  cat   TEXT NOT NULL REFERENCES categories(id),
  sort  INTEGER NOT NULL DEFAULT 100,
  name  TEXT NOT NULL
);

-- 已发布（线上内容，发布时由 draft 合并而来）
CREATE TABLE IF NOT EXISTS dishes_published (
  id          TEXT PRIMARY KEY,
  cat         TEXT NOT NULL,
  subcat      TEXT,
  sort        INTEGER NOT NULL DEFAULT 10,
  visible     INTEGER NOT NULL DEFAULT 1,
  price       INTEGER NOT NULL,
  old_price   INTEGER,
  status      TEXT NOT NULL DEFAULT 'available',   -- available | sold_out | off_hours
  status_note TEXT,
  count_value INTEGER,
  count_unit  TEXT,
  doc         TEXT NOT NULL,                        -- name/desc/ingredients/allergens/availability/images 等
  updated_at  TEXT NOT NULL
);

-- 草稿（后台编辑中的内容；deleted=1 表示草稿里删了，发布时生效）
CREATE TABLE IF NOT EXISTS dishes_draft (
  id         TEXT PRIMARY KEY,
  cat        TEXT NOT NULL,
  subcat     TEXT,
  sort       INTEGER NOT NULL DEFAULT 10,
  visible    INTEGER NOT NULL DEFAULT 1,
  price      INTEGER NOT NULL,
  old_price  INTEGER,
  status     TEXT NOT NULL DEFAULT 'available',
  status_note TEXT,
  count_value INTEGER,
  count_unit  TEXT,
  doc        TEXT NOT NULL,
  deleted    INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);

-- 标签组：每一组只回答顾客一个具体问题（温度 / 菜型 / 过敏原 / 饮食需求 / 出品时间）
CREATE TABLE IF NOT EXISTS tag_groups (
  id       TEXT PRIMARY KEY,
  sort     INTEGER NOT NULL DEFAULT 100,
  title    TEXT NOT NULL,                  -- {ja,en,zh-CN,...}
  purpose  TEXT NOT NULL DEFAULT 'filter', -- filter=筛选 / warn=警示 / info=仅说明
  multi    INTEGER NOT NULL DEFAULT 1,     -- 是否可多选
  visible  INTEGER NOT NULL DEFAULT 1
);

-- 标签：属性词（独立于分类），多语言；过敏原也是一类标签
CREATE TABLE IF NOT EXISTS tags (
  id       TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES tag_groups(id),
  sort     INTEGER NOT NULL DEFAULT 100,
  name     TEXT NOT NULL,             -- {ja,en,...}
  color    TEXT,
  icon     TEXT,
  visible  INTEGER NOT NULL DEFAULT 1,
  kind     TEXT NOT NULL DEFAULT 'attribute' -- temp | type | allergen | diet | time | attribute
);

CREATE TABLE IF NOT EXISTS dish_tags (
  dish_id TEXT NOT NULL,
  tag_id  TEXT NOT NULL,
  PRIMARY KEY (dish_id, tag_id)
);

-- 推荐角标（名物 / 看板），是营销标记，不进标签体系
CREATE TABLE IF NOT EXISTS badges (
  id    TEXT PRIMARY KEY,
  sort  INTEGER NOT NULL DEFAULT 100,
  name  TEXT NOT NULL,
  style TEXT DEFAULT 'ink'
);

CREATE TABLE IF NOT EXISTS dish_badges (
  dish_id  TEXT NOT NULL,
  badge_id TEXT NOT NULL,
  PRIMARY KEY (dish_id, badge_id)
);

/* ============ 文案域 ============ */

CREATE TABLE IF NOT EXISTS copies (
  key        TEXT NOT NULL,
  lang       TEXT NOT NULL,
  value      TEXT,
  updated_at TEXT,
  PRIMARY KEY (key, lang)
);

CREATE TABLE IF NOT EXISTS copy_groups (
  id    TEXT PRIMARY KEY,
  sort  INTEGER NOT NULL DEFAULT 100,
  label TEXT NOT NULL
);

/* ============ 日程本 ============ */

CREATE TABLE IF NOT EXISTS schedule_templates (
  id           TEXT PRIMARY KEY,
  phase        TEXT DEFAULT 'open',
  sort         INTEGER NOT NULL DEFAULT 100,
  title        TEXT NOT NULL,
  icon         TEXT,
  default_time TEXT,
  active       INTEGER NOT NULL DEFAULT 1
);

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

CREATE TABLE IF NOT EXISTS schedules (
  id          TEXT PRIMARY KEY,
  date        TEXT NOT NULL,
  template_id TEXT,
  title       TEXT NOT NULL,
  note        TEXT,
  done        INTEGER NOT NULL DEFAULT 0,
  done_by     TEXT,
  done_at     TEXT,
  created_by  TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules(date);

/* ============ 员工手册 ============ */

CREATE TABLE IF NOT EXISTS handbook (
  id         TEXT PRIMARY KEY,
  sort       INTEGER NOT NULL DEFAULT 100,
  parent_id  TEXT,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  visible    INTEGER NOT NULL DEFAULT 1,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS handbook_media (
  id          TEXT PRIMARY KEY,
  handbook_id TEXT NOT NULL,
  r2_key      TEXT NOT NULL,
  mime        TEXT,
  bytes       INTEGER,
  created_at  TEXT NOT NULL
);

/* ============ 库存 ============ */

CREATE TABLE IF NOT EXISTS inventory_items (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL,          -- ingredient | dish | supply
  ref_id       TEXT,                   -- kind=dish 时指向 dishes_published.id
  name         TEXT NOT NULL,
  unit         TEXT NOT NULL DEFAULT '個',
  qty          REAL NOT NULL DEFAULT 0,
  threshold    REAL NOT NULL DEFAULT 0,
  auto_soldout INTEGER NOT NULL DEFAULT 1,
  manual_override INTEGER NOT NULL DEFAULT 0,
  updated_at   TEXT,
  updated_by   TEXT
);

CREATE TABLE IF NOT EXISTS inventory_log (
  id        TEXT PRIMARY KEY,
  item_id   TEXT NOT NULL,
  delta     REAL NOT NULL,
  qty_after REAL NOT NULL,
  reason    TEXT,
  at        TEXT NOT NULL,
  by_user   TEXT
);
CREATE INDEX IF NOT EXISTS idx_invlog_item ON inventory_log(item_id, at);

/* ============ 记名（常客 / 赠品核销） ============ */

CREATE TABLE IF NOT EXISTS members (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  name_kana  TEXT,
  phone      TEXT,
  note       TEXT,
  tags       TEXT,
  visit_count INTEGER NOT NULL DEFAULT 0,
  last_visit TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS member_events (
  id          TEXT PRIMARY KEY,
  member_id   TEXT NOT NULL,
  kind        TEXT NOT NULL,           -- visit | gift | coupon | loan
  title       TEXT NOT NULL,
  qty         INTEGER DEFAULT 1,
  amount      INTEGER DEFAULT 0,
  issued_at   TEXT NOT NULL,
  redeemed_at TEXT,
  redeemed_by TEXT,
  note        TEXT
);
CREATE INDEX IF NOT EXISTS idx_mevents_member ON member_events(member_id, issued_at);

/* ============ 排班与工薪（店长专属） ============ */

CREATE TABLE IF NOT EXISTS staff (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  name_kana  TEXT,
  role       TEXT NOT NULL DEFAULT 'staff',   -- manager | staff
  hourly_wage INTEGER NOT NULL DEFAULT 1200,  -- 敏感
  active     INTEGER NOT NULL DEFAULT 1,
  joined_at  TEXT
);

CREATE TABLE IF NOT EXISTS shifts (
  id         TEXT PRIMARY KEY,
  staff_id   TEXT NOT NULL,
  date       TEXT NOT NULL,
  start      TEXT NOT NULL,
  end        TEXT NOT NULL,
  break_min  INTEGER NOT NULL DEFAULT 0,
  actual_min INTEGER,                          -- 实到岗分钟数（缺勤留空或 0）
  status     TEXT NOT NULL DEFAULT 'scheduled',-- scheduled | present | absent | leave | overtime
  note       TEXT
);
CREATE INDEX IF NOT EXISTS idx_shifts_date ON shifts(date, staff_id);

CREATE TABLE IF NOT EXISTS payroll_periods (
  ym        TEXT PRIMARY KEY,
  closed    INTEGER NOT NULL DEFAULT 0,
  closed_at TEXT,
  closed_by TEXT
);

CREATE TABLE IF NOT EXISTS payroll_lines (
  id          TEXT PRIMARY KEY,
  ym          TEXT NOT NULL,
  staff_id    TEXT NOT NULL,
  normal_min  INTEGER NOT NULL DEFAULT 0,     -- 正常排班
  work_min    INTEGER NOT NULL DEFAULT 0,     -- 实到
  leave_min   INTEGER NOT NULL DEFAULT 0,     -- 请假
  overtime_min INTEGER NOT NULL DEFAULT 0,    -- 加班
  hourly_wage INTEGER NOT NULL DEFAULT 0,
  gross       INTEGER NOT NULL DEFAULT 0,     -- 四舍五入到 10 円
  adjust      INTEGER NOT NULL DEFAULT 0,     -- 店方微调
  net         INTEGER NOT NULL DEFAULT 0,
  computed_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payline ON payroll_lines(ym, staff_id);

/* ============ 系统 ============ */

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  role       TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  ip         TEXT,
  ua         TEXT
);

CREATE TABLE IF NOT EXISTS revisions (
  id        TEXT PRIMARY KEY,
  at        TEXT NOT NULL,
  by_role   TEXT,
  action    TEXT NOT NULL,
  entity    TEXT NOT NULL,
  entity_id TEXT,
  diff      TEXT,
  commit_sha TEXT
);
CREATE INDEX IF NOT EXISTS idx_rev_at ON revisions(at);

CREATE TABLE IF NOT EXISTS media (
  id         TEXT PRIMARY KEY,
  r2_key     TEXT NOT NULL,
  src        TEXT NOT NULL,
  mime       TEXT,
  bytes      INTEGER,
  created_at TEXT NOT NULL,
  by_role    TEXT
);

/* ============ 预置数据 ============ */

-- 菜品筛选及角标定义由空库 seed.sql 载入。
INSERT OR IGNORE INTO schedule_templates (id, sort, title, icon, default_time) VALUES
  ('buy-ingredients', 10, '{"ja":"食材の買い出し","zh-CN":"购买食材","en":"Buy ingredients"}', 'basket', '09:30'),
  ('make',            20, '{"ja":"仕込み（お茶・点心・デザート）","zh-CN":"制作（泡茶、包点心、做甜点）","en":"Prep (tea, dim sum, dessert)"}', 'steam', '10:00'),
  ('buy-supplies',    30, '{"ja":"消耗品の購入（トイレットペーパー等）","zh-CN":"购买耗材（卫生纸等）","en":"Buy supplies"}', 'box', '11:00'),
  ('clean',           40, '{"ja":"清掃","zh-CN":"清洁","en":"Cleaning"}', 'broom', '22:00');

INSERT OR IGNORE INTO handbook (id, sort, parent_id, title, body, updated_at) VALUES
  ('chirashi', 10, NULL,
    '{"ja":"チラシ技術","zh-CN":"传单技术（地推规范）","en":"Flyer distribution"}',
    '{"ja":"・配布時間は平日 11:30〜13:00 と 18:00〜20:00。\n・駅 A5 出口から DAISO 側へ、右手 15m の当店前で1回立ち止まる。\n・声かけは「ランチ始めました、よろしければどうぞ」の一言から。\n・ゴミは必ず持ち帰る。配布枚数は日報に記入。","zh-CN":"・派发时间为工作日 11:30–13:00、18:00–20:00。\n・从车站 A5 出口往 DAISO 一侧，在本店门口（右侧 15m）停留一次。\n・开口只说一句「午餐开始了，欢迎看看」。\n・垃圾必须带走，派发张数记入日报。","en":"・Distribute 11:30–13:00 and 18:00–20:00 on weekdays.\n・From exit A5, DAISO side, stop once in front of the shop (15m on the right).\n・One line only: “Lunch is served, please come in.”\n・Take all litter with you; log the number distributed."}',
    '2026-12-07T00:00:00Z'),
  ('plating', 20, NULL,
    '{"ja":"盛り付け技術","zh-CN":"摆盘技术（出品标准）","en":"Plating standards"}',
    '{"ja":"・点心は籠の中心、間隔を均等に。欠け・破れは出さない。\n・麺は麺線を揃えて箸で一度持ち上げ、空気を含ませてから器へ。\n・スープは器の縁から 1cm 下まで。\n・器の縁に指紋・スープの飛び散りがないか、提供前に必ず確認。","zh-CN":"・点心放在蒸笼中心，间距均匀；破损品不出。\n・面条理顺，用筷提起一次让空气进入后再落碗。\n・汤面距碗沿留 1cm。\n・出餐前必查碗沿有无指纹和汤汁飞溅。","en":"・Dim sum centred in the basket, even spacing; never serve broken pieces.\n・Lift noodles once with chopsticks to loosen before placing.\n・Soup 1cm below the rim.\n・Check the rim for fingerprints and splashes before serving."}',
    '2026-12-07T00:00:00Z');

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('production_origin', 'https://manyouken-site.zmy2118673613.workers.dev'),
  ('github_repo',       'GRE-Acheron/manyouken-site'),
  ('github_branch',     'main'),
  ('robots_enabled',    '0'),
  ('payroll_rounding',  '10');

-- 飞书式日历：一次性 / 每天 / 每周 / 每月 的日程
CREATE TABLE IF NOT EXISTS event_templates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  recurrence TEXT DEFAULT 'once',
  note TEXT,
  sort INTEGER DEFAULT 100,
  active INTEGER DEFAULT 1,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS schedule_events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  note TEXT DEFAULT '',
  start_date TEXT NOT NULL,
  end_date TEXT DEFAULT '',
  recurrence TEXT DEFAULT 'once',
  weekday INTEGER DEFAULT -1,
  monthday INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_events_start ON schedule_events (start_date);

CREATE TABLE IF NOT EXISTS store_deadlines (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  due TEXT NOT NULL,
  lead INTEGER NOT NULL,
  months INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  history TEXT NOT NULL DEFAULT '[]',
  version INTEGER NOT NULL DEFAULT 1,
  closed INTEGER NOT NULL DEFAULT 0
);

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

CREATE TABLE IF NOT EXISTS stock_cards (
  item_id TEXT PRIMARY KEY REFERENCES inventory_items(id),
  details TEXT NOT NULL,
  mark TEXT NOT NULL,
  rev INTEGER NOT NULL,
  stamp TEXT NOT NULL
);
