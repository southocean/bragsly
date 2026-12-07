// Builds the admin page (admin.html at the repo root, and admin/index.html): one tab per game, just its videos and screenshots; tap a shot to enlarge it.
// Inputs:
//   admin/shots/all/index.json + *.png   written by: node test/shots.mjs admin/shots/all <base>
//   admin/video/<id>-tv.mp4, <id>-phone.mp4   written by test/record.mjs (optional)
// Outputs:
//   admin/index.html        local, full-size PNGs (git-ignored)
//   admin/pub/              publishable copy: index.html + small JPEGs + videos (needs Python + Pillow)
// Usage: node tools/admin.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ADMIN = join(ROOT, 'admin');
const SHOTS = join(ADMIN, 'shots', 'all');
const VIDEO = join(ADMIN, 'video');
// one tab per game in games/registry.js (named from its string table), then the shell's screens
const req = createRequire(import.meta.url);
globalThis.I18N = req('../i18n.js');
const GAMES = req('../games/registry.js');
GAMES.forEach(id => { try { req('../games/' + id + '/strings.js'); } catch { /* no table yet */ } });
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TABS = GAMES.map(id => { const name = I18N.has(id + '.name') ? I18N.t(id + '.name') : id; return { id, name, match: new RegExp('^' + reEsc(name), 'i') }; })
  .concat([{ id: 'shared', name: 'Shared screens', match: /./ }]);
