# 万葉軒 内容管理系统（后台）运行手册

面向店长与员工，全部为中文界面。手机上打开即可用，可「添加到主屏幕」当 App 用。

---

## 1. 它是什么

- **数据库**：`server/data/app.db`（SQLite，Node 内置 `node:sqlite`，无需安装任何数据库）
- **后台**：`/admin/`（无构建的单页应用，和官网同一套纸色 + 茶色视觉）
- **官网**：Astro 生成的静态站，数据来自 `src/data/*.json`
- **发布流程**：后台改动 → 存进数据库（草稿）→ 点「发布」→ 写回 `src/data/*.json` + `src/i18n/*.json` → 触发网站重新构建上线

也就是说：**后台改的是"草稿库"，点发布才真正改前台**。改错了不用怕，只要没点发布，前台不会有任何变化。

---

## 2. 启动（本机 / 店内电脑）

```powershell
cd C:\Users\Acheron\OneDrive\Desktop\总文件夹\manyouken-site
node server\index.mjs
```

- 电脑上：http://127.0.0.1:8080/admin/
- 同一 Wi-Fi 的手机：http://<电脑内网 IP>:8080/admin/（本机实测 `192.168.0.202`）
- 端口可用环境变量改：`PORT=3000`；监听地址 `HOST=0.0.0.0`（默认，允许手机访问）

登录是**合言葉**（不区分大小写），没有邮箱账号：

| 合言葉 | 权限 |
| --- | --- |
| `LIN` | 店长：可发布、可改全部内容 |
| `MYK` | 店员：可改内容，但看不到「发布」 |

合言葉存在 Workers Secret（`ADMIN_PASSPHRASE` / `STAFF_PASSPHRASE`），改完即时生效；会话在 Cookie 里，手机上一次登录一年有效。

> 机翻：菜品以日语为基准。其他语言留空时，保存后服务端会自动用 Google 机翻补上；也可以在编辑页点「机翻日语 → xx」手动生成再微调。

## 3. 手机上怎么用（装成桌面图标）

1. 手机连店内 Wi-Fi
2. Safari/Chrome 打开 `http://<电脑IP>:8080/admin/`
3. 登录后点「分享 → 添加到主屏幕」，桌面会出现「万葉軒」图标，点开即全屏运行
4. 员工各自用自己的账号登录；员工用 MYK 进入，只能改内容不能发布

---

## 4. 各页在改什么

| 页面 | 对应文件 | 说明 |
| --- | --- | --- |
| 菜品 | `src/data/menu.json` | 142 道菜的 9 语言名称/说明/材料/过敏原/价格/原价/状态/排序/图片 |
| 店铺 | `src/data/store.json` | 地址、电话、营业时间、座位、禁烟、外链 |
| 服务 | `src/data/services.json` | 店内服务与设备的显示开关 |
| 文案 | `src/i18n/*.json` | 站点固定文案（标语、导航、各区块标题、SEO） |
| 分类 | `menu.json` 顶部 | 分类名称、顺序、显隐 |
| 发布 | — | 写盘 + 触发部署 |

### 菜品字段约定

- **价格**：填整数日元（`1650` 就显示 `1,650円` / `¥1,650`），不要带符号
- **原价**：想显示划线价才填，留空则不显示
- **状态**：`在售` 正常显示 / `售罄` 红章「本日完売」 / `时段外` 秋香金（配合说明文字写「ディナー限定」等）
- **说明留空**：前台不显示该段，不会回退成别的语言
- **材料 / 过敏原**：用「、」分隔，过敏原各语言共用
- **图片**：第一张作为列表与卡片封面；上传会自动压缩成 1600px 内的 jpg

---

## 5. 发布与上线

### 5.1 只更新内容（现行模式）

后台点「发布」→ 服务端执行 `server/publish.mjs`：

1. 把数据库内容写回 `src/data/*.json`、`src/i18n/*.json`
2. 若配置了 `DEPLOY_HOOK_URL`（Vercel Deploy Hook），会 POST 触发部署；否则只写盘，需要手动跑一次构建

手动构建与校验：

```powershell
node scripts\validate-data.mjs
node node_modules\astro\bin\astro.mjs build
```

### 5.2 正式上线需要的两样东西

1. **网站**：把 `dist/` 部署到 Vercel / Netlify / 任意静态托管（注意 Vercel Hobby 禁止商用，需 Pro 或换商用托管）
2. **后台**：需要一个能长期运行 Node 的服务（VPS、Render、Railway、Fly.io 都行），并且要有**持久磁盘**放 `server/data/app.db` 与 `public/images/dish/`

推荐做法：**网站静态托管 + 后台小主机**，两者用同一个仓库：

