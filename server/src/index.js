/* Bragsly: the Worker. One Durable Object per room code runs the room (the same engines as the browser:
   ../../games/brew/engine.js keeps the lobby, games/index.js routes to the room's current game).
   Phones and TVs connect with a WebSocket to /room/<CODE>?role=player|tv&cid=<clientId>.
   Every other path is the static site, served from ../dist by the ASSETS binding (tools/build.mjs fills dist/). */
import { DurableObject } from 'cloudflare:workers';
import E from '../../games/brew/engine.js';
import makeGames from '../../games/index.js';
import GAMES from './games.gen.js'; // every game in games/registry.js (written by tools/build.mjs: node tools/build.mjs)
import Reactions from '../../reactions.js';
const X = (k, p) => ({ k: 'err.' + k, p: p || {} }); // D13: errors travel as string-table keys (strings.js, err.*)
const G = makeGames(E, GAMES.map(g => ({ meta: g.meta, engine: g.meta.base ? E : g.engine(E) }))); // the room's current game; the lobby stays E's

const CODE_RE = /^[A-Z]{4}$/;
const IDLE_WIPE_MS = 24 * 3600 * 1000; // forget a room a day after the last person leaves
const OFFLINE_AWAY_MS = 10000;  // the game needs you and your phone has been gone this long → a bot steps in
const IDLE_AWAY_MS = 45000;     // your turn and you haven't touched anything for this long → a bot steps in
const BOT_MS = 1500;            // how long the bot "thinks" before each move
const LOBBY_MS = 30000;         // after a game, back to the waiting room by itself
const START_MS = 3000;          // a new game started while others are still on the result screen: everyone gets a 3 s countdown
// Reactions travel as keys (reactions.js); only those pass.
const REACT_GAP_MS = 700;
// Bots the host can sit at the table (robot names, so nobody mistakes one for a person)
const BOT_NAMES = ['Beep', 'Boop', 'Robo', 'Chip', 'Pixel', 'Buzz', 'Sprocket', 'Bolt', 'Gizmo', 'Nugget', 'Bleep', 'Dot'];
const isBot = (S, n) => /^bot:/.test((S.claims || {})[n] || '');
// a short fingerprint of a view part (FNV-1a over its JSON), so a socket is sent a blob only when it changed
const fp = x => { const s = JSON.stringify(x); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return s.length + ':' + (h >>> 0); };

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.S = null;
    this.code = null;
    this.blobsSent = new WeakMap(); // socket → { blob id: fingerprint } (in memory: after hibernation every blob is simply sent again)
    // Answer keep-alive pings without waking the room (keeps it hibernating = free).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
    ctx.blockConcurrencyWhile(async () => {
      this.S = (await ctx.storage.get('state')) || E.newRoom();
      this.code = (await ctx.storage.get('code')) || null;
    });
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const url = new URL(request.url);
    const code = url.pathname.split('/').pop().toUpperCase();
    if (this.code !== code) { this.code = code; await this.ctx.storage.put('code', code); }
    const role = url.searchParams.get('role') === 'tv' ? 'tv' : 'player';
    const cid = String(url.searchParams.get('cid') || '').slice(0, 40);
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], [role]);
    pair[1].serializeAttachment({ role, cid });
    await this.ctx.storage.deleteAlarm(); // someone's here: cancel any pending clean-up
    await this.schedule();
    this.broadcast();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  // ---- helpers ----
  meta(ws) { return ws.deserializeAttachment() || {}; }
  // Open sockets only. A socket that is closing is still listed inside its own close handler, so leaving
  // it out (skip) is what makes a dropped phone show as offline straight away.
  sockets(skip) { return this.ctx.getWebSockets().filter(ws => ws !== skip && ws.readyState === 1); }
  online(skip) {
    const set = new Set();
    for (const ws of this.sockets(skip)) { const m = this.meta(ws); const n = m.cid && E.nameOf(this.S, m.cid); if (n) set.add(n); }
    return Array.from(set);
  }
  send(ws, msg) { try { ws.send(JSON.stringify(msg)); } catch (e) { /* closed */ } }

  broadcast(skip) {
    const t = Date.now(), on = this.online(skip);
    const tvs = this.sockets(skip).filter(w => this.meta(w).role === 'tv').length; // phones show the table themselves when no big screen watches
    for (const ws of this.sockets(skip)) {
      const m = this.meta(ws);
      const name = m.role === 'player' && m.cid ? E.nameOf(this.S, m.cid) : null;
      const v = G.view(this.S, name, t); v.online = on; v.room = this.code; v.serverTime = t;
      v.away = Object.keys(this.S.away || {}); v.tvs = tvs; v.bots = Object.keys(this.S.claims).filter(n => isBot(this.S, n)); v.online = on.concat(v.bots); // a bot is always at the table
      if (this.S.phase !== 'lobby' && !on.includes(v.host)) v.host = this.hostName(on);
      v.turnIdle = this.idleFor(t, on);
      v.lobbyIn = this.S.phase === 'over' && this.S.overAt && !this.S.startAt && !this.pauses() ? Math.max(0, this.S.overAt + LOBBY_MS - t) : null;
      v.startIn = this.S.startAt ? Math.max(0, this.S.startAt - t) : null;
      v.more = this.S.phase === 'over' ? (this.S.more || []).concat(v.bots.filter(b => this.S.claims[b])) : [];
      // after a game: the waiting room as it will look, for phones that tapped "Back to waiting room" before the clock ran out
      if (this.S.phase === 'over') { const L = Object.assign({}, this.S, { phase: 'lobby', players: [], winner: null, awards: null }); v.lobbyView = G.view(L, name, t); }
      this.unchanged(ws, v);
      this.send(ws, { type: 'state', view: v });
    }
  }
  /* Blobs: a game may put the heavy, rarely changing parts of a view (stroke data, an album) in view.blobs = { id: value }
     and refer to them by id. Each socket is sent a blob only when it is new or changed for that socket; the ids it already
     holds are listed in view.blobsKept, and the client fills them in from its copy (app.js, unblob). Views without blobs
     are untouched. */
  unchanged(ws, v) {
    if (!v.blobs) { this.blobsSent.delete(ws); return; }
    const had = this.blobsSent.get(ws) || {}, now = {}, kept = [];
    Object.keys(v.blobs).forEach(id => { const h = now[id] = fp(v.blobs[id]); if (had[id] === h) { kept.push(id); delete v.blobs[id]; } });
    this.blobsSent.set(ws, now);
    if (kept.length) v.blobsKept = kept;
  }

  // A game whose result screen should stay until people leave it (none of the four do: they all count down to the lobby)
  pauses() { return false; }
  // From the waiting room a game starts at once; while the room is still on the result screen it starts after a countdown
  startGame(now) {
    const S = this.S;
    if (S.phase !== 'over') return G.start(S);
    if (!S.startAt) S.startAt = now + START_MS;
    return null;
  }

  /* One more: on the result screen each phone may ask for one more game (a toggle; its avatar piles on the button).
     Once every online player still on the result screen asks, the next game starts after the usual 3 s countdown,
     with no host needed. Bots always agree; a phone that went back to the waiting room ('left') is not waited for. */
  oneMore(name, now, kind) {
    const S = this.S;
    if (!name || !S.claims[name]) return X('pickName');
    if (S.phase !== 'over') return X('stillOn');
    S.more = S.more || []; S.left = S.left || [];
    const i = S.more.indexOf(name);
    if (kind === 'left') { if (i >= 0) S.more.splice(i, 1); if (S.left.indexOf(name) < 0) S.left.push(name); }
    else { if (i >= 0) S.more.splice(i, 1); else S.more.push(name); const j = S.left.indexOf(name); if (j >= 0) S.left.splice(j, 1); }
    const on = this.online(), stay = Object.keys(S.claims).filter(n => !isBot(S, n) && on.includes(n) && S.left.indexOf(n) < 0);
    const all = S.more.length > 0 && stay.every(n => S.more.indexOf(n) >= 0);
    if (all && !S.startAt) { S.moreGo = true; return this.startGame(now); }
    if (!all && S.moreGo && S.startAt) { S.startAt = null; S.moreGo = false; } // someone changed their mind during the countdown
    return null;
  }

  async save() { await this.ctx.storage.put('state', this.S); }

  // The host runs the room (starts games). If they're offline, the first online player in seat order stands in.
  hostName(on) {
    const S = this.S; on = on || this.online();
    if (S.host && S.claims[S.host] && on.includes(S.host)) return S.host;
    return E.seatOrder(S).find(n => on.includes(n)) || S.host || null;
  }

  /* Away players: keep track of who the game is waiting on and since when, and let a bot play for anyone
     who is gone (offline) or not responding, so a missing player stalls the game only once. */
  track(now) {
    const S = this.S, on = this.online();
    S.wait = S.wait || {}; S.away = S.away || {}; S.offSince = S.offSince || {};
    if (S.phase !== 'play') { S.wait = {}; S.away = {}; S.offSince = {}; }
    else {
      const need = G.needed(S);
      Object.keys(S.wait).forEach(n => { if (!need.includes(n)) delete S.wait[n]; });
      need.forEach(n => { if (!S.wait[n]) S.wait[n] = now; });
      E.seatOrder(S).forEach(n => { if (on.includes(n)) delete S.offSince[n]; else if (!S.offSince[n]) S.offSince[n] = now; });
      Object.keys(S.away).forEach(n => { const p = S.players.find(x => x.name === n); if (!p || !p.alive) delete S.away[n]; });
      S.players.forEach(p => { if (p.alive && isBot(S, p.name) && !S.away[p.name]) S.away[p.name] = true; }); // bot seats play by themselves
    }
    if (S.phase === 'over' && !S.overAt) S.overAt = now;
    if (S.phase !== 'over') { S.overAt = null; S.startAt = null; S.more = []; S.left = []; S.moreGo = false; }
  }
  // The current turn's "a bot takes over in…" clock (only for a plain turn — prompts have their own clocks).
  idleFor(t, on) {
    const S = this.S; if (S.phase !== 'play' || S.prompt || S.pending) return null;
    const need = G.needed(S); if (need.length !== 1) return null;
    const n = need[0], since = S.wait && S.wait[n];
    if (!since || (S.away && S.away[n]) || !on.includes(n)) return null;
    return { name: n, ms: Math.max(0, since + IDLE_AWAY_MS - t), total: IDLE_AWAY_MS };
  }
  // When does the next away/bot thing happen?
  awayDue() {
    const S = this.S, due = [];
    if (S.phase !== 'play') return due;
    const on = this.online();
    for (const n in (S.wait || {})) {
      const since = S.wait[n];
      if (S.away[n]) due.push(since + BOT_MS);
      else if (!on.includes(n)) due.push(Math.max(since, S.offSince[n] || since) + OFFLINE_AWAY_MS);
      else if (G.needed(S).length === 1) due.push(since + IDLE_AWAY_MS); // only a turn waits on one person; prompts time out by themselves
    }
    return due;
  }
  // Run every bot move that's due. Returns true when something changed.
  botStep(now) {
    const S = this.S; let changed = false;
    for (let guard = 0; guard < 12 && S.phase === 'play'; guard++) {
      this.track(now);
      const on = this.online();
      let acted = false;
      for (const n of G.needed(S)) {
        const since = S.wait[n] || now;
        if (!S.away[n]) {
          const off = !on.includes(n) && now >= Math.max(since, S.offSince[n] || since) + OFFLINE_AWAY_MS;
          const idle = on.includes(n) && G.needed(S).length === 1 && now >= since + IDLE_AWAY_MS;
          if (off || idle) { S.away[n] = true; S.wait[n] = now; changed = true; S.log.push('🤖 ' + n + ' is away — a bot plays for them'); }
          continue;
        }
        if (now < since + BOT_MS) continue;
        const m = G.botMove(S, n);
        if (m) { const err = G.act(S, n, m, now); if (err && G.id(S) === 'brew' && m.type !== 'draw') G.act(S, n, { type: 'draw' }, now); }
        S.wait[n] = now; changed = true; acted = true;
        break; // state changed: work out who's needed again
      }
      if (!acted) break;
    }
    if (changed) this.track(now);
    return changed;
  }

  // One alarm per object: the next game deadline (Not Today window / stalled prompt),
  // or — when the room is empty — the clean-up time.
  async schedule(skip) {
    const S = this.S;
    const due = [S.pending && S.pending.deadline, S.prompt && S.prompt.deadline, S.phase === 'over' && S.overAt && !S.startAt && !this.pauses() && S.overAt + LOBBY_MS, S.startAt].filter(Boolean).concat(G.due(S), this.awayDue());
    if (due.length) await this.ctx.storage.setAlarm(Math.min(...due) + 20);
    else if (!this.sockets(skip).length) await this.ctx.storage.setAlarm(Date.now() + IDLE_WIPE_MS);
  }

  async alarm() {
    const S = this.S;
    if (!S.pending && !S.prompt && !this.sockets().length) { await this.ctx.storage.deleteAll(); this.S = E.newRoom(); return; }
    const now = Date.now();
    let changed = G.tick(S, now);
    if (S.startAt && now >= S.startAt) { S.startAt = null; G.start(S); changed = true; }
    else if (S.phase === 'over' && S.overAt && !this.pauses() && now >= S.overAt + LOBBY_MS) { G.again(S); changed = true; }
    this.track(now);
    if (this.botStep(now)) changed = true;
    if (changed) { await this.save(); this.broadcast(); }
    await this.schedule();
  }

  async webSocketMessage(ws, raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'ping') { this.send(ws, { type: 'pong' }); return; }
    const m = this.meta(ws), S = this.S, now = Date.now();
    if (msg.type === 'react') { // passes straight through to every screen; nothing is stored
      const name = m.role === 'player' && m.cid ? E.nameOf(S, m.cid) : null;
      this.lastReact = this.lastReact || {};
      if (!name || !Reactions.ok(msg.e) || now - (this.lastReact[m.cid] || 0) < REACT_GAP_MS) return;
      this.lastReact[m.cid] = now;
      const out = JSON.stringify({ type: 'react', name, e: msg.e, id: now + '' + Math.floor(Math.random() * 1000) });
      for (const w of this.sockets()) { try { w.send(out); } catch (e) { /* closed */ } }
      return;
    }
    if (msg.type === 'hold') { // which cards the player on turn has lifted (positions in their sorted hand) — for the table view; not stored
      const name = m.role === 'player' && m.cid ? E.nameOf(S, m.cid) : null;
      const p = S.phase === 'play' ? S.players[S.turn] : null;
      if (!name || !p || p.name !== name || !Array.isArray(msg.idx)) return;
      const idx = msg.idx.filter(i => Number.isInteger(i) && i >= 0 && i < p.hand.length).slice(0, 10);
      const out = JSON.stringify({ type: 'hold', name, idx });
      for (const w of this.sockets()) { try { if (this.meta(w).cid !== m.cid) w.send(out); } catch (e) { /* closed */ } } // TVs, and phones when no TV watches
      return;
    }
    let err = null;

    if (msg.type === 'admin') {
      // Room controls (any connected screen in the room may use them; the room code is the key)
      const arg = msg.arg;
      switch (msg.kind) {
        case 'start': err = this.startGame(now); break;
        case 'again': err = G.again(S); break;
        case 'game': err = G.setGame(S, arg); break;
        case 'gopts': err = G.setOpts(S, arg); break;
        case 'host': if (S.claims[arg]) S.host = arg; break;
        case 'free': if (S.phase === 'lobby') delete S.claims[arg]; break;
        // removing a player or ending the game for everyone: the big screen, or the host's phone (a guest's stray tap must not end the night)
        case 'kick': err = m.role === 'player' && E.nameOf(S, m.cid) !== this.hostName() ? X('hostKick') : G.kick(S, arg); break;
        case 'abort': if (m.role === 'player' && E.nameOf(S, m.cid) !== this.hostName()) { err = X('hostEnd'); break; } if (S.phase === 'play') { S.phase = 'over'; G.again(S); } break;
        case 'exp': err = E.setExpansion(S, !S.expansion); break;
        case 'pack': err = E.setPack(S, arg && arg.pack, !!(arg && arg.on)); break;
        case 'seat': err = E.seat(S, arg && arg.name, arg && arg.d); break;
        case 'seats-shuffle': err = E.shuffleSeats(S); break;
        default: return;
      }
    } else if (m.role === 'player' && m.cid) {
      const name = E.nameOf(S, m.cid);
      switch (msg.type) {
        case 'claim': {
          const want = E.cleanName(msg.name).toLowerCase();
          const nm = Object.keys(S.claims).find(x => x.toLowerCase() === want) || msg.name;
          const owner = S.claims[nm];
          if (owner && owner !== m.cid && this.online().indexOf(nm) >= 0) err = X('taken', { name: nm });
          else err = E.claim(S, m.cid, msg.name, !!owner);
          break;
        }
        case 'release': err = E.release(S, m.cid); break;
        case 'bot': { // the host adds or removes a bot seat between games
          if (!name || name !== this.hostName()) { err = X('hostBots'); break; }
          if (S.phase === 'play') { err = X('betweenGames'); break; }
          if (msg.op === 'add') {
            if (Object.keys(S.claims).length >= G.cap(G.id(S))) { err = X('full', { n: G.cap(G.id(S)) }); break; }
            const nm = BOT_NAMES.find(b => !Object.keys(S.claims).some(c => c.toLowerCase() === b.toLowerCase()));
            if (!nm) { err = X('noBots'); break; }
            const host = S.host; err = E.claim(S, 'bot:' + nm, nm, false); S.host = host;
          } else if (msg.name && isBot(S, msg.name)) { delete S.claims[msg.name]; S.seats = (S.seats || []).filter(n => n !== msg.name); }
          break;
        }
        case 'start': err = !name ? X('pickName') : name !== this.hostName() ? X('hostStart', { name: this.hostName() }) : this.startGame(now); break;
        case 'back': if (S.away) { delete S.away[name]; if (S.wait && S.wait[name]) S.wait[name] = now; } break;
        case 'again': if (S.phase !== 'over') err = G.again(S); else this.oneMore(name, now, 'left'); break; // after a game each phone goes back to the waiting room by itself (see lobbyView)
        case 'more': err = this.oneMore(name, now, 'more'); break; // One more: everyone who stays on the result screen taps it → the next game starts by itself
        default: {
          /* A quiet move (the game lists its type in QUIET, e.g. Pass the Pencil's drafts): the engine stores it for that
             player and it counts as activity (it resets the away clock), but nobody is sent anything: no broadcast, no error. */
          const quiet = G.quiet(S, msg);
          if (name && S.away && S.away[name]) { if (quiet) return; err = X('botPlaying'); }
          else {
            err = name ? G.act(S, name, msg, now) : X('pickName');
            if (!err && S.wait && S.wait[name]) S.wait[name] = now;
            if (quiet) { if (!err) await this.save(); return; }
          }
        }
      }
    } else return;

    if (err) this.send(ws, { type: 'error', msg: err });
    this.track(now);
    this.botStep(now);
    await this.save();
    await this.schedule();
    this.broadcast();
  }

  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch (e) { /* already closed */ }
    this.track(Date.now());
    await this.save();
    this.broadcast(ws);
    await this.schedule(ws);
  }
  async webSocketError(ws) { this.broadcast(ws); await this.schedule(ws); }
}

const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/room\/([A-Za-z]{4})$/);
    if (m) {
      const code = m[1].toUpperCase();
      if (!CODE_RE.test(code)) return new Response('Bad room code', { status: 400 });
      return env.ROOMS.getByName(code).fetch(request);
    }
    if (url.pathname.startsWith('/room/')) return new Response('Bad room code', { status: 400 });
    // No accounts yet (M3). /api/health answers so a deploy can be checked; everything else under /api is not there.
    if (url.pathname === '/api/health') return json({ ok: true, name: 'bragsly' });
    if (url.pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);
    // The site itself (only reached when assets did not answer first, or in a test without the binding)
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Bragsly room server is running\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
