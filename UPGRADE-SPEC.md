# BugzVille Upgrade Spec — frozen 2026-12-15 (Jacob's spec + phase plan)

## Jacob's spec (verbatim)

> Take my existing 'BugzVille' web game prototype (featuring the left sidebar for Map/Shop/Quests, center canvas, right sidebar for Nearby players/Chat, and bottom GO TO bar) and upgrade it into a rich, cozy social-sim web game inspired classic YoVille / YoWorld. Keep my clean pastel UI structure, and implement the following upgrades:
>
> 1. **Isometric Room & Town Perspective**
>    • Upgrade the flat 2D street view into a 2.5D isometric view (diamond-tile floor grid with two back walls) for player homes, the Café, the Market, and the Club.
>    • Allow the player avatar (and their pet, Ash) to walk smoothly along the isometric grid using click-to-move with basic pathfinding around furniture.
> 2. **Interactive 'My Home' & Furniture Decorating**
>    • Make the Decorate button functional inside 'My Home' and 'My Rooms'.
>    • Add an inventory drawer at the bottom when decorating so players can drag, drop, rotate (4 directions), and store furniture items purchased from the Shop (sofas, tables, lamps, rugs, wallpaper, and flooring).
>    • Save room layouts, coin balances, and inventory to localStorage (or a database if connected).
> 3. **Avatar Customization (Closet) & Emotes**
>    • Build out the Closet tab so players can customize their avatar's hair, skin tone, outfits, and accessories bought from the Market/Shop.
>    • Add visual speech bubbles above characters' heads when they type in Town Chat, plus floating emote animations (hearts, waves, dancing) when clicking the Wave button or right-clicking an avatar.
> 4. **Living NPCs & Mini-Jobs (Economy Loop)**
>    • Give the 'Nearby' characters (Mia, Leo, Asher, Nora, Pip) simple AI routines—walking between buildings, sitting on chairs, and occasionally chatting or waving back when greeted.
>    • Add quick work shifts / mini-games inside the Café (serving coffee) and Bank (collecting daily allowance) so players can earn coins to buy new clothes, cars from the Car Lot, and house upgrades.

## Hard constraints (standing rules)

- NEVER rename/change save keys `yoville-save-v1`, `yoworld-save`, `yoworld-wallet`, `yoworld-theme`, or package.json `name`/`appId`. New data = new fields inside existing save objects, or new keys.
- Max 2 screenshots per version; one verification pass per version (Electron under xvfb, fresh userData profile, zero console errors, screenshots eyeballed).
- Each phase ships as its own version + commit + README history entry; tree clean/synced after each push.
- Do not break: town places, right-click menus, fishing, jobs, Ash, shared wallet, quests, cars, themes.

## Phase plan