- 网站：`npm run build` 产物 `dist/` 上传（或接 Vercel）
- 后台：小主机上 `node server/index.mjs`，用 Nginx/Caddy 反代 + HTTPS（Caddy 一行就够）
- 域名：`manyoken.jp` 之类指向网站；后台用 `admin.manyoken.jp` 子域，或直接 `manyoken.jp/admin/` 同域反代

环境变量：

| 变量 | 用途 |
| --- | --- |
| `PORT` | 后台端口，默认 8080 |
| `HOST` | 监听地址，默认 0.0.0.0 |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | 首次启动时创建的管理员账号 |
| `DEPLOY_HOOK_URL` | 点发布后自动触发网站重新构建的 Webhook |

> 后台必须走 HTTPS 才适合长期使用（Cookie 会话）。自签证书手机不认，务必用正式证书。

---

## 6. 备份

要备份的就两样：

1. `server/data/app.db`（内容数据库）
2. `public/images/dish/`（上传的照片）

建议每天自动复制一份带日期的副本（Windows 计划任务 / `robocopy` 即可），例如：

```powershell
robocopy server\data D:\backup\manyoken\data app.db*
robocopy public\images\dish D:\backup\manyoken\images /E
```

---

## 7. 常见问题

- **手机打不开**：确认手机和电脑在同一 Wi-Fi；电脑防火墙要放行 8080 端口
- **点了发布但网站没变**：没配 `DEPLOY_HOOK_URL`，需要手动构建并上传 `dist/`
- **照片上传失败**：检查 `public/images/dish/` 是否可写、磁盘是否满
- **想退回上一版内容**：数据库有 `revisions` 表（谁在什么时候改了哪道菜）；JSON 与图片也可以纳入 git，出错直接 `git checkout` 回滚
- **想批量导入**：直接编辑 `src/data/menu.json` 后跑一次 `node server/publish.mjs` 会以 JSON 为准；反过来可以在后台点发布让 JSON 以库为准——**两边都可改，但不要同时改**，以免互相覆盖


---

## 8. 让手机直接用：把后端放到云上 + 提交落到 GitHub

本地跑只在同一个 Wi-Fi 里能用。要让店长手机随时在外面打开，需要把这个后端放到一台常驻的主机（Render / Railway / Fly.io / VPS 都行），并让「发布」直接提交到 GitHub 仓库。

### 8.1 一次性准备：GitHub 访问令牌

1. GitHub → Settings → Developer settings → **Fine-grained tokens** → Generate new token
2. Repository access：只选 `GRE-Acheron/manyouken-site`
3. Permissions → **Contents: Read and write**
4. 复制令牌（`github_pat_...`）

### 8.2 部署后端（以 Render 为例）

1. Render → New → **Web Service** → 连到 `GRE-Acheron/manyouken-site`
2. Build command：`corepack pnpm install --prod=false`（或 `npm install`）
3. Start command：`node server/index.mjs`
4. 环境变量：

| Key | 值 |
| --- | --- |
| `PORT` | 留空（Render 自动注入） |
| `GITHUB_TOKEN` | 上面生成的令牌 |
| `GITHUB_REPO` | `GRE-Acheron/manyouken-site` |
| `GITHUB_BRANCH` | `main` |
| `DEPLOY_HOOK_URL` | Vercel 项目的 Deploy Hook（可留空，GitHub 提交本身就会触发 Vercel） |
| `ADMIN_PASSPHRASE` / `STAFF_PASSPHRASE` | 当前线上为 `LIN` / `MYK`（Workers Secret，改后即时生效） |

5. 部署完成后得到 `https://manyoken-admin.onrender.com` 之类的地址

> Render 免费实例会休眠，第一次打开要等十几秒；图片上传存在实例磁盘上，实例重建会丢——建议把 Render 的磁盘（Disk）挂到 `/opt/render/project/src/public/images` 与 `server/data`，或者干脆不用上传功能、图片走仓库 `public/images/dish/`。

### 8.3 手机安装

1. 手机打开 `https://<后端地址>/admin/`
2. 输入 `LIN`（店长）或 `MYK`（店员）
3. iOS：分享 → 添加到主屏幕；Android：菜单 → 安装应用
4. 之后点桌面图标即进，不用再输地址

### 8.4 编辑 → 上线 的完整链路

```
手机后台改菜品
   ↓ 点「保存」（写进后台数据库，前台还没变）
   ↓ 点「发布」
服务端写回 src/data/*.json、src/i18n/*.json
   ↓ GITHUB_TOKEN 存在时
通过 GitHub API 提交到 main 分支（1 个 commit）
   ↓ GitHub 推送触发
Vercel 自动重新构建（Astro）
   ↓ 1~2 分钟
官网更新，手机刷新即可看到
```

没有配 `GITHUB_TOKEN` 时，「发布」只写本地文件，返回里会显示 `github: {skipped: "..."}`；配好之后返回 `github: {ok: true, commit: "..."}`，那一串就是 GitHub 上的提交号，可以直接去仓库里核对。
