#!/usr/bin/env bash
set -euo pipefail

# 本地构建并上传部署。
# 使用前设置：DEPLOY_SSH_HOST、DEPLOY_SSH_USER、DEPLOY_SSH_PORT（可选）、
# DEPLOY_SSH_KEY（可选）。个人站部署目录固定为 /opt/home，不允许覆盖。

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEPLOY_SITE_ID="personal-home"
EXPECTED_REMOTE_DIR="/opt/home"
REMOTE_DIR="${DEPLOY_REMOTE_DIR:-$EXPECTED_REMOTE_DIR}"
MODE="normal"
ARTIFACT_DIR=""
RELEASE_COMMIT=""
for arg in "$@"; do
  case "$arg" in
    --prepare) MODE="prepare" ;;
    --onlyapply) MODE="onlyapply" ;;
    --artifact-dir=*) ARTIFACT_DIR="${arg#*=}" ;;
    --commit=*) RELEASE_COMMIT="${arg#*=}" ;;
  esac
done

if [[ "$MODE" == "prepare" ]]; then
  COMMIT="${RELEASE_COMMIT:-$(git -C "$ROOT_DIR" rev-parse HEAD)}"
  COMMON_DIR="$(git -C "$ROOT_DIR" rev-parse --path-format=absolute --git-common-dir)"
  RUNNER="${REMOTE_BUILD_RUNNER:-$(cd "$(dirname "$COMMON_DIR")/../_shared/scripts" 2>/dev/null && pwd)/remote_build.py}"
  PROFILE="$ROOT_DIR/deploy/remote-build-web.json"
  echo "==> Linuxdev 预构建 home commit=$COMMIT"
  exec python3 "$RUNNER" build --root "$ROOT_DIR" --commit "$COMMIT" --profile "$PROFILE" --host "${REMOTE_BUILD_HOST:-linux-dev-oob}"
fi
if [[ "$MODE" == "onlyapply" && -z "$ARTIFACT_DIR" ]]; then
  echo "--onlyapply 必须同时提供 --artifact-dir=/path/to/verified-artifact" >&2
  exit 2
fi
if [[ "$MODE" == "onlyapply" && ! "$ARTIFACT_DIR" =~ /\.remote-build-artifacts/home-web/[0-9a-f]{64}$ ]]; then
  echo "拒绝：--artifact-dir 必须是 remote_build.py 生成的 home-web 隔离目录" >&2
  exit 1
fi
if [[ "$MODE" == "onlyapply" ]]; then
  COMMIT="${RELEASE_COMMIT:-$(git -C "$ROOT_DIR" rev-parse HEAD)}"
  if [[ ! "$COMMIT" =~ ^[0-9a-f]{40}$ ]]; then
    echo "拒绝：--onlyapply 必须绑定完整 40 位提交（--commit=...）。" >&2
    exit 1
  fi
  COMMON_DIR="$(git -C "$ROOT_DIR" rev-parse --path-format=absolute --git-common-dir)"
  RUNNER="${REMOTE_BUILD_RUNNER:-$(cd "$(dirname "$COMMON_DIR")/../_shared/scripts" 2>/dev/null && pwd)/remote_build.py}"
  PROFILE="$ROOT_DIR/deploy/remote-build-web.json"
  MANIFEST="${ARTIFACT_DIR%/*}/$(basename "$ARTIFACT_DIR").manifest.json"
  python3 "$RUNNER" verify-artifact --root "$ROOT_DIR" --commit "$COMMIT" --profile "$PROFILE" \
    --artifact-dir "$ARTIFACT_DIR" --manifest "$MANIFEST" >/dev/null
fi
SSH_PORT="${DEPLOY_SSH_PORT:-22}"
SSH_ARGS=(
  -p "$SSH_PORT"
  -o ConnectTimeout=15
  -o ServerAliveInterval=15
  -o ServerAliveCountMax=10
)

if [[ -z "${DEPLOY_SSH_HOST:-}" || -z "${DEPLOY_SSH_USER:-}" ]]; then
  echo "缺少 DEPLOY_SSH_HOST 或 DEPLOY_SSH_USER。" >&2
  exit 1
fi

if [[ "$REMOTE_DIR" != "$EXPECTED_REMOTE_DIR" ]]; then
  echo "拒绝部署：个人站只能部署到 ${EXPECTED_REMOTE_DIR}，当前目标为 ${REMOTE_DIR}。" >&2
  exit 1