### v1.5.0 — Phase 1: Isometric interiors + iso movement/pathfinding
- ISO places: `home`, `mia`, `leo` (player homes), `cafe`, `market`, `club`. Market becomes an interior (kind indoor). Garage + Bank stay flat rooms; outdoor places unchanged.
- Renderer: `isoGeom()` (center-x, top-vertex-y, half-width, half-height, wall height), `isoToScreen(u,v)`, `screenToIso(px,py)`. Two back walls (left shaded darker), diamond-tile checker floor (10×8), per-theme wall accents (window for home/café, disco ball + glow for club, shelf stripes for market, menu board for café). Wall/floor colors still come from `S.walls[place]` / `S.floors[place]`.
- All entities (player, Ash, NPCs, furniture, particles, fishing n/a) are positioned through `posOf(e)` — flat places keep the old mapping; iso places map (u,v) through the iso transform and depth-sort by u+v (rugs sort underneath).
- Pathfinding: A* over a 24×24 grid in room coords; furniture (non-rug) blocks cells in a radius around its position. Player click-to-move follows the path; NPCs in iso rooms path too; Ash steers and is pushed out of blocked cells. Flat places keep direct steering (unchanged behavior).
- Click/right-click hit tests, speech-bubble anchor, edit-mode placement all become iso-aware via `posOf`/`screenToIso`. Cars are not drawn inside iso rooms (they're parked outside); cars still render outdoors/garage/bank as before.

### v1.6.0 — Phase 2: Decorate mode + inventory drawer
Town (game.js/index.html/styles.css):
- Decorate button toggles a real decorate mode in any place: bottom inventory drawer (`#decorBar`) inside the stage shows owned furniture/decor (with placed counts), plus Rotate, Store, Walls & Floors (opens the existing wallpaper/floor sheet), and Done buttons.
- Drag & drop: click an inventory chip to pick the item up (ghost follows the pointer), click the room to drop it; drag placed items to move them; press **R** or the Rotate button to rotate the held/selected item through 4 facings (`r: 0–3` saved on the placed item; renderer flips/shades the sprite per facing); drag an item onto the drawer (or select it + Store) to put it back in inventory.
- Layouts persist in the existing `S.placed` save field (items gain an `r` field). Wallpaper/flooring stay purchasable in the Shop and applicable from the drawer/sheet as before.
My Rooms (script.js/home.html/rooms.css):
- Rooms save gains `inv: []` (purchased item names) and `decor: []` (`{item, icon, x, y, r, room}`) — new fields inside the existing `yoworld-save` object.
- Shop purchases add the item to inventory (theme-link purchases keep their theme behavior too).
- Edit Room mode shows a bottom inventory drawer: click a chip, click the room to place a decor piece; drag pieces to move them; click a piece in edit mode + Rotate button (or double-click) rotates it 0/90/180/270°; drag a piece onto the drawer to store it. Decor renders per room (living/bedroom/yard/kitchen) and persists.

### v1.7.0 — Phase 3: Closet, accessories, speech bubbles, emotes
- Hair styles: `HAIRSTYLES` = classic, long, ponytail, bun, mohawk, bald — saved as new field `S.player.hairStyle`; picker added to the character creator and the Closet; `drawPerson` renders each style.
- Accessories: new Shop category **Style** (cap 🧢, crown 👑, sun glasses 🕶️, hair bow 🎀, headphones 🎧, star shades ⭐) — bought into `S.owned`, equipped in the Closet as new field `S.player.accessory`, drawn on the avatar (canvas emoji/sprite at the head).
- Speech bubbles: replace the single shared DOM bubble with per-character canvas bubbles — `say()` attaches to the speaking character (player/NPC/Ash), follows them, wraps text, stacks when several people talk. Town Chat typing shows the bubble over the player's head (as do NPC replies over theirs).
- Emotes: floating emoji animations (👋 ❤️ 💃 😄 🎵) that rise and fade above a character. Wave button triggers 👋 over the player and nearby NPCs wave back with their own 👋; right-clicking an avatar (NPC, Ash, or yourself) offers emote actions (Wave / Love / Dance / Laugh) that play on the target.

### v1.8.0 — Phase 4: Living NPCs + Bank allowance in place
- NPC routines: state machine per NPC — wander → visit a point of interest (Downtown: building doorfronts; interiors: placed seats/tables) → sit on chairs/sofas/beanbags when available (new sit pose in `drawPerson`) → idle/chat → repeat. NPCs occasionally wave at the player when they pass nearby (cooldown), and when greeted they wave back, emote, and sometimes walk over to the player.
- Bank daily allowance **in place**: the Bank interior gains a drawn counter with a floating "💰 Daily allowance" marker while unclaimed; clicking the counter collects the same daily bonus (150–400 coins, shared `S.daily.bonus` flag with the Bank sheet — no double-dip). Right-clicking yourself in the Bank also offers "Collect daily allowance" while unclaimed. First Bank visit of the day toasts a hint.
- Economy polish: allowance/shift earnings already feed Shop, Car Lot and furniture; quest + HUD copy checked for consistency.

## Status log
- v1.8.0 — DONE. NPC routines (storefront strolls downtown, seat-claiming + sit pose, wave-at-player, walk-over greetings) and the Bank counter with in-place daily allowance (shared `daily.bonus` flag with the Bank sheet). Verified in Electron: a label-tracking probe found two NPCs seated at exact seat positions, pixel-identical across samples 5s apart, while a third NPC roamed; counter click paid +321 coins (150–400 range) and set daily.bonus, second click paid nothing; zero console errors; 2 screenshots eyeballed (café routines, bank counter + hint toast). One real bug found and fixed during verification: Ash naps in front of the counter and his generous pet radius swallowed counter clicks — the counter check now runs before the Ash check. **All four phases of Jacob's spec are now shipped (v1.5.0–v1.8.0).**
- v1.7.0 — DONE. Hair styles (6) in creator + Closet (`player.hairStyle`), accessories in a new Shop Style tab equipable in the Closet (`player.accessory`, drawn on the avatar), per-character canvas speech bubbles replacing the single DOM bubble (say() resolves the speaker to a live ref and follows it), floating emotes (Wave button, right-click menus on NPCs/Ash/self, petting Ash, dancing). Verified in Electron: hair-style switch, accessory off/on, and a Style purchase all confirmed in the saved JSON; zero console errors; screenshots show the crown + two simultaneous chat bubbles downtown, and wave emotes in the Club. (A +350-coin delta during the test traced to the pre-existing buy1/coins2k quest payouts on purchase — original behavior, not a regression.)
- v1.6.0 — DONE. Town: decorate mode with bottom inventory drawer, click-drop, drag-move, 4-facing rotate (R), drag-to-drawer/Store to store; layouts persist in `S.placed` (items gained an `r` field). My Rooms: save gained `inv`/`decor` fields; shop purchases fill the inventory; Edit Room drawer places/drag/rotates (90° steps)/stores emoji decor pieces per room. Verified in Electron: scripted flow on both pages — drawer opens, item places (save checked), rotate writes r=1 (town) / r=90 (rooms), Store removes the item, rooms inventory decrements on placement; zero console errors; 2 screenshots eyeballed.
- v1.5.0 — DONE. Iso renderer + A* pathfinding shipped. Verified in Electron (fresh profile, seeded save): zero console errors; home + café screenshots show the diamond-tile rooms; a numeric probe (hooking the player name-label draw) confirmed the player pathfinds around a sofa — spawn (.5,.8) → detour (.457,.335) → target (.5,.18) — and Ash follows. Note: hidden-window (show:false) Electron throttles rAF ~24×, so movement tests need `show: true` under xvfb.
