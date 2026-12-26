#!/bin/bash
set -e

# ============================================================
# CD 部署脚本 - xaiverdeng.site
# 由 GitHub Actions 通过 SSH 触发执行
# 服务器路径: /opt/home/deploy.sh
# 用法: bash deploy.sh [--skip-build]
# ============================================================

REPO_DIR="/opt/home"
DEPLOY_SITE_ID="personal-home"
LOG_FILE="$REPO_DIR/deploy.log"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log()    { echo -e "${GREEN}[$TIMESTAMP] $1${NC}" | tee -a "$LOG_FILE"; }
warn()   { echo -e "${YELLOW}[WARN] $1${NC}" | tee -a "$LOG_FILE"; }
error()  { echo -e "${RED}[ERROR] $1${NC}" | tee -a "$LOG_FILE"; exit 1; }
step()   { echo -e "${BLUE}===> $1${NC}" | tee -a "$LOG_FILE"; }

verify_deploy_target() {
  local resolved_dir marker actual_site_id
  resolved_dir="$(readlink -f "$REPO_DIR")"
  marker="$REPO_DIR/.deploy-site-id"

  if [ "$resolved_dir" != "/opt/home" ]; then
    error "拒绝部署：个人站目录解析为 $resolved_dir，而不是 /opt/home"
  fi

  if [ -f "$marker" ]; then
    actual_site_id="$(cat "$marker")"
    if [ "$actual_site_id" != "$DEPLOY_SITE_ID" ]; then
      error "拒绝部署：目标目录属于另一个站点 ($actual_site_id)"
    fi
  fi

  printf '%s\n' "$DEPLOY_SITE_ID" > "$marker"
}

verify_deploy_target

# 同一份 dist 要同时铺到 /admin 与 /mgmt：产物里的资源路径是绝对 /admin/assets，故两处共用一份。
sync_admin_dist() {
  if [ ! -d "$REPO_DIR/apps/blog-admin/dist" ]; then
    warn "未找到 blog-admin 构建产物，跳过后台静态文件同步"
    return
  fi
  for target in admin mgmt; do
    mkdir -p "$REPO_DIR/apps/blog-api/public/$target"
    rm -rf "$REPO_DIR/apps/blog-api/public/$target/"*
    cp -r "$REPO_DIR/apps/blog-admin/dist/"* "$REPO_DIR/apps/blog-api/public/$target/"
  done
  log "已同步 blog-admin 构建产物到 public/admin 与 public/mgmt"
}

# 解析参数
SKIP_BUILD=false
ARTIFACT_ONLY=false
for arg in "$@"; do
  case $arg in
    --skip-build) SKIP_BUILD=true ;;
    --artifact-only) ARTIFACT_ONLY=true ;;
  esac
done

echo "" | tee -a "$LOG_FILE"
log "========== CI/CD 自动部署开始 =========="

if [ "$SKIP_BUILD" = true ]; then
  log "跳过 Git 同步和构建步骤 (--skip-build，使用本地上传的文件)"
  if [ "$ARTIFACT_ONLY" = true ]; then
    log "制品复用模式：不安装或更新任何运行依赖"
  fi
  sync_admin_dist
