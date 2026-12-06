#!/bin/bash
# tools/admin-add.sh <id> <row prefix>: ROSTER step 9 for one game, after tools/ship.sh. The lead runs this; agents never do.
#   1. record a whole game, big screen then phone (REC=<id>tv / <id>phone play scene <id>rec), compressed into admin/video/
#      (one recording at a time: two at once shared a port and an Edge profile and hung, 6 Dec 2026)
#   2. in a clean worktree: shoot only this game's rows (ONLY=^<prefix>[0-9]) and merge them into admin/shots/all
#   3. rebuild the admin page there, split it into per-tab pages for the artifact (tools/admin-pages.py) in $PAGES
#   4. copy this game's videos to $VIDEOS, and bring the local admin (localhost:<port>/admin/) up to date
# Then publish to the admin artifact: every *.html in $PAGES (the tab bar changed on all of them) + $VIDEOS/<id>-*.mp4.
#
# Env: FFMPEG (path to ffmpeg; required), ADMIN_WT (default ../bragsly-deploy2), PAGES and VIDEOS (default admin/pages,
#      admin/pages-video: outside PAGES, because admin-pages.py wipes its out dir), REC_TIMEOUT (default 1500 s).
set -uo pipefail
id=${1:?usage: tools/admin-add.sh <id> <row prefix>}; pre=${2:?row prefix, e.g. md}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
WT=${ADMIN_WT:-$ROOT/../bragsly-deploy2}
PAGES=${PAGES:-$ROOT/admin/pages}; VIDEOS=${VIDEOS:-$ROOT/admin/pages-video}
FF=${FFMPEG:?set FFMPEG to the ffmpeg binary}
cd "$ROOT"; mkdir -p admin/video/raw
[ -d "$WT" ] || git worktree add --detach "$WT" main

python test/serve.py 5220 >/dev/null 2>&1 & SRV=$!; sleep 2
for k in tv phone; do
  echo "== $id $k $(date +%T)"
  REC=$id$k REC_PORT=9440 timeout "${REC_TIMEOUT:-1500}" node --max-old-space-size=8000 test/record.mjs "admin/video/raw/$id-$k.mp4" http://localhost:5220 > "admin/video/raw/$id-$k.log" 2>&1
  echo "exit $? $(date +%T)"; tail -1 "admin/video/raw/$id-$k.log"
  [ -s "admin/video/raw/$id-$k.mp4" ] && "$FF" -y -loglevel error -i "admin/video/raw/$id-$k.mp4" -c:v libx264 -crf 30 -preset medium \
    -pix_fmt yuv420p -an -movflags +faststart "admin/video/$id-$k.mp4" && ls -la "admin/video/$id-$k.mp4"
done
kill $SRV

cd "$WT" && git checkout -q -- . && git checkout -q --detach main && git log --oneline -1
mkdir -p admin/shots/all admin/video
python test/serve.py 5221 >/dev/null 2>&1 & SRV=$!; sleep 2
echo "shots: $(SHOTS_PORT=9441 ONLY="^$pre[0-9]" MERGE=1 node --max-old-space-size=6000 test/shots.mjs admin/shots/all http://localhost:5221 2>&1 | grep -cE '^ok') ok"
kill $SRV
cp "$ROOT"/admin/video/*.mp4 admin/video/ 2>/dev/null
node tools/admin.mjs | tail -1
python tools/admin-pages.py admin/pub "$PAGES"
mkdir -p "$VIDEOS" && cp admin/pub/video/"$id"-*.mp4 "$VIDEOS"/ && ls "$VIDEOS"/"$id"-*

# the local admin page in the main tree
cd "$ROOT" && cp -ru "$WT"/admin/shots/all/. admin/shots/all/ && node tools/admin.mjs | head -1
echo "publish: $PAGES/*.html + $VIDEOS/$id-*.mp4"
