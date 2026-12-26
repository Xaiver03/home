#!/usr/bin/env bash
set -euo pipefail

SSH_ALIAS="${1:?缺少 Linuxdev SSH alias}"
SSH_CONFIG="${SSH_CONFIG:-$HOME/.ssh/config}"

ssh -F "$SSH_CONFIG" "$SSH_ALIAS" 'bash -s' <<'REMOTE'
set -euo pipefail

NODE_VERSION=v24.9.0
NODE_ARCHIVE="node-${NODE_VERSION}-linux-x64.tar.xz"
NODE_SHA256=f52ec50e959d72d5c680d9731420b2661cd2a8070e94c7369b6ddfcd8b7278be
NODE_ROOT="$HOME/.local/${NODE_VERSION}"
BIN_ROOT="$HOME/.local/bin"
CACHE_ROOT="$HOME/.cache/xiaoli-remote-build/home"
PNPM_VERSION=8.15.0
PNPM_SHA256=fd1eab68a6d403f35cf3259c53780d70b0f14bd74e39da2f917d201f554d8665
PNPM_ROOT="$HOME/.local/pnpm-${PNPM_VERSION}"

mkdir -p "$BIN_ROOT" "$CACHE_ROOT"
if [[ ! -x "$NODE_ROOT/bin/node" ]] || [[ "$("$NODE_ROOT/bin/node" --version 2>/dev/null || true)" != "$NODE_VERSION" ]]; then
  tmp="$(mktemp "$HOME/.local/${NODE_VERSION}.XXXXXX.tar.xz")"
  trap 'rm -f "$tmp"' EXIT
  curl --fail --silent --show-error --location --retry 2 \
    "https://nodejs.org/dist/${NODE_VERSION}/${NODE_ARCHIVE}" -o "$tmp"
  printf '%s  %s\n' "$NODE_SHA256" "$tmp" | sha256sum -c -
  rm -rf -- "$NODE_ROOT"
  mkdir -p "$HOME/.local"
  tar -xJf "$tmp" -C "$HOME/.local"
  mv "$HOME/.local/node-${NODE_VERSION}-linux-x64" "$NODE_ROOT"
  rm -f "$tmp"
  trap - EXIT
fi

ln -sfn "$NODE_ROOT/bin/node" "$BIN_ROOT/node"
ln -sfn "$NODE_ROOT/bin/npm" "$BIN_ROOT/npm"
ln -sfn "$NODE_ROOT/bin/npx" "$BIN_ROOT/npx"
if [[ ! -f "$PNPM_ROOT/bin/pnpm.cjs" ]] || [[ "$("$BIN_ROOT/pnpm" --version 2>/dev/null || true)" != "$PNPM_VERSION" ]]; then
  tmp="$(mktemp "$HOME/.local/pnpm-${PNPM_VERSION}.XXXXXX.tgz")"
  trap 'rm -f "$tmp"' EXIT
  curl --fail --silent --show-error --location --retry 2 \
    "https://registry.npmjs.org/pnpm/-/pnpm-${PNPM_VERSION}.tgz" -o "$tmp"
  printf '%s  %s\n' "$PNPM_SHA256" "$tmp" | sha256sum -c -
  staging="$(mktemp -d "$HOME/.local/pnpm-${PNPM_VERSION}.XXXXXX")"
  tar -xzf "$tmp" -C "$staging"
  rm -rf -- "$PNPM_ROOT"
  mv "$staging/package" "$PNPM_ROOT"
  rmdir "$staging"
  cat > "$BIN_ROOT/pnpm" <<EOF
#!/usr/bin/env sh
exec "$NODE_ROOT/bin/node" "$PNPM_ROOT/bin/pnpm.cjs" "\$@"
EOF
  chmod 755 "$BIN_ROOT/pnpm"
  rm -f "$tmp"
  trap - EXIT
fi
test "$("$BIN_ROOT/node" --version)" = "$NODE_VERSION"
test "$("$BIN_ROOT/pnpm" --version)" = "$PNPM_VERSION"
REMOTE