else
  # ---- Step 1: 拉取最新代码 ----
  step "Step 1/6: 拉取最新代码"
  cd "$REPO_DIR"
  git fetch origin --quiet
  LOCAL=$(git rev-parse HEAD)
  REMOTE=$(git rev-parse origin/dev)

  if [ "$LOCAL" = "$REMOTE" ]; then
    warn "代码无变化 ($(git rev-parse --short HEAD))，跳过部署"
    log "========== 无需部署 =========="
    exit 0
  fi

  # 强制对齐远程（丢弃本地修改，确保部署一致性）
  git reset --hard origin/dev 2>&1 | tail -3
  log "代码已更新: $(git rev-parse --short HEAD) — $(git log -1 --pretty='%s')"

  # ---- Step 2: 安装依赖 ----
  step "Step 2/6: 安装依赖"
  export npm_config_registry=https://registry.npmmirror.com
  pnpm install --frozen-lockfile 2>&1 | tail -10
  log "依赖安装完成"

  # ---- Step 3: 构建应用 ----
  step "Step 3/6: 构建所有应用"

  # 3a. homepage
  log "构建 homepage..."
  cd "$REPO_DIR"
  pnpm --filter homepage build 2>&1 | tail -5
  log "homepage 构建完成"

  # 3b. blog-admin (生产模式)
  log "构建 blog-admin (生产模式)..."
  cd "$REPO_DIR"
  pnpm --filter blog-admin build:pro 2>&1 | tail -5
  sync_admin_dist

  # 3c. blog-frontend (Nuxt3 SSR)
  log "构建 blog-frontend (Nuxt3 SSR)..."
  cd "$REPO_DIR"
  pnpm --filter blog-frontend build 2>&1 | tail -10
  log "blog-frontend 构建完成"

  # ---- Step 3.5: 数据库迁移 ----
  step "Step 3.5/6: 数据库迁移"
  cd "$REPO_DIR"
  if pnpm --filter blog-api db:migrate 2>&1 | tail -5; then
    log "数据库迁移完成"
  else
    warn "数据库迁移失败 (可能无新迁移或数据库未就绪)"
  fi
fi

