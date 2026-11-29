# 交接：首页白屏 / 接口全部 abort（Service Worker 旧缓存）

> 状态：**未完成**。代码已改一半，未构建、未提交、未部署。
> 交接日期：2026-11-29
> 适用项目：`home`（xaiverdeng.site，分支 `dev`）

---

## 1. 目标与范围

修复 xaiverdeng.site 首页的故障：页面能打开，但所有数据接口失败，控制台报

```
全局配置API调用失败，使用降级方案: signal is aborted without reason
最新文章加载失败: signal is aborted without reason
文章分类加载失败: signal is aborted without reason
```

且报错来自 `index-f944cbaf.js`，而线上当前产物是 `index-9cc104dc.js`。

范围只限 **homepage 的 PWA 缓存策略**，不涉及 blog、admin、后端接口本身。

---

## 2. 已完成

### 2.1 排查结论（已验证）

| 检查项 | 结果 | 取数方式 |
|---|---|---|
| 后端接口本身 | 正常，直连 `127.0.0.1:8085` 返回 200 / 0.039s | `curl` on wunoos |
| 服务器本机走 HTTPS 全链路 | 正常，200 / 0.09s | `curl --resolve` on wunoos |
| 公网接口（绕代理） | 全部 200 | `curl --noproxy '*'` |
| 服务器 `dist/assets` 里的 JS | **只有 `index-9cc104dc.js` 一个**，无旧文件 | `ls` on wunoos |
| 旧 JS `index-f944cbaf.js` 公网访问 | 仍返回 **200** | `curl` |
| `sw.js` 缓存策略 | JS/CSS 用 `StaleWhileRevalidate`；`skipWaiting: true`、`clientsClaim: true` | 读 `sw.js` |
| `sw.js` 响应头 | `cache-control: no-cache, must-revalidate`（正常） | `curl -D -` |

**根因**：`apps/homepage/vite.config.js` 的 `globPatterns` 把 `index.html` 也预缓存了（`'**/*.{js,css,html,ico,...}'`）。SW 装好后一直用缓存的旧 `index.html`，它引用的 `index-f944cbaf.js` 已被新构建删除，于是旧 JS 去调已变更的接口路径，全部 abort。

**排除项**：
- 不是后端故障（后端与 Caddy 都正常）。
- 不是 DNS / TCP / TLS 故障。
- 不是服务器残留旧文件（`dist` 里只有一个 JS）。

**一个排查陷阱（避免重复踩）**：从本机 `curl` 公网会因环境代理 `127.0.0.1:7890` 导致 `connect=0 tls=0 total=25s code=000`，看起来像网站挂了。**必须加 `--noproxy '*'`**，否则会得出完全错误的结论。

### 2.2 已改代码（未提交）

文件：`apps/homepage/vite.config.js`，改动两处：

1. `globPatterns` 去掉 `html`：
   ```js
   globPatterns: ['**/*.{js,css,ico,png,jpg,jpeg,svg,woff2}'],
   ```
2. 新增页面导航走 NetworkFirst 的运行时规则，并开启 `navigationPreload`：
   ```js
   navigationPreload: true,
   // ...
   {
     urlPattern: ({ request }) => request.mode === 'navigate',
     handler: 'NetworkFirst',
     options: {
       cacheName: 'page-cache',
       networkTimeoutSeconds: 5,
       expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 },
     },
   },
   ```

改动已写入工作区，`git status` 显示 `M apps/homepage/vite.config.js`，**未 commit、未 push、未部署**。

---

## 3. 当前状态

- 线上仍是旧配置（`globPatterns` 含 `html`），故障对已缓存过的访客依然存在。
- 本次改动只解决「新访客 / SW 重新安装后」的情况，**不解决已装旧 SW 的浏览器**。旧 SW 要拿到新 `sw.js` 才会更新，而它自己就是负责缓存的——这是第二段必须处理的死锁。
- 后端、Caddy、其他 app 均未改动，不需要回滚。

---

## 4. 阻塞与风险

### 4.1 已装旧 SW 的用户怎么救（未解决）

`skipWaiting: true` + `clientsClaim: true` 理论上能让新 SW 立刻接管，但前提是浏览器去取了新的 `sw.js`。浏览器对 `sw.js` 的更新检查有自身节奏（导航时检查、最长 24 小时一次）。

项目里已有现成的兜底手段，在 `docs/guides/PWA_UPDATE_GUIDE.md` 里记载：

- URL 参数：`https://xaiverdeng.site/?clear-cache=true`
- 控制台：`performFullCacheReset()` / `window.APP_VERSION`
- 静态脚本：`/cache-buster.js`

**待核实**：这些手段在 `apps/homepage/src/main.js` 与 `public/cache-buster.js` 里是否真的还在生效。`docs/guides/PWA_UPDATE_GUIDE.md` 与代码已经不一致（见下），不能直接采信文档。

### 4.2 文档与代码脱节（重要）

`docs/guides/PWA_UPDATE_GUIDE.md` 声称：

