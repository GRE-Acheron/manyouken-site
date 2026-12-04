# 官网静态站部署到 Cloudflare（Workers 静态资源）

> 目标：顾客扫码时**永远不经过会休眠的 Node 进程**。官网走 CDN，后台留在 Render。

## 已经准备好的东西（不需要你动）

- `wrangler.jsonc`：Worker 名 `manyouken-site`，静态资源目录 `./dist`
- `public/_headers`：HTML 走边缘缓存、`_assets` 长缓存、全站 `noindex` 响应头
- `.nvmrc`：`22`（Cloudflare 构建镜像据此选 Node 版本）
- `package.json`：`pages:deploy` / `pages:preview` 两个脚本
- `astro.config.mjs`：纯静态输出、`trailingSlash: 'always'`

## 你需要做的：3 步（约 2 分钟）

### 1. 注册 / 登录 Cloudflare

https://dash.cloudflare.com/sign-up → 邮箱 + 密码即可，**不需要信用卡**。

### 2. 连 Git 建 Pages 项目

Dashboard → 左侧 **Workers & Pages** → **Create** → **Connect to Git**（新版控制台的 Workers 流程即可，静态资源由 `wrangler.jsonc` 声明）

- 授权 GitHub，选择仓库 `GRE-Acheron/manyouken-site`
- 项目名（Worker 名）：`manyouken-site`（地址形如 `manyouken-site.<账号>.workers.dev`）
- 分支：`main`
- 框架预设：**Astro**
- 构建命令：`pnpm run build`
- 部署命令：`npx wrangler deploy`（静态资源目录由 `wrangler.jsonc` 指定，无需手填输出目录）
- 环境变量：先不用填

点 **Save and Deploy**，等 1~2 分钟。

### 3. 把结果告诉我

浏览器打开 `https://manyouken.pages.dev/ja/`，能看到日文菜单主页就成功了；把实际地址发我，我验证 9 个语言路径和资源是否都正常。

## 之后的发布链路

```
手机后台改 → 点发布
      ↓ 1 秒
GitHub main 新 commit
      ↓ 自动构建（约 1 分钟）
Cloudflare Pages 更新  ← 顾客扫的地址
Render 后台也会自动重部署（如有开启）
```

## 如果不想连 Git：命令行直传

本机执行（需先 `npx wrangler login`）：

```powershell
pnpm build
npx wrangler deploy
```

缺点：每次都要手动跑，不适合日常。

## 验证清单（我会替你跑）

- `/ja/` `/en/` `/zh-cn/` `/zh-tw/` `/ko/` `/de/` `/fr/` `/es/` `/ru/` 全部 200
- `/_assets/*.css` 返回 `cache-control: max-age=31536000, immutable`
- 响应头含 `x-robots-tag: noindex`
- 首字节时间（TTFB）在日本节点应 < 150ms

## 常见坑

- **构建失败 `pnpm: command not found`**：构建命令改成 `corepack enable && pnpm run build`
- **404 全是 `/`**：输出目录填错，必须是 `dist`
- **中文页 404**：路径是小写 `/zh-cn/`，大写 `zh-CN` 会 404
- **改完发现页面没变**：Cloudflare 缓存了 HTML 30 秒到几分钟，属正常；强刷即知