fi

if [[ -n "${DEPLOY_SSH_KEY:-}" ]]; then
  SSH_ARGS+=(-i "$DEPLOY_SSH_KEY")
fi

verify_remote_target() {
  ssh "${SSH_ARGS[@]}" "${DEPLOY_SSH_USER}@${DEPLOY_SSH_HOST}" \
    bash -s -- "$REMOTE_DIR" "$DEPLOY_SITE_ID" <<'REMOTE_CHECK'
set -euo pipefail

remote_dir="$1"
site_id="$2"

if [[ ! -d "${remote_dir}" ]]; then
  echo "拒绝部署：目标目录不存在：${remote_dir}" >&2
  exit 1
fi

resolved_dir="$(readlink -f "${remote_dir}")"
if [[ "$resolved_dir" != "/opt/home" ]]; then
  echo "拒绝部署：个人站目标解析为 ${resolved_dir}，而不是 /opt/home。" >&2
  exit 1
fi

marker="$remote_dir/.deploy-site-id"
if [[ -f "$marker" ]] && [[ "$(cat "$marker")" != "$site_id" ]]; then
  echo "拒绝部署：目标目录属于另一个站点（$(cat "$marker")）。" >&2
  exit 1
fi

printf '%s\n' "$site_id" > "$marker"
REMOTE_CHECK
}

cd "$ROOT_DIR"

echo "==> 校验个人站部署目标"
verify_remote_target

if [[ "$MODE" == "normal" ]]; then
  echo "==> 构建 homepage"
  pnpm --filter homepage build
  echo "==> 构建 blog-admin"
  pnpm --filter blog-admin build:pro
  echo "==> 构建 blog-frontend"
  pnpm --filter blog-frontend build:pro
  echo "==> 检查后端测试"
  pnpm --filter blog-api test
else
  for required in apps/homepage/dist/index.html apps/blog-admin/dist/index.html apps/blog-frontend/.output/server/index.mjs; do
    [[ -f "$ARTIFACT_DIR/$required" ]] || { echo "制品缺失：$ARTIFACT_DIR/$required" >&2; exit 1; }
  done
  while IFS= read -r -d '' path; do
    [[ -L "$path" ]] && { echo "拒绝：制品包含软链接：$path" >&2; exit 1; }
  done < <(find "$ARTIFACT_DIR/apps/homepage/dist" "$ARTIFACT_DIR/apps/blog-admin/dist" "$ARTIFACT_DIR/apps/blog-frontend/.output" -type l -print0)
  echo "==> 复用已验证 Linuxdev 制品：$ARTIFACT_DIR"
fi

echo "==> 单连接上传源码、构建产物并重启服务"
if [[ "$MODE" == "onlyapply" ]]; then
  COPYFILE_DISABLE=1 tar --no-xattrs -czf - -C "$ARTIFACT_DIR" apps/homepage/dist apps/blog-admin/dist apps/blog-frontend/.output \
    | ssh "${SSH_ARGS[@]}" "${DEPLOY_SSH_USER}@${DEPLOY_SSH_HOST}" \
      "tar --no-overwrite-dir -xzf - -C '$REMOTE_DIR' && cd '$REMOTE_DIR' && bash deploy.sh --skip-build --artifact-only"
else
COPYFILE_DISABLE=1 tar --no-xattrs -czf - \
  --exclude='./.git' \
  --exclude='./.env' \
  --exclude='./.env.*' \
  --exclude='*/.env' \
  --exclude='*/.env.*' \
  --exclude='._*' \
  --exclude='*/._*' \
  --exclude='./node_modules' \
  --exclude='*/node_modules' \
  --exclude='*/.nuxt' \
  --exclude='*/logs' \
  --exclude='database*.db' \
  --exclude='*/database*.db' \
  -C "$ROOT_DIR" . \
  | ssh "${SSH_ARGS[@]}" "${DEPLOY_SSH_USER}@${DEPLOY_SSH_HOST}" \
    "mkdir -p '$REMOTE_DIR' && tar --no-overwrite-dir -xzf - -C '$REMOTE_DIR' && cd '$REMOTE_DIR' && bash deploy.sh --skip-build --artifact-only"
fi

echo "本地上传部署完成。"
