// Renders the watcher report: one self-contained, phone-first HTML page.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n);
const pct = x => (x > 0 ? '+' : '') + Math.round(x * 100) + '%';
const range = p => p.length ? (Math.min(...p) === Math.max(...p) ? `${p[0]}` : `${Math.min(...p)}–${Math.max(...p)}`) : '?';
const fmtDate = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const GROUPS = {
  pitch: ['Pitch now', 'In our lane, growing or new, not yet huge. Build a slice and approach the publisher.'],
  watch: ['Watch', 'New on BGA or still in beta, still small. Check again in a few weeks.'],
  big: ['Already big', 'Proven hits. Too strong to pitch early; licence later, once we have players.'],
};

function card(g, i, bggStats) {
  const m = g.m, s = bggStats && g.bgg && bggStats[g.bgg];
  const move = m.growth !== null ? `<b class="${m.growth >= 0 ? 'up' : 'down'}">${pct(m.growth)}</b> vs last run` : m.trend !== null ? `BGA trend <b class="${m.trend >= 0 ? 'up' : 'down'}">${m.trend > 0 ? '+' : ''}${m.trend.toFixed(1)}</b>` : 'no trend yet';
  const when = g.status === 'beta' ? `in beta since ${fmtDate(g.beta)}` : g.published ? `on BGA since ${fmtDate(g.published)}` : '';
  return `<article class="g"><div class="top"><span class="rk">${i + 1}</span><h3><a href="https://en.boardgamearena.com/gamepanel?game=${encodeURIComponent(g.slug)}">${esc(g.name)}</a></h3><span class="lane ${g.fit.lane === 'party' ? 'p' : 's'}">${esc(g.fit.lane)}</span></div>
<p class="facts"><span>${range(g.players)} players</span><span>${g.minutes ? g.minutes + ' min' : '? min'}</span><span>${num(g.recent)} recent plays</span><span>${move}</span></p>
<p class="why">${esc(g.fit.why.join(' · '))}</p>
<p class="meta">${esc(when)}${g.premium ? ' · premium' : ''} · ${num(g.played)} plays in all${g.bgg ? ` · <a href="https://boardgamegeek.com/boardgame/${g.bgg}">BGG</a>` : ''}</p>
${s ? `<p class="meta">BGG: ${num(s.owned)} own · ${num(s.wishing)} wish${s.weight ? ` · weight ${s.weight.toFixed(1)}` : ''}${s.publishers.length ? ` · ${esc(s.publishers.join(', '))}` : ''}</p>` : ''}</article>`;
}

function section(key, list, bggStats) {
  const [title, intro] = GROUPS[key], shown = list.slice(0, 20), rest = list.slice(20);
  return `<section id="${key}"><h2>${title} <span class="n">${list.length}</span></h2><p class="intro">${intro}</p>
${list.length ? `<div class="cards">${shown.map((g, i) => card(g, i, bggStats)).join('')}</div>` : '<p class="empty">Nothing here this week.</p>'}
${rest.length ? `<details><summary>${rest.length} more</summary><div class="cards">${rest.map((g, i) => card(g, i + 20, bggStats)).join('')}</div></details>` : ''}</section>`;
}

function bggSection(bgg, hasToken) {
  if (!bgg) return `<section id="bgg"><h2>Hot on BoardGameGeek, not on BGA</h2><p class="intro">The best targets: games people are excited about that have no BGA version at all. ${hasToken ? 'BoardGameGeek could not be reached this run.' : 'Needs a BoardGameGeek API token (free registration); see tools/watcher/README.md.'}</p></section>`;
  const gap = bgg.hot.filter(h => !h.onBga);
  const row = h => `<article class="g"><div class="top"><span class="rk">#${h.rank}</span><h3><a href="https://boardgamegeek.com/boardgame/${h.bgg}">${esc(h.name)}</a></h3><span class="lane ${h.fit.ok ? 'p' : 'x'}">${h.fit.ok ? 'our lane' : esc(h.fit.why)}</span></div>
<p class="facts"><span>${h.minPlayers && h.maxPlayers ? `${h.minPlayers}–${h.maxPlayers}` : '?'} players</span><span>${h.minutes || '?'} min</span>${h.weight ? `<span>weight ${h.weight.toFixed(1)}</span>` : ''}<span>${num(h.owned || 0)} own</span></p>
<p class="meta">${h.year || ''}${h.publishers && h.publishers.length ? ' · ' + esc(h.publishers.join(', ')) : ''}</p></article>`;
  return `<section id="bgg"><h2>Hot on BoardGameGeek, not on BGA <span class="n">${gap.filter(h => h.fit.ok).length}</span></h2><p class="intro">The best targets: today's BoardGameGeek hot list, minus everything already on BGA. Games in our lane first.</p>
<div class="cards">${gap.sort((a, b) => (b.fit.ok - a.fit.ok) || a.rank - b.rank).map(row).join('')}</div></section>`;
}

