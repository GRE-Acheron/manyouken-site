# 待修清单（下一步必须完成）

状态：菜品读写已修好；其余四项未完成。**在这个文件清空之前，不要在后台改店铺/服务/文案，也不要点「新增」。**

---

## 1. 店铺 / 服务 / 文案 保存不生效 ✅ 待修

**症状**：改了保存，再进去还是旧值。

**根因（与菜品同一个坑）**：`admin/app.js` 提交的是扁平字段（`address`、`hours.weekday.open`、`key` 等），
而 `worker/index.ts` 的 settings 路由大概率只接受 `{ doc: {...} }` 形式，且读回时取旧 doc。

**修法**：
1. `worker/index.ts` 里 store/services/site/i18n 的 PATCH：若 `body.doc` 不存在，就按白名单把扁平字段合并进已存 doc
   （与 `patchDish` 里那段 `for (const key of [...]) if (body[key] !== undefined) base[key] = body[key]` 同款）。
2. i18n 的保存按 `key → value` 逐条合并，不要整包覆盖。
3. 改完用真实验证：改店铺电话 → 保存 → 重新 GET 一致；改一条文案 → 保存 → GET 一致。

## 2. 新增菜品：先表单、保存才建号 ✅ 待修

**现状**：点「＋ 新增」立刻 `POST /api/dishes`，用 `price: 1` 建占位行。
- id 立刻被占用（退出不保存也占号，下次自动顺延）
- 分类没选就按 `state.filterCat || 'set'` 生成，所以会出现所有品类都用同一个前缀
- 空壳只在 `dishes_draft` 里，`GET /api/dishes/:id` 从 `dishes_published` 出发 → 404「菜品不存在」

**修法**：
- `createDish()` 不再发 POST。改为 `state.editing = { id: '', isNew: true, cat: '', ...空模板 }`，直接渲染编辑页。
- 编辑页里 `id` 一栏在 `isNew` 时显示为「保存后自动生成」灰字，不可编辑。
- `bindEditor()` 的保存分支：`isNew` → `POST /api/dishes`（body 带上已填的 cat/price），成功后用返回 id 继续；非 `isNew` → `PATCH`。
- `POST /api/dishes` 的 id 生成必须按 `body.cat` 决定前缀（`CAT_PREFIX`），且只统计已发布+草稿里**真实存在过的**号，避免空壳占号。
- 顺手清掉历史遗留空壳：`DELETE FROM dishes_draft WHERE id GLOB 'dish-0*'`（已清理 `lunch-set-00*`）。

## 3. 日程改成日历（参考飞书） ✅ 待做

**目标**：月视图为底板的日历，点格子直接在格里加日程；支持「一次性 / 每天 / 每周 / 每月」重复 + 截止日期。

**表结构**：现有 `schedule_templates`（日常任务）+ `schedules`（某天某模板）不够。
建议加一张 `schedule_events`：

```sql
CREATE TABLE IF NOT EXISTS schedule_events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,          -- 多语言 JSON
  note TEXT,
  start_date TEXT NOT NULL,     -- YYYY-MM-DD
  end_date TEXT,                -- 截止日期，可空
  recurrence TEXT NOT NULL DEFAULT 'once',  -- once|daily|weekly|monthly
  weekday INTEGER,              -- weekly 时用 0-6
  monthday INTEGER,             -- monthly 时用 1-31
  staff_id TEXT,
  status TEXT NOT NULL DEFAULT 'open',      -- open|done
  created_by TEXT, created_at TEXT NOT NULL
);
```

**接口**：`GET /api/events?from=&to=`（按重复规则展开成区间内的日期）、`POST /api/events`、`PATCH /api/events/:id`、`DELETE /api/events/:id`。

**前端**（`admin/app.js`）：
- 7 列月历，`<div class="cal">` + `.cal__cell`，每格显示日期数字 + 当日事件小条（超过 3 条显示「+N」）。
- 点格子 → 弹出表单（标题 / 开始日 / 截止日 / 重复 / 员工 / 备注）→ 保存后刷新当月。
- 顶部「‹ 2026年12月 ›」切换月份；今天高亮；事件按 status 区分（open 暖色、done 划掉）。
- 样式沿用现有纸色 + 茶色 token（`--paper-100`、`--line`、`--tea-600`）。

---

## 验收清单（改完逐条打勾）

- [ ] 蒸蟹饺改中文名「凤眼饺」→ 保存 → 重进仍在 → 发布 → 线上中文站显示凤眼饺
- [ ] 店铺电话改一位数字 → 保存 → 重进一致
- [ ] 一条文案（如 `hero.slogan`）改字 → 保存 → 重进一致
- [ ] 点「新增」不建号，选好分类填完保存后 id 才生成且前缀正确
- [ ] 新建中途退出，id 不被占用
- [ ] 日历：点 12 月某天加「每周 / 周三」事件，切到下一月同星期几仍出现；设截止日后不再出现
- [ ] 三个页签（排班/会员/员工手册）确实不在界面上，接口仍可访问