// the moulds (games/registry.js, docs/MOULDS.md) come first, in their order and marked; the hidden games follow
const MOULDS = GAMES.moulds || {}, SC = GAMES.shownCasts || {};
const MK = Object.keys(MOULDS).reduce((a, k) => a.concat(k, Object.keys(SC).filter(c => SC[c] === k)), []); // moulds, each followed by its shown casts
const DISP = TABS.filter(t => MK.includes(t.id)).sort((a, b) => MK.indexOf(a.id) - MK.indexOf(b.id)).concat(TABS.filter(t => !MK.includes(t.id)));
// docs/MOULDS.md, read by column name: each motif's recipe (§3) and each game's verdict (§6)
const MD = existsSync(join(ROOT, 'docs', 'MOULDS.md')) ? readFileSync(join(ROOT, 'docs', 'MOULDS.md'), 'utf8') : '';
const plain = c => c.replace(/\*\*/g, '').replace(/`/g, '').trim();
const tables = []; { let cur = null; for (const l of MD.split('\n').map(x => x.replace(/\s+$/, ''))) { if (/^\|/.test(l)) { if (/^\|[\s:|-]+\|$/.test(l)) continue; const r = l.slice(1, -1).split('|').map(c => c.trim()); if (!cur) { cur = { head: r.map(plain), rows: [] }; tables.push(cur); } else cur.rows.push(r); } else cur = null; } }
const tab = need => tables.find(t => need.every(h => t.head.some(x => x.startsWith(h))));
const col = (t, h) => t.head.findIndex(x => x.startsWith(h));
const RECIPE = {}, VERDICT = {};
{ const t = tab(['Motif', 'Fingerprint']); if (t) { const m = col(t, 'Motif'), r = col(t, 'Recipe') >= 0 ? col(t, 'Recipe') : col(t, 'Fingerprint'); t.rows.forEach(x => { RECIPE[plain(x[m]).toLowerCase()] = plain(x[r]); }); } }
{ const t = tab(['id', 'Game', 'Motif', 'Verdict']); if (t) t.rows.forEach(x => { VERDICT[plain(x[0])] = plain(x[col(t, 'Verdict')]); }); }
const CAP = { 'brew-tv': 'Big screen: a few turns', 'brew-phone': 'Phone: swiping through the hand' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let idx = [];
try { idx = JSON.parse(readFileSync(join(SHOTS, 'index.json'), 'utf8')); } catch { console.error('no admin/shots/all/index.json: run node test/shots.mjs admin/shots/all first'); process.exit(1); }
idx = idx.filter(s => existsSync(join(SHOTS, s.file + (s.file.endsWith('.png') ? '' : '.png'))));
const fileOf = s => s.file.endsWith('.png') ? s.file : s.file + '.png';
const SHARED = /^(start|picking a game)$/i; // shell rows; every other row inline in test/shots.mjs is Boom Brew's
const tabOf = s => { const g = s.group || ''; const t = TABS.slice(1, GAMES.length).find(t => t.match.test(g)); return t ? t.id : SHARED.test(g) ? 'shared' : 'brew'; };
const head = g => { const h = g.replace(/^[^—]*—\s*/, '') || g; return h[0].toUpperCase() + h.slice(1); };

// the Moulds tab: docs/MOULDS.md (headings, paragraphs and tables; **bold** kept)
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/`(.+?)`/g, '<code>$1</code>');
function motifs() {
  const src = existsSync(join(ROOT, 'docs', 'MOULDS.md')) ? readFileSync(join(ROOT, 'docs', 'MOULDS.md'), 'utf8') : '';
  if (!src) return '';
  const out = []; let rows = [];
  const flush = () => { if (rows.length) { out.push('<div class="tw"><table>' + rows.map((r, i) => '<tr>' + r.map(c => `<${i ? 'td' : 'th'}>${md(c)}</${i ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table></div>'); rows = []; } };
  for (const l of src.split(/\r?\n/)) {
    if (/^\|/.test(l)) { if (!/^\|[\s:|-]+\|$/.test(l)) rows.push(l.slice(1, -1).split('|').map(c => c.trim())); continue; }
    flush();
    if (/^# /.test(l)) continue;
    const h = l.match(/^(#{2,3}) (.*)/); if (h) { out.push(`<h${h[1].length}>${md(h[2])}</h${h[1].length}>`); continue; }
    if (l.trim()) out.push(`<p class="intro">${md(l)}</p>`);
  }
  flush();
  return out.join('\n');
}

function page(pub, pre = '') {
  const img = s => pub ? 'shots/' + fileOf(s).replace(/\.png$/, '.jpg') : pre + 'shots/all/' + fileOf(s);
  const vids = id => ['tv', 'phone'].map(k => ({ k, f: `${id}-${k}.mp4` })).filter(v => existsSync(join(VIDEO, v.f)));
  const tabs = DISP.map((t, i) => {
    const n = idx.filter(s => tabOf(s) === t.id).length, m = MOULDS[t.id];
    const sep = MK.length && i === MK.length ? '<span class="tsep">Hidden for now</span>' : '', c = SC[t.id];
    return n ? sep + `<button role="tab" aria-selected="${i ? 'false' : 'true'}" data-t="${t.id}"${m ? ' class="mould"' : c ? ' class="cast"' : ''}>${m ? '◆ ' : c ? '◇ ' : ''}${esc(t.name)}<span class="cnt">${n}</span></button>` : '';
  }).join('') + '<button role="tab" aria-selected="false" data-t="motifs">◆ Moulds</button>';
  const panes = DISP.map((t, i) => {
    const shots = idx.filter(s => tabOf(s) === t.id);
    if (!shots.length) return '';
    const groups = [...new Set(shots.map(s => s.group))];
    const v = vids(t.id);
    return `<div class="pane" id="p-${t.id}"${i ? ' hidden' : ''}>
${MOULDS[t.id] ? `<div class="mnote">◆ <b>Mould</b> for <b>${esc(MOULDS[t.id])}</b>: the model game of its motif. QA focus.${RECIPE[MOULDS[t.id].toLowerCase()] ? `<p class="recipe"><b>Recipe:</b> ${esc(RECIPE[MOULDS[t.id].toLowerCase()])}</p>` : ''}</div>` : SC[t.id] ? `<div class="mnote cast">◇ <b>Cast of ${esc((TABS.find(x => x.id === SC[t.id]) || {}).name || SC[t.id])}</b>, kept on the landing page. QA it as an adaptation: the same beats as its mould, with its own changes.${VERDICT[t.id] ? `<p class="recipe">${esc(VERDICT[t.id])}</p>` : ''}</div>` : t.id !== 'shared' && MK.length ? `<p class="hnote">Hidden from the landing page until it is rebuilt on its mould${VERDICT[t.id] ? ` (${esc(VERDICT[t.id])})` : ''}. Playable at <code>?all=1</code>.</p>` : ''}
${v.length ? `<section><h2>Videos</h2><div class="vids">${v.map(x => `<figure class="vid ${x.k}"><video controls preload="metadata" playsinline src="${pre}video/${x.f}"></video><figcaption><b>${CAP[`${t.id}-${x.k}`] || (x.k === 'tv' ? 'Big screen' : 'Phone') + ': a whole game, bots playing'}</b></figcaption></figure>`).join('')}</div></section>` : ''}
${groups.map(g => `<section><h2>${esc(head(g))}</h2><div class="grid">${shots.filter(s => s.group === g).map(s => `<figure class="shot ${s.device === 'tv' ? 'tv' : ''}"><button class="frame" aria-label="Enlarge ${esc(s.title)}"><img loading="lazy" src="${img(s)}" alt="${esc(s.title)}"></button><figcaption><span class="num">${esc(fileOf(s).replace('.png', ''))}</span><b>${esc(s.title)}</b></figcaption></figure>`).join('')}</div></section>`).join('\n')}
</div>`;
  }).join('\n') + `<div class="pane" id="p-motifs" hidden><section>${motifs()}</section></div>`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Bragsly: every screen</title>
<style>
:root{--bg:#14121c;--ink:#efe9dc;--mut:#9c94a8;--gold:#e8b04a;--line:rgba(232,176,74,.25);color-scheme:dark}
[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,sans-serif}
.wrap{max-width:1400px;margin:0 auto;padding:20px 16px 64px}
h1{margin:0;font-size:clamp(1.6rem,4vw,2.4rem);color:var(--gold)}
.tabs{position:sticky;top:0;z-index:10;display:flex;flex-wrap:wrap;gap:6px;padding:12px 0 10px;margin-top:10px;background:var(--bg);border-bottom:1px solid var(--line)}
.tabs button{all:unset;cursor:pointer;padding:8px 16px;border-radius:12px;border:1px solid var(--line);font-weight:700}
.tabs button .cnt{font-weight:500;font-size:.8rem;color:var(--mut);margin-left:6px}
.tabs button[aria-selected=true]{background:var(--gold);color:#1a1206;border-color:var(--gold)}
.tabs button[aria-selected=true] .cnt{color:#5a4210}
.tabs button.mould{border-color:var(--gold);color:var(--gold)}
.tabs button.mould[aria-selected=true]{color:#1a1206}
.tsep{flex-basis:100%;font-size:.75rem;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);margin:6px 0 -2px}
.tabs.mini:not(.open) .tsep{display:none}
.mnote{border:1px solid var(--gold);border-radius:12px;padding:10px 14px;color:var(--gold);margin:14px 0}
.hnote{border:1px dashed var(--line);border-radius:12px;padding:10px 14px;color:var(--mut);margin:14px 0}
.tabs button.cast{border-style:dashed;border-color:var(--gold)}
.mnote.cast{border-style:dashed}
.recipe{margin:8px 0 0;color:var(--ink);font-size:1.02rem;line-height:1.45}
.tabs.mini{padding:6px 0}
.tabs.mini:not(.open) button:not([aria-selected=true]){display:none}
.tabs.mini:not(.open) button[aria-selected=true]::after{content:'  ▾ all tabs';font-weight:500;font-size:.8rem;color:#5a4210}
.tabs.mini.open{position:fixed;top:0;left:0;right:0;padding:10px 12px;max-height:75vh;overflow:auto;box-shadow:0 12px 24px rgba(0,0,0,.5)}
body{overflow-anchor:none}
.tabs-at{height:1px}
section{margin-top:26px}
h2{font-size:1.3rem;color:var(--gold);margin:0 0 12px;border-bottom:1px solid var(--line);padding-bottom:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:18px;align-items:start}
.shot.tv{grid-column:span 2}
@media (max-width:520px){.grid{grid-template-columns:1fr 1fr;gap:12px}.shot.tv{grid-column:1/-1}}
figure{margin:0;min-width:0}
.frame{all:unset;display:block;cursor:zoom-in;border-radius:12px;overflow:hidden;border:1px solid var(--line);background:#000}
.frame img{display:block;width:100%;height:auto}
figcaption{padding:6px 2px 0;display:flex;flex-direction:column;gap:1px}
.num{font-size:.75rem;color:var(--gold);letter-spacing:.03em}
figcaption b{font-size:.95rem;line-height:1.25}
.vids{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,300px);gap:18px;align-items:start}
@media (max-width:720px){.vids{grid-template-columns:1fr}}
.vid video{display:block;width:100%;border-radius:12px;border:1px solid var(--line);background:#000}
.intro{color:var(--mut);max-width:90ch}
.tw{overflow-x:auto;margin-top:16px}
table{border-collapse:collapse;min-width:900px}th,td{border-bottom:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top;font-size:.92rem}
th{color:var(--gold);position:sticky;top:0;background:var(--bg)}td:first-child{font-weight:700;color:var(--gold);min-width:140px}td:last-child{white-space:nowrap}
.lb{position:fixed;inset:0;background:rgba(8,6,12,.94);display:grid;place-items:center;padding:16px;z-index:20;cursor:zoom-out}
.lb img{max-width:100%;max-height:100%;border-radius:10px}
</style></head><body><div class="wrap">
<h1>Bragsly: every screen</h1>
<div class="tabs-at"></div><div class="tabs-sp"></div><nav class="tabs" role="tablist">${tabs}</nav>
${panes}
</div>
<div class="lb" hidden><img alt=""></div>
<script>
const tabs=[...document.querySelectorAll('.tabs button')];
function show(id){tabs.forEach(b=>b.setAttribute('aria-selected',b.dataset.t===id));document.querySelectorAll('.pane').forEach(p=>p.hidden=p.id!=='p-'+id);history.replaceState(null,'','#'+id);}
tabs.forEach(b=>b.onclick=()=>show(b.dataset.t));
if(location.hash&&document.getElementById('p-'+location.hash.slice(1)))show(location.hash.slice(1));
/* scrolled down: the tab bar shrinks to the selected tab; tap it for all tabs (mobile: the full bar covered the screen).
   A spacer above the bar keeps the page from jumping when the bar changes height; the open list floats over the page. */
const nav=document.querySelector('.tabs'),at=document.querySelector('.tabs-at'),sp=document.querySelector('.tabs-sp');let fullH=0,y0=0;
function layout(){if(!nav.classList.contains('mini')){sp.style.height='0px';fullH=nav.offsetHeight;return;}sp.style.height=Math.max(0,fullH-(nav.classList.contains('open')?0:nav.offsetHeight))+'px';}
function mini(){const m=at.getBoundingClientRect().top<0;if(m!==nav.classList.contains('mini')){if(m)fullH=nav.offsetHeight;nav.classList.toggle('mini',m);nav.classList.remove('open');layout();}}
nav.addEventListener('click',e=>{if(!nav.classList.contains('mini'))return;if(!nav.classList.contains('open')){e.stopPropagation();e.preventDefault();y0=scrollY;nav.classList.add('open');layout();return;}nav.classList.remove('open');layout();scrollTo(0,0);},true);
addEventListener('scroll',()=>{if(nav.classList.contains('open')&&Math.abs(scrollY-y0)>30){nav.classList.remove('open');layout();}mini();},{passive:true});
document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!nav.contains(e.target)){nav.classList.remove('open');layout();}});
addEventListener('resize',()=>{if(!nav.classList.contains('mini'))layout();});mini();
const lb=document.querySelector('.lb'),li=lb.querySelector('img');
document.addEventListener('click',e=>{const f=e.target.closest('.frame');if(f){li.src=f.querySelector('img').src;lb.hidden=false;}});
lb.onclick=()=>{lb.hidden=true;li.removeAttribute('src');};
addEventListener('keydown',e=>{if(e.key==='Escape')lb.onclick();});
</script></body></html>`;
}

writeFileSync(join(ADMIN, 'index.html'), page(false));
writeFileSync(join(ROOT, 'admin.html'), page(false, 'admin/')); // localhost:<port>/admin.html, like Bubble Arena (git-ignored, never built)
console.log('admin/index.html written:', idx.length, 'shots');

// the publishable copy: small JPEGs (full detail is kept at 1600 px wide for TV, 780 px for phone) and the videos
const PUB = join(ADMIN, 'pub');
rmSync(PUB, { recursive: true, force: true });
mkdirSync(join(PUB, 'shots'), { recursive: true });
const py = `import sys,os
from PIL import Image
src,dst=sys.argv[1],sys.argv[2]
for f in os.listdir(src):
    if not f.endswith('.png'): continue
    im=Image.open(os.path.join(src,f)).convert('RGB')
    w=1600 if im.width>im.height else 780
    if im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(os.path.join(dst,f[:-4]+'.jpg'),quality=80,optimize=True)`;
const r = spawnSync('python', ['-c', py, SHOTS, join(PUB, 'shots')], { stdio: 'inherit' });
if (r.status) { console.error('JPEG conversion failed'); process.exit(1); }
if (existsSync(VIDEO)) { mkdirSync(join(PUB, 'video'), { recursive: true }); for (const f of readdirSync(VIDEO)) if (f.endsWith('.mp4')) copyFileSync(join(VIDEO, f), join(PUB, 'video', f)); }
writeFileSync(join(PUB, 'index.html'), page(true));
console.log('admin/pub written');
