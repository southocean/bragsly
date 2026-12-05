/* Odd One Out harness rigs. 7 at the table (2 Odd Ones Out + a Blank Mask); roles fixed so the shots are stable.
   Sofia is you (c0). Erik and Chloé are the Odd Ones Out, Lukas the Blank Mask. &n=12 adds five more guests.
   Scene sprec is the recording; spdesc is also used by the shell's q16-room-ingame row. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded } = rig;
  const XN = +new URLSearchParams(location.search).get('n');
  const SP_NAMES = ['Sofia', 'Marco', 'Erik', 'Amara', 'Lukas', 'Chloé', 'Mateo'];
  if (XN) ['Ingrid', 'Tomás', 'Yara', 'Oskar', 'Priya'].forEach(n => { if (SP_NAMES.length < XN) SP_NAMES.push(n); });
  // a phase's last move holds for a beat (BEAT_MS) before the next one starts: the rigs skip the beat unless asked to keep it
  const flush = () => { if (S.sp && S.sp.hold) Gm.tick(S, S.sp.deadline); };
  const A = (n, m, keep) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('oo scene:', n, JSON.stringify(m), e); if (!keep) flush(); };
  function spStart(roles) {
    Math.random = seeded(23); S.gameId = 'oddone'; claimAll(SP_NAMES); S.spOpts = { blank: 1, pack: 'food' }; Gm.start(S);
    const t = S.sp, R = Object.assign({ Erik: 'oddone', 'Chloé': 'oddone', Lukas: 'blank' }, roles || {});
    SP_NAMES.forEach(n => { t.roles[n] = R[n] || 'civ'; t.words[n] = t.roles[n] === 'oddone' ? t.pair[1] : t.roles[n] === 'blank' ? null : t.pair[0]; });
    t.order = SP_NAMES.slice(); S.events = [];
  }
  const spSee = () => { SP_NAMES.forEach(n => Gm.act(S, n, { type: 'seen' }, Date.now())); flush(); };
  const spSpk = () => Gm.needed(S)[0];
  function spSpeakTo(who) { let g = 0; while (S.sp.stage === 'desc' && spSpk() !== who && g++ < 20) A(spSpk(), { type: 'done' }); }
  function spVoteOut(x) { const al = S.players.filter(p => p.alive); al.forEach(p => A(p.name, { type: 'vote', target: p.name === x ? al.find(q => q.name !== x).name : x })); }
  function spMiss() { if (S.sp.stage === 'guess') A(S.sp.guess.who, { type: 'guess', text: 'Banana split' }); } // whoever is caught guesses wrong
  function spNext() { if (S.sp.stage === 'out') { S.sp.deadline = 1; Gm.tick(S, Date.now()); } }
  return {
    splobby: () => { claimAll(SP_NAMES); S.gameId = 'oddone'; S.events = []; },
    spsee: () => { spStart(); ['Erik', 'Amara', 'Mateo'].forEach(n => A(n, { type: 'seen' })); },
    spseeblank: () => { spStart({ Sofia: 'blank', Lukas: 'civ' }); },
    spdesc: () => { spStart(); spSee(); spSpeakTo('Erik'); },
    spdescme: () => { spStart(); spSee(); spSpeakTo('Sofia'); },
    spvote: () => { spStart(); spSee(); spSpeakTo('-'); ['Marco', 'Amara'].forEach(n => A(n, { type: 'vote', target: 'Erik' })); },
    // the beat: everyone has voted, the last Voted stamp shows, the tally comes in 900 ms
    spvotedall: () => { spStart(); spSee(); spSpeakTo('-'); const al = S.players.filter(p => p.alive); al.forEach(p => A(p.name, { type: 'vote', target: p.name === 'Erik' ? 'Amara' : 'Erik' }, true)); },
    spvoted: () => { spStart(); spSee(); spSpeakTo('-'); ['Marco', 'Amara', 'Sofia'].forEach(n => A(n, { type: 'vote', target: 'Erik' })); },
    sprevote: () => { spStart(); spSee(); spSpeakTo('-'); const v = { Sofia: 'Erik', Marco: 'Erik', Erik: 'Amara', Amara: 'Erik', Lukas: 'Amara', 'Chloé': 'Amara', Mateo: null }; Object.keys(v).forEach(n => A(n, { type: 'vote', target: v[n] })); },
    spoutcivil: () => { spStart(); spSee(); spSpeakTo('-'); spVoteOut('Amara'); },
    spoutspy: () => { spStart(); spSee(); spSpeakTo('-'); spVoteOut('Erik'); spMiss(); },
    spoutspyguess: () => { spStart(); spSee(); spSpeakTo('-'); spVoteOut('Erik'); },
    spguessme: () => { spStart({ Sofia: 'oddone', Erik: 'civ' }); spSee(); spSpeakTo('-'); spVoteOut('Sofia'); },
    spendspyguess: () => { spStart(); spSee(); spSpeakTo('-'); spVoteOut('Erik'); A('Erik', { type: 'guess', text: S.sp.pair[0] }); F.lobbyIn = 21000; },
    spguess: () => { spStart({ Sofia: 'blank', Lukas: 'civ' }); spSee(); spSpeakTo('-'); spVoteOut('Sofia'); },
    spguessother: () => { spStart(); spSee(); spSpeakTo('-'); spVoteOut('Lukas'); },
    spdead: () => { spStart(); spSee(); spSpeakTo('-'); spVoteOut('Sofia'); spNext(); spSpeakTo('Marco'); },
    spendciv: () => { spStart(); spSee(); spSpeakTo('-'); spVoteOut('Erik'); spMiss(); spNext(); spSpeakTo('-'); spVoteOut('Chloé'); spMiss(); spNext(); spSpeakTo('-'); spVoteOut('Lukas'); spMiss(); spNext(); F.lobbyIn = 21000; },
    spendspy: () => { spStart(); spSee(); ['Amara', 'Mateo', 'Marco'].forEach(x => { spSpeakTo('-'); spVoteOut(x); spNext(); }); F.lobbyIn = 21000; },
    // a long game at 12: Guests unmasked round after round until only one is left (use with &n=12)
    spend12: () => { spStart(); spSee(); let g = 0; while (S.phase === 'play' && g++ < 12) { const civ = S.players.filter(p => p.alive && S.sp.roles[p.name] === 'civ' && p.name !== 'Sofia'); if (!civ.length) break; spSpeakTo('-'); spVoteOut(civ[0].name); spNext(); } F.lobbyIn = 21000; },
    // recording: a short whole game, one Odd One Out (Erik)
    sprec: () => { spStart({ Sofia: 'civ', Lukas: 'civ', 'Chloé': 'civ' }); S.sp.nSpy = 1; S.sp.blank = 0; S.sp.deadline = Date.now() + 30000; }
  };
});