# 将生产对象存储等运行时变量注入当前部署进程和 PM2。
if [ -f "$REPO_DIR/.env.pro" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$REPO_DIR/.env.pro"
  set +a
fi

# 服务器旧 .env.pro 仍保留已过期的 xiangleideng.site；该域名已无 DNS，
# 现行公开入口和仓库默认值都是 xaiverdeng.site。只在当前部署进程纠正公开
# URL，不改写服务器环境文件，也不触碰邮件、数据库等私密配置。
if [[ "${NUXT_PUBLIC_API_URL:-}" == https://xiangleideng.site* ]]; then
  export NUXT_PUBLIC_API_URL="https://xaiverdeng.site/api"
fi
if [[ "${NUXT_PUBLIC_BASE_URL:-}" == https://xiangleideng.site* ]]; then
  export NUXT_PUBLIC_BASE_URL="https://xaiverdeng.site"
fi

# 运行时环境变量会原样覆盖 nuxt.config 里经 normalizeApiUrl 处理过的 apiUrl，
# 少 /api 时 SSR 会把接口当页面抓，文章详情页报「文章不存在」。
if [ -z "${NUXT_PUBLIC_API_URL:-}" ] || ! printf '%s' "$NUXT_PUBLIC_API_URL" | grep -q '/api$'; then
  error "NUXT_PUBLIC_API_URL 必须以 /api 结尾（当前：${NUXT_PUBLIC_API_URL:-<未设置>}）"
fi

# ---- Step 4: 重启后端服务 ----
step "Step 4/6: 重启后端服务"

# blog-api (spaceP_pro)
# 一律显式给 --name：ecosystem 里的 env_pro.name 不会被 PM2 用来重命名，
# 依赖它会按脚本名成 www，导致下次部署判不到已存在的进程而重复启动。
if pm2 list | grep -q "spaceP_pro"; then
  pm2 restart spaceP_pro --update-env 2>&1 | tail -3
else
  NODE_ENV=pro pm2 start bin/www --name spaceP_pro --cwd "$REPO_DIR/apps/blog-api" 2>&1 | tail -5
fi

# music-api (Meting 代理)
if pm2 list | grep -q "music-api"; then
  pm2 restart music-api 2>&1 | tail -3
else
  PORT=4000 pm2 start node.js --name music-api --cwd "$REPO_DIR/services/music-api" 2>&1 | tail -5
fi

# ws-gateway (通用 WebSocket 网关)
export PORT=4010
export NODE_ENV=pro
export BLOG_API_BASE_URL=http://127.0.0.1:8085/api
export WS_PATH=/ws
if [ -z "$JWT_SECRET" ]; then
  JWT_SECRET=$(cd "$REPO_DIR/apps/blog-api" && NODE_ENV=pro node -e "const config=require('config'); process.stdout.write(config.get('tokenSecretKey') || '')")
  export JWT_SECRET
fi
if [ -z "$JWT_SECRET" ]; then
  warn "JWT_SECRET 未设置，ws-gateway 将无法启动"
fi
if pm2 list | grep -q "ws-gateway"; then
  pm2 restart ws-gateway --update-env 2>&1 | tail -3
else
  pm2 start index.js --name ws-gateway --cwd "$REPO_DIR/services/ws-gateway" 2>&1 | tail -5
fi

# ask-api (/ask 问答后端：WeKnora 检索 + 生成)
# 依赖与配置都在 apps/ask-api，.env 不入库，由服务器本地维护。
if [ -f "$REPO_DIR/apps/ask-api/.env" ]; then
  if [ "$ARTIFACT_ONLY" = true ]; then
    log "制品复用模式：保留 ask-api 现有运行依赖，不执行 npm install"
  else
    ( cd "$REPO_DIR/apps/ask-api" && npm install --omit=dev --no-audit --no-fund 2>&1 | tail -3 )
  fi
  if pm2 list | grep -q "ask-api"; then
    pm2 restart ask-api --update-env 2>&1 | tail -3
  else
    pm2 start server.js --name ask-api --cwd "$REPO_DIR/apps/ask-api" 2>&1 | tail -5
  fi
else
  warn "apps/ask-api/.env 不存在，跳过 ask-api"
fi

sleep 2

# blog-frontend Nuxt3 SSR
if pm2 list | grep -q "blog-frontend"; then
  pm2 restart blog-frontend 2>&1 | tail -3
else
  NODE_ENV=pro PORT=3004 DOTENV=.env.pro pm2 start .output/server/index.mjs --name blog-frontend --cwd "$REPO_DIR/apps/blog-frontend" 2>&1 | tail -5
fi

sleep 2

# ---- Step 5: 重载反向代理 ----
step "Step 5/6: 重载反向代理"
if systemctl is-active --quiet caddy-edge.service; then
  # 生产由 caddy-edge.service 占用 80/443；普通 caddy.service 是停用的另一个实例。
  # 先用同一二进制校验完整分片，再走 unit 的 ExecReload，避免误 reload 被 mask 的 caddy/nginx。
  if sudo -n /usr/local/bin/caddy-edge validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 \
    && sudo -n systemctl reload caddy-edge.service; then
    log "Caddy Edge 校验并重载成功"
  else
    error "Caddy Edge 校验或重载失败，未确认公网入口可用"
  fi
elif systemctl is-active --quiet nginx.service && command -v nginx >/dev/null 2>&1; then
  if sudo -n nginx -t 2>&1 && sudo -n systemctl reload nginx.service 2>&1; then
    log "Nginx 校验并重载成功"
  else
    error "Nginx 校验或重载失败，未确认公网入口可用"
  fi
else
  error "未找到活动的 caddy-edge.service 或 nginx.service，拒绝在未确认公网入口的情况下完成部署"
fi

# ---- Step 6: 健康检查 ----
step "Step 6/6: 健康检查"

check_service() {
  local name=$1 url=$2
  local code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$url" 2>/dev/null || echo "000")
  if [[ "$code" =~ ^[23] ]]; then
    log "  ✓ $name: HTTP $code"
  else
    warn "  ✗ $name: HTTP $code (可能正在启动)"
  fi
}

check_service "blog-api"       "http://127.0.0.1:8085/api/article/reception/getArticleByTypeId/0/1/5"
check_service "blog-frontend"  "http://127.0.0.1:3004/blog/"
check_service "homepage"       "http://127.0.0.1:8085/admin/"  # /admin 走 blog-api 静态托管
check_service "music-api"      "http://127.0.0.1:4000"
check_service "ws-gateway"     "http://127.0.0.1:4010/health"
check_service "ask-api"        "http://127.0.0.1:4020/ask-api/health"
warn "若公网 WebSocket 不可用，请检查 Nginx /ws 是否已配置 Upgrade 反向代理"

log "========== 部署完成 =========="
log "提交: $(git -C "$REPO_DIR" log -1 --pretty='%h %s')"
echo ""
