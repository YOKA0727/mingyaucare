#!/usr/bin/env bash
# 把留言通知的轉送站（push-relay.mjs）放上 Cloudflare Workers 免費方案，最後印出網址，貼到 starlux/push.js 的 RELAY。
# Cloudflare 的鑰匙存在雲端環境的「Network secrets」（api.cloudflare.com），連線時自動帶上，不寫在這裡。
# 第一次用、帳號還沒有 workers.dev 名稱時：SUB=想要的名稱 bash scripts/deploy-relay.sh（名稱會公開，不要放個人資料）
set -euo pipefail
cd "$(dirname "$0")"
API=${API:-https://api.cloudflare.com/client/v4}; NAME=crew-me-push
# 讀 Cloudflare 的回覆：成功就取出要的那一項，失敗就把原因印出來
pick(){ python3 -c '
import json, sys
raw = sys.stdin.read()
try: j = json.loads(raw)
except ValueError: sys.exit("回覆不是 JSON：" + raw[:300])
if not j.get("success"): sys.exit("沒有成功：" + json.dumps(j.get("errors"), ensure_ascii=False))
r = j.get("result")
print(eval(sys.argv[1], {"r": r}))' "$1"; }

ID=$(curl -sS "$API/accounts" | pick 'r[0]["id"] if len(r) == 1 else exit(f"有 {len(r)} 個帳號，先確認要放哪一個")')
if [ -n "${SUB:-}" ]; then
  curl -sS -X PUT "$API/accounts/$ID/workers/subdomain" -H 'Content-Type: application/json' -d "{\"subdomain\":\"$SUB\"}" | pick '"名稱：" + r["subdomain"]'
fi
curl -sS -X PUT "$API/accounts/$ID/workers/scripts/$NAME" \
  -F 'metadata={"main_module":"worker.mjs","compatibility_date":"2026-07-30","observability":{"enabled":false}};type=application/json' \
  -F 'worker.mjs=@push-relay.mjs;filename=worker.mjs;type=application/javascript+module' | pick '"上傳好了"'
curl -sS -X POST "$API/accounts/$ID/workers/scripts/$NAME/subdomain" -H 'Content-Type: application/json' -d '{"enabled":true,"previews_enabled":false}' | pick '"網址打開了"'
NOW=$(curl -sS "$API/accounts/$ID/workers/subdomain" | pick 'r["subdomain"]')
echo "https://$NAME.$NOW.workers.dev/"
