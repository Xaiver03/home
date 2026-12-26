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
RECIPE_COMMIT=""
DRY_RUN=false
for arg in "$@"; do
  case "$arg" in
    --prepare) MODE="prepare" ;;
    --onlyapply) MODE="onlyapply" ;;
    --artifact-dir=*) ARTIFACT_DIR="${arg#*=}" ;;
    --commit=*) RELEASE_COMMIT="${arg#*=}" ;;
    --recipe-commit=*) RECIPE_COMMIT="${arg#*=}" ;;
    --dry-run) DRY_RUN=true ;;
    *) echo "未知参数：$arg" >&2; exit 2 ;;
  esac
done

if [[ "$MODE" == "normal" ]]; then
  echo "默认不构建或部署；请显式使用 --prepare 或 --onlyapply。" >&2
  exit 2
fi

if [[ "$MODE" == "prepare" ]]; then
  COMMIT="${RELEASE_COMMIT:-$(git -C "$ROOT_DIR" rev-parse HEAD)}"
  RECIPE_COMMIT="${RECIPE_COMMIT:-$COMMIT}"
  [[ "$COMMIT" =~ ^[0-9a-f]{40}$ && "$RECIPE_COMMIT" =~ ^[0-9a-f]{40}$ ]] || { echo "拒绝：commit 与 recipe-commit 必须是完整 SHA" >&2; exit 1; }
  COMMON_DIR="$(git -C "$ROOT_DIR" rev-parse --path-format=absolute --git-common-dir)"
  RUNNER="${REMOTE_BUILD_RUNNER:-$(cd "$(dirname "$COMMON_DIR")/../_shared/scripts" 2>/dev/null && pwd)/remote_build.py}"
  PROFILE="$ROOT_DIR/deploy/remote-build-web.json"
  echo "==> Linuxdev 预构建 home commit=$COMMIT"
  exec python3 "$RUNNER" build --root "$ROOT_DIR" --commit "$COMMIT" --profile "$PROFILE" --profile-commit "$RECIPE_COMMIT" --host "${REMOTE_BUILD_HOST:-linux-dev-oob}"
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
  RECIPE_COMMIT="${RECIPE_COMMIT:-$COMMIT}"
  if [[ ! "$RECIPE_COMMIT" =~ ^[0-9a-f]{40}$ ]]; then
    echo "拒绝：--onlyapply 的 recipe commit 必须是完整 40 位提交。" >&2
    exit 1
  fi
  COMMON_DIR="$(git -C "$ROOT_DIR" rev-parse --path-format=absolute --git-common-dir)"
  RUNNER="${REMOTE_BUILD_RUNNER:-$(cd "$(dirname "$COMMON_DIR")/../_shared/scripts" 2>/dev/null && pwd)/remote_build.py}"
  PROFILE="$ROOT_DIR/deploy/remote-build-web.json"
  MANIFEST="${ARTIFACT_DIR%/*}/$(basename "$ARTIFACT_DIR").manifest.json"
  python3 "$RUNNER" verify-artifact --root "$ROOT_DIR" --commit "$COMMIT" --profile "$PROFILE" --profile-commit "$RECIPE_COMMIT" \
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
REMOTE_CHECK
}

cd "$ROOT_DIR"

echo "==> 校验个人站部署目标"
verify_remote_target

