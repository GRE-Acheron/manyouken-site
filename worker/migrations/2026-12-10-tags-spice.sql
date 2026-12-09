
-- 辣度 分组
INSERT OR REPLACE INTO tag_groups (id, sort, title, purpose, multi, visible)
VALUES ('spice', 25, '{"ja": "辛さ", "en": "Spiciness", "zh-CN": "辣度", "zh-TW": "辣度", "ko": "매운맛", "de": "Schärfe", "fr": "Piquant", "es": "Picante", "ru": "Острота"}', 'filter', 1, 1);

INSERT OR REPLACE INTO tags (id, group_id, kind, name) VALUES
  ('spice-1', 'spice', 'level', '{"ja": "唐辛子1本", "en": "1 chili", "zh-CN": "一个辣椒", "zh-TW": "一個辣椒", "ko": "고추 1개", "de": "1 Chili", "fr": "1 piment", "es": "1 chile", "ru": "1 перец чили"}'),
  ('spice-2', 'spice', 'level', '{"ja": "唐辛子2本", "en": "2 chilis", "zh-CN": "两个辣椒", "zh-TW": "兩個辣椒", "ko": "고추 2개", "de": "2 Chilis", "fr": "2 piments", "es": "2 chiles", "ru": "2 перца чили"}');

-- 出品时间：只保留"需稍等"，并把文案改成 12 分钟口径
UPDATE tags SET name = '{"ja": "お時間をいただきます（12分〜）", "en": "Takes 12+ min", "zh-CN": "需稍等（≥12分钟）", "zh-TW": "需稍等（≥12分鐘）", "ko": "시간이 걸립니다 (12분~)", "de": "Dauert 12+ Min.", "fr": "12 min et plus", "es": "Tarda 12+ min", "ru": "Нужно 12+ минут"}' WHERE id = 'time-slow';

-- 删除：出餐快 / 前菜 / 7 种我们没有的过敏原
DELETE FROM dish_tags WHERE tag_id IN ('time-quick', 'type-starter', 'alg-buckwheat', 'alg-gelatin', 'alg-milk', 'alg-peanut', 'alg-nuts', 'alg-wheat', 'alg-soy');
DELETE FROM tags WHERE id IN ('time-quick', 'type-starter', 'alg-buckwheat', 'alg-gelatin', 'alg-milk', 'alg-peanut', 'alg-nuts', 'alg-wheat', 'alg-soy');

-- 辣度勾选
INSERT OR IGNORE INTO dish_tags (dish_id, tag_id) VALUES
  ('wagyu', 'spice-1'),
  ('ebichiri', 'spice-1'),
  ('shisentori', 'spice-2'),
  ('mabo-tofu', 'spice-2');

-- 需稍等：两种粥 + 药膳
INSERT OR IGNORE INTO dish_tags (dish_id, tag_id) VALUES
  ('kaisen-okayu', 'time-slow'),
  ('buta-okayu', 'time-slow'),
  ('yakusho-mushi', 'time-slow');

-- 鱿鱼 = 贝类过敏原（欧盟/日本推荐清单里的软体类）
INSERT OR IGNORE INTO dish_tags (dish_id, tag_id) VALUES
  ('ikaitame', 'alg-shell');
