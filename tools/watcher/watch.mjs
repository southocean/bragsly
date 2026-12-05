// Market watcher: weekly snapshot of the BGA catalogue (+ BoardGameGeek when a token is set),
// then a ranked report of party / light-strategy games: pitch now, watch, already big.
//
//   node tools/watcher/watch.mjs                 fetch, save a snapshot, write the report
//   node tools/watcher/watch.mjs --from page.html   use a saved BGA page instead of fetching
//   BGG_TOKEN=... node tools/watcher/watch.mjs   also use BoardGameGeek (registered app token)
//
// Output goes to admin/watcher/ (git-ignored: the repo is public and this is business research).
import { mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBga, analyse, parseBggHot, parseBggThings, bggFit } from './lib.mjs';
import { render } from './report.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'admin', 'watcher'), SNAP = join(OUT, 'snapshots');
const UA = 'bubble-arena-watcher/1.0 (weekly market research)';
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

async function get(url, headers = {}) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA, ...headers } });
    if (r.status === 202 || r.status === 429 || r.status >= 500) { await wait(5000 * (i + 1)); continue; } // BGG queues requests
    if (!r.ok) throw new Error(`${r.status} ${r.statusText} for ${url}`);
    return r.text();
  }
  throw new Error(`gave up on ${url}`);
}

async function bgg(token, bgaGames, candidates) {
  const H = { Authorization: `Bearer ${token}` }, base = 'https://boardgamegeek.com/xmlapi2';
  const hot = parseBggHot(await get(`${base}/hot?type=boardgame`, H));
  const onBga = new Set(bgaGames.map(g => g.bgg).filter(Boolean));
  const ids = [...new Set([...hot.map(h => h.bgg), ...candidates.map(g => g.bgg).filter(Boolean)])];
  const things = [];
  for (let i = 0; i < ids.length; i += 20) { // the API takes at most 20 ids per call
    things.push(...parseBggThings(await get(`${base}/thing?stats=1&id=${ids.slice(i, i + 20).join(',')}`, H)));
    await wait(2000);
  }
  const byId = new Map(things.map(t => [t.bgg, t]));
  return {
    hot: hot.map(h => ({ ...h, ...byId.get(h.bgg), onBga: onBga.has(h.bgg), fit: bggFit(byId.get(h.bgg) || {}) })),
    stats: Object.fromEntries(things.map(t => [t.bgg, t])),
  };
}

const from = arg('--from');
const html = from ? readFileSync(from, 'utf8') : await get('https://en.boardgamearena.com/gamepanel?game=explodingkittens');
const games = parseBga(html);
if (games.length < 500) throw new Error(`only ${games.length} games parsed: BGA page format changed?`);

mkdirSync(SNAP, { recursive: true });
const date = today();
const older = readdirSync(SNAP).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f) && f < `${date}.json`).sort();
const prevFile = older.at(-1), prev = prevFile ? JSON.parse(readFileSync(join(SNAP, prevFile), 'utf8')) : null;
const now = Date.parse(date + 'T12:00:00Z');
const res = analyse(games, prev && prev.bga, now);

let bggData = null; const token = process.env.BGG_TOKEN;
if (token) {
  try { bggData = await bgg(token, games, [...res.pitch, ...res.watch]); }
  catch (e) { console.warn('BoardGameGeek skipped:', e.message); }
}

writeFileSync(join(SNAP, `${date}.json`), JSON.stringify({ date, bga: games, bgg: bggData && bggData.stats }));
writeFileSync(join(OUT, 'index.html'), render({ date, prevDate: prevFile ? prevFile.slice(0, 10) : null, res, bgg: bggData, total: games.length, hasToken: !!token }));

console.log(`${date}: ${games.length} BGA games${prevFile ? `, compared with ${prevFile.slice(0, 10)}` : ' (first snapshot: growth starts next run)'}`);
for (const k of ['pitch', 'watch', 'big']) console.log(`  ${k}: ${res[k].length}  ${res[k].slice(0, 5).map(g => g.name).join(', ')}`);
if (bggData) console.log(`  BGG hot, not on BGA, in our lane: ${bggData.hot.filter(h => !h.onBga && h.fit.ok).map(h => h.name).join(', ') || 'none'}`);
else if (!token) console.log('  (set BGG_TOKEN to add BoardGameGeek; see tools/watcher/README.md)');
console.log(`  report: ${join(OUT, 'index.html')}`);
if (!existsSync(join(OUT, 'index.html'))) process.exit(1);
