// Smoke test against a running room server: node test/server-smoke.mjs [ws://127.0.0.1:8787]
// 3 phones + 1 TV join a fresh room, claim names, start, play until someone draws; checks views stay private.
// Then Pass the Pencil: drafts are quiet (stored, broadcast to nobody), drawings stay with their drawer until the reveal,
// and a drawing (a blob) crosses the wire once per screen.
const BASE = process.argv[2] || 'ws://127.0.0.1:8787';
const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
const wait = ms => new Promise(r => setTimeout(r, ms));
// errors arrive as { k, p } (D13): render them in English
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.I18N = require('../i18n.js'); require('../strings.js'); require('../games/brew/strings.js');

function client(role, cid) {
  const ws = new WebSocket(`${BASE}/room/${code}?role=${role}&cid=${cid}`);
  const c = { ws, view: null, errors: [], pongs: 0, states: 0, raw: '', blobs: {} };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.type === 'state') { c.states++; c.raw = e.data; unblob(m.view, c.blobs); c.view = m.view; }
    else if (m.type === 'error') c.errors.push(I18N.msg(m.msg));
    else if (m.type === 'pong') c.pongs++;
  };
  c.ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  c.send = m => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  return c;
}
// the client's side of the server's blob path (app.js, unblob)
function unblob(v, have) {
  const b = v.blobs || {};
  (v.blobsKept || []).forEach(id => { if (id in have) b[id] = have[id]; });
  Object.keys(have).forEach(id => { delete have[id]; });
  if (v.blobs || v.blobsKept) { Object.assign(have, b); v.blobs = b; }
  delete v.blobsKept;
}
const until = async (f, ms) => { for (let t = 0; t < (ms || 4000) / 100 && !f(); t++) await wait(100); return f(); };
const assert = (ok, msg) => { if (!ok) { console.error('FAIL:', msg); process.exit(1); } console.log('ok -', msg); };

const tv = client('tv', 'tv');
const ps = ['Emma', 'Lukas', 'Sofia'].map((n, i) => Object.assign(client('player', 'smoke' + i), { name: n }));
await Promise.all([tv.ready, ...ps.map(p => p.ready)]);
await wait(300);
assert(tv.view && tv.view.room === code && tv.view.phase === 'lobby', 'TV sees an empty lobby for room ' + code);

for (const p of ps) p.send({ type: 'claim', name: p.name });
await wait(400);
assert(tv.view.claims.length === 3, 'three names claimed');
assert(tv.view.online.length === 3, 'three players shown online');

ps[1].send({ type: 'claim', name: 'Emma' });
await wait(300);
assert(ps[1].errors.some(e => /taken/.test(e)), 'cannot steal a name someone online holds');

ps[0].send('{"type":"ping"}');
await wait(300);
assert(ps[0].pongs >= 1, 'keep-alive ping answered');

tv.send({ type: 'admin', kind: 'start' });
await wait(400);
assert(tv.view.phase === 'play', 'TV started the game');
assert(tv.view.hand.length === 0 && ps.every(p => p.view.hand.length >= 7), 'TV sees no hand; each phone sees its own');
const ids = new Set(ps.flatMap(p => p.view.hand.map(c => c.id)));
assert(ids.size === ps.reduce((a, p) => a + p.view.hand.length, 0), 'hands are private and distinct');

const turn = ps.find(p => p.name === tv.view.turn);
const before = tv.view.deckCount;
turn.send({ type: 'draw' });
for (let t = 0; t < 30 && tv.view.deckCount === before; t++) await wait(100); // over a real network the update can take a moment
assert(tv.view.deckCount === before - 1, turn.name + ' drew a card (deck ' + before + ' → ' + tv.view.deckCount + ')');

// A one-card action opens the 4-second Not Today window; the server's alarm must resolve it on its own.
const actor = ps.find(p => p.name === tv.view.turn);
const act = actor.view.hand.find(c => ['skip', 'shuffle', 'future'].includes(c.t));
if (act && !tv.view.prompt) {
  actor.send({ type: 'play', ids: [act.id] });
  await wait(400);
  assert(!!tv.view.pending, actor.name + ' played ' + act.t + ' — Not Today window open');
  await wait(4600);
  assert(!tv.view.pending, 'the server resolved the window by itself after 4 s');
} else console.log('skip - no single action card in hand this run');

// Reconnect: a phone drops and comes back with the same id and keeps its seat and hand.
const handBefore = ps[2].view.hand.length;
ps[2].ws.close();
await wait(500);
assert(tv.view.online.indexOf(ps[2].name) < 0, ps[2].name + ' shows offline after dropping');
const back = client('player', 'smoke2');
await back.ready; await wait(400);
assert(back.view.me === ps[2].name && back.view.hand.length === handBefore, ps[2].name + ' reconnects with the same seat and hand');

