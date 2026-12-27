# 仓库地图（脚本生成）

> ⚠️ **本文件由脚本自动生成，禁止手工改正文**；责任描述只改「人工批注」区，重跑不覆盖它。
> 状态：自动生成，当前有效性以代码指纹比对结果为准。
> 生成时间：`2026-12-27 17:10:44` · 生成命令：`python3 "$CTX_KIT/bin/ctx" map --root . --out docs/agents`
> 代码指纹 tree_hash：`f7881d8c664583c3b930c75973620fca910214d2bc55698429896e5cb2a2c145`（按源码与包清单的路径和内容计算）

- 源码文件：**268** 个 · 约 **1.2 MB**
- 语言分布：JS 185、Vue 61、TS 10、Shell 10、Python 2

## 1. 目录与源码规模

| 目录 | 源码文件 | 体积 | 修改前 |
|---|---|---|---|
| `apps/` | 198 | 1004 KB | 查项目约定 |
| `services/` | 38 | 64 KB | 查项目约定 |
| `scripts/` | 12 | 78 KB | 查项目约定 |
| `packages/` | 11 | 37 KB | 查项目约定 |
| `(root)/` | 5 | 25 KB | 查项目约定 |
| `tests/` | 4 | 15 KB | 查项目约定 |

> 模块职责和修改权限见项目约定。

## 2. 关键入口（优先读这些）

- `apps/ask-api/server.js`
- `apps/blog-admin/src/main.js`
- `apps/blog-admin/src/router/index.js`
- `apps/blog-admin/src/store/index.js`
- `apps/blog-admin/src/utils/index.js`
- `apps/blog-api/app.js`
- `apps/blog-api/models/index.js`
- `apps/blog-api/routes/admin.js`
- `apps/blog-api/routes/article.js`
- `apps/blog-api/routes/auth.js`
- `apps/blog-api/routes/comment.js`
- `apps/blog-api/routes/configuration.js`
- `apps/blog-api/routes/friendLink.js`
- `apps/blog-api/routes/index.js`
- `apps/blog-api/routes/music.js`
- `apps/blog-api/routes/question.js`
- `apps/blog-api/routes/storage.js`
- `apps/blog-api/routes/user.js`
- `apps/blog-api/routes/weather.js`
- `apps/blog-api/utils/index.js`
- `apps/homepage/src/api/index.js`
- `apps/homepage/src/main.js`
- `apps/homepage/src/store/index.js`
- `packages/design-tokens/src/index.js`
- `packages/shared-config/index.js`

## 3. 被引用较多的文件（最多 15 项）

| 文件 | 引用文件数 | 谁在依赖它 |
|---|---|---|
| `apps/blog-api/utils/index.js` | 22 | apps/blog-api/app.js, apps/blog-api/controller/adminController.js, apps/blog-api/controller/articleController.js, apps/blog-api/controller/articleTypeController.js … |
| `apps/blog-api/models/index.js` | 15 | apps/blog-api/scripts/importClippings.js, apps/blog-api/scripts/uploadProfileAvatar.js, apps/blog-api/services/adminService.js, apps/blog-api/services/articleService.js … |
| `apps/blog-api/middlewares/auth.js` | 11 | apps/blog-api/app.js, apps/blog-api/routes/admin.js, apps/blog-api/routes/article.js, apps/blog-api/routes/comment.js … |
| `apps/blog-api/services/storageService.js` | 11 | apps/blog-api/controller/articleController.js, apps/blog-api/controller/commentController.js, apps/blog-api/controller/storageController.js, apps/blog-api/controller/userController.js … |
| `apps/blog-api/services/redisService.js` | 10 | apps/blog-api/controller/adminController.js, apps/blog-api/controller/userController.js, apps/blog-api/middlewares/rateLimit.js, apps/blog-api/services/centralOidcService.js … |
| `apps/blog-api/services/centralOidcService.js` | 7 | apps/blog-api/middlewares/auth.js, apps/blog-api/routes/auth.js, apps/blog-api/services/localSessionService.js, apps/blog-api/services/sessionService.js … |
| `apps/blog-api/services/tokenService.js` | 7 | apps/blog-api/controller/adminController.js, apps/blog-api/controller/userController.js, apps/blog-api/middlewares/auth.js, apps/blog-api/tests/adminAuthentication.test.js … |
| `apps/blog-api/middlewares/rateLimit.js` | 6 | apps/blog-api/routes/comment.js, apps/blog-api/routes/friendLink.js, apps/blog-api/routes/question.js, apps/blog-api/routes/storage.js … |
| `apps/blog-api/services/mailService.js` | 5 | apps/blog-api/controller/adminController.js, apps/blog-api/controller/questionController.js, apps/blog-api/controller/userController.js, apps/blog-api/services/centralOidcService.js … |
| `services/music-api/src/config.js` | 5 | services/music-api/app.js, services/music-api/deno.js, services/music-api/node.js, services/music-api/src/providers/tencent/playlist.js … |
| `services/music-api/src/providers/netease/util.js` | 5 | services/music-api/src/providers/netease/artist_songs.js, services/music-api/src/providers/netease/lyric.js, services/music-api/src/providers/netease/playlist.js, services/music-api/src/providers/netease/search.js … |
| `apps/blog-api/services/articleService.js` | 4 | apps/blog-api/controller/articleController.js, apps/blog-api/models/articleType.js, apps/blog-api/models/comment.js, apps/blog-api/tests/articleController.test.js |
| `apps/blog-api/services/commentService.js` | 4 | apps/blog-api/controller/commentController.js, apps/blog-api/models/article.js, apps/blog-api/models/comment.js, apps/blog-api/tests/commentController.test.js |
| `apps/blog-api/services/localSessionService.js` | 4 | apps/blog-api/routes/auth.js, apps/blog-api/services/sessionService.js, apps/blog-api/tests/authRouteSecurity.test.js, apps/blog-api/tests/localAdminLogin.test.js |
| `services/ws-gateway/src/config.js` | 4 | services/ws-gateway/src/auth.js, services/ws-gateway/src/channelManager.js, services/ws-gateway/src/channels/musicQrChannel.js, services/ws-gateway/src/server.js |

