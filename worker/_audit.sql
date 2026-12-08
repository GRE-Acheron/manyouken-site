ALTER TABLE schedule_templates ADD COLUMN phase TEXT DEFAULT 'open';

CREATE TABLE IF NOT EXISTS event_templates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  recurrence TEXT DEFAULT 'once',
  note TEXT,
  sort INTEGER DEFAULT 100,
  active INTEGER DEFAULT 1,
  created_at TEXT
);

-- 旧的开店前模板下线，改用带 phase 的审计事项
UPDATE schedule_templates SET active = 0 WHERE id NOT LIKE 'aud-%';

INSERT OR REPLACE INTO schedule_templates (id, sort, title, icon, default_time, active, phase) VALUES
  ('aud-open-01', 10, '拖地', NULL, NULL, 1, 'open'),
  ('aud-open-02', 20, '洗抹布', NULL, NULL, 1, 'open'),
  ('aud-open-03', 30, '准备冰与水', NULL, NULL, 1, 'open'),
  ('aud-open-04', 40, '擦桌子', NULL, NULL, 1, 'open'),
  ('aud-open-05', 50, '检查调料物品', NULL, NULL, 1, 'open'),
  ('aud-open-06', 60, '检查レジ金', NULL, NULL, 1, 'open'),
  ('aud-open-07', 70, '播放音乐', NULL, NULL, 1, 'open'),
  ('aud-open-08', 80, '检查叫的货到了没', NULL, NULL, 1, 'open'),
  ('aud-open-09', 90, '开灯和标牌灯', NULL, NULL, 1, 'open'),
  ('aud-open-10', 100, '开平台', NULL, NULL, 1, 'open'),
  ('aud-close-01', 210, '扫除', NULL, NULL, 1, 'close'),
  ('aud-close-02', 220, '丢垃圾（含厕所）', NULL, NULL, 1, 'close'),
  ('aud-close-03', 230, 'fax', NULL, NULL, 1, 'close'),
  ('aud-close-04', 240, '检查关火、关阀、关灯', NULL, NULL, 1, 'close'),
  ('aud-close-05', 250, '算钱', NULL, NULL, 1, 'close'),
  ('aud-close-06', 260, '锁冰箱', NULL, NULL, 1, 'close'),
  ('aud-close-07', 270, '锁门', NULL, NULL, 1, 'close');

INSERT OR REPLACE INTO event_templates (id, title, recurrence, note, sort, active, created_at) VALUES
  ('evt-tpl-dimsum', '制作点心、补齐货源', 'once', NULL, 10, 1, datetime('now')),
  ('evt-tpl-order', '进货下单', 'weekly', NULL, 20, 1, datetime('now')),
  ('evt-tpl-clean', '大扫除（排风扇、冰箱）', 'monthly', NULL, 30, 1, datetime('now'));