// Only the host's phone (or the big screen) may remove a player or end the game for everyone.
const guest = ps.find(p => p.name !== tv.view.host && p !== ps[2]);
const victim = ps.find(p => p !== guest && p.name !== tv.view.host) || ps.find(p => p !== guest);
guest.send({ type: 'admin', kind: 'abort' });
guest.send({ type: 'admin', kind: 'kick', arg: victim.name });
await wait(400);
assert(tv.view.phase === 'play' && tv.view.players.every(p => p.alive || p.name !== victim.name) && guest.errors.filter(e => /Only the host/.test(e)).length === 2,
  'a guest cannot end the game or remove a player (' + guest.name + ', host ' + tv.view.host + ')');

tv.send({ type: 'admin', kind: 'abort' });
await wait(300);
assert(tv.view.phase === 'lobby', 'End game returns to the lobby');

// ---- Pass the Pencil ----
const pp = [ps[0], ps[1], back];
const pt = c => pp.find(p => p.view.me === c);
tv.send({ type: 'admin', kind: 'game', arg: 'pencil' }); await wait(300);
// a server that doesn't have Pass the Pencil yet (not registered) keeps the lobby on its current game: skip, don't fail
if (!(await until(() => tv.view.gameId === 'pencil', 2000))) console.log('ok - skipped: pencil not registered');
else {
  tv.send({ type: 'admin', kind: 'start' });
  assert(await until(() => tv.view.gameId === 'pencil' && tv.view.stage === 'write'), 'Pass the Pencil starts: everyone writes');
  pp.forEach((p, i) => p.send({ type: 'write', text: 'Secret prompt ' + i }));
  assert(await until(() => tv.view.stage === 'draw' && pp.every(p => p.view.task && p.view.task.kind === 'draw')), 'the books pass: everyone draws');
  assert(!/Secret prompt/.test(tv.raw), 'the big screen never sees a prompt during play');
  const ink = n => ['1' + n + 'AAAAgACAgBAg'];   // a little stroke, different per player
  let tvN = tv.states, pN = pp.map(p => p.states);
  pp[0].send({ type: 'draft', d: ink(0) }); pp[0].send({ type: 'draft', d: ink(0).concat(ink(1)) });
  await wait(600);
  // a stray state (a clock tick, a join) may land in this window on a live server: the check is that no draft crosses the wire
  assert([tv, ...pp].every(c => c.raw.indexOf(ink(0)[0]) < 0 && c.raw.indexOf(ink(1)[0]) < 0) && !pp[0].errors.length, 'drafts are quiet: stored, but nobody is sent them');
  pp[1].send({ type: 'draw', d: ink(2) });
  assert(await until(() => pp[1].view.task.done && pp[0].view.task.draft), 'a drawing goes in; the next update carries the drafter’s own draft back to them');
  assert(JSON.stringify(pp[0].view.blobs[pp[0].view.task.draft.ink]) === JSON.stringify(ink(0).concat(ink(1))), 'the draft reached the engine as sent');
  assert([tv, pp[1], pp[2]].every(c => c.raw.indexOf(ink(0)[0]) < 0 && c.raw.indexOf(ink(1)[0]) < 0) && [tv, pp[0], pp[2]].every(c => c.raw.indexOf(ink(2)[0]) < 0),
    'drafts and drawings reach no other phone and not the big screen');
  pN = pp[1].states; pp[2].send({ type: 'draw', d: ink(3) });
  assert(await until(() => pp[1].states > pN), 'another player sends: everyone gets an update');
  assert(pp[1].raw.indexOf(ink(2)[0]) < 0 && /"blobsKept":\["sent"\]/.test(pp[1].raw) && JSON.stringify(pp[1].view.blobs.sent) === JSON.stringify(ink(2)),
    'a drawing crosses once: the next update names it (blobsKept) and the phone fills it in');
  pp[0].send({ type: 'draw', d: ink(0) });
  assert(await until(() => tv.view.stage === 'guess'), 'all drawn: the books pass, everyone guesses');
  pp.forEach((p, i) => p.send({ type: 'guess', text: 'Guess ' + i }));
  assert(await until(() => tv.view.stage === 'reveal'), 'all guessed: the books come home');
  const owner = () => pt(tv.view.reveal.owner);
  await wait(1300); owner().send({ type: 'next' });
  assert(await until(() => tv.view.reveal.page === 0), 'the owner turns to page 1');
  await wait(1300); owner().send({ type: 'next' });
  assert(await until(() => tv.view.reveal.page === 1 && tv.view.reveal.pages[1].ink), 'page 2 is a drawing');
  assert(Object.values(tv.view.blobs).some(d => /^1[0-3]/.test(d[0])), 'at the reveal the drawing reaches the big screen');
  tv.send({ type: 'admin', kind: 'abort' });
  assert(await until(() => tv.view.phase !== 'play'), 'End game');
}
console.log('\nALL OK');
process.exit(0);
