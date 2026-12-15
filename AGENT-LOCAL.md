# 应用结构与本地验证

## 1. 项目概述

这是一个基于 **pnpm workspace** 的 monorepo，项目名称为 `@xld/monorepo`，版本 `1.0.0`，定位为「邓湘雷的个人主页 + 博客系统」。仓库同时托管个人主页、博客系统、管理后台、后端 API 及音乐/WebSocket 辅助服务。

仓库顶层由三层组成：

- `apps/*`：可部署应用
- `services/*`：独立后台服务
- `packages/*`：内部共享包

```text
home/
├── apps/
│   ├── homepage/          # Vue 3 + Vite 团队主页（静态站点）
│   ├── blog-admin/        # Vue 3 + Vite + Ant Design Vue 博客管理后台
│   ├── blog-frontend/     # Nuxt 3 SSR 博客前台，挂载在 /blog/
│   └── blog-api/          # Express + Sequelize 博客后端 API
├── services/
│   ├── music-api/         # Hono 音乐代理服务（Meting API）
│   └── ws-gateway/        # 通用 WebSocket 实时消息网关
└── packages/
    ├── shared-utils/      # 共享工具函数（@xld/shared-utils）
    ├── shared-types/      # 共享 TypeScript 类型（@xld/shared-types）
    ├── shared-config/     # 共享 ESLint/Prettier 配置（@xld/shared-config）
    └── design-tokens/     # 共享设计 Token/主题（@xld/design-tokens）
```

## 2. 技术栈与运行时架构

### 2.1 各子项目技术栈

| 子项目 | 框架/库 | 构建工具 | 测试框架 | 进程管理 |
|--------|---------|----------|----------|----------|
| `homepage` | Vue 3 + Pinia + Element Plus + Swiper | Vite 4 | Vitest | 静态部署 / Nginx |
| `blog-admin` | Vue 3 + Vue Router + Vuex + Ant Design Vue | Vite 5 | `node --test` | 构建为 SPA，由 Express 托管 |
| `blog-frontend` | Nuxt 3 SSR + Pinia + Tailwind CSS + Ant Design Vue | Nuxt 3 | `node --test` | PM2（`ecosystem.config.cjs`） |
| `blog-api` | Express 4 + Sequelize 6 + MySQL/Redis/MinIO | 无需构建 | Jest | PM2（`ecosystem.config.js`） |
| `music-api` | Hono + Node.js（基于 Meting） | esbuild | Vitest 0.29 | PM2 |
| `ws-gateway` | Node.js + `ws` + jsonwebtoken | 无需构建 | 无 | PM2 |
| `shared-utils` | 原生 JS/ESM | 无需构建 | Vitest | — |
| `shared-types` | TypeScript 类型 | 无需构建 | 无 | — |
| `design-tokens` | ESM 主题变量 | 无需构建 | 无 | — |

### 2.2 运行端口

| 服务 | 开发端口 | 本地测试端口 | 生产端口 |
|------|----------|--------------|----------|
| homepage | 3015 | 80 | 由 Nginx 反向代理 |
| blog-frontend | 3004 | 3008 | 3001 |
| blog-admin | 8083 | — | 构建后托管在 blog-api `/admin` |
| blog-api | 8086 | 8086 | 8085 |
| music-api | 3005 | 3005 | 3000 |
| ws-gateway | 4010 | 4010 | 4010 |

### 2.3 关键运行时关系

- **homepage** 通过 Vite 代理将 `/api`、`/blog`、`/music`、`/mgmt` 转发到对应本地服务；生产环境由 Nginx 统一路由。
- **blog-frontend** 的 `baseURL` 固定为 `/blog/`，SEO、Sitemap、robots 均基于该子路径生成。
- **blog-admin** 构建产物复制到 `apps/blog-api/public/admin/`，由 Express 以 `/admin` 路径托管。
- **blog-api** 同时提供 REST API、静态资源托管（含 uploads 兼容路径）、管理后台 SPA fallback 和博客前台静态 fallback。
- **ws-gateway** 依赖 blog-api 的 `tokenSecretKey` 做 JWT 校验，生产通过 `BLOG_API_BASE_URL` 与 blog-api 通信。

## 3. 代码组织与模块划分

### 3.1 后端 API 分层（`apps/blog-api`）

```text
apps/blog-api/
├── bin/www              # HTTP 服务入口
├── app.js               # Express 应用配置、路由挂载
├── config/              # 按 NODE_ENV 加载的 JSON 配置
├── controller/          # 请求处理器（按业务拆分）
├── service/             # 业务逻辑层
├── models/              # Sequelize 数据模型
├── routes/              # Express 路由定义
├── middlewares/         # 认证、限流等中间件
├── db/                  # Redis / Mail 连接
├── utils/               # 通用工具函数
├── scripts/             # 数据导入、迁移等一次性脚本
├── migrations/          # Sequelize 迁移文件
└── tests/               # Jest 测试文件
```

### 3.2 前端应用分层

