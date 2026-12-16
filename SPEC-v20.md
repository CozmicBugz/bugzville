# BugzVille v2.0.0 spec — LPC sprites in My Rooms (frozen 2026-12-15)

## Problem
v1.9.0 replaced town-canvas people with LPC pixel sprites, but My Rooms
(`home.html` + `script.js` + `rooms.css`) still renders Jake (`#avatar`),
Mia (`#npc`), Leo (`#npcLeo`) and Ash (`#pet`) as flat CSS shapes.
The two halves of the game don't match.

## Build
- Jake, Mia, Leo and Ash in My Rooms render as the same LPC sprites as
  town, reusing the existing `assets/lpc/` sheets. No new downloads,
  no new licences (CREDITS.md already covers these files).
- Renderer mirrors town's `lpcSpec`/`lpcLayers` layer order
  (body → legs → shoes → torso → head → hair), composited once per
  character into a cached 576×320 sheet on a `<canvas>` inside each
  existing host element; `image-rendering: pixelated`, integer-friendly
  scaling, no stretching.
- Looks match town:
  - Mia = town resident look: female, skin s0, long hair h1, pink tee c0.
  - Leo = town resident look: male, skin s2, plain hair h0, teal tee c2.
  - Ash = `assets/lpc/ash.png` dog, right-facing standing frame
    (rooms Ash has always been a side profile).
  - Jake = male; skin/hair/hair-style read from the town save
    (`yoville-save-v1` player) when present, else town defaults
    (s0/h0/classic). His shirt follows the existing rooms outfit state
    (`save.outfit` / `OUTFITS`, Wardrobe cycling) mapped to the nearest
    town garment colour: Everyday → c7 (white), Sunny Yellow → c3,
    Galaxy Purple → c1, Forest Green → c2. All four variants preload so
    cycling is instant.
- Walk animation: rooms click-to-move already transitions Jake and adds
  a `.walking` class — during it, Jake plays the LPC walk cycle facing
  left/right by travel direction, then settles front-facing. Idle gets
  a gentle bob. Mia/Leo/Ash stand front/side with the same idle bob.
- Everything else unchanged: name tags, shadows, click behaviours
  (talk Mia/Leo, pet Ash, Wardrobe), chat bubble, movement/positioning,
  room themes, rooms (Living/Bedroom/Yard/Kitchen), decorate mode,
  shop, quests, shared wallet.
- Fallback: the CSS figures stay in the DOM and visible until every
  sprite layer for that character has loaded successfully; only then
  does the host get `.sprited` and the CSS figure hide. A failed sheet
  leaves the old figure showing — never invisible people. An outfit
  whose sheet fails keeps the previous sprite (CSS class still cycles).
- Save keys unchanged (`yoworld-save`, `yoworld-wallet`, `yoworld-theme`,
  town `yoville-save-v1` read-only here). Package name/appId unchanged.
  Version → 2.0.0, README history entry.

## Verification (one check pass)
Electron under xvfb, `show: true`, fresh profile. Zero console errors.
Exercise: My Rooms loads with sprited Jake/Mia/Leo/Ash (canvas pixel
check, not just classes); Wardrobe cycle changes Jake's sprite pixels;
clicking Mia/Leo/Ash fires their bubble/toast; theme switch + Kitchen
switch keep sprites; click-to-move moves Jake; a second load with
`assets/lpc/` requests blocked shows the CSS fallback figures.
Max 2 screenshots (`screenshots/screenshot-v20-rooms.png`,
`screenshots/screenshot-v20-outfit.png`), eyeballed before claiming done.
