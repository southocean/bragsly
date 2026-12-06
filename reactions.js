/* Reactions (NAM-NGU D14): the keys the room passes along. Shared by the page (app.js draws the tray and the floats) and the
   server (it only lets these keys through). Emoji are the device's own standard emoji; phrases are drawn as text chips
   from the string table (strings.js: 'rx.<key>'), so they translate. 'wave' is never sent: every screen floats it by
   itself when a player joins the room. */
(function (root) {
  'use strict';
  const EMOJI = { laugh: '😂', clap: '👏', wow: '😮', cry: '😭', rage: '😡', fire: '🔥', love: '❤️', eyes: '👀', think: '🤔', pray: '🙏', party: '🎉', grimace: '😬' };
  const PHRASES = ['gg', 'nice', 'oops', 'wp', 'hurry', 'rematch', 'noway'];
  const LOCAL = { wave: '👋' }; // shown, never sent
  const KEYS = Object.keys(EMOJI).concat(PHRASES);
  const api = { EMOJI, PHRASES, LOCAL, KEYS, ok: k => KEYS.indexOf(k) >= 0 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Reactions = api;
})(this);