- `registerType: "prompt"`（用户确认更新）——**实际代码是 `autoUpdate`**
- HTML 走 NetworkFirst——**实际 HTML 被预缓存，没有 NetworkFirst 规则**

也就是说这份指南描述的是一套并不存在的实现。改完代码后**必须同步改这份文档**，否则下一个人会再次被误导。

### 4.3 部署时 blog-frontend 会掉线（已修，勿回退）

`blog-frontend` 之前构建报 `ELOOP: too many symbolic links`，部署后 HTTP 000。根因是 `package.json` 里 `vue: "latest"` 导致 lock 里并存 3.5.26 与 3.5.38，nitro 打包时两套 `@vue/server-renderer` 互相嵌套成环。已通过钉死 `vue: 3.5.26` + 根 `pnpm.overrides` 修复（提交 `f908bb6`）。**不要把这个改动回退**。

---

## 5. 验证状态

| 项 | 状态 |
|---|---|
| 根因定位 | ✅ 已验证 |
| 改动写入工作区 | ✅ 已完成 |
| 构建验证 | ❌ 未做 |
| 提交 / 推送 | ❌ 未做 |
| 部署验证 | ❌ 未做 |
| 旧 SW 用户恢复 | ❌ 未处理 |

---

## 6. 下一步（按顺序）

1. **构建验证**：`pnpm --filter homepage build`，确认产物里 `sw.js` 的 `globPatterns` 不再含 `html`，且存在 `navigate` 的 NetworkFirst 规则。
2. **确认兜底手段**：读 `apps/homepage/src/main.js`（第 36–115 行附近，有 `registerSW`、`controllerchange` 监听）与 `apps/homepage/public/cache-buster.js`，确认 `?clear-cache=true` 与 `performFullCacheReset()` 真的可用；不可用就补上。
3. **给旧 SW 一个强制失效通道**：最省事的做法是在 `main.js` 里检测到「当前 controller 的构建版本 ≠ 线上版本」时主动 `registration.update()` 并 `unregister()` 后 reload。注意不要造成刷新循环。
4. **同步文档**：把 `docs/guides/PWA_UPDATE_GUIDE.md` 改写成与代码一致的真实策略。
5. **提交**：`fix(pwa): 入口 HTML 不再预缓存，导航走 NetworkFirst`。
6. **部署**：`ssh wunoos 'cd /opt/home && bash deploy.sh'`。注意部署前 `git status` 必须干净，脚本会 `git reset --hard origin/dev`。
7. **部署后验证**：
   ```bash
   curl -s -m 15 --noproxy '*' -o /dev/null -w "%{http_code} %{time_total}s\n" https://xaiverdeng.site/
   curl -s -m 15 --noproxy '*' https://xaiverdeng.site/sw.js | grep -o "html" | head
   ```
   再用一个**装过旧 SW 的浏览器**（或无痕窗口先访问旧版再更新）实测首页是否恢复。
8. **清理**：确认恢复后，删除服务器上已无引用的 `/opt/home/apps/ask-page` 残留（若有），并核对 `git status` 干净。

---

## 7. 关键文件与命令

| 用途 | 路径 / 命令 |
|---|---|
| PWA 配置 | `apps/homepage/vite.config.js`（第 29–110 行） |
| SW 注册 | `apps/homepage/src/main.js`（第 36–115 行） |
| 缓存兜底脚本 | `apps/homepage/public/cache-buster.js` |
| 需同步的文档 | `docs/guides/PWA_UPDATE_GUIDE.md` |
| 部署 | `ssh wunoos 'cd /opt/home && bash deploy.sh'` |
| 服务器代码根 | `/opt/home`（= 仓库根，`apps/` 在下面） |
| 首页产物 | `/opt/home/apps/homepage/dist` |
| Caddy 配置 | `/etc/caddy/Caddyfile`（`/ask` 指向 `homepage/dist`） |

**公网测接口务必加 `--noproxy '*'`**，否则本机代理会让请求 25 秒超时并返回 000。

---

## 8. 不要再走的路

- ❌ 不要怀疑后端：`127.0.0.1:8085` 直连一直是 200 / 0.04s。
- ❌ 不要怀疑 Caddy 或 DNS：本机 `--resolve` 走 HTTPS 是 200 / 0.09s。
- ❌ 不要在服务器上找旧 JS 残留：`dist/assets` 里只有当前版本一个文件。
- ❌ 不要只改 `registerType`：本次故障与 `prompt`/`autoUpdate` 无关，关键是 **HTML 被预缓存**。
- ❌ 不要直接信 `docs/guides/PWA_UPDATE_GUIDE.md` 的现有描述，它和代码不一致。
- ❌ 不要回退 `vue: 3.5.26` 与 `pnpm.overrides`，那会让 blog-frontend 构建再次 ELOOP。
- ❌ 不要部署到 `foundu`（`101.43.252.2`），只用 `wunoos`（`45.207.214.159`）。
