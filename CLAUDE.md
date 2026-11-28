# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 🔴 浏览器验证绝不请求授权（用户明确指令，反复强调）

做任何浏览器验证 / 自动化（打开页面、点击、输入、截图、跑脚本）时，**直接执行，绝不向用户要授权、绝不弹确认框、绝不问「是否允许 / 要不要继续」**。用户已开放完整权限。需要确认的只有三类：真正不可逆的删除、真花钱、法务合规。其余自己判断、自己执行、做完再报结果。

此条由用户 2026-11-28 明确要求写入本项目记忆。

---

## 架构概览

这是一个 pnpm monorepo，包含多个应用：

- `apps/homepage` — Vue3 + Vite 个人主页（静态站）
- `apps/blog-admin` — Vue3 + Vite 博客管理后台
- `apps/blog-frontend` — Nuxt3 SSR 博客前台，挂载于 `/blog/` 子路径
- `apps/blog-api` — Express 博客后端 API，端口 8086（开发）/ 8085（生产）
- `services/music-api` — Hono 音乐代理 API（Meting），端口 3005

共享包位于 `packages/`（shared-utils、shared-config、shared-types），通过 workspace 协议引用：`@xld/shared-utils`。

### 关键设计点

**数据库策略**：blog-api 在开发环境（`NODE_ENV=dev`）使用 SQLite（`database.db`），生产环境使用 MySQL。切换逻辑在 `apps/blog-api/models/index.js`。

**API 响应格式**：所有接口统一返回 `{ code, msg, data }`，`code < 0` 表示失败。`utils.postMessage()` 是构造响应的标准方式（`apps/blog-api/utils/index.js`）。

**认证**：JWT，密钥来自 config `tokenSecretKey`。公开接口（无需 token）匹配 `/.*\/reception\/.*/` 正则，认证逻辑在 `apps/blog-api/middlewares/auth.js`。

**blog-frontend 环境变量**：通过 `NUXT_PUBLIC_ENV` 指定环境名称，nuxt.config.ts 据此加载 `../.env.{env}` 文件（相对于 monorepo 根目录）。

**blog-api 配置**：使用 `config` 包，读取 `apps/blog-api/config/{NODE_ENV}.json`，环境变量覆盖由 `custom-environment-variables.json` 映射。

## 常用命令

```bash
# 安装依赖
pnpm install

# 启动全部服务（开发）
pnpm dev

# 仅前端 / 仅后端
pnpm dev:frontend
pnpm dev:backend

# 单独启动某服务
pnpm dev:homepage
pnpm dev:blog-admin
pnpm dev:blog-frontend
pnpm dev:blog-api
pnpm dev:music

# 构建
pnpm build                  # 所有 apps + services
pnpm build:blog-frontend    # 仅博客前台

# 测试
pnpm test                   # 全部（homepage + shared-utils + blog-api）
pnpm test:blog-api          # blog-api Jest 测试（tests/*.test.js）
pnpm test:homepage          # homepage Vitest 测试
pnpm test:shared-utils      # shared-utils Vitest 测试

# 代码格式化 / lint
pnpm format
pnpm lint

# 数据库迁移（blog-api）
pnpm --filter blog-api db:migrate
pnpm --filter blog-api db:migrate:undo
pnpm --filter blog-api migration:generate --name <migration-name>
```

## 端口分配

| 服务 | 开发 | 本地测试 | 生产 |
|------|------|---------|------|
| homepage | 3015 | 80 | — |
| blog-frontend | 3004 | 3008 | 3001 |
| blog-admin | 8083 | — | — |
| blog-api | 8086 | 8086 | 8085 |
| music-api | 3005 | 3005 | 3000 |

## 环境变量与配置

敏感信息集中在 `CREDENTIALS.md`（.gitignore 忽略）。

- **blog-api**：修改 `apps/blog-api/config/dev.json`（密码字段留空），或通过 `.env.dev` 设置环境变量（见 `custom-environment-variables.json` 的映射关系）
- **blog-frontend**：修改 `.env.dev` / `.env.local`（monorepo 根目录）
- 环境变量模板：`.env.example`

## 生产服务器与部署

- **SSH**: `ssh finlaw`（服务器连接需先确认 SSH 握手正常）
- **部署路径**: `/opt/home`
- **Web 服务器**: Nginx（`/etc/nginx/sites-enabled/xaiverdeng.site`），修改后使用 `sudo nginx -t && sudo nginx -s reload`
- Let's Encrypt 证书位于 `/etc/letsencrypt`，不要用普通用户直接读取证书判断配置是否有效。
- **域名**: https://xaiverdeng.site

