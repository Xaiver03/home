# 站点发布

推送、上传和发布须本次逐项授权。只通过仓库脚本发布，禁止手改线上。

## 8. 部署流程

### 8.1 默认部署：本地构建后上传

```bash
DEPLOY_SSH_HOST=... \
DEPLOY_SSH_USER=... \
DEPLOY_SSH_PORT=... \
DEPLOY_SSH_KEY=... \
./scripts/deploy-local.sh
```

`scripts/deploy-local.sh` 会：

1. 本地构建 homepage、blog-admin、blog-frontend；
2. 运行 `pnpm --filter blog-api test`；
3. 将源码与构建产物打包，通过 SSH + tar 上传到服务器 `/opt/home`；
4. 在服务器执行 `deploy.sh --skip-build` 重启服务。

### 8.2 服务器端部署脚本

`scripts/deploy.sh`（部署于服务器 `/opt/home/deploy.sh`）执行以下步骤：

1. 拉取 `origin/dev` 最新代码（`git reset --hard origin/dev`）；
2. `pnpm install --frozen-lockfile`；
3. 构建 homepage、blog-admin、blog-frontend；
4. 将 blog-admin 产物复制到 `blog-api/public/admin/`；
5. 执行 `db:migrate`；
6. 使用 PM2 重启 blog-api、music-api、ws-gateway、blog-frontend；
7. `sudo nginx -t && sudo nginx -s reload`；
8. 健康检查各服务 HTTP 状态码。

### 8.3 CI/CD

- `.github/workflows/deploy.yml`：仅手动触发（`workflow_dispatch`），先运行 `pnpm test`，再 SSH 到服务器执行 `deploy.sh`。
- GitHub Actions 中的 SSH 部署仅作为备用；默认不依赖服务器 `git pull`。
- 本地默认部署完成后，必须验证线上页面状态码与关键交互。
- `operation=preflight` 只从已有 `SSH_PRIVATE_KEY` 派生公钥和 SHA256 指纹并上传公开元数据；不会构建、连接 Linuxdev 或切换生产。`operation=release` 才进入固定提交的 Linuxdev prepare/onlyapply 链路。

### 8.4 Nginx 与 SSL

- Nginx 配置文件路径：`/etc/nginx/sites-enabled/xaiverdeng.site`。
- 任何 Nginx 配置修改后使用 `sudo nginx -t` 和 `sudo nginx -s reload`。
- Let's Encrypt 证书位于 `/etc/letsencrypt`；普通用户直接读取会因权限不足产生误报，应通过 root 权限或 Nginx 状态判断。
