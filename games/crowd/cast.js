/* Crowd Pleaser: the default CAST (docs/games/crowd.md "Cast config"). Pure data: the engine reads these keys and has no
   other idea of what game it is running. Other casts (Ludo, Snakes and Ladders ...) are other objects of the same shape;
   test/crowd-sim.js keeps two as fixtures to prove the engine needs nothing more.
   Space names are string keys (space.<name>); card names are keys (card.<id>); the engine never writes text.

   Keys
     id        cast id
     board     { type: 'ring' | 'line' | 'seat', n: spaces, grid: cells a side, stagger?: pieces start spread evenly round the ring in turn order; the first player starts on the Station }
                 ring  one lap that never ends; every piece starts at progress 0 (space 0)
                 line  one path from space 0 to space n-1 (the last space ends it)
                 seat  per-seat paths: cast.path(slot) = space indices from the entry to home; cast.slots[nPlayers] = the slots used
     spaces    [{ kind, name, x, y, safe?, ... }]   kinds: pitch payday pot fine bonus card jump safe home entry none
                 pitch   { price, tip, group }          payday { n, pass: pays on passing too }   pot { pot }
                 fine    { n, pot: name | null }        bonus { n }     card { deck }     jump { to }
     pieces    { each: n per player, yard: pieces start off the board, enterOn: [rolls that bring one on] }
     over      what a roll past the last space does on a line / seat path: 'bounce' | 'clamp' (stop on the last space) | 'stay' / 'exact' (the piece can't move)
     money     { on, start, late?: extra coins per place in the turn order } | null          pitch { groupMul, upMul }  (tips x groupMul if you own the group, x upMul with a crowd)
     dice      { modes: [{ id, faces }] }    more than one mode = a pace choice before the roll
     pots      { name: { start, reset } }    decks { name: [{ id, fx, n?, kind? }] }
     bump      { mode: 'back' | 'yard', n } | null     (a space with safe: true, or kind safe / entry, never bumps)
     end       { rounds: { full: { 2: 34, 3: 30, 4: 28, 5: 26, 6: 18, 7: 15, 8: 13 }, short: { 2: 23, 3: 20, 4: 19, 5: 17, 6: 12, 7: 10, 8: 9 } } | null, bust: 'turn' | 'round' | false, finish: 'any' | null }
     winner    'worth' (coins + pitches + crowds) | 'first' (the finisher, then by progress)
     extra     rolls that roll again: [faces]   (optional)
   Card fx: gain, rivalsPay, allPot, payPot, gotoKind, again, back, freeAhead, swap, poorerPay, perPitch */
(function (root) {
  'use strict';
  const ringXY = (n, g) => { const out = [], m = g - 1; let x = 0, y = m;
    for (let i = 0; i < n; i++) { out.push({ x, y }); if (y > 0 && x === 0) y--; else if (y === 0 && x < m) x++; else if (x === m && y < m) y++; else x--; }
    return out; };
  const P = (name, group, price, tip) => ({ kind: 'pitch', name, group, price, tip });
  const W = () => ({ kind: 'card', name: 'word', deck: 'street' });
  const raw = [
    { kind: 'payday', name: 'station', n: 5, pass: true, safe: true },
    P('busStop', 'A', 2, 1), P('bakery', 'A', 2, 1), W(), P('flowerStall', 'B', 3, 1),
    { kind: 'pot', name: 'fountain', pot: 'fountain', safe: true },
    P('libraryS', 'B', 3, 1), P('clockTower', 'C', 4, 2), W(), P('oldBridge', 'C', 4, 2),
    { kind: 'fine', name: 'permit', n: 2, pot: 'fountain', safe: true },
    P('marketHall', 'D', 5, 2), P('cafeTerrace', 'D', 5, 2), W(), P('museumS', 'E', 6, 3),
    { kind: 'bonus', name: 'bandstand', n: 2, safe: true },
    P('operaS', 'E', 6, 3), W(), P('arcade', 'F', 7, 4), P('townHall', 'F', 7, 4)
  ];
  const xy = ringXY(20, 6);
  const cast = {
    id: 'crowd',
    board: { type: 'ring', n: 20, grid: 6, stagger: true },
    spaces: raw.map((sp, i) => Object.assign({}, sp, xy[i])),
    pieces: { each: 1, yard: false },
    money: { on: true, start: 14, late: 0.17 },
    pitch: { groupMul: 2, upMul: 2 },
    dice: { modes: [{ id: 'stroll', faces: [1, 2, 2, 3, 3, 4] }, { id: 'dash', faces: [3, 4, 5, 6, 7, 8] }] },
    pots: { fountain: { start: 2, reset: 0 } },
    decks: { street: [
      { id: 'coach', fx: 'gain', n: 3 }, { id: 'party', fx: 'rivalsPay', n: 1 }, { id: 'rain', fx: 'allPot', n: 1, pot: 'fountain' },
      { id: 'string', fx: 'payPot', n: 2, pot: 'fountain' }, { id: 'shortcut', fx: 'gotoKind', kind: 'pot' }, { id: 'encore', fx: 'again' },
      { id: 'movedOn', fx: 'back', n: 2 }, { id: 'freeSpot', fx: 'freeAhead', n: 2 }, { id: 'swapSpots', fx: 'swap' },
      { id: 'busyMorning', fx: 'gotoKind', kind: 'payday' }, { id: 'lostHat', fx: 'poorerPay', n: 1 }, { id: 'fanMail', fx: 'perPitch', n: 1 }
    ] },
    bump: { mode: 'back', n: 3 },
    end: { rounds: { full: { 2: 34, 3: 30, 4: 28, 5: 26, 6: 18, 7: 15, 8: 13 }, short: { 2: 23, 3: 20, 4: 19, 5: 17, 6: 12, 7: 10, 8: 9 } }, bust: 'round', finish: null },
    winner: 'worth'
  };
  cast.ringXY = ringXY;
  if (typeof module !== 'undefined' && module.exports) module.exports = cast; else root.CrowdCast = cast;
})(this);
