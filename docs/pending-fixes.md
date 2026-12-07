# 待修清单（下一步必须完成）

状态：菜品读写已修好；其余四项未完成。**在这个文件清空之前，不要在后台改店铺/服务/文案，也不要点「新增」。**

---

## 本轮已完成（2026-12-08）

- **菜品名称/说明/材料/过敏原/图片/标签 保存丢失**：`patchDish` 只认 `body.doc`；已改为接受扁平字段合并。实测 蟹肉蒸饺→凤眼饺→读回→改回 全对。
- **店铺页回填空白**：settings GET 缺 `data` 信封；已返回 `{ok,data,value,[key]}`。实测 9/9 输入框回填。
- **服务页空白**：同一信封问题，实测 items=7。
- **文案页空白**：Worker 里根本没有 `/api/i18n/:lang`；已新增 GET/PATCH（存 `settings` 的 `i18n:<lang>`），并在 `copy-admin.mjs` 里把 `src/i18n/*.json` 拷到 `dist/i18n/`，GET 时字典少于 50 键就从静态资源播种。实测 ja/zh-CN 各 105 键、值正确。发布时会把 ≥50 键的字典写回 `src/i18n/<lang>.json`。
- **新增菜品不再先建号**：「＋ 新增」只渲染空表单，保存时才 `POST /api/dishes`；id 由所选分类前缀生成、价格必须正整数；未保存不占号；新建状态禁传/删照片。实测 POST 返回 `lunch-set-007`、详情 200（测试料理/990）。

## 还没做完（按顺序）

1. **草稿独有行的删除**：`DELETE /api/dishes/:id` 对「只存在于 dishes_draft」的新菜返回失败（publish 逻辑里已有清理语句，但 DELETE 路由没有 draft-only 分支）。需要加：
   ```ts
   const pub = ... WHERE id=?; if (!pub) { const d = ... dishes_draft ...; if (!d) return fail(404); await DELETE FROM dishes_draft WHERE id=?; return json({ok:true, removed:'draft-only'}); }
   ```
2. **日历（飞书式）**：见下面 §3 的 `schedule_events` 方案，尚未开工。
3. 116 条菜品描述仍空；生成正式域名后重出二维码。

---
