// node tools/watcher/test.mjs — offline checks of the parsers and scoring.
import assert from 'node:assert/strict';
import { parseBga, fit, momentum, group, analyse, parseBggHot, parseBggThings, bggFit } from './lib.mjs';

const now = Date.parse('2026-12-05T12:00:00Z');
const G = (o = {}) => ({ id: 1, slug: 'x', name: 'X', status: 'public', premium: false, played: 5000, recent: 300, trend: 5, published: '2026-06-01', beta: null, players: [3, 4, 5, 6], minutes: 20, bgg: 9, tags: ['Casual games', 'Party game', 'Bluffing'], ...o });

// parseBga: arrays nested inside a bigger page, strings containing brackets and escaped quotes
const page = `<script>var x={"user":1,"game_list":[{"id":7,"name":"kit","display_name_en":"Kit [beta] \\"K\\"","status":"public","premium":true,"games_played":10,"games_played_recent":3,"audience_trend":1.5,"published_on":"2026-01-02","beta_on":null,"player_numbers":[2,3,4,5],"average_duration":15,"bgg_id":42,"tags":[[25,0],[205,1]]},{"id":8,"name":"dev","status":"alpha","tags":[]}],"game_tags":[{"id":25,"name":"Party game"},{"id":205,"name":"Bluffing"}],"z":2};</script>`;
const parsed = parseBga(page);
assert.equal(parsed.length, 1, 'alpha games are dropped');
assert.deepEqual(parsed[0].tags, ['Party game', 'Bluffing']);
assert.equal(parsed[0].name, 'Kit [beta] "K"');
assert.equal(parsed[0].bgg, 42);
assert.throws(() => parseBga('<html></html>'), /game_tags|game_list/);

// fit: our lane only
assert.equal(fit(G()).ok, true);
assert.equal(fit(G()).lane, 'party');
assert.equal(fit(G({ tags: ['For core gamers'] })).ok, false);
assert.equal(fit(G({ tags: ['Classic', 'Cards'] })).ok, false, 'public-domain classics have no publisher');
assert.equal(fit(G({ minutes: 60 })).ok, false);
assert.equal(fit(G({ players: [1, 2] })).ok, false);
assert.equal(fit(G({ tags: ['Cards', 'Drafting'] })).lane, 'light strategy');
assert.ok(fit(G({ tags: ['Party game', 'Good on mobile'] })).score < fit(G({ tags: ['Party game'] })).score, 'already good on BGA mobile = smaller gap');

// momentum and groups
assert.equal(momentum(G({ recent: 30, trend: 99 }), null, now).trend, null, 'trend ignored under 50 recent plays');
assert.equal(momentum(G({ recent: 300 }), { recent: 200 }, now).growth, 0.5);
assert.equal(momentum(G({ recent: 100 }), { recent: 200 }, now).falling, true);
assert.equal(group(G({ recent: 5000 }), momentum(G(), null, now)), 'big');
assert.equal(group(G(), momentum(G(), null, now)), 'pitch');
assert.equal(group(G({ recent: 20, published: '2026-11-01', trend: null }), momentum(G({ recent: 20, published: '2026-11-01', trend: null }), null, now)), 'watch');
const old = G({ published: '2018-01-01', trend: -6 });
assert.equal(group(old, momentum(old, null, now)), null, 'old and falling: not shown');

const res = analyse([G({ id: 1 }), G({ id: 2, recent: 900, name: 'Y' }), G({ id: 3, tags: ['For core gamers'] })], [], now);
assert.deepEqual(res.pitch.map(g => g.id), [2, 1], 'ranked by score, out-of-lane games dropped');

// BoardGameGeek XML
const hot = parseBggHot('<items termsofuse="x"><item id="111" rank="1"><thumbnail value="t"/><name value="Fox &amp; Hound"/><yearpublished value="2026"/></item><item id="222" rank="2"><name value="B"/></item></items>');
assert.deepEqual(hot.map(h => [h.bgg, h.rank, h.name]), [[111, 1, 'Fox & Hound'], [222, 2, 'B']]);
const things = parseBggThings(`<items><item type="boardgame" id="111"><name type="primary" sortindex="1" value="Fox &amp; Hound"/><name type="alternate" value="Alt"/><minplayers value="3"/><maxplayers value="8"/><playingtime value="20"/><link type="boardgamepublisher" id="5" value="Tiny Co"/><statistics page="1"><ratings><usersrated value="1500"/><ranks><rank type="subtype" id="1" name="boardgame" value="812"/></ranks><owned value="4000"/><wishing value="900"/><averageweight value="1.4"/></ratings></statistics></item></items>`);
assert.equal(things[0].name, 'Fox & Hound');
assert.deepEqual([things[0].maxPlayers, things[0].owned, things[0].wishing, things[0].weight, things[0].rank, things[0].publishers[0]], [8, 4000, 900, 1.4, 812, 'Tiny Co']);
assert.equal(bggFit(things[0]).ok, true);
assert.equal(bggFit({ weight: 3.2 }).ok, false);

console.log('watcher tests: all passed');
