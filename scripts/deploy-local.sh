#!/usr/bin/env bash
set -euo pipefail

# 本地构建并上传部署。
# 使用前设置：DEPLOY_SSH_HOST（必须是已有 SSH alias）、DEPLOY_SSH_USER。
# 同步工具只接受 alias，不能传递 DEPLOY_SSH_PORT/DEPLOY_SSH_KEY；若设置则拒绝，
# 并校验 alias 的生效 user/port 与 apply 连接完全一致。个人站部署目录固定为 /opt/home。

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEPLOY_SITE_ID="personal-home"
EXPECTED_REMOTE_DIR="/opt/home"
REMOTE_DIR="${DEPLOY_REMOTE_DIR:-$EXPECTED_REMOTE_DIR}"
ATOMIC_RELEASE_SOURCE_COMMIT="b5c3ae23ef81ec21788a3f43c63e81ccc15299bc"
ATOMIC_RELEASE_RUNNER_DEFAULT="/opt/xiaoli/shared-clients/${ATOMIC_RELEASE_SOURCE_COMMIT}/scripts/atomic_release.py"
ATOMIC_RELEASE_RUNNER_SHA_DEFAULT="c0d50879bf0eb6418daee8bb1f32747d1e3cd6a05c5c064452773a9aeac69fda"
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

validate_atomic_runner() {
  ATOMIC_RELEASE_RUNNER_REMOTE="${ATOMIC_RELEASE_RUNNER_REMOTE:-$ATOMIC_RELEASE_RUNNER_DEFAULT}"
  ATOMIC_RELEASE_RUNNER_SHA256="${ATOMIC_RELEASE_RUNNER_SHA256:-$ATOMIC_RELEASE_RUNNER_SHA_DEFAULT}"
  export ATOMIC_RELEASE_RUNNER_REMOTE ATOMIC_RELEASE_RUNNER_SHA256
  [[ "$ATOMIC_RELEASE_RUNNER_REMOTE" = "$ATOMIC_RELEASE_RUNNER_DEFAULT" ]] || {
    echo "拒绝：atomic runner 必须使用已审 source commit ${ATOMIC_RELEASE_SOURCE_COMMIT}。" >&2
    exit 1
  }
  [[ "$ATOMIC_RELEASE_RUNNER_SHA256" = "$ATOMIC_RELEASE_RUNNER_SHA_DEFAULT" ]] || {
    echo "拒绝：atomic runner SHA 不是已审版本。" >&2
    exit 1
  }
  [[ "$ATOMIC_RELEASE_RUNNER_REMOTE" =~ ^/opt/xiaoli/shared-clients/[0-9a-f]{40}/scripts/atomic_release[.]py$ ]] || {
    echo "拒绝：receiver 路径必须绑定完整 source commit 目录。" >&2
    exit 1
  }
  [[ "$ATOMIC_RELEASE_RUNNER_SHA256" =~ ^[0-9a-f]{64}$ ]] || {
    echo "拒绝：receiver SHA 必须是完整 SHA-256。" >&2
    exit 1
  }
}

validate_sync_transport() {
  if [[ -n "${DEPLOY_SSH_PORT:-}" || -n "${DEPLOY_SSH_KEY:-}" ]]; then
    echo "拒绝：release_artifacts.sync 只接受 SSH alias，不能静默忽略 DEPLOY_SSH_PORT/DEPLOY_SSH_KEY。" >&2
    exit 1
  fi
  local configured_user configured_port
  configured_user="$(ssh -G "$DEPLOY_SSH_HOST" 2>/dev/null | awk '$1 == "user" { print $2; exit }')"
  configured_port="$(ssh -G "$DEPLOY_SSH_HOST" 2>/dev/null | awk '$1 == "port" { print $2; exit }')"
  [[ "$DEPLOY_SSH_USER" == ubuntu && "$configured_user" == "$DEPLOY_SSH_USER" && "$configured_port" == "$SSH_PORT" ]] || {
    echo "拒绝：sync 必须使用生效为 ubuntu/22 的同一受管 SSH alias。" >&2
    exit 1
  }
}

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

validate_atomic_runner
validate_sync_transport
echo "==> 校验个人站部署目标"
verify_remote_target

POLICY="$ROOT_DIR/deploy/atomic-release-policy.json"
POLICY_SHA256="0cdbdcba0969c7f44653d11fcaf61a76143b5b9cf27fa4e60412e0cb7d34a3f6"
[[ "$(shasum -a 256 "$POLICY" | awk '{print $1}')" = "$POLICY_SHA256" ]] || { echo "拒绝：Home policy 摘要不符" >&2; exit 1; }
for required in apps/homepage/dist/index.html apps/blog-admin/dist/index.html apps/blog-frontend/.output/server/index.mjs; do
  [[ -f "$ARTIFACT_DIR/$required" ]] || { echo "制品缺失：$ARTIFACT_DIR/$required" >&2; exit 1; }
done
while IFS= read -r -d '' path; do
  [[ -L "$path" ]] && { echo "拒绝：制品包含软链接：$path" >&2; exit 1; }
done < <(find "$ARTIFACT_DIR/apps/homepage/dist" "$ARTIFACT_DIR/apps/blog-admin/dist" "$ARTIFACT_DIR/apps/blog-frontend/.output" -type l -print0)
if [[ "$DRY_RUN" == true ]]; then
  echo "[dry-run] 已验证 commit=${COMMIT} recipe=${RECIPE_COMMIT} artifact=${ARTIFACT_DIR}；未上传、未切换、未重启"
  exit 0
