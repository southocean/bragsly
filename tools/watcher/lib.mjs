// Market watcher: pure functions (parse, fit, momentum, groups). No network here; see watch.mjs.

const DAY = 86400000;

// BGA's public game page embeds the whole catalogue as JSON ("game_list") plus tag names ("game_tags").
export function parseBga(html) {
  const take = key => {
    const i = html.indexOf(`"${key}":[`);
    if (i < 0) throw new Error(`BGA page has no "${key}" (page format changed?)`);
    const start = i + key.length + 3; // the "[" after "key":
    let depth = 0, inStr = false, esc = false;
    for (let k = start; k < html.length; k++) {
      const c = html[k];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true; else if (c === '[' || c === '{') depth++; else if ((c === ']' || c === '}') && --depth === 0) return JSON.parse(html.slice(start, k + 1));
    }
    throw new Error(`BGA "${key}" is cut off`);
  };
  const tags = Object.fromEntries(take('game_tags').map(t => [t.id, t.name]));
  return take('game_list').filter(g => g.status === 'public' || g.status === 'beta').map(g => ({
    id: g.id, slug: g.name, name: g.display_name_en || g.name, status: g.status, premium: !!g.premium,
    played: g.games_played || 0, recent: g.games_played_recent || 0, trend: typeof g.audience_trend === 'number' ? g.audience_trend : null,
    published: g.published_on || null, beta: (g.beta_on || '').slice(0, 10) || null,
    players: g.player_numbers || [], minutes: g.average_duration || null, bgg: g.bgg_id || null,
    tags: (g.tags || []).map(t => tags[t[0]]).filter(Boolean),
  }));
}

// The lane we build for: party through light strategy, short, 3+ players, playable on a phone.
const PHONE_MECH = ['Bluffing', 'Push your luck', 'Voting', 'Roles', 'Communication', 'Team', 'Word games', 'Speed', 'Hand management', 'Drafting', 'Player elimination', 'Cooperative'];
const PARTY_MECH = ['Party game', 'Communication', 'Word games', 'Voting', 'Bluffing', 'Speed'];

export function fit(g) {
  const has = t => g.tags.includes(t), max = Math.max(0, ...g.players);
  if (has('Classic')) return { ok: false, why: 'public-domain classic: no publisher' };
  if (has('For core gamers')) return { ok: false, why: 'for core gamers' };
  if (has('Abstract games') && !has('Party game')) return { ok: false, why: 'abstract' };
  if (g.minutes && g.minutes > 45) return { ok: false, why: `${g.minutes} min` };
  if (max < 3) return { ok: false, why: 'max 2 players' };
  let s = 1; const why = [];
  if (has('Party game')) { s += 0.5; why.push('party game'); }
  if (has('Casual games') || has('Family')) { s += 0.3; why.push('casual'); }
  if (max >= 6) { s += 0.3; why.push(`up to ${max} players`); }
  const mech = PHONE_MECH.filter(has);
  if (mech.length) { s += Math.min(0.6, 0.2 * mech.length); why.push(mech.slice(0, 3).join(', ').toLowerCase()); }
  if (has('Good on mobile')) { s -= 0.2; why.push('BGA already good on mobile'); }
  return { ok: true, score: +s.toFixed(2), lane: PARTY_MECH.some(has) ? 'party' : 'light strategy', why };
}

export function ageDays(g, now) {
  const d = g.status === 'beta' ? g.beta : g.published;
  return d ? Math.floor((now - Date.parse(d + 'T00:00:00Z')) / DAY) : null;
}

// prev = the same game in an earlier snapshot (or undefined). BGA's own trend is noisy at low volume.
export function momentum(g, prev, now) {
  const age = ageDays(g, now);
  const trend = g.recent >= 50 && g.trend !== null ? g.trend : null;
  const growth = prev && prev.recent ? (g.recent - prev.recent) / Math.max(prev.recent, 20) : null;
  const rising = (growth !== null && growth > 0.2) || (trend !== null && trend > 2);
  const falling = (growth !== null && growth < -0.2) || (growth === null && trend !== null && trend < -2);
  return { age, trend, growth: growth === null ? null : +growth.toFixed(2), rising, falling, fresh: age !== null && age <= 365 };
}

export const BIG = { recent: 1000, played: 1e6 };

export function group(g, m) {
  if (g.recent >= BIG.recent || g.played >= BIG.played) return 'big';
  if (g.recent >= 100 && !m.falling && (m.rising || m.fresh)) return 'pitch';
  if (g.recent >= 5 && (g.status === 'beta' || (m.age !== null && m.age <= 180))) return 'watch';
  return null;
}

export function rank(g, f, m) {
  const vol = Math.log10(10 + g.recent);
  const lift = m.growth !== null ? 1 + Math.max(-0.5, Math.min(m.growth, 2)) / 2 : m.trend !== null ? 1 + Math.max(-5, Math.min(m.trend, 20)) / 40 : 1;
  return +(f.score * vol * lift * (m.fresh ? 1.2 : 1)).toFixed(3);
}

export function analyse(games, prevGames, now) {
  const prev = new Map((prevGames || []).map(g => [g.id, g]));
  const out = { pitch: [], watch: [], big: [] };
  for (const g of games) {
    const f = fit(g); if (!f.ok) continue;
    const m = momentum(g, prev.get(g.id), now), grp = group(g, m);
    if (grp) out[grp].push({ ...g, fit: f, m, score: rank(g, f, m) });
  }
  for (const k in out) out[k].sort((a, b) => b.score - a.score);
  return out;
}

// --- BoardGameGeek XML API2 (needs a registered application token) ---
const attr = (s, tag, a = 'value') => { const m = s.match(new RegExp(`<${tag}\\b[^>]*\\b${a}="([^"]*)"`)); return m ? m[1] : null; };
const unxml = s => s && s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

export function parseBggHot(xml) {
  return [...xml.matchAll(/<item\b[^>]*\bid="(\d+)"[^>]*\brank="(\d+)"[^>]*>([\s\S]*?)<\/item>/g)].map(([, id, r, body]) => ({
    bgg: +id, rank: +r, name: unxml(attr(body, 'name')), year: +attr(body, 'yearpublished') || null,
  }));
}

export function parseBggThings(xml) {
  return [...xml.matchAll(/<item\b[^>]*\bid="(\d+)"[^>]*>([\s\S]*?)<\/item>/g)].map(([, id, b]) => ({
    bgg: +id, name: unxml((b.match(/<name type="primary"[^>]*value="([^"]*)"/) || [])[1] || null),
    minPlayers: +attr(b, 'minplayers') || null, maxPlayers: +attr(b, 'maxplayers') || null, minutes: +attr(b, 'playingtime') || null,
    rated: +attr(b, 'usersrated') || 0, weight: +attr(b, 'averageweight') || null, owned: +attr(b, 'owned') || 0, wishing: +attr(b, 'wishing') || 0,
    rank: +((b.match(/<rank\b[^>]*name="boardgame"[^>]*value="(\d+)"/) || [])[1]) || null,
    publishers: [...b.matchAll(/<link type="boardgamepublisher"[^>]*value="([^"]*)"/g)].map(x => unxml(x[1])).slice(0, 3),
  }));
}

export function bggFit(t) {
  if (t.weight && t.weight > 2.5) return { ok: false, why: `weight ${t.weight.toFixed(1)}` };
  if (t.minutes && t.minutes > 45) return { ok: false, why: `${t.minutes} min` };
  if (t.maxPlayers && t.maxPlayers < 3) return { ok: false, why: 'max 2 players' };
  return { ok: true };
}
