// Hush shots (ONLY='^hu'): [file, group, title, note, scene, 'phone'|'tv', extra, steps]. Scenes: test/scenes/hush.js.
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Hush — phone', G8 = 'Hush — phone, 2 to 8 players', GT = 'Hush — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const GO = 'window.__huGo()';
// a finger on my lowest card (dy: how far it has travelled up)
const press = dy => `(() => { const el = document.querySelector('[data-hu-card]'); if (!el) throw new Error('no card'); const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7, clientX: x, clientY: y, isPrimary: true }));
  ${dy ? `setTimeout(() => document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 7, clientX: x, clientY: y - ${dy}, isPrimary: true })), 120);` : ''} })()`;
export default [
  ['hu01-lobby', G, 'Waiting room set to Hush', 'The line (players, feathers and a tailwind to start), Journey and Show lifts.', 'hulobby', P, ME, [opts]],
  ['hu02-rules', G, 'Rules', 'Five lines, one rising sky as the example, the crane lifting, the tailwind and the feather.', 'huplay', P, ME, [click('[data-act=hu-guide]'), 'WAIT:300']],
  ['hu03-ready', G, 'The ritual', 'Leg 3 of 7 · Old Ferry: my numbers face up; Ready wears the ring; Lukas and Erik are ready (✓ on their cranes).', 'huready', P, ME, []],
  ['hu04-readyme', G, 'Ready, waiting for the others', 'The wait slot names who is still looking, with the chip.', 'hureadyme', P, ME, []],
  ['hu05-urgent', G, 'The ritual: last seconds', 'The chip turns red and says the leg starts.', 'hureadyurgent', P, ME, ['WAIT:300']],
  ['hu06-count', G, '3·2·1', 'The count over the sky.', 'hucount', P, ME, ['WAIT:100']],
  ['hu07-fresh', G, 'A leg starts', 'The sky is clear; my lowest big, my other card small.', 'hufresh', P, ME, []],
  ['hu08-play', G, 'A leg in the air', 'Four cards on the sky, 27 on top; Erik is lifting (wings up); my 44 waits.', 'huplay', P, ME, []],
  ['hu09-lift', G, 'Holding my card', 'My finger on 44: the card rises, my crane lifts its wings, the hint says swipe up.', 'huplay', P, ME, [press(0), 'WAIT:250']],
  ['hu10-swipe', G, 'Swiping it up', 'Past the line: the card wears the sage ring (let go now and it flies).', 'huplay', P, ME, [press(60), 'WAIT:350']],
  ['hu11-laid', G, 'Laid', 'Let go above the line: 44 is on the sky at once.', 'huplay', P, ME, [press(60), 'WAIT:300', `document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 }))`, 'WAIT:250']],
  ['hu12-raise', G, 'Tailwind raised', 'I raised (the button reads Raised); Amara too (the wind mark on her crane).', 'huraise', P, ME, []],
  ['hu13-drift', G, 'A long silence', 'After 30 s the wait slot carries the chip: the lowest card drifts in at zero.', 'hudrift', P, ME, ['WAIT:400']],
  ['hu14-none', G, 'All mine are flying', 'No cards left: my crane has landed; the row is the wait slot.', 'hunone', P, ME, []],
  ['hu15-squawk', G, 'Squawk!', 'Erik lays 52 over Amara’s 39 and my 44: the sticker, the jolt.', 'husquawk', P, ME, [GO, 'WAIT:350']],
  ['hu16-break', G, 'After the squawk', '52 cracked in red; the plate names the fallen cards; a feather is gone.', 'hubreak', P, ME, ['WAIT:900']],
  ['hu17-squawkme', G, 'My squawk', 'I laid 61 over Erik’s 52: red edge on my phone.', 'husquawkme', P, ME, [GO, 'WAIT:250']],
  ['hu18-crossed', G, 'Crossed wings', 'Lukas and Erik tap together; 44 slips under 46.', 'hucrossed', P, ME, [GO, 'WAIT:300']],
  ['hu19-wind', G, 'The Tailwind blows', 'The last holder raises: three strokes of wind sweep the sky.', 'huwind', P, ME, [GO, 'WAIT:450']],
  ['hu20-windbeat', G, 'After the Tailwind', 'Everyone’s lowest in the plate, named.', 'huwindbeat', P, ME, ['WAIT:900']],
  ['hu21-clear', G, 'A leg flown, not a sound', 'The route big, the flock hops to Heather Moor; next stop named.', 'huclear', P, ME, ['WAIT:1300']],
  ['hu22-left', G, 'A player left', 'Mateo’s crane greys out; a bot flies his seat.', 'huleft', P, ME, []],
  ['hu23-end', G, 'The end: the last feather', 'We landed at the Windmills: how far, the room record, still holding, highlights.', 'huend', P, ME, ['WAIT:2600']],
  ['hu24-endwon', G, 'The end: the Winter Lake', 'Every card flew.', 'huendwon', P, ME, ['WAIT:2600']],
  // 2 to 8 players
  ['hu30-lobby8', G8, 'Waiting room: 8 players, long journey', '', 'hulobby8', P, ME, [opts]],
  ['hu31-8-play', G8, '8 players: a leg in the air', 'Seven cranes in one row; Chloé and Jonas lifting; Ines raised.', 'hu8play', P, ME, []],
  ['hu32-8-ready', G8, '8 players: the ritual', '', 'hu8ready', P, ME, []],
  ['hu33-8-end', G8, '8 players: the end', 'Still holding in two columns.', 'huend8', P, ME, ['WAIT:2800']],
  ['hu34-2-long', G8, '2 players, leg 11 of 11', 'The biggest hand: 15 cards (my lowest big, 14 small).', 'hu2long', P, ME, []],
  ['hu35-4-play', G8, '4 players', '', 'hu4play', P, ME, []],
  // the big screen
  ['hu50-tv-ready', GT, 'The ritual', 'The clock plate: the leg starts, 2 of 5 ready.', 'huready', T, TV, []],
  ['hu51-tv-play', GT, 'A leg in the air', 'The flock along the top (Erik lifting), the sky huge, the route along the bottom.', 'huplay', T, TV, []],
  ['hu52-tv-count', GT, '3·2·1', '', 'hucount', T, TV, ['WAIT:100']],
  ['hu53-tv-squawk', GT, 'Squawk!', '', 'husquawk', T, TV, [GO, 'WAIT:400']],
  ['hu54-tv-break', GT, 'After the squawk', '', 'hubreak', T, TV, ['WAIT:900']],
  ['hu55-tv-wind', GT, 'After the Tailwind', '', 'huwindbeat', T, TV, ['WAIT:900']],
  ['hu56-tv-clear', GT, 'A leg flown', '', 'huclear', T, TV, ['WAIT:1300']],
  ['hu57-tv-drift', GT, 'A long silence', 'The plate: the lowest card drifts in at zero.', 'hudrift', T, TV, ['WAIT:400']],
  ['hu58-tv-8', GT, '8 players', '', 'hu8play', T, TV, []],
  ['hu59-tv-raise', GT, 'Tailwind raised', 'The status counts the raised hands.', 'huraise', T, TV, []],
  ['hu60-tv-end', GT, 'The end', '', 'huend', T, TV, ['WAIT:2600']],
  ['hu61-tv-endwon', GT, 'The end: the Winter Lake', '', 'huendwon', T, TV, ['WAIT:2600']],
  ['hu62-tv-end8', GT, 'The end: 8 players', '', 'huend8', T, TV, ['WAIT:2800']],
  ['hu63-tv-lobby', GT, 'Waiting room on the big screen', '', 'hulobby', T, TV, []]
];
