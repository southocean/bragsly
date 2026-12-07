#!/usr/bin/env bash
# tools/admin-gh.sh <pages dir>: publish the admin to the PUBLIC GitHub Pages repo southocean/bragsly-admin
# (https://southocean.github.io/bragsly-admin/), so Nam can QA from his phone anywhere.
# Only the generated pages and the recordings go there: no code, no docs, no business files.
# <pages dir> is the output of `python tools/admin-pages.py admin/pub <pages dir>`; videos come from admin/video/.
# The admin is also published as the claude.ai artifact (docs/HANDOFF.md §5); this is the phone-friendly copy.
set -euo pipefail
PAGES=${1:?usage: tools/admin-gh.sh <pages dir>}
ROOT=$(cd "$(dirname "$0")/.." && pwd); GH="$ROOT/../bragsly-admin"
[ -d "$GH/.git" ] || git clone -q https://github.com/southocean/bragsly-admin.git "$GH"
cd "$GH" && git pull -q --ff-only
rm -f ./*.html && cp "$PAGES"/*.html . && mkdir -p video && cp -u "$ROOT"/admin/video/*.mp4 video/
git add -A
git diff --cached --quiet && { echo "admin-gh: nothing changed"; exit 0; }
git commit -q -m "Admin pages and recordings, $(date +%F)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -q && echo "admin-gh: pushed; live in about a minute at https://southocean.github.io/bragsly-admin/"
