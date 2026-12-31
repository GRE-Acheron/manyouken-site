# 会员环境与恢复验收

官网的 MEMBER_TRIAL 只连试用服务。三套 Worker 各自拥有独立的 SQLite Durable Object 命名空间。正式服务不接受试用卡号，也没有办卡接口。不要用试用服务的入口文件发布正式环境。

| 用途 | Worker | 程序入口 | 数据对象 |
|---|---|---|---|
| 自动测试 | manyouken-member-qa-c183a | qa-worker.mjs | smoke1 |
| 门店试用 | manyouken-member-preview-b73d6 | worker.mjs | trial1 |
| 正式库封存 | manyouken-member-live-d47c2 | sealed.mjs | live1 |

在项目根目录运行以下检查。后台口令、服务凭证、备份密钥和数据文件不得提交 Git。密钥位于当前用户目录的 ManyoukenDev 下，按服务名分开保存。本机手动备份与下方自动归档使用不同密钥。恢复私钥已在独立介质另存并完成离线还原校验。

- `node scripts/member-lab/cloud/prepare-live.mjs --check` 验证正式库处于封存状态，四张表为空，未授权请求被拒绝。只适用于首次启用前。
- `node scripts/member-lab/cloud/backup.mjs` 下载试用数据，保存为加密备份并在本机内存中逐行还原。不含员工会话和临时登录票据。
- `node scripts/member-lab/cloud/backup.mjs --verify <文件路径>` 重新检查指定试用备份，不请求云端。
- `node scripts/member-lab/cloud/backup.mjs --smoke --rehearse` 只使用 QA 的虚构记录。先加密落盘，再解密到内存，向独立的 QA 对象发送已验证的数据。检查会员、卡片、流水和重复提交保护，模拟记账后回滚，并验证目标为空。
- `node scripts/member-lab/cloud/backup.mjs --verify <文件路径> --smoke --rehearse` 使用已有 QA 备份重复演练。

封存服务只部署独立构建目录内的 sealed.mjs 和 wrangler.json。运行 prepare-live.mjs 生成配置，使用 esbuild 将 sealed.mjs 和 ledger.mjs 打成单一 ESM 模块，保留 cloudflare:workers 和 node:crypto 外部引用。生成的配置与打包文件都放在 ManyoukenDev/manyouken-member-live-d47c2/build。不要将私有目录作为静态资源。

正式开放前需单独接入正式权限、卡片域名和备份任务，完成设备验收。不得导入试用名单或向顾客发放试用编号。

## 试用库自动归档

日本时间每日 00:20、01:20 各触发一次。第二次若发现同日有效归档，直接跳过。仅连接 trial1，正式库封存期间不允许导出。运行环境与会员服务分开，仍属于同一 Cloudflare 账户。

- 源服务 TrialSnapshot 在内存中读取四张业务表。每次使用独立的 AES-GCM 数据密钥，由本地恢复公钥封装。归档端只接收密文。单份明文限制 8,000,000 字节，超过时失败，不截断。正式启用前需要按业务规模重新评估。
- 云端保留最近 30 个成功的每日归档和最近 3 个手动归档日期，每个日期每类最多一份。电脑端镜像只下载最新一份，不清除历史文件。
- Windows 任务 Manyoken-Trial-Backup-Mirror 于本机时间 02:15 在当前用户登录时运行。错过后由系统尝试补跑。遇到失败每 15 分钟重试，最多 3 次。状态记录在用户目录 ManyoukenDev/member-vault/mirror-last.log。任务运行独立副本，若更新恢复工具，应同步更新 mirror 目录中的脚本。
- 在项目根目录运行 `node scripts/member-lab/cloud/vault-check.mjs --list` 查看归档。使用 `--capture` 手动补一份，或用 `--id daily-YYYY-MM-DD` 下载并验证指定归档。超过 30 小时无新备份时 `--fresh` 返回错误。目前没有向外部发送报警。
- 离线验证使用 `node scripts/member-lab/cloud/vault-check.mjs --file <密文文件> --key <恢复私钥路径>`，只在内存重建，绝不覆盖营业库。验证工具需要 Node 24。与旧版 backup.mjs 的 .bin 文件互不兼容。
- recovery.pem 是本地解密私钥，access.key 是归档服务维护凭证，两者不可放入仓库。云端部署目录只允许包含 vault.mjs 和 wrangler.json。vault-setup.mjs --initialize 只用于首次初始化，禁止覆盖旧密钥。后续更新执行 vault-setup.mjs，打包目录为用户目录下 ManyoukenDev/member-vault/build。
- 自动归档服务 manyouken-trial-vault-f8a73 通过内部绑定连接会员试用站。部署试用站时 stage.mjs --trial 需要本机 member-vault/public.json，仅用于加密。不要在没有恢复私钥副本的情况下更换公钥。
