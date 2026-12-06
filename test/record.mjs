// Record a short scripted round (headless Edge screencast -> ffmpeg MP4) from test/shots.html.
// node test/record.mjs <out.mp4> [baseUrl]   (needs the static server, e.g. the preview on :5195, and ffmpeg on PATH or FFMPEG=...)
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const OUT = resolve(process.argv[2] || 'tv-demo.mp4');
// REC picks the recording: brew (default, Boom Brew big screen) · swipe (Boom Brew phone card zoom) ·
// <id>tv / <id>phone for every other registered game: scene '<id>rec' (or meta.rec) in test/scenes/<id>.js, bots autoplay a whole game
const REC = process.env.REC || 'brew';
const PHONE_REC = /swipe|phone/.test(REC);
const req = createRequire(import.meta.url), RECS = {};
for (const id of req('../games/registry.js')) { const m = req('../games/' + id + '/meta.js'); if (!m.base) { const sc = m.rec || id + 'rec'; RECS[id + 'tv'] = sc + '&host&code=DEMO'; RECS[id + 'phone'] = sc + '&room=DEMO&cid=c0'; } } // scene '<id>rec' unless meta.rec names another
const SCENE = Object.assign({ brew: 'tvdemo&host&code=DEMO', swipe: 'zoomfood&room=DEMO&cid=c0' }, RECS)[REC];
const BASE = (process.argv[3] || 'http://localhost:5195') + '/test/shots.html?scene=' + SCENE;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const W = PHONE_REC ? 390 : 1600, H = PHONE_REC ? 844 : 900;
const wait = ms => new Promise(r => setTimeout(r, ms));
// frames go to disk as they arrive (a busy 1600x900 TV scene is ~350 KB a frame, ~35/s: kept in memory a long game ate GBs and froze the whole machine)
const dir = join(dirname(OUT), 'rec-frames' + (process.env.REC_PORT || ''));
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });

// [wait before (ms), what happens, page expression]
const F = 'window.__fake';
// a finger in the page: pointer events along a path, ~60 per second, easing like a real flick
const drag = (x0, y0, x1, y1, ms) => `(() => { const n = Math.round(${ms} / 16), el = document.elementFromPoint(${x0}, ${y0}), o = { bubbles: true, pointerId: 9 };
  el.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientX: ${x0}, clientY: ${y0} }, o))); let i = 0;
  const t = setInterval(() => { i++; const k = Math.min(1, i / n), e = 1 - Math.pow(1 - k, 2), x = ${x0} + (${x1} - ${x0}) * e, y = ${y0} + (${y1} - ${y0}) * e;
    document.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: x, clientY: y }, o)));
    if (k >= 1) { clearInterval(t); document.dispatchEvent(new PointerEvent('pointerup', Object.assign({ clientX: x, clientY: y }, o))); } }, 16); })()`;
const SWIPE_STEPS = [
  [1200, 'open a card', `document.querySelectorAll('.in-fan')[2].click()`],
  [1300, 'slow drag left, finger follows', drag(300, 420, 120, 426, 900)],
  [1500, 'quick flick left', drag(290, 420, 200, 424, 140)],
  [1200, 'quick flick left', drag(290, 420, 200, 424, 140)],
  [1200, 'flick right (back)', drag(100, 420, 200, 418, 140)],
  [1200, 'half drag then let go: springs back', drag(260, 420, 200, 422, 500)],
  [1300, 'tap the next card peeking from the hand', `(() => { const r = document.querySelector('.zslot[data-k="1"]').getBoundingClientRect(); const x = Math.min(r.right - 20, 370), y = r.top + 30, el = document.elementFromPoint(x, y), o = { bubbles: true, pointerId: 9, clientX: x, clientY: y }; el.dispatchEvent(new PointerEvent('pointerdown', o)); document.dispatchEvent(new PointerEvent('pointerup', o)); })()`],
  [1300, 'arrow to the end of the hand', `document.querySelector('[data-act=znav][data-d="1"]').click()`],
  [900, 'drag down: back into the hand', drag(200, 380, 210, 560, 380)],
  [1500, 'end', '0']
];
// The other three games: bots at a human pace; on the phone recordings your own moves go through the game's recTap hook
// (games/<id>/ui.js) when it has one. "You" are whoever sits in seat c0 of the scene.
const GEN_AUTO = `(() => { window.__errs = []; window.addEventListener('error', e => window.__errs.push(e.message)); const F = window.__fake, G = window.Games, phone = !!document.querySelector('.pk-ph');
  const UI = window[(window.GAME_META[F.S.gameId] || {}).ui] || {};
  const ME = Object.keys(F.S.claims).find(n => F.S.claims[n] === 'c0');
  const GAP = UI.recGap || 1600; let busy = 0;
  setInterval(() => { try { const S = F.S; if (S.phase !== 'play' || Date.now() < busy) return; const need = G.needed(S);
    if (!need.length) { if (G.tick && G.tick(S, Date.now())) F.broadcast(); return; } // an engine beat (the last tick, the final move): let its deadline pass
    for (const n of need) { if (n === ME && phone) continue; const m = G.botMove(S, n); if (!m) continue; F.act(n, m); busy = Date.now() + (UI.recGapFor ? UI.recGapFor(S, m) : GAP); return; }
    if (phone && need.indexOf(ME) >= 0) { const m = G.botMove(S, ME); if (!m) return; busy = Date.now() + Math.max(GAP + 600, UI.recGapFor ? UI.recGapFor(S, m) + 300 : 0);
      if (!(UI.recTap && UI.recTap(m, S))) F.act(ME, m); }
  } catch (e) { window.__errs.push(String(e)); } }, 250); return 'ok'; })()`;
