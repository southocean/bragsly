/* Editions: one codebase, two sites (docs/PIVOT.md).
   vn   = the friends' site as it has always been (Vietnamese names, club photos, every game).
   intl = the international site: English first, no club photos, no gambling or Vietnamese card games.
   The page's edition comes from <meta name="edition" content="intl">: intl.html carries it (written from index.html by
   tools/build-intl.mjs); ?ed=intl or ?ed=vn overrides it for a test page. Load this before every other script. */
(function (root) {
  'use strict';
  const EDITIONS = {
    // url: where the edition's site lives, relative to this page or absolute. Phase 1: both on the same site.
    // Phase 2 (own domain): intl.url = 'https://<domain>/', vn.url = 'https://southocean.github.io/bubble-arena/'.
    vn: { id: 'vn', url: './', lang: 'vi', brand: 'Bubble Arena', people: true, games: null }, // null = every game
    intl: {
      id: 'intl', url: 'intl.html', lang: 'en', brand: 'Bragsly', // bragsly.com (Nam, 5 Dec 2026)
      people: false,
      // Out of the international edition (PIVOT.md): gambling, Vietnamese card games, 2-player abstracts.
      // The launch set narrows this further once the triage is in.
      skip: ['baucua', 'poker', 'tienlen', 'sam', 'tala', 'oanquan']
    }
  };
  function pick() {
    let id = 'vn';
    try {
      const m = root.document && root.document.querySelector('meta[name="edition"]');
      if (m && EDITIONS[m.content]) id = m.content;
      const q = new URLSearchParams(root.location.search).get('ed');
      if (q && EDITIONS[q]) id = q;
    } catch (e) { /* not a browser page */ }
    return EDITIONS[id];
  }
  const ED = pick();
  // Is this game in the edition?
  ED.has = g => !(ED.skip && ED.skip.indexOf(g) >= 0) && (!ED.games || ED.games.indexOf(g) >= 0);
  // t(table, key, params): a string from a { vi: {...}, en: {...} } table in the page's language (falls back to English,
  // then to the key). {name} placeholders are filled from params. Tables are per game (games/<id>/strings.js) or shell.
  ED.t = (table, key, params) => {
    const s = (table && ((table[ED.lang] && table[ED.lang][key]) ?? (table.en && table.en[key]))) ?? key;
    return params ? String(s).replace(/\{(\w+)\}/g, (m, k) => params[k] != null ? params[k] : m) : s;
  };
  root.EDITION = ED;
  root.EDITIONS = EDITIONS;
})(typeof window !== 'undefined' ? window : globalThis);
