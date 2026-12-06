/* Bragsly i18n (NAM-NGU D13): every player-visible string lives in a string table and is drawn with t('key', vars).
   - Tables: the shell's in strings.js, each game's in games/<id>/strings.js: I18N.add('<id>', { key: 'text' }) (English
     first; another language passes its code as the third argument).
   - Placeholders: {name} is filled in HTML-escaped (player names are safe); {=name} goes in raw (markup we built: an
     avatar, an icon, a card name in <b>). Whole sentences with placeholders, never glued pieces.
   - Plurals: a value can be { one: '…', other: '…' } (any CLDR form: zero, two, few, many); vars.n picks the form
     ('=2': '…' matches that exact number first).
   - Language: ?lang=xx or the saved setting (localStorage 'bragsly-lang'); English is the only language so far (LANGS).
   - ?lang=xx-long is the long-text pseudo-locale: English with every string about 40% longer and its vowels accented,
     so buttons and chips can be checked for wrapping and overflow (German and Finnish run that long). */
(function (root) {
  'use strict';
  const LANGS = { en: 'English' }; // the language setting offers these
  const TABLES = { en: {} };
  let want = 'en';
  try { want = new URLSearchParams(root.location.search).get('lang') || root.localStorage.getItem('bragsly-lang') || 'en'; } catch (e) { /* no window or storage */ }
  const LONG = want === 'xx-long';
  const lang = LANGS[want] ? want : 'en';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // add(ns, table[, lang]): the keys go in as '<ns>.<key>' ('' = the shell's own keys, no prefix)
  function add(ns, table, lng) {
    const T = TABLES[lng || 'en'] = TABLES[lng || 'en'] || {};
    Object.keys(table).forEach(k => { T[ns ? ns + '.' + k : k] = table[k]; });
  }
  let rules = null;
  function form(n) {
    try { rules = rules || new Intl.PluralRules(lang); return rules.select(n); } catch (e) { return n === 1 ? 'one' : 'other'; }
  }
  // the pseudo-locale: accented vowels in the text (never inside tags or {placeholders}), plus ~40% padding at the end
  const ACC = { a: 'á', e: 'é', i: 'í', o: 'ö', u: 'ü', A: 'Á', E: 'É', I: 'Í', O: 'Ö', U: 'Ü' };
  function longer(s) {
    let letters = 0;
    const out = s.split(/(<[^>]*>|\{=?\w+\})/).map(p => (p.charAt(0) === '<' || p.charAt(0) === '{') ? p : p.replace(/[A-Za-z]/g, c => { letters++; return ACC[c] || c; })).join('');
    const pad = Math.ceil(letters * 0.4);
    return pad ? out + ' ' + 'ļőñğ'.repeat(Math.ceil(pad / 4)).slice(0, pad) : out;
  }
  const missing = {};
  function raw(key) {
    let v = TABLES[lang] && TABLES[lang][key];
    if (v == null) v = TABLES.en[key];
    return v;
  }
  // vars(ns, fn): a game prepares the values of its own keys before they are filled in (Boom Brew turns card ids into
  // card names); fn(vars) returns the values to use
  const HOOK = {};
  function vars(ns, fn) { HOOK[ns] = fn; }
  function t(key, vars) {
    const ns = key.slice(0, key.indexOf('.'));
    if (HOOK[ns]) vars = HOOK[ns](vars || {});
    let v = raw(key);
    if (v == null) { if (!missing[key]) { missing[key] = 1; if (root.console) console.warn('i18n: missing string', key); } return key; }
    if (typeof v === 'object') { const n = +(vars && vars.n); v = v['=' + n] != null ? v['=' + n] : v[form(n)] != null ? v[form(n)] : v.other; }
    if (LONG) v = longer(v);
    return vars ? v.replace(/\{(=?)(\w+)\}/g, (m, r, k) => vars[k] == null ? m : r ? String(vars[k]) : esc(vars[k])) : v;
  }
  const has = key => raw(key) != null;
  // keysOf('brew.label.'): the key endings under a prefix (English table)
  const keysOf = pre => Object.keys(TABLES.en).filter(k => k.indexOf(pre) === 0).map(k => k.slice(pre.length));
  // msg(x): a message from an engine or the server, either a ready string (older engines, English: escaped) or
  // { k, p }: a string-table key and its values. Log lines, notices, errors and highlights all go through here.
  const msg = x => x == null ? '' : typeof x === 'string' ? esc(x) : x.k ? t(x.k, x.p) : '';
  // a game's own t(): its keys first, then the shell's
  const scope = ns => (key, vars) => t(has(ns + '.' + key) ? ns + '.' + key : key, vars);
  function setLang(l) { try { root.localStorage.setItem('bragsly-lang', l); } catch (e) { /* private mode */ } root.location.reload(); }

  const api = { t, msg, vars, keysOf, add, has, scope, lang, LANGS, LONG, setLang, form };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.I18N = api;
})(this);
