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
  sort         INTEGER NOT NULL DEFAULT 100,
  title        TEXT NOT NULL,
  icon         TEXT,
  default_time TEXT,
  active       INTEGER NOT NULL DEFAULT 1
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

INSERT OR IGNORE INTO tag_groups (id, sort, title, purpose, multi) VALUES
  ('temp',     10, '{"ja":"温度","en":"Temperature","zh-CN":"温度","zh-TW":"溫度","ko":"온도","de":"Temperatur","fr":"Température","es":"Temperatura","ru":"Температура"}', 'filter', 1),
  ('type',     20, '{"ja":"料理の型","en":"Dish type","zh-CN":"菜型","zh-TW":"菜型","ko":"요리 유형","de":"Gerichtart","fr":"Type de plat","es":"Tipo de plato","ru":"Тип блюда"}', 'filter', 1),
  ('diet',     30, '{"ja":"食事の条件","en":"Dietary needs","zh-CN":"饮食需求","zh-TW":"飲食需求","ko":"식사 조건","de":"Ernährungsbedarf","fr":"Besoins alimentaires","es":"Necesidades dietéticas","ru":"Пищевые потребности"}', 'filter', 1),
  ('time',     40, '{"ja":"提供まで","en":"Time to serve","zh-CN":"出品时间","zh-TW":"出餐時間","ko":"제공 시간","de":"Zubereitungszeit","fr":"Délai de service","es":"Tiempo de servicio","ru":"Время подачи"}', 'filter', 1),
  ('allergen', 50, '{"ja":"アレルゲン","en":"Allergens","zh-CN":"过敏原","zh-TW":"過敏原","ko":"알레르겐","de":"Allergene","fr":"Allergènes","es":"Alérgenos","ru":"Аллергены"}', 'warn', 1);

