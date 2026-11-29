#!/usr/bin/env bash
# 明辨康途 · 香港服务器部署脚本
# 在 Linux / macOS / WSL 上执行（Windows git-bash 若无 rsync 请改用 WSL）
# 用法：
#   DEPLOY_HOST=root@<server-ip> \
#   DEPLOY_PATH=/var/www/mingbian \
#   BASE_URL=https://<your-domain> \
#   ./deploy/deploy-hk.sh
set -euo pipefail

: "${DEPLOY_HOST:?请设置 DEPLOY_HOST，例如 root@1.2.3.4}"
DEPLOY_PATH="${DEPLOY_PATH:-/var/www/mingbian}"
BASE_URL="${BASE_URL:-https://<your-domain>}"

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SITE_DIR="$ROOT_DIR/site"

if [ ! -f "$SITE_DIR/index.html" ]; then
  echo "找不到 site/index.html，请在仓库根目录执行" >&2
  exit 1
fi

echo "== 1/4 上传静态文件到 $DEPLOY_HOST:$DEPLOY_PATH"
rsync -az --delete \
  --exclude '*.map' --exclude '.DS_Store' \
  "$SITE_DIR/" "$DEPLOY_HOST:$DEPLOY_PATH/"

echo "== 2/4 校验并重载 Nginx"
ssh "$DEPLOY_HOST" "sudo nginx -t && sudo systemctl reload nginx"

echo "== 3/4 冒烟检查"
"$ROOT_DIR/deploy/smoke-check.sh" "$BASE_URL"

echo "== 4/4 完成"
echo "请再用手机 4G（不开 VPN、无痕模式）确认 3 秒内出首屏。"