# PWA 更新与缓存策略指南

本文描述 `apps/homepage`（xaiverdeng.site）当前**实际生效**的 Service Worker 策略。
所有配置以 `apps/homepage/vite.config.js` 与 `apps/homepage/src/main.js` 为准，本文是它们的说明。

## 一、当前策略（真实配置）

### 1. 更新模式：自动更新

| 项 | 值 |
|---|---|
| `registerType` | `autoUpdate` |
| `skipWaiting` | `true` |
| `clientsClaim` | `true` |
| `cleanupOutdatedCaches` | `true` |

新版本 Service Worker 安装后立即接管，旧缓存自动清理，无需用户确认。

### 2. 缓存策略

| 资源 | 策略 | 缓存名 | 上限 |
|---|---|---|---|
| 入口/页面导航（`request.mode === 'navigate'`） | `NetworkFirst`（5 秒超时） | `page-cache` | 20 条 / 1 天 |
| JS / CSS | `StaleWhileRevalidate` | `static-cache` | 100 条 / 1 天 |
| 图片（png/jpg/svg/gif/ico/webp） | `CacheFirst` | `image-cache` | 100 条 / 30 天 |

- 开启 `navigationPreload`：导航请求在 SW 启动前就开始，减少等待。
- 预缓存（`globPatterns`）只包含 `js,css,ico,png,jpg,jpeg,svg,woff2`，**不包含 `html`**。
- API 与后台路径不缓存：`/api`、`/ask`、`/admin`、`/blog`、`/about`、`/link`、`/log`、`/message`、`/reward`、`/_nuxt`、`/music`、`/static`、`/uploads` 全部在 `navigateFallbackDenylist` 中，且 JS/CSS 缓存规则用正则排除了 `mgmt|blog|api|music|static` 路径。

### 3. 为什么 HTML 不能进预缓存（关键规则）

入口 `index.html` 一旦被 SW 预缓存，SW 会长期返回旧 HTML，而旧 HTML 引用的是构建时按 hash 命名的旧 JS。新构建会把旧 hash 文件删掉，于是旧 HTML 去加载一个已不存在的 JS，页面能开但所有接口调用失败（`signal is aborted without reason`）。

因此：

- ✅ HTML 走 `NetworkFirst`，每次导航先拿线上最新入口；
- 🚫 不要把 `html` 加回 `globPatterns`，也不要给 `index.html` 加 `additionalManifestEntries`。

### 4. 构建版本与旧包自愈

- 每次构建生成唯一 `buildId`（`vite.config.js` 里的 `buildId`），通过 `define` 注入到前端，并写入产物 `dist/version.json`。
- `version.json` 不进入 SW 预缓存，前端用 `cache: 'no-store'` 读取，始终是线上最新。
- `main.js` 启动时比对自身 `BUILD_ID` 与 `/version.json`：
  - 一致：正常；
  - 不一致（说明当前是旧 HTML/旧 JS）：注销全部 Service Worker、清空 Cache Storage，然后重载一次；
  - 用 `sessionStorage` 按目标 `buildId` 去重，最多只重载一次，不会造成刷新循环。
- 页面加载时还会主动触发一次 `registration.update()`，加快 SW 更新收敛（浏览器默认最长 24 小时才检查一次）。

## 二、紧急缓存清理

当遇到顽固缓存（页面仍是旧版、接口报错）时，按下列任一方式处理。

### 方式 1：URL 参数（推荐）

```
https://xaiverdeng.site/?clear-cache=true
```
或
```
https://xaiverdeng.site/?force-refresh=true
```

`cache-buster.js` 会常驻加载，检测到参数后先把参数从地址栏移除（避免多次重置），再执行完整重置：清 localStorage（保留 `userSettings`/`theme`/`volume`）、清 sessionStorage、删除所有 Cache、注销所有 SW，最后回到干净 URL 强制刷新。

> 若浏览器里仍是本次修复之前的旧版 `cache-buster.js`：旧版只识别 `force-refresh`，此时用 `?force-refresh=true` 一定能触发；`?clear-cache=true` 需等新 SW 生效后才可用。

### 方式 2：浏览器控制台

`cache-buster.js` 已在所有页面加载，控制台可直接调用：

```javascript
performFullCacheReset();        // 完整缓存重置并刷新
console.log(window.APP_VERSION); // 当前构建版本
checkForUpdates();               // 手动检查更新
```

### 方式 3：开发者工具

1. F12 → Application → Storage → Clear site data；
2. F12 → Network → 勾选 Disable cache，强制刷新。

## 三、用户更新流程

- **首次访问**：安装 SW，预缓存静态资源（不含 HTML）。
- **后续访问**：导航走 `NetworkFirst`，先取线上 HTML；静态资源命中缓存并后台更新。
- **发布新版本后**：新 SW 安装即接管；旧包页面在自愈逻辑或 `registration.update()` 下会被清理并刷新到新版。

## 四、排障

**现象：发布新版本后首页接口全部 abort，控制台脚本 hash 与线上不一致**

- 说明命中了旧 HTML 预缓存。确认 `vite.config.js` 的 `globPatterns` 不含 `html`。
- 让受影响浏览器访问 `?clear-cache=true`，或等待新 `sw.js` 被浏览器更新检查拉到。

**现象：更新后仍显示旧版本**

```text
https://xaiverdeng.site/?clear-cache=true
```

**现象：离线功能异常**

1. 确认 `sw.js` 正常注册（Application → Service Workers）；
2. 确认静态资源已进入 `static-cache` / `image-cache`；
3. 检查 `dist/sw.js` 的预缓存清单是否正常。

## 五、相关文件

| 用途 | 路径 |
|---|---|
| PWA 配置 | `apps/homepage/vite.config.js` |
| SW 注册与自愈 | `apps/homepage/src/main.js` |
| 缓存清理脚本 | `apps/homepage/public/cache-buster.js` |
| 入口 HTML | `apps/homepage/index.html` |
| 构建版本清单 | 构建产物 `dist/version.json` |
