// Capture every UI state from test/shots.html with headless Edge over the DevTools protocol.
// node test/shots.mjs <outDir> [baseUrl]   (needs the static server, e.g. the preview on :5195)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const OUT = process.argv[2] || 'shots';
const BASE = (process.argv[3] || 'http://localhost:5195') + '/test/shots.html';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const wait = ms => new Promise(r => setTimeout(r, ms));
const click = sel => `(() => { const e = ${sel}; if (!e) throw new Error('missing ${sel.replace(/'/g, '')}'); e.click(); })()`;
const card = (t, nth) => `[...document.querySelectorAll('.in-fan')].filter(e => e.querySelector('.ct').textContent.startsWith(${JSON.stringify(t)}))[${nth || 0}]`;

// [file, group, title, note, scene, device, extra url, steps]
const P = 'phone', T = 'tv';
const SHOTS = [
  ['01-landing-phone', 'Start', 'Bragsly — landing (phone)', 'Join with a code on top, Continue (the room you were just in), then the four games as big cards.', 'landing', P, '', []],
  ['01b-create-room', 'Start', 'Create a room', 'Which game (or decide in the room), and what this device is: a player’s phone, or the big screen. On a phone “I’m a player” is picked for you.', 'landing', P, '', [click(`document.querySelector('[data-land=create][data-game=brew]')`)]],
  ['02-landing-desktop', 'Start', 'Bragsly — landing (laptop/TV)', '', 'landing', T, '', []],
  ['02b-create-tv', 'Start', 'Create a room on a laptop', 'On a laptop “I’m the big screen” is picked for you.', 'landing', T, '', [click(`document.querySelector('[data-land=create]')`)]],
  ['q14-room-alone', 'Picking a game', 'Alone in a room', 'Top left: the Bragsly mark, a link back to all games. Nobody else here, so a Leave button sits next to the menu.', 'alone', P, '&room=DEMO&cid=c0', []],
  ['q15-room-menu', 'Picking a game', 'Room menu', 'Tap outside the menu (or Close) to close it.', 'lobby', P, '&room=DEMO&cid=c0', [`document.querySelector('[data-act=room]').click()`]],
  ['q16-room-ingame', 'Picking a game', 'During a game: the game name', 'Mid-game the logo shows the game; the first tap warns, the second goes home.', 'spdesc', P, '&room=DEMO&cid=c0', [`document.querySelector('[data-home]').click()`]],
  ['03-lobby-new', 'Waiting room', 'Joining — who are you?', 'Only the people in the room are listed. Your name goes in the box; the name this phone used last time is offered as a bubble.', 'lobbynew', P, '&room=DEMO&cid=c9', []],
  ['04-lobby-typing', 'Waiting room', 'Joining — typing a name', 'The Join button lights up once there is a name.', 'lobbynew', P, '&room=DEMO&cid=c9', [`(() => { const i = document.getElementById('newname'); i.value = 'Oskar'; i.oninput(); })()`]],
  ['05-lobby-host', 'Waiting room', 'Waiting room — host', 'Who is here and Start on the first screen; the game below as one row with Change. Only the host (crown) can start.', 'lobby', P, '&room=DEMO&cid=c0', []],
  ['05b-lobby-change', 'Waiting room', 'Waiting room — Change game', 'The game is one compact row (cover, name, fit) under the people; Change opens the picker, each tile with its cover.', 'lobby', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=gpopen]')`), `document.querySelector('.gp-cur').scrollIntoView({ block: 'start' })`]],
  ['06-lobby-guest', 'Waiting room', 'Waiting room — everyone else', '', 'lobby', P, '&room=DEMO&cid=c1', []],
  ['07-tv-lobby', 'Waiting room', 'Big screen — waiting room', '', 'lobby', T, '&host&code=DEMO', []],
  ['08-turn', 'Your turn', 'Your turn', 'The player list shows the turn order: arrows, whose turn (gold), who is next (dashed).', 'turn', P, '&room=DEMO&cid=c0', []],
  ['09-turn-row2', 'Your turn', 'A card picked in the second row', 'The lifted card rises over the first row.', 'turn', P, '&room=DEMO&cid=c0', [click(card('Bat Wing')), click(`document.querySelector('[data-act=pick]')`)]],
  ['10-zoom-food', 'Your turn', 'Card zoom — ingredient', '', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Bat Wing'))]],
  ['10b-zoom-swipe', 'Your turn', 'Card zoom — mid-swipe', 'Halfway through a swipe: the cards are one strip, so the next card is already rising out of the hand while the current one sinks back — they move with your finger, and letting go glides on to the nearest card.', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Sneak')), 'WAIT:400', `(() => { const l = document.querySelector('.zoom-lift'), o = { bubbles: true, pointerId: 3 }; l.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientX: 260, clientY: 380 }, o))); [240, 200, 160, 140].forEach(x => document.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: x, clientY: 384 }, o)))); })()`]],
  ['10c-zoom-close-area', 'Your turn', 'Card zoom — where a tap closes it', 'Dashed: the ✕’s hit area and the whole top-right corner. A tap anywhere beside the card (not on it) also puts it back.', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Bat Wing')), 'WAIT:400', `(() => { const st = document.createElement('style'); st.textContent = '.zoom-corner, .zoom-x::before { outline: 2px dashed #4de8ff; outline-offset: -2px; background: rgba(77,232,255,.12); }'; document.head.appendChild(st); })()`]],
  ['10d-charm-hand', 'Your turn', 'Lucky Charm in the hand', 'The Charms & Curses pack: the lucky charm sits first in the hand.', 'charmhand', P, '&room=DEMO&cid=c0', []],
  ['10e-charm-zoom', 'Your turn', 'Card zoom — Lucky Charm', '', 'charmhand', P, '&room=DEMO&cid=c0', [click(card('Lucky'))]],
  ['11-zoom-action', 'Your turn', 'Card zoom — action card', '', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Borrow a Pinch'))]],
  ['12-combo-start', 'Combos', 'Combo — first card picked', 'Matching cards glow. The picked card and the glowing ones get more room; the rest squeeze together.', 'combo', P, '&room=DEMO&cid=c0', [click(card('Bat Wing')), click(`document.querySelector('[data-act=pick]')`)]],
  ['12b-pair-middle', 'Combos', 'Pair in the middle — first card picked', 'Before: the second Mandrake was a 1,100 px² sliver behind the picked card. Now it has 8,200 px² and glows; every other card keeps at least 5,000.', 'pairmid', P, '&room=DEMO&cid=c0', [click(card('Mandrake')), click(`document.querySelector('[data-act=pick]')`)]],
  ['12c-pair-middle-both', 'Combos', 'Pair in the middle — both picked', 'Picked cards stay in hand order (no jumping on top of their neighbours).', 'pairmid', P, '&room=DEMO&cid=c0', [click(card('Mandrake')), click(`document.querySelector('[data-act=pick]')`), click(card('Mandrake', 1))]],
  ['13-combo-three', 'Combos', 'Combo — three of a kind', '', 'combo', P, '&room=DEMO&cid=c0', [click(card('Bat Wing')), click(`document.querySelector('[data-act=pick]')`), click(card('Bat Wing', 1)), click(card('Bat Wing', 2))]],
  ['14-five-start', 'Combos', '5 different — started', 'With 5+ different names in hand, every different card glows too (Cork and the charm never do).', 'five', P, '&room=DEMO&cid=c0', [click(card('Sneak')), click(`document.querySelector('[data-act=pick]')`)]],
  ['15-five-ready', 'Combos', '5 different — ready', 'Five picked: “Play 5 → take from the discard”.', 'five', P, '&room=DEMO&cid=c0', [click(card('Sneak')), click(`document.querySelector('[data-act=pick]')`), click(card('Stir')), click(card('Crystal')), click(card('Bat')), click(card('Mandrake'))]],
  ['16-dig', 'Combos', '5 different — take from the discard pile', 'One of each card in the pile; ×2 when there are more.', 'dig', P, '&room=DEMO&cid=c0', []],
  ['17-target', 'Combos', 'Who are you targeting?', 'Card backs, stacked: who holds the most at a glance.', 'combo', P, '&room=DEMO&cid=c0', [click(card('Bat Wing')), click(`document.querySelector('[data-act=pick]')`), click(card('Bat Wing', 1)), click(`document.querySelector('[data-act=play]')`)]],
  ['18-other-turn', 'Waiting', 'Someone else’s turn', 'Two rows: the lower row now always covers the upper one (no corners poking through).', 'other', P, '&room=DEMO&cid=c0', []],
  ['18b-wait-lift', 'Waiting — live', 'Lukas is choosing cards', 'No big screen in the room, so your phone shows the table: Lukas’s hand face-down, the two cards Lukas has picked on their phone are lifted.', 'otherlive', P, '&room=DEMO&cid=c0', [`window.__fake.hold('Lukas', [4, 5])`]],
  ['18c-wait-pair', 'Waiting — live', 'Lukas plays a pair at Finn', 'The pair slaps onto the table. You hold a Not Today, so the block button appears with its timer.', 'otherlive', P, '&room=DEMO&cid=c0', [`window.__fake.act('Lukas', { type: 'play', ids: window.__fake.ids('Lukas', 'mandrake', 2), target: 'Finn' })`]],
  ['18c2-wait-even', 'Waiting — live', 'Lukas’s pair after two Not Today', 'Finn Not Today, Lukas Not Today back: when the window closes the two Not Today tuck under the pair (CANCELLED) and the pair glows blue — it took effect.', 'otherlive', P, '&room=DEMO&cid=c0', [`(() => { const S = window.__fake.S; S.players.find(p => p.name === 'Finn').hand.push({ id: 7001, t: 'nope' }); setInterval(() => { if (window.Engine.tick(S, Date.now())) window.__fake.broadcast(); }, 200); })()`, `window.__fake.act('Lukas', { type: 'play', ids: window.__fake.ids('Lukas', 'mandrake', 2), target: 'Finn' })`, `window.__fake.act('Finn', { type: 'nope' })`, `window.__fake.act('Lukas', { type: 'nope' })`, 'WAIT:4600']],
  ['18d-wait-nope', 'Waiting — live', 'Sofia blocks Lukas’s Borrow a Pinch', 'Sofia’s Not Today lands on top, stamped. Toast at the top says who blocked.', 'otherlive', P, '&room=DEMO&cid=c0', [`window.__fake.act('Lukas', { type: 'play', ids: window.__fake.ids('Lukas', 'favor'), target: 'Finn' })`, `window.__fake.act('Sofia', { type: 'nope' })`]],
  ['18e-wait-attack', 'Waiting — live', 'Lukas attacks: Sofia owes 2 turns', 'Instant card: the turn moves on at once, so the box is already on Sofia (×2). The log line says what happened.', 'otherlive', P, '&room=DEMO&cid=c0', [`window.__fake.act('Lukas', { type: 'play', ids: window.__fake.ids('Lukas', 'attack') })`]],
  ['18f-wait-boom', 'Waiting — live', 'Finn explodes — everyone else’s phone', 'A small card under the header: the burst hits Finn’s avatar and it turns into a frog. Short buzz.', 'boomlive', P, '&room=DEMO&cid=c0', [`window.__fake.act('Finn', { type: 'draw' })`, 'WAIT:900']],
  ['18h-boom-me', 'Waiting — live', 'You explode — your own phone', 'Full screen: flash, burst on your avatar, it turns into a frog. Long buzz.', 'boomme', P, '&room=DEMO&cid=c0', [`window.__fake.act('Emma', { type: 'draw' })`, 'WAIT:1100']],
  ['18g-wait-tv', 'Waiting — live', 'Same moment with a big screen in the room', 'When a TV is watching, phones stay clean: the table lives on the TV.', 'otherlive', P, '&room=DEMO&cid=c0&tv=1', [`window.__fake.act('Lukas', { type: 'play', ids: window.__fake.ids('Lukas', 'mandrake', 2), target: 'Finn' })`]],
  ['19b-react-float', 'Waiting', 'Reactions — mid-flight', 'Standard device emoji (D14). Each face rises from the 💬 slot at the left of the bottom row on one eased curve with a slow sway (own size, speed and drift).', 'other', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=react-open]')`), `window.__fake.react('Lukas','laugh')`, 'WAIT:500', `window.__fake.react('Sofia','fire')`, 'WAIT:500', `window.__fake.react('Finn','love')`, 'WAIT:600']],
  ['19c-cheats', 'Waiting', 'DEMO room — cheats', 'Room code DEMO runs in your browser with bots (no server). ☰ → Cheats: give yourself any card, rig the top of the deck, jump to your turn, peek, bot speed, play as another seat, reset.', 'turn', P, '&room=DEMO&cid=c0&demo=1', [click(`document.querySelector('[data-act=room]')`), `document.querySelector('.cheats').scrollIntoView({ block: 'center' })`]],
  ['19-react', 'Waiting', 'Reactions', 'The tray: standard device emoji first, then the phrase chips. 💬 is the first slot at the left of the bottom row; faces drift up from it.', 'other', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=react-open]')`), `window.__fake.react('Lukas','laugh'); window.__fake.react('Sofia','skull'); window.__fake.react('Finn','fire')`]],
  ['20-nope', 'Not Today', 'Not Today window (instant card)', '', 'nope', P, '&room=DEMO&cid=c0', []],
  ['21-arrange', 'Stealing', 'Being stolen from — arrange', 'Just your cards, already shuffled once. Shuffle until you like it.', 'arrange', P, '&room=DEMO&cid=c0', []],
  ['22-pick', 'Stealing', 'Stealing — pick a card', 'No explanation text; more room between cards and the timer.', 'pick', P, '&room=DEMO&cid=c0', []],
  ['23-pick-one', 'Stealing', 'Stealing — only one card', 'One tap takes it.', 'pick1', P, '&room=DEMO&cid=c0', []],
  ['24-being-picked', 'Stealing', 'Victim watching the pick', '', 'picked', P, '&room=DEMO&cid=c0', []],
  ['25-favor', 'Prompts', 'Borrow a Pinch — 6 cards', 'One card per name, ×2 on repeats (same view as taking from the discard pile).', 'favor', P, '&room=DEMO&cid=c0', []],
  ['26-favor15', 'Prompts', 'Borrow a Pinch — 15 cards', '15 cards → 11 kinds, so bigger cards and nothing to scroll.', 'favor15', P, '&room=DEMO&cid=c0', []],
  ['27-defuse', 'Prompts', 'Saved — hide the Boom Potion', '', 'defuse', P, '&room=DEMO&cid=c0', []],
  ['28-alter', 'Prompts', 'Meddle — change the future', 'Slots are numbered and stay put; drag a card into a slot. #1 is drawn next.', 'alter', P, '&room=DEMO&cid=c0', []],
  ['28b-alter-drag', 'Prompts', 'Meddle — dragging the Boom Potion to #3', 'The cards in between slide over to make way; let go and it drops in.', 'alter', P, '&room=DEMO&cid=c0', [`(() => { const a = [...document.querySelectorAll('.alter-h .ah')], r0 = a[0].getBoundingClientRect(), r2 = a[2].getBoundingClientRect(); const f = (t, x) => a[0].dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, clientX: x, clientY: r0.top + 40, isPrimary: true })); f('pointerdown', r0.left + 20); for (let k = 1; k <= 6; k++) f('pointermove', r0.left + 20 + (r2.left - r0.left) * 0.8 * k / 6); })()`]],
  ['29-alter5', 'Prompts', 'Rewrite Fate — five cards', '', 'alter5', P, '&room=DEMO&cid=c0', []],
  ['30-garbage', 'Prompts', 'Spring Cleaning — throw a card in', 'Grouped the same way as Borrow a Pinch.', 'garbage', P, '&room=DEMO&cid=c0', []],
  ['31-blind', 'Prompts', 'Blindfold — notice', 'Tucks itself away after 6 s.', 'blind', P, '&room=DEMO&cid=c0', []],
  ['32-blind-min', 'Prompts', 'Blindfold — tucked away', 'A small button under the turn box; the layout does not move.', 'blind', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=blind-min]')`)]],
  ['33-frog', 'Out', 'First frog', 'The first 8 seconds: the big intro, then it tucks away (#33b). Secret powers are labelled.', 'ghost', P, '&room=DEMO&cid=c0', [`(() => { const p = window.__fake.S.players[0]; p.ghost.bomb = 1; window.__fake.S.firstGhost = 'Emma'; window.__fake.broadcast(); })()`]],
  ['33b-frog-later', 'Out', 'Frog — after the first few seconds', 'The intro (big frog, where you finished, “once each”) shows once for 8 s; then the powers move up.', 'ghost', P, '&room=DEMO&cid=c0', ['WAIT:8400']],
  ['34-frog2', 'Out', 'Later frog', 'Frog Trap is greyed out: tapping it says Finn (the first frog) claimed it.', 'ghost2', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=ghost-claimed]')`)]],
  ['35-away', 'Away', 'Away', 'A real “I’m back” button. Tapping anywhere still brings you back.', 'away', P, '&room=DEMO&cid=c0', []],
  ['36-over', 'End', 'Game over (phone)', 'The highlight is a small screenshot of the phone that tells it best (here Emma’s hand, Cork being taken). Tap it to see it big. Pinned at the bottom: Lobby (counts down 30 s back to the waiting room) and One more (everyone’s avatar piles on it; all in → the next game starts).', 'over', P, '&room=DEMO&cid=c0', []],
  ['36c-over-starting', 'End', 'The host started a new game', 'Someone already back in the waiting room pressed Start while you were still reading: your button turns into a 3 s countdown you cannot tap.', 'over', P, '&room=DEMO&cid=c0', [`window.__fake.startIn = 2600; window.__fake.broadcast()`]],
  ['36d-lobby-starting', 'End', 'Back early: the countdown', 'You went back to the waiting room before the 30 s ran out (only you; the others stay on the result). When the host starts, everyone in the waiting room sees the countdown.', 'over', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=again]')`), `window.__fake.startIn = 2600; window.__fake.broadcast()`]],
  ['36b-over-zoom', 'End', 'Highlight — tapped', 'Full size. Tap anywhere to close.', 'over', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-hl-zoom]')`)]],
  ['37-menu', 'Menu', 'Room menu', 'The link wraps instead of running off the screen.', 'other', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=room]')`)]],
  ['38-tv-game', 'Big screen', 'Big screen — the turn wheel', 'The player on turn holds their hand up on the table, face-down. Beside the deck the cauldron bubbles harder as the boom odds rise.', 'tvgame', T, '&host&code=DEMO', []],
  ['38b-tv-hold', 'Big screen', 'Big screen — Emma lifts two cards', 'The player on turn holds their hand up on the table, face-down. Cards they pick on their phone rise here too.', 'tvgame', T, '&host&code=DEMO', [`window.__fake.hold('Emma', [3, 4])`]],
  ['38c-tv-played', 'Big screen', 'Big screen — cards on the table', 'The Borrow a Pinch was Not Today’d: the Not Today sits on top and it reads CANCELLED. The Mandrake pair took effect, so it glows blue. The discard pile still shows what was there before this turn (nothing yet) — no duplicates.', 'tvplay', T, '&host&code=DEMO', []],
  ['38d-tv-even', 'Big screen', 'Big screen — two Not Today vs one', 'Lukas’s Mandrake pair: Finn Not Today, Lukas Not Today back — the two Not Today cancel out and tuck under the pair (labelled CANCELLED); the pair took effect, so it glows blue. Then Lukas’s Borrow a Pinch gets one Not Today from Sofia: Not Today on top, CANCELLED, no glow.', 'tvplay2', T, '&host&code=DEMO', []],
  ['39-tv-few', 'Big screen', 'Big screen — 4 cards left, order reversed', 'Arrows turned round after a Backwards Spell. The stack shows every card when 10 or fewer are left.', 'tvfew', T, '&host&code=DEMO', []],
  ['39b-tv-mega-top', 'Big screen', 'Big Cauldron face-up on top', 'The deck shows it: the top card lies face up.', 'tvmega', T, '&host&code=DEMO', []],
  ['39c-tv-mega-3rd', 'Big screen', 'Big Cauldron face-up, 3rd from the top', 'It sits at its real place in the stack, sticking out so everyone sees how many cards are above it.', 'tvmega3', T, '&host&code=DEMO', []],
  ['40-tv-two', 'Big screen', 'Big screen — two players', '', 'tv2', T, '&host&code=DEMO', []],
  ['41-tv-nope', 'Big screen', 'Big screen — Not Today window', '', 'tvnope', T, '&host&code=DEMO', []],
  ['41b-tv-boom', 'Big screen', 'Big screen — an explosion', 'Big: the same burst-to-frog as the phone, with the screen shaking.', 'boomlive', T, '&host&code=DEMO', [`window.__fake.act('Finn', { type: 'draw' })`, 'WAIT:2700']],
  ['42-tv-pick', 'Big screen', 'Big screen — a steal in progress', '', 'tvpick', T, '&host&code=DEMO', []],
  ['43-tv-react', 'Big screen', 'Big screen — reactions', '', 'tvgame', T, '&host&code=DEMO', [`window.__fake.react('Lukas','laugh'); window.__fake.react('Finn','shock')`]],
  ['44-tv-over', 'Big screen', 'Big screen — game over', 'Highlight screenshot shown bigger on the TV; tap to enlarge.', 'over', T, '&host&code=DEMO', []],
  ['45-tv-empty', 'Big screen', 'Big screen — everyone offline', '', 'lobbyoff', T, '&host&code=DEMO', []],
  ['b01-tutorial', 'Boom Brew — rules', 'How to play (landing)', 'The tutorial opens from the game card: one scene per rule, the packs at the end.', 'landing', P, '', [click(`document.querySelector('[data-land=rules][data-game=brew]')`)]],
  ['b01b-tutorial-frog', 'Boom Brew — rules', 'Tutorial: out? You are a frog', '', 'landing', P, '&tutorial', [click(`document.querySelector('[data-tt=go][data-i="8"]')`), 'WAIT:1500']],
  ['b02-lobby-rules', 'Boom Brew — rules', 'Waiting room: how to play + card library', 'Every card with its painted face, grouped by pack.', 'lobby', P, '&room=DEMO&cid=c0', [`(() => { const h = [...document.querySelectorAll('h3.sec')].find(e => /How to play/.test(e.textContent)); if (h) h.scrollIntoView({ block: 'start' }); })()`]],
  ['b03-tv-guide', 'Boom Brew — rules', 'Big screen: card guide', 'Every card in play, then the frog powers.', 'tvgame', T, '&host&code=DEMO', [click(`document.querySelector('[data-admin=guide]')`)]],
  ['b04-tv-cauldron-hot', 'Boom Brew — big screen', 'Cauldron at high boom odds', 'Few cards left and a Boom Potion among them: the cauldron rattles and boils over.', 'tvhot', T, '&host&code=DEMO', ['WAIT:900']],
];

// every game in games/registry.js brings its rows in test/rows/<id>.mjs (export default [[file, group, title, note, scene, 'phone'|'tv', extra, steps], …]);
// the rows above are the shell's and Boom Brew's
for (const g of createRequire(import.meta.url)('../games/registry.js')) { if (existsSync(new URL('./rows/' + g + '.mjs', import.meta.url))) SHOTS.push(...(await import('./rows/' + g + '.mjs')).default); }

const port = +(process.env.SHOTS_PORT || 9333); // SHOTS_PORT lets several shot runs go at once
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--disable-gpu', '--no-first-run', '--user-data-dir=' + join(process.env.TEMP || '.', 'bragsly-shots-edge' + (process.env.SHOTS_PORT || '')), 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 50 && !wsUrl; i++) {
  await wait(200);
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = list.find(t => t.type === 'page'); if (pg) wsUrl = pg.webSocketDebuggerUrl; } catch (e) { /* not up yet */ }
}
if (!wsUrl) { console.error('Edge did not start'); edge.kill(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map();
let loadErr = 0;
const missing = new Set(); // i18n warns once per key: report each missing string once
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.consoleAPICalled') { const a = (m.params.args || []).map(x => x.value).join(' '); if (/^i18n: missing/.test(a) && !missing.has(a)) { missing.add(a); console.log('MISSING ' + a.replace(/^i18n: missing string /, '')); } } if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') loadErr++; if (m.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR', (m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text); };
const cdp = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });

mkdirSync(OUT, { recursive: true });
const index = [];
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null; // ONLY=regex re-shoots just those files
for (const [file, group, title, note, scene, device, extra, steps] of SHOTS) {
  if (ONLY && !ONLY.test(file)) continue;
  const phone = device === P;
  await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: +(process.env.PHW || 390), height: +(process.env.PHH || 760), deviceScaleFactor: 2, mobile: true } : { width: +(process.env.TVW || 1600), height: +(process.env.TVH || 900), deviceScaleFactor: 1, mobile: false });
  await cdp('Emulation.setUserAgentOverride', { userAgent: phone ? PHONE_UA : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 Edg/130.0' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: phone, maxTouchPoints: phone ? 5 : 0 });
  loadErr = 0;
  await cdp('Page.navigate', { url: BASE + '?scene=' + scene + extra + (process.env.SHOTS_EXTRA || '') }); // SHOTS_EXTRA adds query parameters to every row
  await wait(1400);
  // under load a script can arrive cut short (one engine missing → the router throws): reload until the page came up with no load error
  for (let k = 0; k < 3; k++) { const up = await cdp('Runtime.evaluate', { expression: '!!(window.Games && window.Cards && window.__fake && window.__fake.S)', returnByValue: true }); if (up.result && up.result.result && up.result.result.value && !loadErr) break; if (k) console.log('RELOAD', file, loadErr ? 'after page error' : 'harness not up'); loadErr = 0; await cdp('Page.reload', { ignoreCache: true }); await wait(2200); }
  let err = null;
  for (const s of steps) {
    if (s.startsWith('WAIT:')) { await wait(+s.slice(5)); continue; } // let an animation reach the frame we want
    const r = await cdp('Runtime.evaluate', { expression: s });
    if (r.result && r.result.exceptionDetails) err = r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description;
    await wait(250);
  }
  if (group !== 'Waiting — live') await cdp('Runtime.evaluate', { expression: "document.getElementById('toasts').innerHTML = ''" }); // live shots keep their toasts
  await wait(300);
  // nothing may scroll on a phone (round 6): report the page and the game panel when they are taller than the screen
  const ov = phone ? await cdp('Runtime.evaluate', { expression: "(() => { const d = document.scrollingElement, q = document.querySelector('.pk-ph'); return [d.scrollHeight - innerHeight, q ? q.scrollHeight - q.clientHeight : 0].join(',') })()", returnByValue: true }) : null;
  const over = ov && ov.result && ov.result.result ? ov.result.result.value.split(',').map(Number) : [0, 0];
  if (over[0] > 1 || over[1] > 1) console.log('OVERFLOW ' + file + ' page+' + over[0] + ' panel+' + over[1]);
  let shot = await cdp('Page.captureScreenshot', { format: 'png' });
  if (!shot.result) { await wait(800); shot = await cdp('Page.captureScreenshot', { format: 'png' }); } // a busy Edge sometimes answers with an error once
  if (!shot.result) { console.log('WARN ' + file + ' no screenshot'); continue; }
  writeFileSync(join(OUT, file + '.png'), Buffer.from(shot.result.data, 'base64'));
  index.push({ file: file + '.png', group, title, note, device });
  console.log(err ? 'WARN ' + file + ' ' + err : 'ok ' + file);
}
if (!ONLY) writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 1));
else if (process.env.MERGE) { // ONLY + MERGE=1: fold the re-shot rows into an existing index.json, in row order (admin: add one game without re-shooting all)
  let old = []; try { old = JSON.parse(readFileSync(join(OUT, 'index.json'), 'utf8')); } catch (e) { /* none yet */ }
  const fresh = new Set(index.map(s => s.file)), order = new Map(SHOTS.map((s, i) => [s[0] + '.png', i]));
  const all = old.filter(s => !fresh.has(s.file)).concat(index).sort((a, b) => (order.get(a.file) ?? 1e9) - (order.get(b.file) ?? 1e9));
  writeFileSync(join(OUT, 'index.json'), JSON.stringify(all, null, 1));
}
ws.close(); edge.kill();
process.exit(0);
