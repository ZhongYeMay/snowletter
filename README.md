# SnowLetter · 聖夜の手紙

免登录圣诞树留言箱。访客可以挂上祝福，树主人使用浏览器中的管理会话，在约定时间拆信。

[打开正式网站](https://snowletter.minecraft-2v.chatgpt.site) · [验证报告](VERIFICATION.md)

## 本地运行

使用 Node.js 24。

```sh
npm ci
npm run dev
```

打开 http://localhost:3000 。开发服务器在 `.data/postgres` 中运行持久化的 PostgreSQL（PGlite）。删除这个目录会清除本地数据。首次创建默认在北京时间 2026-12-24 20:00 解锁，日本时间为 21:00。浏览器可以管理多棵树，分享页和恢复密钥分别用于公开访问和管理恢复。

```sh
npm run lint
npm run check
npm run build
npm test
npx playwright install --with-deps chromium
npm run e2e
```

Playwright 会运行独立的应用实例，并在 `artifacts/` 输出截图、录屏和海报。API 测试运行独立 PostgreSQL 数据目录，并重启服务器确认持久化。

## 发布到同源 HTTPS 服务

1. 在专用 Supabase 项目执行 [数据库迁移](supabase/migrations/20261212000000_snowletter.sql)，或者在维护环境配置 `DATABASE_URL` 后运行 `npm run init`。连接应使用可信 TLS 证书。选用 Supabase 的 session pooler 或能连接 PostgreSQL 直连地址的运行环境。
2. 把仓库连接到支持 Node 或 Docker 的 HTTPS 服务。使用 `npm ci && npm run build` 构建，使用 `npm start` 启动。容器方式可直接使用仓库中的 Dockerfile。
3. 按 [.env.example](.env.example) 配置服务端环境。设置 `PUBLIC_ORIGIN` 为完整 HTTPS 来源，设置 `DATABASE_URL` 和固定随机 `RATE_SECRET`。只有在恰有一层可信反向代理时设置 `TRUST_PROXY=1`。可用 `openssl rand -hex 32` 生成限流密钥。连接字符串只放在服务端。
4. 确保根路径、`/t/<公开ID>`、`/api/*` 都交给同一 Node 服务。生产 Cookie 使用 HttpOnly、Secure、SameSite=Lax。GitHub Pages 的静态托管无法直接运行此服务。固定公开域名以保留分享链接。
5. GitHub Actions 在主分支验证测试。连接部署平台后，可设置 GitHub 仓库变量 `AUTO_DEPLOY=true` 和环境 Secret `SNOWLETTER_DEPLOY_HOOK`。推送版本标签会在验证通过后创建 Release。站点对外发布前应使用两个独立浏览器会话重跑验收。

## 数据保护与故障恢复

公开 API 只返回树和挂饰字段。会话标识和恢复密钥在数据库中使用 SHA-256 散列。公开和私有数据分别存放，业务表放在独立 schema，启用 RLS 并撤销公开访问。私有正文查询再次验证 DB 时钟与管理会话。祝福与挂饰一起提交，重试沿用请求 ID。部署服务使用专用数据库及相应角色，切勿把数据库凭证配置到 Vite 构建。

- 更换设备时，先打开原始公开链接，再用创建时下载的恢复密钥恢复。密钥轮换会撤销其他设备的会话。密钥和浏览器数据均丢失时，无法恢复权限。
- 迁移前为 Supabase 数据库做备份，先在隔离环境验证恢复。恢复时保持外键及 RLS，并保留原有域名和公开树 ID。
- 限流表可定期清理过期数据。使用维护任务执行 `delete from snowletter.limits where expires_at < now()`。
- 如需处理举报，通过受限数据库管理流程查看 `snowletter.reports`。树主人可在页面删除挂饰或整棵树。
- 报告中的本地验证覆盖页面及应用层权限，正式托管环境仍须验证反向代理、Cookie、PostgreSQL 权限和真实设备兼容性。

## 素材及主题

默认雪夜背景为本项目原创 AI 插画，挂饰为项目绘制的 SVG，八音盒主题音乐由项目合成。蓝色星空和粉色雪夜目前是同一场景的色调变体。Playfair 字体的许可证在 `public/assets/Playfair-OFL.txt`。

### 运行角色

推荐使用 [专用运行角色](supabase/ops/runtime-role.sql)。由数据库所有者执行脚本后，以安全方式为此角色设置登录密码。运行角色不拥有数据库对象，不需要 Supabase 服务密钥，也不负责迁移。新部署验证数据库连接成功后才开始监听端口。Render 免费服务闲置后可能休眠，下一次访问会出现冷启动等待。

### Sites 与 Supabase Edge Functions

另一种同源部署方式使用 Sites Worker 承载页面。Worker 经 HTTPS 调用 Supabase Edge Function，创建、查阅和更新数据仍走上述同一套 PostgreSQL 业务逻辑。使用 `supabase/ops/edge-proxy.sql` 建立桥接校验表。桥接随机值放在 Sites 的 `SNOWLETTER_BRIDGE` Secret，数据库只保存其 SHA-256 散列。Sites 的 `SNOWLETTER_API` 指向已部署的函数 URL。启用公开访问前，从不同会话验证写入与拆信权限。

本地构建后，`node hosting/sites/package.mjs <输出目录> <Site ID>` 会生成 Sites 的发布文件。Node 服务器与容器部署仍可独立使用。

### GitHub Pages

在仓库 **Settings → Pages → Build and deployment** 中将 Source 设为 **GitHub Actions**。运行仓库中的 GitHub Pages 工作流后，前端预期地址为 `https://zhongyemay.github.io/snowletter/`。工作流从 `main` 构建适用于项目子目录的页面和资源。分享链接通过 `?tree=<公开 ID>` 打开，因此刷新树页面也走真实的 Pages 首页。

Pages 版调用独立的 Supabase Edge Function，沿用现有 PostgreSQL 表和数据库时间。先运行 `supabase/ops/pages.sql`，再部署 `supabase/functions/snowletter-pages`。该函数仅允许配置中的 Pages 来源，跨域请求不携带 Cookie。管理请求由 IndexedDB 中不可导出的 P-256 私钥签名，服务端验证请求内容、有效时间和一次性编号。原站管理 Cookie 无法跨域使用，可以在 Pages 树页面使用原恢复密钥恢复。同一 GitHub Pages 用户域名下的项目共享浏览器的来源边界。

可以在启用 Pages 后使用 `node tests/pages-smoke.mjs` 检查正式入口。若 Pages 暂未启用，先构建 Pages 版本，然后用 `PAGES_FIXTURE=1 node tests/pages-smoke.mjs` 在 Chromium 中加载本地构建文件，同时访问真实 Supabase API。该模式不会证明公网 Pages 已上线。
