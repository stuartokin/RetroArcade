#!/usr/bin/env bash
# Publish step helpers for evolve.yml (tested by tests/publish.sh with a pretend GitHub).
#   publish-pr.sh close-old <branch>    close pull requests a held-back attempt left open on this branch
#   publish-pr.sh merge <url> <branch>  merge, waiting while GitHub works out whether it can (up to ~2½ minutes)
# Environment: REPO, GH_TOKEN; optional TRIES (15) and WAIT (10 seconds between tries).
set -euo pipefail
TRIES=${TRIES:-15}; WAIT=${WAIT:-10}
case "${1:-}" in
  close-old)
    # GitHub allows one open pull request per branch, and every attempt at a run uses the same branch
    for n in $(gh pr list -R "$REPO" --head "$2" --base main --state open --json number,isCrossRepository --jq '.[] | select(.isCrossRepository | not) | .number'); do
      echo "Closing pull request $n, left open by an earlier attempt at this run."
      gh pr close "$n" -R "$REPO" --comment "Replaced by a newer attempt at the same run."
    done;;
  merge)
    URL=$2; BRANCH=$3; HEAD_SHA=$(git rev-parse HEAD)
    for i in $(seq "$TRIES"); do
      # just after a push GitHub still has the old commit, or hasn't decided yet, and refuses with "not mergeable" (run 7)
      read -r STATE CAN SHA < <(gh pr view "$URL" -R "$REPO" --json state,mergeable,headRefOid --jq '[.state,.mergeable,.headRefOid]|join(" ")' || echo "? ? ?") || true
      if [ "$STATE" = OPEN ] && [ "$CAN" = MERGEABLE ] && [ "$SHA" = "$HEAD_SHA" ]; then
        gh pr merge "$URL" --squash --match-head-commit "$HEAD_SHA" -R "$REPO" || true
        STATE=$(gh pr view "$URL" -R "$REPO" --json state --jq .state || echo '?')
      fi
      if [ "$STATE" = MERGED ]; then
        echo "Merged $URL (try $i)."
        git push -q origin --delete "$BRANCH" || echo "::warning::Merged, but the branch $BRANCH couldn't be deleted. It is safe to delete by hand."
        exit 0
      fi
      if [ "$STATE" = CLOSED ]; then echo "::error title=Not published::$URL was closed before it could be merged."; exit 1; fi
      echo "Not merged yet (try $i of $TRIES: $STATE, $CAN)."
      if [ "$i" -lt "$TRIES" ]; then sleep "$WAIT"; fi
    done
    echo "::error title=Passed, but not published::Every check passed but GitHub wouldn't merge $URL. It is still open: merge it by hand."
    exit 1;;
  *) echo "usage: publish-pr.sh close-old <branch> | merge <url> <branch>" >&2; exit 2;;
esac
