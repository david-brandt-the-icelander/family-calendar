#!/usr/bin/env bash
# The move to tenants, on the households test/itest.sh left behind (scripts/ci-test.sh).
#   itest-move.sh before   (MEMBERSHIP "tables"): note who sees which household as what; run the move twice
#   itest-move.sh after    (MEMBERSHIP "tenants"): everyone sees exactly what they saw before
B=http://localhost:8801/apps/z-calendar
T=local-test-token-0123456789abcdef0123
S=.wrangler/move-test; mkdir -p $S
pass=0; fail=0
chk() { if [ "$2" = "$3" ]; then printf '  ✓ %-54s %s\n' "$1" "$3"; pass=$((pass+1)); else printf '  ✗ %-54s got %s want %s\n' "$1" "$3" "$2"; fail=$((fail+1)); fi; }
seen() {   # every person's households, as "id role" lines, sorted
  for who in anna bjorn cara dag zed; do
    tok=$(curl -s "$B/auth/dev?email=$who@x.test&name=$who&format=token" | python3 -c "import json,sys; print(json.load(sys.stdin)['token'])")
    curl -s -H "cookie: calendar_session=$tok" $B/api/me | python3 -c "
import json,sys; d=json.load(sys.stdin)
for h in d['households']: print('$who', h['id'], h['role'])"
  done | sort
}
move() { curl -s -o $S/report.json -w '%{http_code}' -X POST -H "authorization: Bearer $1" $B/migrate/tenants; }
rep() { python3 -c "import json; d=json.load(open('$S/report.json'))['households']; print($1)"; }

if [ "$1" = before ]; then
  echo "--- the move (calendar tables)"
  seen > $S/before.txt
  chk "people were in households"     True "$( [ -s $S/before.txt ] && echo True)"
  chk "no token, no move"             403 "$(move '')"
  chk "a wrong token, no move"        403 "$(move nope-nope-nope-nope-nope-nope-nope-nope)"
  chk "the move runs"                 200 "$(move $T)"
  chk "  a tenant for every household with members" True "$(rep "all(h.get('tenant') or h.get('skipped') for h in d)")"
  chk "  it made them"                True "$(rep "all(h.get('created') for h in d if h.get('tenant'))")"
  chk "a second run is harmless"      200 "$(move $T)"
  chk "  and makes nothing new"       True "$(rep "not any(h.get('created') for h in d)")"
  chk "the calendar still reads its tables" True "$(seen | diff -q - $S/before.txt >/dev/null && echo True)"
else
  echo "--- after the move (login-service tenants)"
  seen > $S/after.txt
  chk "everyone sees what they saw"   True "$(diff -q $S/after.txt $S/before.txt >/dev/null && echo True)"
  [ $fail = 0 ] || diff $S/before.txt $S/after.txt
  chk "a third run, after the switch" 200 "$(move $T)"
  chk "  makes nothing new"           True "$(rep "not any(h.get('created') for h in d)")"
fi
echo; echo "$pass passed, $fail failed"; [ $fail = 0 ]
