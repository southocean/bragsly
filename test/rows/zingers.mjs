// Zingers shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Zingers: phone', GT = 'Zingers: big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const type = t => `(() => { const a = document.getElementById('cg-ans'); if (!a) throw new Error('missing #cg-ans'); a.value = ${JSON.stringify(t)}; a.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const kb = h => `(() => { document.body.classList.add('cg-typing', 'cg-kb'); document.body.style.setProperty('--cg-kb', '${h}px'); const k = document.createElement('div'); k.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:${h}px;background:#d1d4db;z-index:99;display:grid;place-items:center;color:#777;font:600 15px sans-serif'; k.textContent = 'keyboard'; document.body.appendChild(k); })()`;
// Opt-in layout comparison. Move the live seconds node; leave the game's deadline untouched.
const topVoteClock = `(() => {
  const body = document.querySelector('.cg-body');
  const chip = document.querySelector('.cg-wait .cchip');
  const status = document.createElement('div');
  status.style.cssText = 'flex:none;display:flex;align-items:center;justify-content:space-between;margin:0 12px;padding:4px 10px;color:#fff4d8;background:#231a18;border-radius:8px;font-size:14px;font-weight:800;font-variant-numeric:tabular-nums';
  status.textContent = 'Votes lock in';
  status.append(chip.querySelector('.cc-s'));
  body.before(status);
  chip.remove();
})()`;
export default [
  ['cg01-lobby', G, 'Waiting room set to Zingers', 'The table line: how many prompts per round; two clocks (writing, voting).', 'cglobby', P, ME, [opts]],
  ['cg02-lobby-10', G, 'Waiting room: 10 players, slow clocks', '', 'cglobby10', P, ME, [opts]],
  ['cg03-rules', G, 'Rules', 'The rules sheet from the Rules button.', 'cgintro', P, ME, [click('[data-act=cg-guide]'), 'WAIT:300']],
  ['cg04-intro', G, 'Round 1 intro', 'The host, the round, one line on what to do.', 'cgintro', P, ME, ['WAIT:1300']],
  ['cg05-write', G, 'Writing: prompt 1 of 2', 'The prompt card, the big box with a 60-character counter, 🎲 Stuck? for a line; Send wears the clock.', 'cgwrite', P, ME, []],
  ['cg06-write-typed', G, 'Writing: an answer typed', 'The counter counts; Send lights up.', 'cgwrite', P, ME, [type('Tell it the WiFi is down for everyone'), 'WAIT:150']],
  ['cg07-write-near', G, 'Writing: near the limit', 'The counter turns gold in the last 10 characters.', 'cgwrite', P, ME, [type('A really long answer to see if the counter changes colour ok'), 'WAIT:150']],
  ['cg08-write-dice', G, 'Writing: 🎲 Stuck?', 'A canned line drops into the box; you can still edit it.', 'cgwrite', P, ME, [click('[data-act=cg-dice]'), 'WAIT:200']],
  ['cg09-write-empty', G, 'Send with an empty box: it only shakes', '', 'cgwrite', P, ME, [click('[data-act=cg-send]'), 'WAIT:150']],
  ['cg10-write2', G, 'Writing: prompt 2 of 2', '', 'cgwrite2', P, ME, []],
  ['cg11-sent', G, 'Sent: the box lifts off', 'Typed and sent: the second prompt arrives, ✓ Sent flies up.', 'cgwrite2', P, ME, [type('Say I’m busy saving the world'), click('[data-act=cg-send]'), 'WAIT:250']],
  ['cg12-write-done', G, 'Done writing: waiting for the room', 'What you wrote, and who is still writing.', 'cgwritedone', P, ME, []],
  ['cg13-write-beat', G, 'Everyone is done', 'The engine beat: all ✓, a short pause before the stage.', 'cgwritebeat', P, ME, []],
  ['cg14-vote', G, 'The head-to-head: vote', 'Two anonymous answers as speech bubbles; tap the one you like; who has voted shows ✓.', 'cgvote', P, ME, []],
  ...(process.env.CLOCK_LAYOUT_TRIAL ? [
    ['cg14a-vote-top-clock', G, 'Vote clock trial: top status', 'Numeric phase clock above the prompt, no overlay.', 'cgvote', P, ME, [topVoteClock]],
  ] : []),
  ['cg15-vote-tap', G, 'The head-to-head: tapped', 'A rose marks your pick; the other bubble dims; change your mind by tapping it.', 'cgvote', P, ME, [click('[data-act=cg-vote][data-d="0"]'), 'WAIT:600']],
  ['cg16-voted', G, 'Voted, waiting', '', 'cgvoted', P, ME, []],
  ['cg17-vote-mine', G, 'Your answer is on stage', 'Authors do not vote: your bubble is tagged, the bar says sit tight.', 'cgvotemine', P, ME, []],
  ['cg18-show-roses', G, 'The show: roses land', 'Each vote flies onto its bubble with the voter face; the laugh meter fills from both ends.', 'cgshow', P, ME, ['WAIT:1900']],
  ['cg19-show-splat', G, 'The show: tomatoes on the loser', '', 'cgshowmid', P, ME, ['WAIT:900']],
  ['cg20-show-end', G, 'The show: authors unmasked', 'The loser first, then the winner with the crown and the points.', 'cgshowend', P, ME, ['WAIT:300']],
  ['cg21-sweep', G, 'Bravo: a clean sweep', 'Every vote on one side: the bonus stamp.', 'cgsweep', P, ME, ['WAIT:300']],
  ['cg22-jinx', G, 'Jinx: the same answer', 'Both wrote the same thing: no vote, no points.', 'cgjinx', P, ME, ['WAIT:300']],
  ['cg23-tie', G, 'Tie', '', 'cgtie', P, ME, ['WAIT:300']],
  ['cg24-board', G, 'The board after round 1', 'Points pop, totals roll, rows slide into the new order.', 'cgboard', P, ME, ['WAIT:900']],
  ['cg25-board-end', G, 'The board, settled', '', 'cgboardend', P, ME, ['WAIT:300']],
  ['cg26-fintro', G, 'Final intro', '', 'cgfintro', P, ME, ['WAIT:1300']],
  ['cg27-fwrite', G, 'Final: one prompt for everyone', '', 'cgfwrite', P, ME, []],
  ['cg28-fvote', G, 'Final: give your roses', 'Everyone’s answer; three roses to give; yours is greyed.', 'cgfvote', P, ME, []],
  ['cg29-fvote-sel', G, 'Final: roses given', 'All three placed: Throw roses lights up.', 'cgfvotesel', P, ME, []],
  ['cg30-fshow-mid', G, 'Final reveal: fewest roses first', '', 'cgfshowmid', P, ME, ['WAIT:300']],
  ['cg31-fshow-end', G, 'Final reveal: the most roses', '', 'cgfshowend', P, ME, ['WAIT:300']],
  ['cg32-end', G, 'The end: who steals the show', 'The crown, the ranking, the zinger of the night, the highlights open; Back to room.', 'cgend', P, ME, ['WAIT:300']],
  ['cg33-end-scroll', G, 'The end: scrolled', '', 'cgend', P, ME, [`document.querySelector('.cg-end').scrollTop = 9999`, 'WAIT:300']],
  ['cg34-max-vote', G, '10 players: the vote', '', 'cgmax', P, ME, []],
  ['cg35-max-show', G, '10 players: the show', '', 'cgmaxshow', P, ME, ['WAIT:300']],
  ['cg36-max-write', G, '10 players: writing, the faces', '', 'cgmaxwrite', P, ME, [click('[data-act=cg-send]'), 'WAIT:100']],
  ['cg37-max-fvote', G, '10 players: the final grid', 'Two columns of answers.', 'cgmaxf', P, ME, []],
  ['cg38-max-fshow', G, '10 players: the final reveal', '', 'cgmaxfshow', P, ME, ['WAIT:300']],
  ['cg39-max-end', G, '10 players: the end', 'The ranking in two columns.', 'cgmaxend', P, ME, ['WAIT:300']],
  ['cg43-write-kb', G, 'Writing with the keyboard up', 'Simulated keyboard (body.cg-kb, --cg-kb): no chip, a 2-line prompt, 🎲 and the counter inside the box edge, Send 8 px below the box.', 'cgwrite', P, ME, [type('Dinner, round one'), kb(290), 'WAIT:200']],
  ['cg44-vote-beat', G, 'Everyone has voted', 'The engine beat: all ✓ before the show.', 'cgvotebeat', P, ME, []],
  ['cg45-fvote-beat', G, 'Every rose is in', 'The engine beat in the final: all ✓ before the reveal.', 'cgfvotebeat', P, ME, []],
  ['cg40-min-vote', G, '3 players: one voter', '', 'cgmin', P, ME, []],
  ['cg41-min-show', G, '3 players: the show', 'One vote can not sweep.', 'cgminshow', P, ME, ['WAIT:300']],
  ['cg42-min-fvote', G, '3 players: the final, one rose', '', 'cgminf', P, ME, []],
  // the big screen
  ['cg50-tv-intro', GT, 'Round 1 intro', '', 'cgintro', T, TV, ['WAIT:1300']],
  ['cg51-tv-write', GT, 'Writing: who is done', '', 'cgwrite', T, TV, []],
  ['cg52-tv-vote', GT, 'The head-to-head', 'Big bubbles, the VS splash, the voters.', 'cgvote', T, TV, ['WAIT:900']],
  ['cg53-tv-roses', GT, 'The show: roses land', '', 'cgshow', T, TV, ['WAIT:1900']],
  ['cg54-tv-splat', GT, 'The show: tomatoes', '', 'cgshowmid', T, TV, ['WAIT:900']],
  ['cg55-tv-show-end', GT, 'The show: the winning author', 'The host laughs; the crown; the plate with the name and the points.', 'cgshowend', T, TV, ['WAIT:300']],
  ['cg56-tv-sweep', GT, 'Bravo', '', 'cgsweep', T, TV, ['WAIT:300']],
  ['cg56b-tv-sweep-big', GT, 'Bravo, the splash', 'The stamp at full size over the duel, before it settles onto the meter.', 'cgsweepbig', T, TV, ['WAIT:300']],
  ['cg57-tv-jinx', GT, 'Jinx', 'The host is shocked.', 'cgjinx', T, TV, ['WAIT:300']],
  ['cg58-tv-board', GT, 'The board', '', 'cgboardend', T, TV, ['WAIT:300']],
  ['cg59-tv-fwrite', GT, 'Final: the prompt for everyone', '', 'cgfwrite', T, TV, []],
  ['cg60-tv-fvote', GT, 'Final: the answers', '', 'cgfvote', T, TV, []],
  ['cg61-tv-fshow', GT, 'Final reveal', '', 'cgfshowend', T, TV, ['WAIT:300']],
  ['cg62-tv-end', GT, 'The end', '', 'cgend', T, TV, ['WAIT:300']],
  ['cg63-tv-max-show', GT, '10 players: the show', '', 'cgmaxshow', T, TV, ['WAIT:300']],
  ['cg64-tv-max-fvote', GT, '10 players: the final grid', '', 'cgmaxf', T, TV, []],
  ['cg68-tv-vote-beat', GT, 'Everyone has voted', '', 'cgvotebeat', T, TV, []],
  ['cg69-tv-fvote-beat', GT, 'Every rose is in', '', 'cgfvotebeat', T, TV, []],
  ['cg65-tv-max-fshow', GT, '10 players: final reveal', '', 'cgmaxfshow', T, TV, ['WAIT:300']],
  ['cg66-tv-max-board', GT, '10 players: the board', '', 'cgmaxboard', T, TV, ['WAIT:300']],
  ['cg67-tv-max-end', GT, '10 players: the end', '', 'cgmaxend', T, TV, ['WAIT:300']]
];