: "${ATOMIC_RELEASE_RUNNER_REMOTE:?缺少 ATOMIC_RELEASE_RUNNER_REMOTE（受管 bundle 中的 atomic_release.py）}"
: "${ATOMIC_RELEASE_RUNNER_SHA256:?缺少 ATOMIC_RELEASE_RUNNER_SHA256（受管 bundle 摘要）}"
[[ "$ATOMIC_RELEASE_RUNNER_REMOTE" == /opt/xiaoli/shared-clients/*/scripts/atomic_release.py ]] || { echo "拒绝：receiver 必须来自受管 shared-clients bundle" >&2; exit 1; }
[[ "$ATOMIC_RELEASE_RUNNER_SHA256" =~ ^[0-9a-f]{64}$ ]] || { echo "拒绝：receiver SHA 不合法" >&2; exit 1; }
POLICY="$ROOT_DIR/deploy/atomic-release-policy.json"
POLICY_SHA256="b7a1bf0abef3273c07199f557c73ce2e99bdc4d1d74469e48f76d479e2d9375d"
[[ "$(shasum -a 256 "$POLICY" | awk '{print $1}')" = "$POLICY_SHA256" ]] || { echo "拒绝：Home policy 摘要不符" >&2; exit 1; }
for required in apps/homepage/dist/index.html apps/blog-admin/dist/index.html apps/blog-frontend/.output/server/index.mjs; do
  [[ -f "$ARTIFACT_DIR/$required" ]] || { echo "制品缺失：$ARTIFACT_DIR/$required" >&2; exit 1; }
done
while IFS= read -r -d '' path; do
  [[ -L "$path" ]] && { echo "拒绝：制品包含软链接：$path" >&2; exit 1; }
done < <(find "$ARTIFACT_DIR/apps/homepage/dist" "$ARTIFACT_DIR/apps/blog-admin/dist" "$ARTIFACT_DIR/apps/blog-frontend/.output" -type l -print0)
if [[ "$DRY_RUN" == true ]]; then
  echo "[dry-run] 已验证 commit=$COMMIT recipe=$RECIPE_COMMIT artifact=$ARTIFACT_DIR；未上传、未切换、未重启"
  exit 0
fi
COMMON_DIR="$(git -C "$ROOT_DIR" rev-parse --path-format=absolute --git-common-dir)"
RUNNER="${REMOTE_BUILD_RUNNER:-$(cd "$(dirname "$COMMON_DIR")/../_shared/scripts" 2>/dev/null && pwd)/remote_build.py}"
MANIFEST="${ARTIFACT_DIR%/*}/$(basename "$ARTIFACT_DIR").manifest.json"
RELEASE_DIR="/var/lib/xiaoli-releases/home"
ARCHIVE="$(mktemp "${TMPDIR:-/tmp}/home-release.XXXXXX.tar.gz")"
trap 'unlink "$ARCHIVE" 2>/dev/null || true' EXIT
COPYFILE_DISABLE=1 tar --no-xattrs -czf "$ARCHIVE" -C "$ARTIFACT_DIR" apps/homepage/dist apps/blog-admin/dist apps/blog-frontend/.output
SHA256="$(shasum -a 256 "$ARCHIVE" | awk '{print $1}')"
ARTIFACT_ID="$(basename "$ARTIFACT_DIR")"
REMOTE_ARCHIVE="$RELEASE_DIR/incoming/$ARTIFACT_ID-$SHA256.tar.gz"
REMOTE_MANIFEST="$RELEASE_DIR/incoming/$ARTIFACT_ID.manifest.json"
REMOTE_POLICY="$RELEASE_DIR/incoming/home-policy-$POLICY_SHA256.json"
python3 "$(dirname "$RUNNER")/release_artifacts.py" sync --host "$DEPLOY_SSH_HOST" --source "$ARCHIVE" --destination "$REMOTE_ARCHIVE" --sha256 "$SHA256"
python3 "$(dirname "$RUNNER")/release_artifacts.py" sync --host "$DEPLOY_SSH_HOST" --source "$MANIFEST" --destination "$REMOTE_MANIFEST" --sha256 "$(shasum -a 256 "$MANIFEST" | awk '{print $1}')"
python3 "$(dirname "$RUNNER")/release_artifacts.py" sync --host "$DEPLOY_SSH_HOST" --source "$POLICY" --destination "$REMOTE_POLICY" --sha256 "$POLICY_SHA256"
ssh "${SSH_ARGS[@]}" "${DEPLOY_SSH_USER}@${DEPLOY_SSH_HOST}" \
  "set -euo pipefail; test \"\$(sudo -n sha256sum '$ATOMIC_RELEASE_RUNNER_REMOTE' | awk '{print \$1}')\" = '$ATOMIC_RELEASE_RUNNER_SHA256'; sudo -n python3 -I '$ATOMIC_RELEASE_RUNNER_REMOTE' apply --artifact-id '$ARTIFACT_ID' --archive '$REMOTE_ARCHIVE' --sha256 '$SHA256' --manifest '$REMOTE_MANIFEST' --policy '$REMOTE_POLICY' --policy-sha256 '$POLICY_SHA256'"
echo "Home 制品已交由受管事务 receiver 应用：artifact=$ARTIFACT_ID"
