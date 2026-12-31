# 会员环境与恢复验收

官网的 MEMBER_TRIAL 只连试用服务。三套 Worker 各自拥有独立的 SQLite Durable Object 命名空间。正式服务不接受试用卡号，也没有办卡接口。不要用试用服务的入口文件发布正式环境。

| 用途 | Worker | 程序入口 | 数据对象 |
|---|---|---|---|
| 自动测试 | manyouken-member-qa-c183a | qa-worker.mjs | smoke1 |
| 门店试用 | manyouken-member-preview-b73d6 | worker.mjs | trial1 |
| 正式库封存 | manyouken-member-live-d47c2 | sealed.mjs | live1 |

在项目根目录运行以下检查。后台口令、服务凭证、备份密钥和数据文件不得提交 Git。密钥位于当前用户目录的 ManyoukenDev 下，按服务名分开保存。当前备份和解密密钥仍在同一台电脑，正式营业前还需分离保管并验证异地恢复。

- `node scripts/member-lab/cloud/prepare-live.mjs --check` 验证正式库处于封存状态，四张表为空，未授权请求被拒绝。只适用于首次启用前。
- `node scripts/member-lab/cloud/backup.mjs` 下载试用数据，保存为加密备份并在本机内存中逐行还原。不含员工会话和临时登录票据。
- `node scripts/member-lab/cloud/backup.mjs --verify <文件路径>` 重新检查指定试用备份，不请求云端。
- `node scripts/member-lab/cloud/backup.mjs --smoke --rehearse` 只使用 QA 的虚构记录。先加密落盘，再解密到内存，向独立的 QA 对象发送已验证的数据。检查会员、卡片、流水和重复提交保护，模拟记账后回滚，并验证目标为空。
- `node scripts/member-lab/cloud/backup.mjs --verify <文件路径> --smoke --rehearse` 使用已有 QA 备份重复演练。

封存服务只部署独立构建目录内的 sealed.mjs 和 wrangler.json。运行 prepare-live.mjs 生成配置，使用 esbuild 将 sealed.mjs 和 ledger.mjs 打成单一 ESM 模块，保留 cloudflare:workers 和 node:crypto 外部引用。生成的配置与打包文件都放在 ManyoukenDev/manyouken-member-live-d47c2/build。不要将私有目录作为静态资源。

正式开放前需单独接入正式权限、卡片域名和备份任务，完成设备验收。不得导入试用名单或向顾客发放试用编号。