> 按静态导入估算，动态注册和跨服务调用需另查源码与测试。

## 4. 关键文件里定义了什么（枢纽 + 入口）

- `apps/blog-api/utils/index.js` → `getRandom`
- `apps/blog-api/models/index.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/middlewares/auth.js` → `isPublicPath`, `deny`, `testOnlyAuth`, `checkToken`, `checkPermissions`, `JwtErrorCatch`
- `apps/blog-api/services/storageService.js` → `objectName`, `publicPath`, `putObject`, `getObject`, `statObject`, `deleteObject`, `listObjects`
- `apps/blog-api/services/redisService.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/services/centralOidcService.js` → `getModels`, `getRedisService`, `runtime`, `base64url`, `random`, `hash`, `sameHash`, `findByMail`, `claimRateLimit`, `secretKey`, `seal`, `unseal` …(+3)
- `apps/blog-api/services/tokenService.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/middlewares/rateLimit.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/services/mailService.js` → `getMailSender`
- `services/music-api/src/config.js` → `loadSavedCookie`
- `services/music-api/src/providers/netease/util.js` → `chooseUserAgent`, `cnip`, `request`, `map_song_list`
- `apps/blog-api/services/articleService.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/services/commentService.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/services/localSessionService.js` → `getModels`, `getRedisService`, `hash`, `random`, `idleSeconds`, `absoluteSeconds`, `validMail`, `findByMail`, `loginRateLimit`, `loginWithPassword`, `localSessionFromRequest`, `revokeLocalSession`
- `services/ws-gateway/src/config.js` → （无顶层定义 / 未抽出）
- `apps/ask-api/server.js` → `dayKey`, `clientIp`, `bumpMinute`, `bumpDay`, `budgetOk`, `looksLikeInjection`, `looksPrivate`, `looksSensitiveBusiness`, `simplify`, `searchOnce`, `retrieve`, `judgeRelevant` …(+3)
- `apps/blog-admin/src/main.js` → （无顶层定义 / 未抽出）
- `apps/blog-admin/src/router/index.js` → （无顶层定义 / 未抽出）
- `apps/blog-admin/src/store/index.js` → （无顶层定义 / 未抽出）
- `apps/blog-admin/src/utils/index.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/app.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/routes/admin.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/routes/article.js` → （无顶层定义 / 未抽出）
- `apps/blog-api/routes/auth.js` → `safeError`, `redirectWith`
- `apps/blog-api/routes/comment.js` → （无顶层定义 / 未抽出）

> 只列这些关键文件的顶层定义（模块级 API），不做全库符号排行——后者按词频排会被通用名淹没，无意义。

## 5. 人工批注（重跑不覆盖）

<!-- MANUAL:BEGIN -->
（写：每个目录的真实职责 / 哪个模块最容易出事 / 新人从哪看起。脚本不动这一段。）
<!-- MANUAL:END -->