const GEN_REC = [[600, 'autoplay', GEN_AUTO], [600000, 'until', 'window.__fake.S.phase === "over"'], [20000, 'end', '0']];
const STEPS = (REC === 'swipe' ? SWIPE_STEPS : RECS[REC] ? GEN_REC : null) || [
  [1500, 'Emma lifts a Bat Wing', `${F}.holdT('Emma', 'batwing', 1)`],
  [800, '…and the second one', `${F}.holdT('Emma', 'batwing', 2)`],
  [1100, 'Emma plays the pair at Lukas (flies from Emma’s seat)', `${F}.act('Emma', { type: 'play', ids: ${F}.ids('Emma', 'batwing', 2), target: 'Lukas' })`],
  [1500, 'Finn: Not Today (lands beside the pair)', `${F}.act('Finn', { type: 'nope' })`],
  [1500, 'Emma: Not Today back', `${F}.act('Emma', { type: 'nope' })`],
  [4600, 'window closed: the two Not Today tuck under the pair, which glows blue; Lukas holds out the hand', `${F}.act('Lukas', { type: 'present', order: ${F}.S.players[1].hand.map(c => c.id) })`],
  [1300, 'Emma reaches for a card', `${F}.act('Emma', { type: 'lift', i: 2 })`],
  [1000, 'Emma takes it', `${F}.act('Emma', { type: 'take', i: 2 })`],
  [1500, 'Emma lifts Double Trouble', `${F}.holdT('Emma', 'attack', 1)`],
  [900, 'Emma attacks: Lukas owes 2 turns; the piles fly to the discard pile in order', `${F}.act('Emma', { type: 'play', ids: ${F}.ids('Emma', 'attack') })`],
  [6200, 'Lukas lifts Sneak Out', `${F}.holdT('Lukas', 'skip', 1)`],
  [900, 'Lukas skips…', `${F}.act('Lukas', { type: 'play', ids: ${F}.ids('Lukas', 'skip') })`],
  [1400, 'Sofia: Not Today', `${F}.act('Sofia', { type: 'nope' })`],
  [5400, 'window closed: CANCELLED, Lukas still has to draw… a Boom Potion', `${F}.S.deck.unshift({ id: 4242, t: 'bomb' }); ${F}.act('Lukas', { type: 'draw' })`],
  [7000, 'end', '0']
];