INSERT OR IGNORE INTO tags (id, group_id, sort, name, kind) VALUES
  ('temp-hot',      'temp', 10, '{"ja":"温かい","en":"Hot","zh-CN":"热食","zh-TW":"熱食","ko":"뜨거움","de":"Heiß","fr":"Chaud","es":"Caliente","ru":"Горячее"}', 'temp'),
  ('temp-cold',     'temp', 20, '{"ja":"冷たい","en":"Cold","zh-CN":"冷食","zh-TW":"冷食","ko":"차가움","de":"Kalt","fr":"Froid","es":"Frío","ru":"Холодное"}', 'temp'),
  ('type-starter',  'type', 10, '{"ja":"前菜","en":"Appetizer","zh-CN":"前菜","zh-TW":"前菜","ko":"전채","de":"Vorspeise","fr":"Entrée","es":"Entrante","ru":"Закуска"}', 'type'),
  ('type-veg',      'type', 20, '{"ja":"野菜料理","en":"Vegetable","zh-CN":"素菜","zh-TW":"素菜","ko":"채소 요리","de":"Gemüse","fr":"Légumes","es":"Verdura","ru":"Овощное"}', 'type'),
  ('type-meat',     'type', 30, '{"ja":"肉料理","en":"Meat","zh-CN":"荤菜","zh-TW":"葷菜","ko":"고기 요리","de":"Fleisch","fr":"Viande","es":"Carne","ru":"Мясное"}', 'type'),
  ('type-soup',     'type', 40, '{"ja":"スープ・汁物","en":"Soup","zh-CN":"汤品","zh-TW":"湯品","ko":"수프","de":"Suppe","fr":"Soupe","es":"Sopa","ru":"Суп"}', 'type'),
  ('diet-veg',      'diet', 10, '{"ja":"ベジタリアン対応可","en":"Vegetarian-friendly","zh-CN":"可做素食","zh-TW":"可做素食","ko":"채식 가능","de":"Vegetarisch möglich","fr":"Végétarien possible","es":"Apto vegetariano","ru":"Можно вегетарианское"}', 'diet'),
  ('diet-small',    'diet', 20, '{"ja":"小盛り相談可","en":"Small portion available","zh-CN":"可做小份","zh-TW":"可做小份","ko":"소량 가능","de":"Kleine Portion möglich","fr":"Petite portion possible","es":"Porción pequeña","ru":"Можно меньшую порцию"}', 'diet'),
  ('time-quick',    'time', 10, '{"ja":"すぐ出る","en":"Served quickly","zh-CN":"出餐快","zh-TW":"出餐快","ko":"빠른 제공","de":"Schnell serviert","fr":"Servi rapidement","es":"Servicio rápido","ru":"Быстро"}', 'time'),
  ('time-slow',     'time', 20, '{"ja":"少しお時間をいただきます","en":"Takes a little longer","zh-CN":"需稍等","zh-TW":"需稍等","ko":"조금 오래 걸림","de":"Dauert etwas länger","fr":"Un peu plus long","es":"Tarda algo más","ru":"Нужно подождать"}', 'time'),
  ('alg-egg',       'allergen', 10, '{"ja":"卵","en":"Egg","zh-CN":"蛋","zh-TW":"蛋","ko":"달걀","de":"Ei","fr":"Œuf","es":"Huevo","ru":"Яйцо"}', 'allergen'),
  ('alg-milk',      'allergen', 20, '{"ja":"乳","en":"Milk","zh-CN":"乳制品","zh-TW":"乳製品","ko":"유제품","de":"Milch","fr":"Lait","es":"Leche","ru":"Молоко"}', 'allergen'),
  ('alg-wheat',     'allergen', 30, '{"ja":"小麦","en":"Wheat","zh-CN":"小麦","zh-TW":"小麥","ko":"밀","de":"Weizen","fr":"Blé","es":"Trigo","ru":"Пшеница"}', 'allergen'),
  ('alg-shrimp',    'allergen', 40, '{"ja":"えび","en":"Shrimp","zh-CN":"虾","zh-TW":"蝦","ko":"새우","de":"Garnele","fr":"Crevette","es":"Camarón","ru":"Креветки"}', 'allergen'),
  ('alg-crab',      'allergen', 50, '{"ja":"かに","en":"Crab","zh-CN":"蟹","zh-TW":"蟹","ko":"게","de":"Krabbe","fr":"Crabe","es":"Cangrejo","ru":"Краб"}', 'allergen'),
  ('alg-peanut',    'allergen', 60, '{"ja":"落花生","en":"Peanut","zh-CN":"花生","zh-TW":"花生","ko":"땅콩","de":"Erdnuss","fr":"Arachide","es":"Cacahuete","ru":"Арахис"}', 'allergen'),
  ('alg-soy',       'allergen', 70, '{"ja":"大豆","en":"Soy","zh-CN":"大豆","zh-TW":"大豆","ko":"대두","de":"Soja","fr":"Soja","es":"Soja","ru":"Соя"}', 'allergen'),
  ('alg-sesame',    'allergen', 80, '{"ja":"ごま","en":"Sesame","zh-CN":"芝麻","zh-TW":"芝麻","ko":"참깨","de":"Sesam","fr":"Sésame","es":"Sésamo","ru":"Кунжут"}', 'allergen'),
  ('alg-pork',      'allergen', 90, '{"ja":"豚肉","en":"Pork","zh-CN":"猪肉","zh-TW":"豬肉","ko":"돼지고기","de":"Schwein","fr":"Porc","es":"Cerdo","ru":"Свинина"}', 'allergen'),
  ('alg-beef',      'allergen', 100, '{"ja":"牛肉","en":"Beef","zh-CN":"牛肉","zh-TW":"牛肉","ko":"소고기","de":"Rind","fr":"Bœuf","es":"Ternera","ru":"Говядина"}', 'allergen'),
  ('alg-chicken',   'allergen', 110, '{"ja":"鶏肉","en":"Chicken","zh-CN":"鸡肉","zh-TW":"雞肉","ko":"닭고기","de":"Huhn","fr":"Poulet","es":"Pollo","ru":"Курица"}', 'allergen'),
  ('alg-fish',      'allergen', 120, '{"ja":"魚","en":"Fish","zh-CN":"鱼","zh-TW":"魚","ko":"생선","de":"Fisch","fr":"Poisson","es":"Pescado","ru":"Рыба"}', 'allergen'),
  ('alg-shell',     'allergen', 130, '{"ja":"貝類","en":"Shellfish","zh-CN":"贝类","zh-TW":"貝類","ko":"조개류","de":"Muscheln","fr":"Coquillages","es":"Marisco","ru":"Моллюски"}', 'allergen'),
  ('alg-buckwheat', 'allergen', 145, '{"ja":"そば","en":"Buckwheat","zh-CN":"荞麦","zh-TW":"蕎麥","ko":"메밀","de":"Buchweizen","fr":"Sarrasin","es":"Trigo sarraceno","ru":"Гречка"}', 'allergen'),
  ('alg-nuts',      'allergen', 140, '{"ja":"ナッツ","en":"Nuts","zh-CN":"坚果","zh-TW":"堅果","ko":"견과류","de":"Nüsse","fr":"Noix","es":"Frutos secos","ru":"Орехи"}', 'allergen'),
  ('alg-gelatin',   'allergen', 150, '{"ja":"ゼラチン","en":"Gelatin","zh-CN":"明胶","zh-TW":"明膠","ko":"젤라틴","de":"Gelatine","fr":"Gélatine","es":"Gelatina","ru":"Желатин"}', 'allergen');

INSERT OR IGNORE INTO badges (id, sort, name, style) VALUES
  ('meibutsu', 10, '{"ja":"名物","en":"Signature","zh-CN":"招牌","zh-TW":"招牌","ko":"대표","de":"Spezialität","fr":"Spécialité","es":"Especialidad","ru":"Фирменное"}', 'ink'),
  ('kanban',   20, '{"ja":"看板商品","en":"Best Seller","zh-CN":"看板推荐","zh-TW":"看板推薦","ko":"간판 메뉴","de":"Bestes Gericht","fr":"Meilleure vente","es":"Más pedido","ru":"Хит"}', 'leaf');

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
