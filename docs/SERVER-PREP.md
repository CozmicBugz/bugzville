# BugzVille server prep

Owner of this lane: Ren. Asked for by Bugz on 2026-12-23 ("prep for nas
hosted server"). This is prep only: a plan, a small server that really
runs, and notes for running it on a NAS. Nothing is deployed and no game
file is touched.

## Where the game is today

Read from bugzville main `73aeaff` (v2.13.0) and rechecked at `ea185a7`
(v2.14.0, the NPC removal):

- Electron app, plain HTML/CSS/JS, no build step. README says "no server":
  everything is local.
- The save is in localStorage (`yoville-save-v1`, with the older
  `yoworld-*` keys read as fallbacks). **The server never touches saves and
  none of those keys or ids change.**
- The town player is `player = { x, y, tx, ty, ... }` in `game.js`, with
  `x`/`y` as fractions of the stage (0 to 1), a `face` of
  up/down/left/right, and an `action` of sit/wave/dance/sleep.
- The current screen is `S.place` (downtown, park, beach, ...).
- The renderer has no Node access (`contextIsolation` on) and no
  Content-Security-Policy tag, so the page can open a plain browser
  `WebSocket` with no change to `main.js` or `preload.js`.

## What the server is

A relay for one shared town room:

1. A player connects and says hello (name + look + where they stand).
2. The server tells them who is already there and tells everyone else they
   arrived.
3. When a player moves, everyone else hears it on the next tick (10 times a
   second).
4. When a player leaves, drops or goes silent, everyone else is told.

It keeps nothing on disk and owns nothing in the game. If the server is
off, the game is exactly the single-player game it is now.

One room, with a `place` tag per player: a client only draws the players
whose `place` matches the screen it is on. That keeps "single town room"
true while the game still has several screens, and it does not hard-code
the list of places, which is changing in the town rework.

Messages are in `server/PROTOCOL.md`. Shape is provisional until the game side
agrees.

## What is built and checked (0.1.0)

- `server/server.js` + `server/protocol.js`: Node 18+ and one dependency (`ws`).
- Join, leave (polite / dropped / timeout / kicked), position broadcast,
  heartbeat, `/health`, clean shutdown on SIGTERM.
- Guards: player cap, message size cap, flood limit, input validation,
  optional Origin allow-list, name cleaning.
- `npm test`: starts the real server as its own process and drives it with
  real WebSocket clients.
- `test/planted-bugs.sh`: breaks the server on purpose, one thing at a
  time, and confirms the tests go red.
- `tools/debug-client.html`: a bare test page (dev only, not the game).
  Two tabs of it were driven in real Chromium and Firefox on the build box
  (10 of 10 checks in each). That driver script is not in the repo because
  it depends on that box's browser install.

## What is NOT proven

- Never run on an actual NAS, in Docker, or on any machine but the build box.
- Never connected to the real game. The game has no client code yet.
- Only tested on localhost: no real network lag, no Wi-Fi drops, no two
  machines.
- Only Node 24 was available to test with. Node 18 and 20 are expected to
  work (nothing newer is used) but were not run.
- Load: tested with a handful of players, not 32.
- Internet exposure (TLS, reverse proxy) is described in `server/NAS-RUN-NOTES.md` but
  not set up or tested.

## Phases after this (none started, each needs a go)

1. **Client hook in the game** (game side). A small `net.js`: connect,
   send `hello` from the save's player, send `move` when the local player's
   target/face/action/place changes, keep a map of remote players and draw
   them with the existing avatar draw call. Off by default behind a
   "Play online" setting holding the server address. New source file must
   go into `package.json` build files or the packaged app ships without it.
2. **LAN test**: server on the NAS, two machines on the home network.
3. **Chat**: a `chat` message with length cap and rate limit, shown in the
   existing speech bubbles.
4. **Shared building**: only once the grid Build Mode data shape is
   settled. The server would then need to own that state and save it to
   disk (one JSON file on a NAS volume is enough at this size).
5. **Outside the house**: only if friends beyond the LAN should join. Needs
   TLS (`wss://`), an Origin allow-list, and some form of join code. A
   private mesh VPN is the lower-risk way to do this than opening a port.

## Decisions I made (say the word to change any)

- One dependency (`ws`), no framework. Small enough to read in one sitting.
- JSON text, not binary. At 10 updates a second and 32 players it is tiny.
- Positions are trusted from the client and only clamped. No cheating
  protection: this is a cozy town among friends, not a competitive game.
- Default port 8787.
- Cap 32 players by default.
- Remote players are identified by a server id per connection. No accounts,
  no passwords, nothing personal stored.

## Settled with the game side (Ryze, 2026-12-23)

- Placement: a new top-level `server/` folder plus `docs/SERVER-PREP.md`,
  on a `ren/` branch, touching no game file. Keep `server/` out of the
  Electron `build.files` list so it never ships inside the game.
- Her work is in the client files (`game.js`, `index.html`, `home.html`,
  assets). The server work stays off those, so the branches cannot collide.
- Message shape: nothing was locked. `server/PROTOCOL.md` is the contract and the
  client follows it. Her sketch used `type`/`pos`/`dir`/`scene`; this
  contract uses `t`/`move`/`face`/`place` because `face` and `place` are
  the names the game code already uses (`a.face`, `S.place`), and sends
  only the players who moved instead of the whole list every time. Her
  point that the scene matters (town vs home lot vs interiors) is covered
  by `place`.

## Still open

1. After the NPC removal and grid Build Mode, are `face` and `action`
   still the right names and values, and is `x`/`y` still 0 to 1 on every
   screen including the new grid build areas?
2. Home lots: is each player's home its own `place` id (for example
   `home-<id>`) so visitors can stand in it? The server already accepts
   any id of that form.