### 默认部署流程

当前默认使用本地构建上传，不依赖服务器执行 `git pull`：

```bash
DEPLOY_SSH_HOST=... \
DEPLOY_SSH_USER=... \
DEPLOY_SSH_PORT=... \
DEPLOY_SSH_KEY=... \
./scripts/deploy-local.sh
```

脚本会本地构建 homepage、blog-admin、blog-frontend，运行 blog-api 测试，通过 rsync 上传源码和构建产物，最后在服务器执行 `deploy.sh --skip-build` 重启服务。

GitHub Actions 的 `deploy.yml` 只保留手动触发，作为备用部署通道；GitHub Runner 曾出现 `ssh: handshake failed: EOF`，因此不能把它当作默认部署成功依据。部署完成后必须检查线上 HTML、页面状态码和关键交互。

## 注意事项

- 禁止使用 `sed` 命令修改文件，使用 Edit 工具代替
- blog-api 路由分为两类：`/api/*`（需 JWT）和 `/.*\/reception\/.*`（公开）
- blog-frontend 的 `baseURL` 配置为 `/blog/`，部署时需确保反向代理正确处理该子路径
- 修改 blog-api 的模型关系后，通过 Sequelize migration 而非直接修改数据库
- **禁止生成无意义的文档 md 文件**（如 SUMMARY.md、CHANGELOG.md、FIX_REPORT.md 等），不要自行增加文档

## 第二台开发机：Windows PC

`windows-pc`（ZeroTier 10.111.127.237，Win11，主机名 邓湘雷-WIN）上有一份同构检出 `D:\home`，
分支 `dev`，与 Mac 走同一个 GitHub 仓。两边是**各自独立的检出**，不是共享目录——

- **改完必须提交并推送**，另一台 `git pull` 才能看到；没提交的改动另一台永远看不见。
- 本机 `core.autocrlf=false`，两边换行按原样，不要在 Windows 上开 autocrlf。
- Windows 没有 MySQL / Redis / MinIO，开发环境走 SQLite（`apps/blog-api/database.dev.db`），
  Redis 连不上是预期内的，不是故障。
- Windows 上 `npm test` 走的是 `tfa-shield` 宿主盾，整棵进程树限额 2400MB（2026-10-28 从默认 1500
  提上来：本仓 blog-api 的 jest 与 homepage 的 vitest 同时跑时到 1638MB，1500 会误杀）。
  改了上限就去跑一遍 `pnpm test`，别只看盾没报错。
- Windows 上 RESTRICTED 权限的 sshd 会话读 stdin 会卡、`cmd /c ... &` 的 `%errorlevel%` 不可靠，
  自动化脚本请用 `powershell -File xxx.ps1` 并把结果写文件再取回，不要靠单行 `-Command`。

## 工作流程（极其重要）

**硬性约束：任何代码/配置修改完成后，严禁停在本地或服务器未提交状态；必须 commit 并 push 到 origin/dev。除非用户明确说“不要提交/不要推送”，否则改完即提交、推送、监控 CI/CD，这是不可省略步骤。**

**每次代码修改完成后的强制步骤：**

1. **构建** — `cd apps/blog-admin && npm run build`（前端修改时）
2. **部署** — 默认执行 `scripts/deploy-local.sh`，不要只在服务器执行 git pull
3. **Commit + Push** — 按逻辑分组提交，直接 push 到 origin/dev
4. **🤖 监控 CI** — push 后检查 Build Check；只有手动触发备用 CD 时才监控 CD
5. **验证** — 本地构建、上传日志、线上状态码和关键页面都要确认；若 SSH 失败，明确记录为部署阻塞，不得声称已上线

**备用 CD 部署流程：**
- 手动触发 `.github/workflows/deploy.yml`
- `test` job → 全部测试通过
- `deploy` job → SSH 到服务器 → 运行 `/opt/home/deploy.sh`
- 服务器上执行构建、pm2 restart 和 nginx reload
- **严禁在 CI/CD 或本地上传完成前就声称工作已完成**

**推送后检查清单：**
- [ ] `git push` 成功
- [ ] CI Build Check `success`
- [ ] CD Deploy `success`
- [ ] 如有失败，根据日志修复后重新 commit+push+监控

## 知识图谱

```
/graphify query "认证如何实现的？"
open graphify-out/graph.html
```
