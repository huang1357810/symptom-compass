#!/usr/bin/env bash
# 明辨康途 · 冒烟检查
# 用法：./deploy/smoke-check.sh https://<your-domain>
# 判定：任一非 200 或耗时 > 2000ms 即失败（退出码 1）
set -uo pipefail

BASE="${1:-https://<your-domain>}"
PATHS=("/" "/chronic.html" "/sw.js" "/api/health")
FAIL=0

for p in "${PATHS[@]}"; do
  result="$(curl -s -o /dev/null -w '%{http_code} %{time_total}' --max-time 10 "$BASE$p" || echo "000 10")"
  code="${result%% *}"
  time="${result##* }"
  ms="$(awk "BEGIN{printf \"%d\", $time*1000}")"
  if [ "$code" != "200" ] || [ "$ms" -gt 2000 ]; then
    echo "FAIL $p -> code=$code ${ms}ms"
    FAIL=1
  else
    echo "OK   $p -> code=$code ${ms}ms"
  fi
done

if [ "$FAIL" -ne 0 ]; then
  echo "冒烟未通过：检查解析、证书、Nginx 配置与 /api/health 是否已上线"
  exit 1
fi
echo "冒烟全部通过"