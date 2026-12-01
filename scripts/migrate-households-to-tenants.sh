#!/usr/bin/env bash
# The move of every household to a login-service tenant (decision households-as-tenants). Safe to run any number of
# times: it only makes what is missing and never removes anyone. Prints the Worker's report (ids only).
#
#   MIGRATION_TOKEN_FILE=<file holding the token> scripts/migrate-households-to-tenants.sh [base]
#
# base defaults to http://localhost:8801/apps/z-calendar; for production, https://icelander.net/apps/z-calendar.
# The token is the Worker's MIGRATION_TOKEN secret, read from a file so it never appears in a command line or a log.
set -euo pipefail
base=${1:-http://localhost:8801/apps/z-calendar}
[ -r "${MIGRATION_TOKEN_FILE:-}" ] || { echo "set MIGRATION_TOKEN_FILE to a file holding the token" >&2; exit 2; }
report=$(curl -fsS -X POST -H @<(printf 'authorization: Bearer %s\n' "$(cat "$MIGRATION_TOKEN_FILE")") "$base/migrate/tenants")
REPORT=$report python3 - <<'PY'
import json, os
r = json.loads(os.environ["REPORT"])["households"]
for h in r:
    if h.get("skipped"):
        print(h["household"], " skipped:", h["skipped"]); continue
    roles = ", ".join(m["user"] + "=" + m["role"] for m in h["members"]) or "-"
    print(h["household"], h["tenant"], "created" if h["created"] else "existed", "owner", h["owner"], roles, sep="  ")
print(len(r), "households,", sum(1 for h in r if h.get("created")), "tenants created")
PY