fi
COMMON_DIR="$(git -C "$ROOT_DIR" rev-parse --path-format=absolute --git-common-dir)"
RUNNER="${REMOTE_BUILD_RUNNER:-$(cd "$(dirname "$COMMON_DIR")/../_shared/scripts" 2>/dev/null && pwd)/remote_build.py}"
MANIFEST="${ARTIFACT_DIR%/*}/$(basename "$ARTIFACT_DIR").manifest.json"
RELEASE_DIR="/var/lib/xiaoli-releases/home"
UPLOAD_DIR="/home/ubuntu/.cache/xiaoli-releases/home/incoming"
ARCHIVE="$(mktemp "${TMPDIR:-/tmp}/home-release.XXXXXX.tar.gz")"
trap 'unlink "$ARCHIVE" 2>/dev/null || true' EXIT
COPYFILE_DISABLE=1 tar --no-xattrs -czf "$ARCHIVE" -C "$ARTIFACT_DIR" apps/homepage/dist apps/blog-admin/dist apps/blog-frontend/.output
SHA256="$(shasum -a 256 "$ARCHIVE" | awk '{print $1}')"
ARTIFACT_ID="$(basename "$ARTIFACT_DIR")"
REMOTE_ARCHIVE="$UPLOAD_DIR/$ARTIFACT_ID-$SHA256.tar.gz"
REMOTE_MANIFEST="$UPLOAD_DIR/$ARTIFACT_ID.manifest.json"
REMOTE_POLICY="$UPLOAD_DIR/home-policy-$POLICY_SHA256.json"
MANIFEST_SHA256="$(shasum -a 256 "$MANIFEST" | awk '{print $1}')"
python3 "$(dirname "$RUNNER")/release_artifacts.py" sync --host "$DEPLOY_SSH_HOST" --source "$ARCHIVE" --destination "$REMOTE_ARCHIVE" --sha256 "$SHA256"
python3 "$(dirname "$RUNNER")/release_artifacts.py" sync --host "$DEPLOY_SSH_HOST" --source "$MANIFEST" --destination "$REMOTE_MANIFEST" --sha256 "$MANIFEST_SHA256"
python3 "$(dirname "$RUNNER")/release_artifacts.py" sync --host "$DEPLOY_SSH_HOST" --source "$POLICY" --destination "$REMOTE_POLICY" --sha256 "$POLICY_SHA256"
ssh "${SSH_ARGS[@]}" "${DEPLOY_SSH_USER}@${DEPLOY_SSH_HOST}" \
  "set -euo pipefail;
   root_parent=/var/lib/xiaoli-releases;
   root_dir='$RELEASE_DIR'; root_incoming=\"\$root_dir/incoming\";
   for item in \"\$root_parent\" \"\$root_dir\" \"\$root_incoming\"; do
     if [[ -L \"\$item\" || ( -e \"\$item\" && ! -d \"\$item\" ) ]]; then exit 1; fi;
     if [[ ! -e \"\$item\" ]]; then
       mode=700; [[ \"\$item\" == \"\$root_parent\" ]] && mode=755;
       sudo -n install -d -o root -g root -m \"\$mode\" \"\$item\";
     fi;
   done;
   test \"\$(sudo -n stat -c '%u:%g:%a' \"\$root_parent\")\" = 0:0:755;
   test \"\$(sudo -n stat -c '%u:%g:%a' \"\$root_dir\")\" = 0:0:700;
   test \"\$(sudo -n stat -c '%u:%g:%a' \"\$root_incoming\")\" = 0:0:700;
   sudo -n install -o root -g root -m 600 '$REMOTE_ARCHIVE' \"\$root_incoming/$ARTIFACT_ID-$SHA256.tar.gz\";
   sudo -n install -o root -g root -m 600 '$REMOTE_MANIFEST' \"\$root_incoming/$ARTIFACT_ID.manifest.json\";
   sudo -n install -o root -g root -m 600 '$REMOTE_POLICY' \"\$root_incoming/home-policy-$POLICY_SHA256.json\";
   ROOT_ARCHIVE=\"\$root_incoming/$ARTIFACT_ID-$SHA256.tar.gz\";
   ROOT_MANIFEST=\"\$root_incoming/$ARTIFACT_ID.manifest.json\";
   ROOT_POLICY=\"\$root_incoming/home-policy-$POLICY_SHA256.json\";
   test \"\$(sudo -n sha256sum \"\$ROOT_ARCHIVE\" | cut -d ' ' -f 1)\" = '$SHA256';
   test \"\$(sudo -n sha256sum \"\$ROOT_MANIFEST\" | cut -d ' ' -f 1)\" = '$MANIFEST_SHA256';
   test \"\$(sudo -n sha256sum \"\$ROOT_POLICY\" | cut -d ' ' -f 1)\" = '$POLICY_SHA256';
   test \"\$(sudo -n sha256sum '$ATOMIC_RELEASE_RUNNER_REMOTE' | cut -d ' ' -f 1)\" = '$ATOMIC_RELEASE_RUNNER_SHA256';
   sudo -n python3 -I '$ATOMIC_RELEASE_RUNNER_REMOTE' apply --artifact-id '$ARTIFACT_ID' --archive \"\$ROOT_ARCHIVE\" --sha256 '$SHA256' --manifest \"\$ROOT_MANIFEST\" --policy \"\$ROOT_POLICY\" --policy-sha256 '$POLICY_SHA256'"
echo "Home 制品已交由受管事务 receiver 应用：artifact=$ARTIFACT_ID"