export function render({ date, prevDate, res, bgg, total, hasToken }) {
  const stats = bgg && bgg.stats;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Market watch ${esc(date)}</title>
<style>
:root{--bg:#22070c;--panel:#3a0d15;--line:#5a1c26;--ink:#fff4e2;--muted:#d9b8a3;--gold:#ffc94a;--up:#6fe0a0;--down:#ff8a7a}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1240px;margin:0 auto;padding:20px 16px 48px}
h1{font-size:clamp(28px,5vw,40px);line-height:1.1;margin:0 0 6px}
h2{font-size:24px;margin:34px 0 4px}
h3{font-size:18px;margin:0;line-height:1.2;flex:1}
a{color:var(--gold)}
h3 a{color:var(--ink);text-decoration:none}
.sub,.intro,.meta,.empty{color:var(--muted)}
.sub{margin:0 0 14px}
.intro{margin:0 0 12px;max-width:70ch}
nav{display:flex;gap:8px;flex-wrap:wrap;position:sticky;top:0;background:var(--bg);padding:10px 0;z-index:2;border-bottom:1px solid var(--line)}
nav a{border:1px solid var(--line);border-radius:999px;padding:8px 14px;text-decoration:none;color:var(--ink);white-space:nowrap;min-height:40px}
.n{font-size:16px;color:var(--gold);font-weight:600}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.g{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 14px}
.top{display:flex;gap:10px;align-items:baseline}
.rk{color:var(--gold);font-weight:700;min-width:1.6em}
.lane{font-size:13px;border-radius:999px;padding:2px 9px;white-space:nowrap}
.lane.p{background:#5c3a00;color:#ffe2a0}.lane.s{background:#1f3b4d;color:#bfe4ff}.lane.x{background:#40232a;color:var(--muted)}
.facts{display:flex;flex-wrap:wrap;gap:4px 14px;margin:8px 0 4px;font-size:15px}
.facts span{white-space:nowrap}
.up{color:var(--up)}.down{color:var(--down)}
.why{margin:0 0 4px;font-size:14px}
.meta{margin:0;font-size:13px}
details{margin-top:12px}
summary{cursor:pointer;color:var(--gold);min-height:44px;display:flex;align-items:center}
.how{margin-top:40px;border-top:1px solid var(--line);padding-top:12px;color:var(--muted);font-size:14px}
.how li{margin:4px 0}
@media(max-width:420px){.cards{grid-template-columns:minmax(0,1fr)}}
</style></head><body><main>
<h1>Market watch</h1>
<p class="sub">${esc(fmtDate(date))} · ${total} BGA games scanned · ${prevDate ? `growth compared with ${esc(fmtDate(prevDate))}` : 'first snapshot: growth shows from the next run'}</p>
<nav><a href="#pitch">Pitch now · ${res.pitch.length}</a><a href="#watch">Watch · ${res.watch.length}</a><a href="#big">Already big · ${res.big.length}</a><a href="#bgg">Not on BGA</a></nav>
${section('pitch', res.pitch, stats)}${bggSection(bgg, hasToken)}${section('watch', res.watch, stats)}${section('big', res.big, stats)}
<div class="how"><b>How this is scored</b><ul>
<li><b>Our lane:</b> 45 minutes or less, 3+ players, not "for core gamers", not abstract. Extra points for party games, casual/family, 6+ players and phone-friendly mechanics (bluffing, voting, roles, teams, push your luck…). Minus a little if BGA already tags it "good on mobile".</li>
<li><b>Momentum:</b> change in recent plays since the last run; before there's history, BGA's own trend figure (only for games with 50+ recent plays). Games released in the last year get a boost.</li>
<li><b>Already big:</b> 1,000+ recent plays or 1M+ plays in all. <b>Pitch now:</b> 100+ recent plays, not falling, and growing or released in the last year. <b>Watch:</b> in beta or released in the last 6 months, still small.</li>
<li>Recent plays and the trend are BGA's own figures from its public game page; BGA doesn't say exactly which period "recent" covers.</li>
</ul></div>
</main></body></html>`;
}
