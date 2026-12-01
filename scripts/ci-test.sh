#!/usr/bin/env bash
# Everything the tests need, for CI and for a developer: unit tests, the vendored-library check, a fresh local
# D1, `wrangler dev` with the stand-in sign-in on :8801 and a made-up friends-and-family behind the FAF binding
# (test/faf-mock/), then the API (test/itest.sh) and the client in a browser (test/ui/, Playwright;
# `npx playwright install chromium` once).
set -euo pipefail
cd "$(dirname "$0")/.."

node test/unit-expand.mjs
node test/unit-base-path.mjs
node test/unit-family.mjs
node test/vendored.mjs

# One `wrangler dev` with the calendar and its two stand-ins: friends-and-family (test/faf-mock/) behind FAF and the
# login service's tenant calls (test/accounts-mock/) behind ACCOUNTS. MEMBERSHIP is "tables" or "tenants".
dev=
up() {   # up <membership> [fresh]
  [ -n "$dev" ] && { kill $dev 2>/dev/null || true; wait $dev 2>/dev/null || true; }
  if [ "${2:-}" = fresh ]; then
    rm -rf .wrangler/state; mkdir -p .wrangler
    npx wrangler d1 migrations apply family-calendar --local >/dev/null
  fi
  # A --var would arrive as a boolean; the library wants strings. The token is made up, for the local move only.
  printf 'DEV_SIGN_IN="true"\nMEMBERSHIP="%s"\nMIGRATION_TOKEN="local-test-token-0123456789abcdef0123"\n' "$1" > .dev.vars
  # The route names icelander.net, so without --local-upstream request.url says so and the stand-in sign-in refuses.
  npx wrangler dev -c wrangler.jsonc -c test/faf-mock/wrangler.jsonc -c test/accounts-mock/wrangler.jsonc \
    --local --port 8801 --local-upstream localhost:8801 > .wrangler/dev.log 2>&1 &
  dev=$!
  for _ in $(seq 60); do curl -fsS -o /dev/null http://127.0.0.1:8801/apps/z-calendar/health && return 0; kill -0 $dev 2>/dev/null || { cat .wrangler/dev.log; exit 1; }; sleep 1; done
  echo "wrangler dev never answered"; cat .wrangler/dev.log; exit 1
}
trap '[ -n "$dev" ] && kill $dev 2>/dev/null || true' EXIT

echo "=== membership from the calendar's own tables"
up tables fresh
test/itest.sh
npx playwright test

echo "=== the move to tenants, on what that run left"
test/itest-move.sh before
up tenants
test/itest-move.sh after

echo "=== membership from the login service's tenants"
up tenants fresh
test/itest.sh
npx playwright test
