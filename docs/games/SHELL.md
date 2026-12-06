# The shell (platform) after the port

What the shell is: `index.html`, `app.js` (landing, waiting room, phone and TV screens, Boom Brew's UI, sounds),
`style.css`, `demo.js` (the DEMO room), `games/index.js` (the game router), `server/` (the Worker) and `tools/build.mjs`.

## What changed (Dec 2026)

- **One brand.** `const BRAND = 'Bragsly'` in app.js (a page may set `window.BRAND`). The edition system is gone:
  no `editions.js`, no `?ed=`, no edition redirects, no per-edition labels. `index.html` loads one script list.
- **Four games.** `GAMES` / `ORDER` in app.js list Boom Brew (`brew`), Zingers, Odd One Out (`oddone`) and Palette.
  The landing shows them as four big cards (cover `art/<id>/cover.webp`, emoji if it is missing); the create dialog
  and the lobby switcher list the same four. No search, no "more games".
- **Game modules** register a UI on window. The shell looks them up by name with fallbacks
  (`ZingersUI`/`ChemGioUI`, `OddOneUI`/`SpyUI`, `PaletteUI`/`BangMauUI`) and routes `data-act="<prefix>-…"` clicks by the
  module's `.prefix` (defaults `cg`, `sp`, `bm`). They get `window.Arena` (av, backBtn, sfx, toast, tbar, ring,
  paint, …) and `window.CardTable` (confetti, slam, shake; now provided by app.js).
- **English everywhere** a player can see; no Vietnamese text left in the shell, Boom Brew, the server or the tests.
- **Removed:** friends' names, colours and photo avatars; KambuChia / Swish; poker (cheats, options, art, css hooks
  in the shell); the friends-only club (profiles page, trophies, `/api/club`, `/api/me`, `/api/swish*`, the `CLUB`
  Durable Object); `sounds/uno`; old emoji art tied to the old theme.
- **Local storage** keys are `bragsly-*` (me, cid, room, host, last, recent, sound, notify).
- **Look.** Indigo night palette (`--bg #17142b`, gold `#f2c14e`) instead of the red/gold one; Boom Brew cards have
  a copper frame with a family-coloured inner line.
- **Bots** added by the host have robot names (Beep, Boop, Robo, …). Demo bots use the engine's European names.

## Client: which server

`app.js`:

```js
const DEFAULT_SERVER = 'wss://bragsly.hainam2511.workers.dev';
const sameOrigin = /(^|\.)workers\.dev$|(^|\.)bragsly\.com$/.test(location.hostname);
SERVER = ?server=… || window.BRAGSLY_SERVER || (sameOrigin ? ws(s)://<this host> : DEFAULT_SERVER)
```

So the site served by the Worker (workers.dev or bragsly.com) talks to its own origin; anywhere else (localhost
preview, a static host) uses the deployed Worker. `?room=DEMO` never touches a server (demo.js).

## The Worker (`server/`)

- `server/src/index.js`: Worker `bragsly`. `/room/<CODE>` (WebSocket) goes to the `Room` Durable Object, one per code.
  `/api/health` answers `{ ok: true }`; any other `/api/*` is a JSON 404 (accounts come with M3). Every other path is
  the static site from `env.ASSETS`. Error messages are English.
- `server/wrangler.jsonc`:
  - `assets: { directory: "../dist", binding: "ASSETS", not_found_handling: "single-page-application",
    run_worker_first: ["/room/*", "/api/*"] }`, so static files are served without waking the Worker, and rooms and
    the API always reach it.
  - Durable Objects: only `ROOMS` → `Room`. Migrations are append-only: `v1` Room, `v2` Club (from the friends'
    site), `v3` deletes Club. If `bragsly` was never deployed, v2 and v3 cancel out; if it was, v3 cleans the Club up.

## The room protocol: quiet moves and blobs (Dec 2026, for Pass the Pencil)

Every view is per screen (`G.view(S, name)`), so private state (a hand, a role, an answer) already reaches only its owner.
Two opt-in additions keep bandwidth down when a game has heavy or chatty private data. A game that uses neither is untouched.

- **Quiet moves.** An engine may export `QUIET: ['draft', …]`, a list of move types. The router's `G.quiet(S, msg)` says
  whether a message is one (only during play). The server runs it through `G.act` as usual and it counts as activity (it
  resets the player's away clock, `S.wait`), then saves and stops: **no broadcast, no error back**, no bot step. Pass the
  Pencil sends a draft of the drawing or the text after each stroke (throttled), so at zero the engine has the page as it
  was; nobody else's phone hears about it.
- **Blobs.** A view may put large, rarely changing parts in `view.blobs = { id: value }` and point at them by id (Pass the
  Pencil: `task.prev.ink = 'prev'`, a reveal page's `ink = 'b3p1'`, the album's drawings). The engine still decides who
  sees what (a blob is only in the views that may see it). In `broadcast`, `unchanged(ws, v)` fingerprints each blob
  (FNV-1a of its JSON) and remembers, per socket, what that socket was last sent: a blob goes out only when it is new or
  changed; the ids the socket already holds are listed in `view.blobsKept` and their values left out. The memory is a
  `WeakMap` on the Durable Object instance: after hibernation or on a new socket everything is simply sent again.
  The client (`app.js`, `unblob`, called in `roomLink` for every state message) keeps one copy per socket and fills
  `view.blobs` back in, so a game's UI always sees whole blobs. demo.js and the shot harness pass views straight through
  (no `blobsKept`), which works unchanged.
- **Evidence:** `node test/server-smoke.mjs ws://127.0.0.1:8790` (the Pencil section: drafts reach nobody, drawings stay
  with their drawer until the reveal, a drawing crosses once and then travels as `blobsKept`); every game's sim; and a
  start / move / end round on the local server for every registered game (no game but Pencil produces a blob).

## Build and deploy

```sh
node tools/build.mjs                 # fills dist/ (git-ignored): index.html, app.js, style.css, demo.js,
                                     # games/{index.js,brew,zingers,oddone,palette}, art/{brew,brewcards,emoji,icons,
                                     # zingers,oddone,palette}, sounds/ — without src/ folders, *.py, *.md
cd server
npx wrangler deploy --dry-run --outdir <scratch dir>   # bundles (checked: ROOMS + ASSETS bindings)
npx wrangler deploy                  # the lead deploys
```

Local check: `cd server && npx wrangler dev --port 8799 --local`, then `node test/server-smoke.mjs ws://127.0.0.1:8799`
(passes: claim, privacy, Not Today window resolved by the alarm, reconnect, end game).

Cache-busting: `index.html` stamps every script and stylesheet with the same `?v=` (now `202612051900`); bump them
all together. Card art has its own `?v=` in `games/brew/cards.js`, covers in `COVER_V` in app.js.

## Tests

- `node test/brew-sim.js`: Boom Brew rules (6000 bot games and targeted tests).
- `test/shots.html` + `node test/shots.mjs <outdir> [http://localhost:5195]`: every UI state as PNG
  (`ONLY='<regex>'`, `SHOTS_PORT`, `PHW`/`PHH` for the phone size). Rows: the shell and Boom Brew in shots.mjs; the
  other games' rows in `test/rows/<game>.mjs`, their scenes in `test/scenes/<game>.js`.
- `node test/record.mjs <out.mp4>`: screencast recordings (`REC=brew|swipe|zingerstv|oddonephone|…`).
- `node test/server-smoke.mjs <ws url>`: the Worker end to end.
