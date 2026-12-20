#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-8787}"
BASE="http://localhost:${PORT}"
LOG="${TMPDIR:-/tmp}/espm-smoke.log"
JAR_A="$(mktemp)"
JAR_B="$(mktemp)"
WRANGLER_PID=""
STARTED=0

cleanup() {
  if [ "$STARTED" -eq 1 ] && [ -n "$WRANGLER_PID" ]; then
    kill -- -"$WRANGLER_PID" 2>/dev/null || true
  fi
  rm -f "$JAR_A" "$JAR_B"
}
trap cleanup EXIT

if ! curl -sf "$BASE/api/health" >/dev/null 2>&1; then
  setsid npx wrangler dev --local --port "$PORT" > "$LOG" 2>&1 &
  WRANGLER_PID=$!
  STARTED=1

  ready=0
  for _ in $(seq 1 60); do
    if curl -sf "$BASE/api/health" >/dev/null 2>&1; then
      ready=1
      break
    fi
    sleep 1
  done

  if [ "$ready" -ne 1 ]; then
    echo "El Worker no respondió en $BASE (ver $LOG)" >&2
    exit 1
  fi
fi

assert_status() {
  local expected="$1" url="$2" actual
  shift 2
  actual="$(curl -s -o /dev/null -w '%{http_code}' "$@" "$url")"
  if [ "$actual" != "$expected" ]; then
    echo "FAIL ${url#$BASE}: esperado $expected, obtenido $actual" >&2
    exit 1
  fi
  echo "OK $expected ${url#$BASE}"
}

json_assert() {
  local label="$1" json="$2" script="$3"
  if ! printf '%s' "$json" | node -e "let d=''; process.stdin.on('data', c => d += c).on('end', () => { const value = JSON.parse(d); if (!($script)) process.exit(1) })"; then
    echo "FAIL $label" >&2
    exit 1
  fi
  echo "OK $label"
}

field() {
  printf '%s' "$1" | node -pe "JSON.parse(require('fs').readFileSync(0, 'utf8'))$2"
}

assert_status 200 "$BASE/api/health"

people="$(curl -sf "$BASE/api/people")"
json_assert "people: 48 personas" "$people" "value.length === 48"

recap="$(curl -sf "$BASE/api/recap")"
json_assert "recap: 995 regulares y 143 estelares" "$recap" "value.totalRegularAppearances === 995 && value.totalStarAppearances === 143"

curl -sf -c "$JAR_A" "$BASE/api/me" >/dev/null
first_id="$(field "$(curl -sf -b "$JAR_A" "$BASE/api/me")" '.voter_id')"
second_id="$(field "$(curl -sf -b "$JAR_A" "$BASE/api/me")" '.voter_id')"
if [ "$first_id" != "$second_id" ]; then
  echo "FAIL la cookie de votante no es estable" >&2
  exit 1
fi
echo "OK cookie de votante estable"

tierlist="$(curl -sf -b "$JAR_A" -c "$JAR_A" -X POST "$BASE/api/tierlists" -H 'Content-Type: application/json' -d '{"entries":[{"person_id":"toad","tier":"S"}]}')"
tierlist_id="$(field "$tierlist" '.id')"
assert_status 200 "$BASE/api/tierlists/$tierlist_id"
community="$(curl -sf "$BASE/api/tierlists/community")"
json_assert "comunidad incluye a Toad" "$community" "value.some(entry => entry.person.id === 'toad')"

curl -sf -c "$JAR_B" "$BASE/api/me" >/dev/null
team="$(curl -sf -b "$JAR_A" -c "$JAR_A" -X POST "$BASE/api/teams" -H 'Content-Type: application/json' -d '{"author":"Autor Smoke","top":"toad","jg":"bukstrike","mid":"mharoder","adc":"mfreak","support":"blob","head_coach":"kharasu"}')"
team_id="$(field "$team" '.id')"
assert_status 200 "$BASE/api/teams/$team_id"
team_vote="$(curl -sf -b "$JAR_A" -c "$JAR_A" -X POST "$BASE/api/teams/$team_id/vote" -H 'Content-Type: application/json' -d '{}')"
json_assert "voto de equipo" "$team_vote" "value.count >= 1"
person_vote="$(curl -sf -b "$JAR_B" -c "$JAR_B" -X POST "$BASE/api/people/toad/vote" -H 'Content-Type: application/json' -d '{}')"
json_assert "voto de tertuliano" "$person_vote" "value.count >= 1"

rankings="$(curl -sf "$BASE/api/rankings")"
json_assert "rankings agregados" "$rankings" "Array.isArray(value.people) && Array.isArray(value.teams) && Array.isArray(value.tiers)"

assert_status 400 "$BASE/api/tierlists" -X POST -H 'Content-Type: application/json' -d '{"entries":[{"person_id":"toad","tier":"Z"}]}'
assert_status 400 "$BASE/api/teams" -X POST -H 'Content-Type: application/json' -d '{"author":"","top":"toad","jg":"bukstrike","mid":"mharoder","adc":"mfreak","support":"blob","head_coach":"kharasu"}'
assert_status 404 "$BASE/api/people/desconocido/vote" -X POST -H 'Content-Type: application/json' -d '{}'

echo "Smoke tests OK"
