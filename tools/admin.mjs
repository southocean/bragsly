// Builds admin/index.html (git-ignored): one tab per opening game with its status, brief, shots and Nam Int passes.
// Inputs (all optional):
//   admin/status.json                    { "<id>": { "status": "...", "notes": "..." } }
//   admin/shots/<id>/index.json + *.png  written by: node test/shots.mjs admin/shots/<id>
//   admin/qa/<id>-pass<n>.md             Nam Int reports
//   docs/games/<id>.md                   the game doc (first section shown as the brief)
// Usage: node tools/admin.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ADMIN = join(ROOT, 'admin');
mkdirSync(ADMIN, { recursive: true });
const GAMES = [
  { id: 'brew', name: 'Boom Brew', theme: 'Alchemist tower, push-your-luck' },
  { id: 'zingers', name: 'Zingers', theme: 'European cabaret, prompt-and-vote comedy' },
  { id: 'oddone', name: 'Odd One Out', theme: 'Venetian masquerade, word impostor' },
  { id: 'palette', name: 'Palette', theme: 'Montmartre studio, colour clue game' },
];
const read = p => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const status = (() => { try { return JSON.parse(read(join(ADMIN, 'status.json')) || '{}'); } catch { return {}; } })();

// tiny markdown: headings, lists, tables, bold, code, paragraphs
function md(src) {
  const out = []; let list = null, table = null;
  const inline = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const flush = () => { if (list) { out.push(`<${list.t}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.t}>`); list = null; }
    if (table) { out.push('<table>' + table.map((r, i) => '<tr>' + r.map(c => `<${i ? 'td' : 'th'}>${inline(c)}</${i ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table>'); table = null; } };
  for (const raw of src.split(/\r?\n/)) {
    const l = raw.trimEnd();
    let m;
    if (/^\|/.test(l)) { if (/^\|[\s:|-]+\|$/.test(l)) continue; if (list) flush(); (table = table || []).push(l.slice(1, -1).split('|').map(c => c.trim())); continue; }
    if (table) flush();
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { flush(); out.push(`<h${m[1].length + 2}>${inline(m[2])}</h${m[1].length + 2}>`); continue; }
    if ((m = l.match(/^\s*(?:[-*]|(\d+)\.)\s+(.*)/))) { const t = m[1] ? 'ol' : 'ul'; if (!list || list.t !== t) { flush(); list = { t, items: [] }; } list.items.push(m[2]); continue; }
    if (!l.trim()) { flush(); continue; }
    if (list && /^\s+/.test(raw)) { list.items[list.items.length - 1] += ' ' + l.trim(); continue; }
    flush(); out.push(`<p>${inline(l)}</p>`);
  }
  flush();
  return out.join('\n');
}

function shots(id) {
  const dir = join(ADMIN, 'shots', id);
  let idx = [];
  try { idx = JSON.parse(read(join(dir, 'index.json')) || '[]'); } catch {}
  if (!idx.length && existsSync(dir)) idx = readdirSync(dir).filter(f => f.endsWith('.png')).sort().map(f => ({ file: f, title: f.replace('.png', '') }));
  if (!idx.length) return '<p class="muted">No shots yet.</p>';
  return '<div class="shots">' + idx.map(s => `<figure class="${s.device === 'tv' ? 'tv' : 'ph'}"><a href="shots/${id}/${s.file}" target="_blank"><img loading="lazy" src="shots/${id}/${s.file}"></a><figcaption>${esc(s.title || s.file)}${s.note ? `<small>${esc(s.note)}</small>` : ''}</figcaption></figure>`).join('') + '</div>';
}

function qa(id) {
  const dir = join(ADMIN, 'qa');
  const files = existsSync(dir) ? readdirSync(dir).filter(f => f.startsWith(id + '-pass') && f.endsWith('.md')).sort() : [];
  if (!files.length) return '<p class="muted">Nam Int passes not run yet.</p>';
  return files.map((f, i) => `<details${i === files.length - 1 ? ' open' : ''}><summary>${esc(f.replace('.md', '').replace(id + '-', '').replace('pass', 'Pass '))}</summary><div class="md">${md(read(join(dir, f)))}</div></details>`).join('');
}

function brief(id) {
  const doc = read(join(ROOT, 'docs', 'games', id + '.md'));
  return doc ? `<details><summary>Game doc (docs/games/${id}.md)</summary><div class="md">${md(doc)}</div></details>` : '';
}

const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
const tabs = GAMES.map((g, i) => `<button class="tab${i ? '' : ' on'}" data-t="${g.id}">${esc(g.name)}<span class="pill">${esc((status[g.id] || {}).status || 'porting')}</span></button>`).join('');
const panes = GAMES.map((g, i) => {
  const st = status[g.id] || {};
  return `<section class="pane${i ? '' : ' on'}" id="p-${g.id}">
<header><h2>${esc(g.name)}</h2><p class="muted">${esc(g.theme)} · id <code>${g.id}</code></p>
<p><b>Status:</b> ${esc(st.status || 'porting')}${st.notes ? ' · ' + esc(st.notes) : ''}</p></header>
<h3>Nam Int passes</h3>${qa(g.id)}
<h3>Shots</h3>${shots(g.id)}
${brief(g.id)}
</section>`;
}).join('\n');

writeFileSync(join(ADMIN, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bragsly admin: opening four</title>
<style>
:root{--bg:#14121c;--card:#1f1c2b;--ink:#efe9dc;--mut:#9c94a8;--acc:#e8b04a}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,sans-serif}
.top{padding:16px 20px 0}.top h1{margin:0;font-size:20px}.muted{color:var(--mut)}
nav{display:flex;gap:6px;flex-wrap:wrap;padding:12px 20px;position:sticky;top:0;background:var(--bg);z-index:2;border-bottom:1px solid #2c2838}
.tab{background:var(--card);color:var(--ink);border:1px solid #2c2838;border-radius:10px;padding:8px 14px;font:inherit;cursor:pointer}
.tab.on{border-color:var(--acc);color:var(--acc)}.pill{margin-left:8px;font-size:12px;background:#2c2838;color:var(--mut);border-radius:8px;padding:1px 7px}
.pane{display:none;padding:8px 20px 40px;max-width:1300px}.pane.on{display:block}
h2{margin:8px 0 0}h3{margin:24px 0 8px;color:var(--acc)}
details{background:var(--card);border-radius:10px;margin:8px 0;padding:8px 14px}summary{cursor:pointer;font-weight:600}
.md table{border-collapse:collapse;margin:8px 0}.md td,.md th{border:1px solid #2c2838;padding:4px 8px;vertical-align:top}
code{background:#2c2838;border-radius:4px;padding:0 4px}
.shots{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0;background:var(--card);border-radius:10px;padding:6px}
figure.ph img{width:180px}figure.tv img{width:400px}figure img{display:block;border-radius:6px}
figcaption{font-size:12px;max-width:400px;padding-top:4px}figcaption small{display:block;color:var(--mut)}
</style></head><body>
<div class="top"><h1>Bragsly admin: opening four</h1><p class="muted">Generated ${stamp} by tools/admin.mjs</p></div>
<nav>${tabs}</nav>
${panes}
<script>
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab,.pane').forEach(e=>e.classList.remove('on'));b.classList.add('on');document.getElementById('p-'+b.dataset.t).classList.add('on');location.hash=b.dataset.t;});
const h=location.hash.slice(1);if(h){const b=document.querySelector('.tab[data-t="'+h+'"]');if(b)b.click();}
</script></body></html>`);
console.log('admin/index.html written');
