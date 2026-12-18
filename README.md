# BugzVille (formerly YoWorld)

A browser-based social room game with an isometric-style room, walkable avatar, NPC, chat panel, furniture shop, room editor, and ambient audio.

## Get the game

**Just want to play?** Grab a ready-made build from [GitHub Releases](https://github.com/CozmicBugz/bugzville/releases):

- **Linux:** `BugzVille-2.11.0.AppImage` — download, make it executable (`chmod +x`), double-click to play. No install.
- **Windows (installer):** `BugzVille.Setup.2.11.0.exe` — the full installer (built on a real Windows runner by this repo's GitHub Actions workflow). This is the Windows build that auto-updates.
- **Windows (portable):** `BugzVille 2.11.0.exe` — a single portable launcher .exe. Download and double-click; no install, nothing to set up.

**Auto-update (v2.9.0+):** the AppImage and the Windows installer keep themselves up to date — the game checks the Releases feed shortly after launch, downloads any newer version in the background, and shows a "Restart to update" banner when it's ready. The portable .exe does not auto-update (it's a single loose file by design) — grab the newest one from Releases whenever you like. The version you're running is always shown on the start screen and in the topbar.

Or run it from source:

```sh
git clone https://github.com/CozmicBugz/bugzville.git
cd bugzville
npm install
npm start
```

Already have it? Just `git pull` — the game is plain HTML/CSS/JS, no build step, and `node_modules/` is never committed (it's in `.gitignore`), so pulls stay small and clean.

## Files

| File | What it is |
|---|---|
| `index.html` + `game.js` + `styles.css` | **BugzVille town** — the front door: 10 places, walking, cars, shops, quests |
| `home.html` + `script.js` + `rooms.css` | **BugzVille rooms** — 5 themes, Living/Bedroom/Yard, Mia, Leo, Ash |
| `main.js` + `preload.js` | Electron desktop shell |
| `package.json` | App version + the list of files the packaged app ships |
| `screenshots/` | Verified in-app screenshots |
| `SPEC.md` | The frozen build spec for the room game |

Five switchable room themes (Galaxy Loft is the default): Galaxy Loft, Cozy Reading, Gamer Hangout, Christmas Cozy, and Sunset Beach. Use the theme buttons in the scene toolbar; your choice is remembered on this device.

More to do: talk to Mia or Leo, pet Ash the dog, collect the moving coin star (+25 coins), cycle outfits in Wardrobe, and buy theme furniture in the Shop — Telescope, Bookshelf, Gaming Desk, and Christmas Tree jump you straight to their room theme.

v0.3: a second room — the Bedroom (Living / Bedroom toggle, with bed, nightstand, and dresser; themes recolor the bed too) — a Friends drawer (say hi to Mia and Leo, pet Ash from the list), a real daily quest (visit all 5 themes for +150 coins), and a persistent save: coins, quest progress, visited themes, and outfit are remembered on this device.

v0.4: a third room — the Yard (grass, fence-sky wall, apple tree, picnic table, flower patch) — an XP / level system (pet Ash, collect stars, chat, switch rooms, and buy furniture to level up from 12; click your profile to see your XP), a once-a-day 🎁 Bonus button (25–100 coins), and living chat: Mia and Leo reply to your messages.

v0.5 (merge): Copilot's YoVille town game (`game.js`, 10 places — Downtown, Houses, My Home, Garage, Market, Bank, Park, Beach, Café, Club — walking, cars, shops, quests, saving) and the YoWorld room game now ship as ONE app. The town is the front door (`index.html`); the dock's **My Rooms** button opens the room game (`home.html` — 5 themes, Living/Bedroom/Yard, Mia, Leo, Ash), and its **🌆 Town** button brings you back. Both were verified running side by side in the Electron app with zero console errors. Merge fix: `game.js`, `home.html`, and `rooms.css` are now in the Electron build file list — without them the packaged app would have shipped broken.

v0.6: **one shared wallet** — town and My Rooms now spend from the same coin purse (a shared `yoworld-wallet` save both games read on load and write on every save; earn in town, spend in your rooms, and back). Plus **Christmas in YoVille**: falling snow on every outdoor place (not the beach — even YoVille has limits), snow settling on the ground, and a big twinkling Christmas tree in Downtown.

v0.7: **Ash by your side** — Ash the dog is now your companion in town: a black-and-tan dog with a red collar and a wagging tail who trots behind you through every place, settles when you stop, sits beside you when you sit, and comes along when you travel. Click him for a bark, hearts, and +2 XP (petting cooldown 10s). The wandering NPC who used to share his name now goes by Asher.

v0.8: **Gone fishing** — a 🎣 Fish action in the dock: cast at the Beach (into the sea) or the Park (new fishing pond), wait for a bite (2–4.5s), and reel in anything from an Old Boot (1c) to a Golden Koi (90c). Catches collect in a saved catch bag; the 🐟 Sell action turns the whole bag into coins at the Market — into the shared wallet, so fishing money spends in your rooms too. +4 XP per catch, +5 per sale. Walking or changing places reels your line in.

v0.9: **The Kitchen** — My Rooms gains a fourth room with a tile floor: a fridge, a stove, and a breakfast table, styled per theme. Click the **fridge** for a random snack (+2 XP) while Mia or Leo comments in the chat bubble; click the **stove** to cook a random dish for +10–20 coins and +8 XP (one-minute cooldown while the stove cools, saved with the game).

v1.0: **Jobs** — a 💼 Work action in the town dock. At the Café or the Market, start a 30-second shift: customers get an order marker (☕ at the Café, 🧺 at the Market) and call out their order; tap them to serve (+8 coins, +2 XP each) before the order expires (9s). When the shift ends you're paid 25 coins plus 5 per serve (+6 XP). Leaving the place quits the shift; each workplace has a 2-minute cooldown before the next shift there.

v1.1: **Point-and-click world** — the Actions dock buttons are gone; the world is the interface now, Club Penguin style. **Right-click anything** for a menu: people (Say hi / Serve order), Ash (Pet), placed furniture (Use), buildings (Go inside), or yourself/the ground (Walk here, Wave, Dance, Sit, Sleep, plus Fish at the Beach/Park, Sell catch at the Market, Work a shift at the Café/Market, Drive when your car is here). Downtown gains four real **storefront buildings** — Café, Market, Bank, Club — with signs, lit windows, and doors: click one (or right-click → Go inside) to walk in. Left-click walking/talking/interacting still works exactly as before.

v1.2: **Real houses on the street** — three of the Neighborhood's houses get name plates and working doors: **Your House**, **Mia's House**, and **Leo's House**. Click (or right-click → Go inside) to visit. Mia and Leo are home when you drop by — Mia's place is seeded with a pink sofa, rug, bookshelf, and plant; Leo's with a mint sofa, big TV, table, and lamp — and you can chat with them like any town friend.

v2.13.0: **The Pet Shop** — Downtown gains a sixth storefront (the street respaced to fit it): an iso Pet Shop with a counter, treat and toy shelves, and a shopkeeper — **Poppy**, who greets you at the door and minds the counter. Click the counter (or right-click it → Shop for Ash) to buy from the shared wallet, with the usual clean "Not enough coins" refusal: **Gourmet Biscuits** (25c, a repeatable count in the save) are premium treats — Ash's right-click menu gains 🦴 Feed Premium Treat while you own one, worth **double** the bond (+12) and XP of a fridge-snack feed and still counting as his one feed of the day; the **Fetch Ball** (60c, own once) unlocks 🎾 Throw Ball — Ash chases the thrown ball (drawn in flight and at rest), picks it up at his mouth and brings it back for +1 bond, capped at 3 fetches a day like petting; and **collar colours** (Blue/Green/Purple/Gold, 40c each, own once) — buying one puts it straight on Ash, owned colours re-wear for free from the counter, and the v2.10.1 collar overlay renders the worn colour in **every** renderer (town sprite + flat fallback, My Rooms iso, Yard), red staying free and always available. Everything persists as new fields inside the existing town save (`S.ash.pet` — treats, ball, collars, current colour, fetch counters); pre-Pet-Shop saves load with the red collar, no ball and 0 treats. Save keys, package name and appId unchanged.

v2.12.0: **Ash care** — Ash has a bond of his own now, kept in the town save (`S.ash` — no new save key, old saves load with bond 0). **Feed Ash**: right-click him in town for the new 🍖 Feed Ash action, or feed him in the My Rooms Kitchen — grab a snack from the fridge (the fridge's own snack list) and click Ash to share it. One feed per in-game day (the town clock's day, ~10 real minutes); a second attempt gets an honest "Ash is full" toast and no reward. Every feed earns a **happy spin** — Ash cycles all four facings with a little hop and floating hearts — plus XP that scales with his bond tier. **Petting** adds a little bond too, capped at 3 per in-game day so it can't be farmed, and sometimes earns a spin. Bond tiers mirror NPC friendship (10 Friendly / 30 Friend / 60 Best friend); tier-ups are celebrated, and at Best friend his spins get the 💖 treatment. **Stick gifts**: on arriving somewhere or when a new in-game day rolls in (never twice in a day), Ash may trot right up to you carrying a stick — drawn at his mouth — and drop it for coins or XP, scaled by tier. The rooms side reads/writes the same `S.ash` in the town save, so the bond follows you between town and My Rooms. Save keys, package name and appId unchanged.

v2.11.1: **Yard photos** — the one photo-mode limitation from v2.7.0 is gone. The My Rooms **Yard** is a CSS scene with no canvas to rasterise, so Save photo there used to toast "head inside"; now the main process captures the room's rect of the real window (`bz:captureRect` IPC via the preload) and the PNG flows through the exact same frame + watermark + download finisher as the iso-room photos (`bugzville-rooms-<timestamp>.png`, "Photo saved 📸"). Photo mode is lifted for the shot itself so its CSS frame/filter don't bake in — the finisher draws the frame, exactly like the canvas photos — and the chat bubble hides, as it never appears in canvas photos either. The Yard stays CSS-rendered (the v2.4.0 decision); no visual changes. Save keys, package name and appId unchanged.

v2.11.0: **The catch-up release** — v2.10.0 and v2.10.1, packaged. Everything built since the auto-update release (the main menu with Play/Continue, the version-history browser and the Credits page; the cosmetics patch with measured accessory anchors, Ash's fixed collar, and cosmetics out of the Decorate drawers) now ships as downloadable builds: the Linux AppImage, the Windows portable .exe, and — new in this release — the **Windows installer**, `BugzVille.Setup.2.11.0.exe`. The installer is built on a real Windows runner by this repo's GitHub Actions workflow (`.github/workflows/windows-installer.yml`), the route that closed the gap named in the v2.9.0 notes below: the same workflow already delivered `BugzVille.Setup.2.9.0.exe` + `latest.yml` to the v2.9.0 release, so Windows installs auto-update too. v2.11.0 is also the first newer release a v2.9.0 install can pull by itself — the auto-update loop's missing half since v2.9.0 shipped the wiring. Save keys, package name and appId unchanged, as always.

v2.10.1: **Cosmetics patch** — accessories sit ON your head now. Every Closet wearable (Headphones, Gold Crown, Pixel Shades, Star Halo, Flower Crown, Party Hat, Bug Cap, Hair Bow, Sun Shades, Star Shades) was re-anchored to the sprite's real head — the old offsets were eyeballed and the emoji floated off the head; the new ones are measured off the LPC sprite sheets (hair top, eyes, ears) and calibrated against the emoji font's own glyph boxes, for all four facings, standing, walking and sitting. Ash's red collar got the same measured treatment in town **and** My Rooms — in rooms it used to render as a thick red slab lying across his back; it now hugs the base of his jaw/neck in every direction and pose, gold tag included (the Yard sprite too). My Rooms name tags were re-anchored per sprite, so they sit just above each head instead of floating (Ash's floated highest — his sprite is shorter). And cosmetics are Closet-only: accessories and outfit unlocks no longer appear in the town Decorate palette or the My Rooms Edit Room drawer and can't be placed as decor; a save that already had one placed gets it handed back to the Closet on load — never deleted. Rooms-side stowaways (an accessory name in the rooms inventory/decor) are likewise extracted and credited to the town save's Closet, or held in the rooms save until a town save exists. Save keys, package name and appId unchanged.

v2.10.0: **Main menu** — the game now opens on a proper main menu, for new and returning players alike: the BugzVille title, the live version label (still read from the app itself at runtime, never typed by hand), and three buttons. **Play** takes new players to the character creator; with a save it reads **Continue** and walks straight into town (the creator also gained a Back button, and Escape returns to the menu). **Version history** opens a browser over every release from v0.5.0 to today — pick a version from the dropdown and read what it added, drawn from an in-game `VERSIONS` table that mirrors this history. **Credits** shows the full `CREDITS.md` sprite attributions (the LPC artists and licences) without leaving the game. Nothing about the save format changed.

v2.9.0: **Auto-update** — BugzVille can update itself now. Packaged builds check the GitHub Releases feed a few seconds after launch (electron-updater, GitHub provider), download a newer version quietly in the background, and show a purple "⬆️ vX.Y.Z is ready — Restart to update" banner in the game when it's done. The feed config is baked into every build (`app-update.yml`: CozmicBugz/bugzville), the release carries the `latest-linux.yml` feed metadata, and the version labels from v2.8.1 mean you can always see what you're running. One honest caveat: the Windows **installer** (NSIS) build is configured but not in this release — the Linux build machine's Wine setup can run the 64-bit packaging steps but its package mirror stalled fetching the 32-bit Wine libraries the NSIS step needs, so the installer is deferred rather than faked; the portable .exe (which never auto-updates, by design) is the Windows download for now. And the very first true end-to-end update can only happen when v2.9.1 ships and a 2.9.0 install pulls it — what 2.9.0 proves is the wiring, the feed, and a clean, non-fatal check.

v2.8.1: **WASD that actually walks** — keyboard movement was rebuilt. Before, every keypress nudged the click-to-move target once, so holding a key moved at your OS key-repeat rate (press, stall, then lurch) — and the nudges used world axes, which the isometric projection rotates 45°, so in iso rooms every key went the wrong way. Now WASD and the arrow keys are held-key velocity movement in **screen directions** everywhere: press and you move instantly and continuously, release and you stop; diagonals are speed-normalized, furniture collision slides instead of sticking, Shift runs, and clicking still takes over with pathfinding whenever you prefer the mouse. Plus a small thing Jacob asked for: the game's version now shows on the start screen and in the topbar of both pages — always read live from the app itself, never typed by hand.

v2.8: **Backlog polish** — three loose ends tied off. Ash finally wears his **red collar in My Rooms** too (a little band and gold tag drawn on his sprite at room scale, in the isometric rooms and the Yard). The Shop's Style tab grows: a **Flower Crown** and **Party Hat** for your Closet, plus two whole outfits to unlock — the **Golden Gown** and the **Violet Suit**, which appear in the Closet once they're yours. And the Car Lot gets a second car: the **Sunset Convertible**, a fast, top-down magenta ride that's parked and driven just like the Hatch.

v2.7: **Photo mode + house parties** — the camera button is a real camera now: it hides the UI and opens a capture bar with **Capture** (saves an actual PNG of the scene with a BugzVille frame and watermark), **Pose** (wave, dance, love, sit — Ash sits with you) and a frame toggle; My Rooms' camera gets a matching **Save photo** button for the isometric rooms. And you can throw a **party**: right-click yourself at My Home (or hit the 🎉 Party button in My Rooms) to invite friends you've reached 30❤️ with. They come over, wander the rooms, settle onto furniture, and compliment your decorating — the more you've placed, the grander the praise — then head home after a few minutes leaving everyone +4❤️ closer.

v2.6: **The Arcade** — Downtown gains a fifth storefront, the **Arcade** 🕹️, and inside is a neon iso room lined with glowing cabinets. Click one to play: **Whack-a-Bug** (30 seconds of bug-bopping, golden beetles worth triple), **Memory Match** (six pairs against the clock) and **Coin Catcher** (sweep the basket, grab the coins, dodge the falling boots). Every game pays coins for your score plus **Arcade Tickets** 🎟 — a new currency saved with your game — and the pink **Prize Counter** trades tickets for exclusives you can't buy anywhere else: Pixel Shades and a Star Halo for your Closet, a Retro Cabinet, a Bug Plush and a Champion Trophy for your Decorate drawer. There's a daily quest for your first game of the day, too.

v2.5: **Day & night + weather** — BugzVille keeps time now: a town clock in the top bar (a full day in about ten real minutes, saved with your game) rolls through morning, day, golden hour and night. The sky and light grade with it — golden evenings, deep-blue nights, a crescent moon, streetlamps that switch on after dark, lit windows, a Club sign that glows, and warm lamp pools inside the isometric rooms. Folks keep schedules too: when night falls most people head home, a couple of night owls stay out, and the Club gets busier. Weather fronts roll through on their own — clear, rain (with streaks, shimmering puddles and a soft WebAudio rain loop that respects your volume slider) and snow (the classic Christmas snowfall, now part of the weather) — and in the rain people huddle near doorways and awnings. The Yard in My Rooms shares the same sky: rain, snow and night follow you home.

v2.4: **Isometric room engine** — My Rooms grew up: the Living Room, Bedroom and Kitchen now render on a real isometric canvas engine (the Yard keeps the classic scene). Diamond-tile floors with two shaded walls, furniture as true 3D-ish iso blocks with footprints and height — bookshelves you can walk behind, a sofa with a backrest, a fridge and stove you click right on the canvas to snack and cook. Edit Room is grid-based now: pick a piece from the drawer, watch the green/red ghost, click to place, drag to move, rotate in 90° steps, drag back to the drawer to store. Layouts save per room in the same save file, and anything you placed in the old scene migrates onto the grid (or back into your inventory if it can't fit). The light got moodier too: a window with a light shaft and drifting dust, lamp and stove glow, soft shadows under everything, and a little sparkle when you set a piece down. *(Local build — not pushed yet.)*

v2.3: **Sound pass** — BugzVille has music now, all synthesized live with WebAudio (no audio files): a calm town theme of warm pad chords and a wandering melody drifts under the whole town, and stepping into the **Club** crossfades to a proper little dance groove with kick, hats and bass. A **volume slider** joins the mute button in the top bar. Your footsteps change with the ground — rustling grass, soft sand, wooden floors at home, clicking tile in the shops — doors chime when you walk into a building, and the register goes **ka-ching** when you buy, sell your catch, trade gems or collect your allowance. Music starts with your first click, like browsers require. *(Local build — not pushed yet.)*

v2.2: **NPC friendships & gifts** — everyone in town now keeps a friendship score with you (saved in your town save): saying hi, waving back and giving gifts all earn ❤️. Right-click anyone and choose **Give a gift** to hand over a fish from your catch bag or a piece of decor you own — each person has favourites (Leo loves a Big Bass, Mia a Golden Koi) that earn double hearts, and gifting the Old Boot earns exactly the gratitude it deserves. Hearts and tiers (New face → Friendly → Friend → Best friend) show in the Nearby panel, the People sheet and right-click menus. At 30❤️ someone becomes your **Friend** — and Friends drop by My Home now and then, leaving coins or a fish by the door. *(Local build — not pushed yet.)*

v2.0.1: **My Rooms toolbar fix** — the scene toolbar is now three stacked pill groups (actions / themes / rooms) that wrap independently, so nothing can overlap or slide away, and every pill centres its label properly — the Town button's emoji no longer rides up and clips against the top of its pill. Verified at 1280×800 and 1000×700: all 15 pills visible, clickable, and overlap-free. *(Local build — not pushed yet.)*

v2.1: **Alive Town polish** — the town breathes a little: butterflies drift around the Park, birds cross the sky over outdoor places, steam curls over the Café counter (and over any tables you've placed there), the Club's disco ball now sweeps two coloured light beams across the floor, and sunlight shimmers on the Beach sea and the Park pond. Every character's shadow is now a soft gradient instead of a hard ellipse — and **Ash has his red collar back**, drawn as a tracked overlay on his sprite with a little gold tag, sitting on his neck in every direction. *(Local build — not pushed yet.)*

v2.0: **My Rooms joins the sprite era** — Jake, Mia, Leo and Ash in My Rooms are now the same LPC pixel sprites as town (v1.9), reusing the exact same `assets/lpc/` sheets: Mia and Leo wear their town looks, Ash is the town dog, and Jake keeps your town skin/hair while his shirt follows the rooms Wardrobe (Everyday, Sunny Yellow, Galaxy Purple, Forest Green). Click-to-move plays a real walk cycle facing the way he's going. If a sprite sheet ever fails to load, the old CSS figures quietly stay instead — nobody goes invisible. Saves untouched.

v1.9: **Real LPC pixel sprites** — the code-drawn people are gone: everyone in town is now a proper Liberated Pixel Cup pixel character with direction-aware walk cycles (up/left/down/right), a real sit pose, and layered paper-doll art. The Closet drives the sprites — skin tone picks the body/head variant, hair style + colour pick the hair layer, outfit + shirt colour pick the clothes — and accessories (crowns, shades…) still sit on top. Ash is a real sprite too: bluecarrot16's LPC dog, recoloured black-and-tan, with walk cycles in four directions and a lie-down settle when you sit. All sprite layers live in `assets/lpc/` (193 palette-variant sheets generated from the ULPC sources in BugzVille's own colours); full artist credits are in `CREDITS.md` — the art is OGA-BY / CC-BY-SA / GPL licensed, so keep that file with the game. If a sprite sheet ever fails to load, the game quietly falls back to the old drawn bodies, and your save is untouched.

v1.8: **Living townies & the Bank counter** — NPCs now have little routines: they stroll between the Downtown storefronts, claim free sofas, chairs and beanbags and actually sit on them (new sit pose), wave at you when you wander past, and sometimes walk over when you say hi. The Bank grew a counter: walk in and click it to collect your **daily allowance** (150–400 coins, same daily claim as the Bank sheet — no double-dipping), with a bobbing 💰 marker while it's waiting and a hint toast on your first Bank visit of the day.

v1.7: **Closet, bubbles & emotes** — six hair styles (Classic, Long, Ponytail, Top Bun, Mohawk, Bald) in the creator and the Closet, plus a new Shop **Style** tab selling accessories (Bug Cap, Hair Bow, Sun Shades, Headphones, Star Shades, Gold Crown) that you equip in the Closet and wear everywhere. Speech is now per-character: canvas speech bubbles follow whoever is talking — you, NPCs, even Ash. And emotes float: hit Wave and 👋s pop over you and your neighbours; right-click anyone (or Ash, or yourself) for ❤️ Love, 🎵 Dance together and 😄 Laugh.

v1.6: **Decorate mode, for real** — the Decorate button now opens a proper decorating mode in the town game: a bottom inventory drawer with everything you own (and how many are placed here), click-to-drop placement, drag placed items to move them, **R / Rotate** turns items through 4 facings, and dragging an item onto the drawer (or Store) puts it back in your inventory. Wallpaper & floors live in the drawer too. My Rooms gets the same treatment: shop purchases now land in a real inventory (`Edit Room` opens the drawer), and placed pieces can be dragged, rotated 90° at a time, and stored — layouts save per room in your save file.

v1.5: **Isometric interiors** — My Home, Mia's and Leo's houses, the Café, the Market and the Club are now 2.5D isometric rooms: diamond-tile checker floors, two back walls, and per-place wall dressing (windows at home and the Café, a menu board in the Café, stock shelves in the Market, disco glow in the Club). Click-to-move now pathfinds around furniture (A* over a room grid), NPCs path too, and Ash steers around furniture to stay by your side. Outdoor places, the Garage and the Bank keep the classic view. See `UPGRADE-SPEC.md` for the full upgrade plan.

v1.4: **Renamed to BugzVille** — Jacob picked a new name (2026-12-15): the game formerly known as YoWorld/YoVille is now **BugzVille** everywhere it shows — window title, town and rooms branding, welcome text, this repo. Internal save keys and the app ID were deliberately left unchanged, so existing saved games carry over untouched.

v1.3: **Two new room themes** — My Rooms grows to seven themes: **🏖️ Beach House** (sandy walls, bright aqua sky, striped beach rug, coral sofa, and a striped beach umbrella) and **🪵 Cozy Cabin** (log-panel walls, night-forest window, plaid rug, brown sofa, and a wood stove with a real flickering fire). Both work in every room, Kitchen fridge included. The theme quest now reads "Visit 5 room themes" since there are more than five to see.

## Run as an Electron app (desktop)

```sh
npm install
npm start
```

That opens BugzVille in its own 1280×800 desktop window — no browser, no server.
Build a distributable with `npm run dist` (Linux AppImage: `npm run dist:linux`, Windows portable: `npm run dist:win`).

## Run locally (web)

From this directory, start a static server:

```sh
python3 -m http.server 4173
```

Then open <http://localhost:4173>.

## Controls

- Click an open spot on the floor to move your avatar.
- Click Mia to see a dialogue bubble.
- Use the Chat panel to post a local message.
- Open Shop to preview furniture; purchases spend the demo coins.
- Toggle Edit Room and click furniture to interact.
- Use the speaker button to toggle generated ambient audio.
- Use the camera button to toggle photo mode.

This is a front-end prototype. Chat, inventory, coins, and progress are local to the current page and are not backed by a server.