const port = +(process.env.REC_PORT || 9334); // set REC_PORT to run two recordings at once
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--user-data-dir=' + join(process.env.TEMP || '.', 'bragsly-rec-edge' + (process.env.REC_PORT || '')), 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 50 && !wsUrl; i++) {
  await wait(200);
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = list.find(t => t.type === 'page'); if (pg) wsUrl = pg.webSocketDebuggerUrl; } catch (e) { /* not up yet */ }
}
if (!wsUrl) { console.error('Edge did not start'); edge.kill(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map(); const frames = []; let lastFrame = 0;
const cdp = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Page.screencastFrame') {
    lastFrame = Date.now(); const ft = m.params.metadata.timestamp; // the video is 30 fps: a frame less than 1/30 s after the last kept one is only acked
    if (!frames.length || ft - frames[frames.length - 1].t >= 0.032) { const name = 'f' + String(frames.length).padStart(6, '0') + '.jpg'; writeFileSync(join(dir, name), Buffer.from(m.params.data, 'base64')); frames.push({ t: ft, name }); }
    ws.send(JSON.stringify({ id: ++id, method: 'Page.screencastFrameAck', params: { sessionId: m.params.sessionId } }));
  }
};
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: PHONE_REC ? 2 : 1, mobile: PHONE_REC });
const FILM_REC = false; // (a recording that must capture from the first frame would set this)
if (FILM_REC) await cdp('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W * (PHONE_REC ? 2 : 1), maxHeight: H * (PHONE_REC ? 2 : 1), everyNthFrame: 1 });
await cdp('Page.navigate', { url: BASE });
await wait(FILM_REC ? 300 : 1800);
for (let i = 0; i < 60 && !FILM_REC; i++) { const r = await cdp('Runtime.evaluate', { expression: '!!(window.Games && window.__fake && window.__fake.S && window.__fake.S.gameId)' }); if (r.result && r.result.result && r.result.result.value) break; if (i === 10) await cdp('Page.reload', {}); await wait(500); } // a slow CDN script can hold the games back
// the fake room has no server clock: tick the engine so Not Today windows close and turns move on
await cdp('Runtime.evaluate', { expression: `setInterval(() => { if ((window.Games || window.Engine).tick(${F}.S, Date.now())) ${F}.broadcast(); }, 200); localStorage.setItem('brew-sound', 'false'); document.getElementById('toasts').innerHTML = ''` });
if (!FILM_REC) await cdp('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W * (PHONE_REC ? 2 : 1), maxHeight: H * (PHONE_REC ? 2 : 1), everyNthFrame: 1 });
// Edge sometimes stops sending screencast frames minutes into a long game (the page keeps running): restart the cast when it goes quiet
const CAST = { format: 'jpeg', quality: 88, maxWidth: W * (PHONE_REC ? 2 : 1), maxHeight: H * (PHONE_REC ? 2 : 1), everyNthFrame: 1 };
let recasts = 0; lastFrame = Date.now();
const castDog = setInterval(async () => { if (Date.now() - lastFrame < 3000) return; lastFrame = Date.now(); recasts++; await cdp('Page.stopScreencast'); await cdp('Page.startScreencast', CAST); }, 1000);
for (const [ms, what, expr] of STEPS) {
  if (what === 'until') { // poll until the expression is true (or ms runs out)
    const t0 = Date.now(); let ok = false;
    while (!ok && Date.now() - t0 < ms) { await wait(1000); const r = await cdp('Runtime.evaluate', { expression: expr }); ok = !!(r.result && r.result.result && r.result.result.value); }
    console.log((ok ? 'ok ' : 'WARN timeout ') + 'until ' + expr + ' after ' + Math.round((Date.now() - t0) / 1000) + 's'); continue;
  }
  await wait(ms);
  const r = await cdp('Runtime.evaluate', { expression: expr });
  const ex = r.result && r.result.exceptionDetails;
  console.log((ex ? 'WARN ' : 'ok ') + what + (ex ? ' ' + (ex.exception && ex.exception.description) : ''));
  if (what === 'debug') console.log('  →', r.result && r.result.result && r.result.result.value);
}
clearInterval(castDog); if (recasts) console.log('screencast restarted ' + recasts + 'x');
await cdp('Page.stopScreencast');
ws.close(); edge.kill();

// frames → constant 30 fps video (each frame held until the next one arrived)
let list = 'ffconcat version 1.0\n';
frames.forEach((f, i) => {
  const name = f.name;
  const dur = i < frames.length - 1 ? frames[i + 1].t - f.t : 1;
  list += 'file ' + name + '\nduration ' + Math.max(0.001, dur).toFixed(3) + '\n';
});
list += 'file ' + frames[frames.length - 1].name + '\n';
writeFileSync(join(dir, 'list.txt'), list);
// every frame is scaled to the most common (even) frame size: a restarted cast can deliver an odd-sized frame, which libx264 refuses
const jpgSize = b => { for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xFF) { i++; continue; } const m = b[i + 1]; if (m >= 0xC0 && m <= 0xC3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return null; };
const tally = {}; frames.forEach((f, i) => { if (i % 25) return; const z = jpgSize(readFileSync(join(dir, f.name))); if (z) tally[z] = (tally[z] || 0) + 1; });
const [VW, VH] = (Object.keys(tally).sort((x, y) => tally[y] - tally[x])[0] || '1280,720').split(',').map(n => Math.floor(n / 2) * 2);
const ff = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'scale=' + VW + ':' + VH + ',setsar=1,fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
console.log(frames.length + ' frames → ' + OUT + (ff.status ? ' (ffmpeg failed)' : ''));
process.exit(ff.status || 0);
