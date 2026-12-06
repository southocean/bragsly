#!/bin/bash
# tools/ship.sh <id>: register a finished game and put it live (ROSTER step 8). The lead runs this; agents never do.
#
# Works in a clean worktree, because the main tree usually has agents' uncommitted LIST edits:
#   1. the worktree goes to main; <id> is appended to LIST in games/registry.js; build; the game's sim must say ALL OK
#   2. registry.js + server/src/games.gen.js are committed on main by blob (nothing else staged; agents' edits untouched)
#   3. the worktree goes to the new main; build; wrangler deploy; the server smoke test against the live worker
#   4. git push (only after the smoke test passes)
# Then record it and add its admin tab: tools/admin-add.sh <id> <row prefix>.
#
# Env: SHIP_WT (default ../bragsly-deploy3, created if missing), LIVE (default the workers.dev URL).
set -euo pipefail
id=${1:?usage: tools/ship.sh <id>}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
WT=${SHIP_WT:-$ROOT/../bragsly-deploy3}
LIVE=${LIVE:-wss://bragsly.hainam2511.workers.dev}
cd "$ROOT"
[ -d "$WT" ] || git worktree add --detach "$WT" main
[ -f "games/$id/meta.js" ] || { echo "no games/$id/meta.js"; exit 1; }
[ -z "$(git diff --cached --name-only)" ] || { echo "the main tree has staged changes: commit or unstage them first"; exit 1; }

cd "$WT"
git checkout -q -- . && git checkout -q --detach main
node -e "
const fs=require('fs'),f='games/registry.js',s=fs.readFileSync(f,'utf8'),id=process.argv[1];
const m=s.match(/const LIST = \[([^\]]*)\];/); if(!m) throw 'LIST not found';
if(m[1].includes(\"'\"+id+\"'\")) { console.error(id+' is already registered'); process.exit(1); }
fs.writeFileSync(f,s.replace(m[0],'const LIST = ['+m[1].trimEnd()+\", '\"+id+\"'];\"));" "$id"
grep -n "const LIST" games/registry.js
node tools/build.mjs | tail -1
node "test/$id-sim.js" > "/tmp/ship-$id-sim.txt" 2>&1 || { tail -20 "/tmp/ship-$id-sim.txt"; echo "sim failed"; exit 1; }
grep -q "ALL OK" "/tmp/ship-$id-sim.txt" || { tail -20 "/tmp/ship-$id-sim.txt"; echo "sim did not say ALL OK"; exit 1; }
echo "sim: ALL OK"
R=$(git hash-object -w games/registry.js); G=$(git hash-object -w server/src/games.gen.js)
NAME=$(node -e "global.window=global;global.I18N={add:(k,v)=>{global.N=v.name}};require('./games/$id/strings.js');console.log(global.N||'$id')" 2>/dev/null || echo "$id")
N=$(node -e "console.log(require('./games/registry.js').length)")

cd "$ROOT"
git update-index --cacheinfo "100644,$R,games/registry.js"
git update-index --cacheinfo "100644,$G,server/src/games.gen.js"
git commit -q -m "Register $NAME ($N live)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git log --oneline -1

cd "$WT"
git checkout -q -- . && git checkout -q --detach main
node tools/build.mjs | tail -1
(cd server && npx wrangler deploy 2>&1 | tail -2)
node test/server-smoke.mjs "$LIVE" > "/tmp/ship-$id-smoke.txt" 2>&1 || true
if grep -q "^FAIL" "/tmp/ship-$id-smoke.txt" || ! grep -q "ALL OK" "/tmp/ship-$id-smoke.txt"; then
  grep -v "^ok" "/tmp/ship-$id-smoke.txt"; echo "SMOKE FAILED: live, but not pushed. Fix, redeploy, then git push."; exit 1
fi
echo "smoke: ALL OK"
cd "$ROOT" && git push -q origin main && echo "pushed: $NAME is live ($N games)"
