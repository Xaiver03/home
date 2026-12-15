# AGENTS.md —— 邓湘雷个人主页与博客 Monorepo

> 本文件面向 AI 编码助手。阅读前请假设你对该项目一无所知；本文件总结了项目的真实结构、技术栈、构建/测试/部署流程及安全约定。

## 0. 项目定位与边界

**本仓库为个人主页项目**（`home`，对应 `github.com:Xaiver03/home.git`），不是公司官网。

- 个人主页：`apps/homepage` 已恢复为个人起始页（「灯下灯」品牌、头像、社交链接、一言、天气、音乐等）。
- 公司官网：位于 `../x-c/`（对应 `github.com:Xaiver03/x-creative-team.git`），请勿在本仓库继续提交公司化改造。

## 应用结构与本地验证

主页、管理端、博客前台、API 和音乐代理分开验证。用 `pnpm test` 和受影响的构建检查，核对 /blog/ 子路径。 相关任务先读[应用结构与本地验证](AGENT-LOCAL.md)。

## 6. 认证与权限

- 业务认证以 **host-only 产品会话** 为准：`__Host-home_session`（HttpOnly）+ `__Host-home_csrf`（双提交），`/api/*` 默认需要有效会话，公开接口匹配 `/.*/.*\/reception\/.*/`。
- 两条登录路径，共用同一套 cookie/CSRF/能力模型：
  - **中央 OIDC**（`/api/auth/oidc/*`）：会话每次请求向中央内省并核对能力；
  - **本地管理员密码**（`POST /api/auth/password`）：校验 `admin.passwordHash` 后写入 `local_admin_sessions`，能力固定为 `home.blog.manage`，账号密码不再签发 JWT。
- 管理后台登录用户必须是 `admin` 表中的管理员；`/api/admin/*` 需要 `home.blog.manage` 能力。
- 旧 JWT（`config.tokenSecretKey` 签发）只在 `NODE_ENV=test` 的中间件单测里被接受，运行环境一律不认。
- ws-gateway 仍使用 `tokenSecretKey` 校验 WebSocket 连接的 token。

## 7. 数据库与迁移

blog-api 使用 **Sequelize** 作为 ORM，并通过 `sequelize-cli` 管理迁移：

```bash
# 执行迁移
pnpm --filter blog-api db:migrate

# 回滚最近一次迁移
pnpm --filter blog-api db:migrate:undo

# 生成迁移文件
pnpm --filter blog-api migration:generate --name <name>
```

模型变更必须通过迁移完成，禁止直接修改生产数据库结构。开发环境使用 SQLite，生产使用 MySQL（`timezone: +08:00`，连接池 `max: 20`）。

## 站点发布

只在本次明确授权后走仓库发布链路，禁止直接手改生产。检查实际版本、页面状态码和关键交互。 相关任务先读[站点发布](AGENT-RELEASE.md)。

## 9. 开发约定

浏览器验证使用本地 Playwright，无头运行，沿用已获授权的登录态。

### 9.1 提交规范

使用 **Conventional Commits**：`feat:`、`fix:`、`refactor:`、`docs:`、`chore:` 等。

- 逻辑变更验证后本地提交，推送 `origin/dev` 和部署分别需要本次明确授权。
- 不要把完成的修改留在未提交状态。

### 9.2 代码风格

- JavaScript / Vue 单引号、2 空格缩进、尾随逗号。
- Vue 组件名可单单词（`vue/multi-word-component-names: off`）。
- 禁止在生产环境保留 `console.log`（构建时由 terser 清除 `console.log`）。
- 优先使用 `const` / `let`，禁止 `var`。

### 9.3 API 响应格式

blog-api 所有接口统一返回：

```json
{
  "code": 200,
  "msg": "",
  "data": {}
}
```

`code < 0` 表示失败。使用 `utils/postMessage()` 构造响应。

### 9.4 文件与路径约定

- blog-frontend 必须保持 `baseURL: '/blog/'`，所有站内链接以 `/blog/` 为前缀。
- homepage 的音乐播放器配置通过 `VITE_SONG_API` / `VITE_SONG_SERVER` / `VITE_SONG_TYPE` / `VITE_SONG_ID` 控制。
- 上传文件通过 MinIO 存储，对外保持 `/uploads/*` 兼容路径，实际由 `storageController.serveObject` 流式读取。

## 10. 安全注意事项

- **禁止**将密钥、SMTP 密码、数据库密码、JWT 密钥或 MinIO 凭证提交到版本库。
- 敏感配置文件（`.env.*`、`config/dev.json`、`config/pro.json`、`CREDENTIALS.md` 等）已加入 `.gitignore`。
- 生产环境必须配置独立的 MySQL 数据库与 MinIO bucket，禁止复用个人站数据库。
- JWT `tokenSecretKey` 在生产环境必须替换为强随机字符串。
- 用户上传的图片统一走 MinIO 或兼容 `/uploads` 路径，禁止直接暴露本地文件系统。
- 部署脚本 `deploy.sh` 使用 `git reset --hard origin/dev`，会丢弃服务器本地未提交修改，部署前确保无重要未提交文件。

<!-- ctx:agents-map:begin -->
> 🗺️ 仓库地图（自动生成，动手前先读）：[`docs/agents/repo-map.md`](docs/agents/repo-map.md)。「枢纽文件」= 被依赖最多、改动风险最大，动它前先看调用方。
<!-- ctx:agents-map:end -->