- `apps/homepage/src/`：按视图（`views/`）、组件（`components/`）、库（`lib/`）、API（`api/`）、Store（`store/`）组织。
- `apps/blog-admin/src/`：按页面（`views/`）、组件（`components/`）、路由（`router/`）、状态（`store/`）组织。
- `apps/blog-frontend/`：Nuxt 3 约定式目录；`composables/` 提供 `api.js` 等全局可组合函数；`server/` 存放 Nitro 服务端中间件与 Sitemap 工具。

### 3.3 共享包

- `@xld/shared-utils`：通用工具、日期处理、校验器，ESM 导出。
- `@xld/shared-types`：TypeScript 接口（`ApiResponse`、`PaginationParams`、`UserInfo` 等）。
- `@xld/design-tokens`：亮色/暗色主题 CSS 变量及 Ant Design Token 生成函数。
- `@xld/shared-config`：预留的共享 ESLint/Prettier 配置入口（当前文件可能不存在，以项目实际文件为准）。

## 4. 构建与测试命令

### 4.1 安装依赖

```bash
pnpm install
```

要求：`node >= 18.0.0`，`pnpm >= 8.0.0`（lockfile 版本对应 pnpm 8.15.0）。

### 4.2 开发启动

```bash
# 启动全部服务
pnpm dev

# 仅前端或仅后端
pnpm dev:frontend
pnpm dev:backend

# 单独启动
pnpm dev:homepage
pnpm dev:blog-admin
pnpm dev:blog-frontend
pnpm dev:blog-api
pnpm dev:music
pnpm dev:ws-gateway
```

### 4.3 构建

```bash
# 构建所有 apps + services
pnpm build

# 单独构建
pnpm build:homepage
pnpm build:blog-admin     # 注意：blog-admin 使用 build:pro
pnpm build:blog-frontend
```

`blog-api`、`ws-gateway`、`shared-*`、`design-tokens` 均无需构建。

### 4.4 测试

```bash
# 全部测试（homepage + shared-utils + blog-api）
pnpm test

# 单独测试
pnpm test:homepage
pnpm test:shared-utils
pnpm test:blog-api

# 覆盖率
pnpm test:coverage
```

测试策略：

- `homepage` 与 `shared-utils` 使用 **Vitest**，测试业务工具函数与内容归一化逻辑。
- `blog-api` 使用 **Jest**，对 controller/service 做单元测试，配合 `jest.mock` 隔离依赖。
- `blog-frontend` 与 `blog-admin` 使用 Node.js 原生测试运行器（`node --test tests/*.test.mjs`），当前测试覆盖较少。

### 4.5 代码质量

```bash
pnpm lint        # ESLint 自动修复
pnpm format      # Prettier 格式化
```

- ESLint 配置在根目录 `.eslintrc.js`，使用 Vue 3 recommended + ESLint recommended。
- Prettier 配置在根目录 `.prettierrc`：单引号、尾随逗号 `all`、120 字符行宽。

## 5. 配置与环境变量

### 5.1 环境文件

| 文件 | 用途 | 是否 gitignore |
|------|------|----------------|
| `.env.example` | 根目录模板，含站点信息、数据库、MinIO、音乐配置 | 否 |
| `.env.dev` / `.env.pro` / `.env.beta` | 各环境统一端口与 Nuxt 配置 | 是 |
| `apps/homepage/.env` | homepage 站点配置（从 `.env.example` 复制） | 是 |
| `apps/blog-admin/.env.dev` | 管理后台 API 地址 | 是 |
| `apps/blog-frontend/.env.dev` | Nuxt 公开运行时配置 | 是 |
| `apps/blog-api/config/dev.json` | blog-api 开发配置 | 是 |
| `apps/blog-api/config/pro.json` | blog-api 生产配置 | 是 |
| `apps/blog-api/config/local.js` | 本地自定义配置 | 是 |
| `apps/blog-api/config/default.js` | 默认兜底配置 | 否 |

### 5.2 blog-api 配置机制

blog-api 使用 `config` 包：按 `NODE_ENV` 读取 `config/{NODE_ENV}.json`，环境变量覆盖通过 `custom-environment-variables.json` 映射。开发环境默认使用 SQLite（`apps/blog-api/database.dev.db`），生产环境使用 MySQL。

### 5.3 关键环境变量说明

- `VITE_SITE_NAME` / `VITE_SITE_DES`：homepage 站点名称与描述。
- `NUXT_PUBLIC_API_URL`：blog-frontend 调用 blog-api 的地址。
- `NUXT_PUBLIC_BASE_URL`：博客前台站点地址，用于 SEO/Sitemap。
- `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USER` / `DB_PASSWORD`：生产数据库连接。
- `MINIO_ENDPOINT` / `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` / `MINIO_BUCKET`：对象存储配置。
- `tokenSecretKey`（blog-api config）：JWT 签名密钥。
- `VITE_WEATHER_KEY`：高德地图天气 API Key。

更多细节参见 `docs/guides/env-variables.md`。
