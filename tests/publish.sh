#!/usr/bin/env bash
# Checks the weekly run's publish helpers (tools/evolve/publish-pr.sh) against a pretend gh and git. A few seconds.
set -uo pipefail
S="$(cd "$(dirname "$0")/.." && pwd)/tools/evolve/publish-pr.sh"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; FAIL=0
cat > "$T/gh" <<'G'
#!/usr/bin/env bash
echo "gh $*" >> "$T/calls"
case "$1 $2" in
  "pr list") printf '%b' "${OLD:-}";;
  "pr close") :;;
  "pr merge") m=$(( $(cat "$T/m" 2>/dev/null || echo 0)+1 )); echo $m > "$T/m"
    if [ "$m" -le "${REFUSE:-0}" ]; then echo "GraphQL: Pull Request is not mergeable (mergePullRequest)" >&2; exit 1; fi; touch "$T/merged";;
  "pr view") if [ -e "$T/merged" ]; then s=MERGED; else s=${STATE0:-OPEN}; fi
    case "$*" in *mergeable*) v=$(( $(cat "$T/v" 2>/dev/null || echo 0)+1 )); echo $v > "$T/v"
      if [ "$v" -le "${UNKNOWN:-0}" ]; then echo "$s UNKNOWN abc"; elif [ "$v" -le "${STALE:-0}" ]; then echo "$s MERGEABLE old"; else echo "$s ${CAN:-MERGEABLE} abc"; fi;;
      *) echo "$s";; esac;;
esac
G
cat > "$T/git" <<'G'
#!/usr/bin/env bash
echo "git $*" >> "$T/calls"; [ "$1" = rev-parse ] && echo abc; [ "$1" = push ] && [ -n "${NODELETE:-}" ] && exit 1; exit 0
G
chmod +x "$T/gh" "$T/git"
t(){ # name, wanted exit code, wanted number of merge calls, settings..., -- arguments
  local name=$1 want=$2 merges=$3; shift 3; local e=(); while [ "$1" != -- ]; do e+=("$1"); shift; done; shift
  rm -f "$T/m" "$T/v" "$T/merged"; : > "$T/calls"
  env T="$T" PATH="$T:$PATH" REPO=o/r TRIES=5 WAIT=0 "${e[@]}" bash "$S" "$@" > "$T/out" 2>&1; local got=$? n; n=$(grep -c '^gh pr merge' "$T/calls")
  if [ "$got" = "$want" ] && [ "$n" = "$merges" ]; then echo "  ✓ $name"; else echo "  ✗ $name (exit $got, wanted $want; $n merge calls, wanted $merges)"; cat "$T/out"; FAIL=1; fi; }
t "ready at once: merges"                               0 1 X=1       -- merge url ai/run-007
t "GitHub still deciding: waits, then merges"           0 1 UNKNOWN=3 -- merge url ai/run-007
t "GitHub still on the old commit: waits, then merges"  0 1 STALE=2   -- merge url ai/run-007
t "refused twice, as run 7 was: tries again"            0 3 REFUSE=2  -- merge url ai/run-007
t "branch can't be deleted: still counts as published"  0 1 NODELETE=1 -- merge url ai/run-007
t "a real conflict: gives up and says so"               1 0 CAN=CONFLICTING -- merge url ai/run-007
t "closed by someone: stops, never merges"              1 0 STATE0=CLOSED -- merge url ai/run-007
t "old pull requests: closed"                           0 0 OLD='5\n6\n' -- close-old ai/run-007
[ "$(grep -c '^gh pr close' "$T/calls")" = 2 ] || { echo "  ✗ expected 2 closed"; FAIL=1; }
t "no old pull requests: nothing to do"                 0 0 X=1 -- close-old ai/run-007
[ "$(grep -c '^gh pr close' "$T/calls")" = 0 ] || { echo "  ✗ expected none closed"; FAIL=1; }
[ $FAIL = 0 ] && echo "✅ publish helpers OK" || echo "❌ publish helpers failed"; exit $FAIL
