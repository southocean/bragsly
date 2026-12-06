// Fleeced shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Fleeced — phone', GE = 'Fleeced — the end', GT = 'Fleeced — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const peek = click('[data-act=fc-peek]');
const pick = n => click(`[data-act=fc-pick][data-n="${n}"]`);
export default [
  ['fc01-lobby', G, 'Waiting room set to Fleeced', 'Talk clock (60 / 90 s / 2 / 3 min / off) and the Black Sheep (on / off).', 'fclobby', P, ME, [opts]],
  ['fc02-lobby-12', G, 'Waiting room: 12 players', '', 'fclobby12', P, ME, [opts]],
  ['fc03-rules', G, 'Rules', 'The cover, five lines, the four cards.', 'fcnight', P, ME, [click('[data-act=fc-guide]'), 'WAIT:300']],
  ['fc04-deal', G, 'The deal: your card, closed', 'Nothing private shows until the card is held; ✓ on who has looked.', 'fcdeal', P, ME, []],
  ['fc05-deal-sheep', G, 'The deal: held open (sheep)', 'Every card is the same size, the same ink and the same layout.', 'fcdeal', P, ME, [peek, 'WAIT:200']],
  ['fc06-deal-wolf', G, 'The deal: held open (wolf, 10 players)', 'Your packmate on the card.', 'fcdealwolf', P, ME, [peek, 'WAIT:200']],
  ['fc07-deal-dog', G, 'The deal: held open (Sheepdog)', '', 'fcdealdog', P, ME, [peek, 'WAIT:200']],
  ['fc08-deal-black', G, 'The deal: held open (Black Sheep)', '', 'fcdealblack', P, ME, [peek, 'WAIT:200']],
  ['fc09-deal-12', G, 'The deal: 12 players', '', 'fcdeal12', P, ME, []],
  ['fc10-night', G, 'Night 1: choose a face', 'The same screen for every card. No ✓ and no count at night: nobody can tell who has chosen.', 'fcnight', P, ME, []],
  ['fc11-night-sel', G, 'Night 1: a face picked', 'Tap a face, then Choose (it wears the clock: at zero the picked face is sent).', 'fcnight', P, ME, [pick('Mateo'), 'WAIT:150']],
  ['fc12-night-wolf', G, 'Night 1 as a wolf (card held)', 'The pack’s choices live only on the held card.', 'fcnightwolf', P, ME, [peek, 'WAIT:200']],
  ['fc13-night-wolf-mate', G, 'A wolf taps a packmate', 'A shake, no words.', 'fcnightwolf', P, ME, [pick('Chloé'), 'WAIT:120']],
  ['fc14-night-dog', G, 'Night 2 as the Sheepdog (card held)', 'The nose: what each sniff found.', 'fcnightdog', P, ME, [peek, 'WAIT:200']],
  ['fc15-chosen', G, 'Chosen: the night goes on', '', 'fcchosen', P, ME, []],
  ['fc16-night-cloud', G, 'Night 2 as a cloud', 'Clouds choose too: their shadow is one extra vote tomorrow.', 'fcnightcloud', P, ME, []],
  ['fc17-dawn-early', G, 'Dawn: the claw', 'The card turns over after the claw (bad news last).', 'fcdawntakenearly', P, ME, []],
  ['fc18-dawn-taken', G, 'Dawn: Lukas was taken', '', 'fcdawntaken', P, ME, []],
  ['fc19-dawn-huddle', G, 'Dawn: the huddle saves Mateo', '', 'fcdawnhuddle', P, ME, []],
  ['fc20-dawn-quiet', G, 'Dawn: a quiet night, and a shadow', '10 players. Lukas (a cloud) casts the shadow on Noah.', 'fcdawnquiet', P, ME, []],
  ['fc21-talk', G, 'Day 1: talk', 'Vote now wears the talk clock; ✓ on who is ready.', 'fctalk', P, ME, []],
  ['fc22-ready', G, 'Day 1: ready', '', 'fcready', P, ME, []],
  ['fc23-talk-cloud', G, 'Day 1 as a cloud', '', 'fctalkcloud', P, ME, []],
  ['fc24-vote', G, 'The vote', 'Tap a face, then Vote.', 'fcvote', P, ME, [pick('Erik'), 'WAIT:150']],
  ['fc25-voted', G, 'Voted: waiting', '', 'fcvoted', P, ME, []],
  ['fc26-verdict-wolf', G, 'Verdict: a wolf is chased off (10 players)', 'Counts on the faces, then the card and the stamp.', 'fcverdictwolf', P, ME, []],
  ['fc27-verdict-sheep', G, 'Verdict: a sheep is chased off', '', 'fcverdictsheep', P, ME, []],
  ['fc28-verdict-tie', G, 'Verdict: a tie', '', 'fcverdicttie', P, ME, []],
  ['fc29-verdict-black', G, 'Verdict: the Black Sheep wins', '', 'fcverdictblack', P, ME, []],
  ['fc30-mid', G, 'Day 2: the record so far', '', 'fcmid', P, ME, []],
  ['fc31-mid-open', G, 'Day 2: my card held', '', 'fcmid', P, ME, [peek, 'WAIT:200']],
  ['fc32-record', G, 'The whole record (tap it)', 'Every night and day, with who voted for whom.', 'fcmid', P, ME, [click('[data-act=fc-rec]'), 'WAIT:200']],
  ['fc33-mid-12', G, 'Day 3, 12 players', '', 'fcmid12', P, ME, []],
  ['fc34-left', G, 'A player left', '', 'fcleft', P, ME, []],
  ['fc40-end-flock', GE, 'The flock is safe', 'Cards turn over: sheep first, wolves last with a stamp; the nights and days; highlights.', 'fcendflock', P, ME, ['WAIT:400']],
  ['fc41-end-wolves-12', GE, 'Fleeced! (12 players)', '', 'fcendwolves', P, ME, ['WAIT:400']],
  ['fc42-end-black', GE, 'The flock wins, and the Black Sheep too', '', 'fcendblack', P, ME, ['WAIT:400']],
  ['fc43-end-5', GE, 'The flock is safe (5 players)', '', 'fcend5', P, ME, ['WAIT:400']],
  // the big screen
  ['fc50-tv-deal', GT, 'The deal', '', 'fcdeal', T, TV, []],
  ['fc51-tv-night', GT, 'Night 1', 'No count on the clock at night.', 'fcnight', T, TV, []],
  ['fc52-tv-dawn-taken', GT, 'Dawn: taken', '', 'fcdawntaken', T, TV, []],
  ['fc53-tv-dawn-huddle', GT, 'Dawn: the huddle', '', 'fcdawnhuddle', T, TV, []],
  ['fc54-tv-talk', GT, 'Day 1: talk', '', 'fctalk', T, TV, []],
  ['fc55-tv-vote', GT, 'The vote', '', 'fcvote', T, TV, []],
  ['fc56-tv-verdict', GT, 'Verdict: a wolf (10 players)', '', 'fcverdictwolf', T, TV, []],
  ['fc57-tv-mid-12', GT, 'Day 3, 12 players', '', 'fcmid12', T, TV, []],
  ['fc58-tv-quiet', GT, 'A quiet night and a shadow', '', 'fcdawnquiet', T, TV, []],
  ['fc60-tv-end-flock', GT, 'The flock is safe', '', 'fcendflock', T, TV, ['WAIT:400']],
  ['fc61-tv-end-wolves', GT, 'Fleeced! (12 players)', '', 'fcendwolves', T, TV, ['WAIT:400']]
];
