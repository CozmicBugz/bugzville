# BugzVille Navigation Rework — Spec (CONCEPT STAGE, nothing built)

Jacob's call, 2026-12-22: the bottom area-selection/teleport bar **goes away**.
In its place, like YoWorld and Club Penguin:

1. **Walk off the edge of the screen** to move between areas.
2. **A small map button in a corner** opens an illustrated map of the areas
   (Club Penguin style); tap a place on the map to travel there.

Standing rule: **concepts first.** Jacob picks the map look before anything
builds. Concept mockup: `screenshots/concept-nav-map.png` (plainly labeled
CONCEPT on the image). This spec changes no game code.

---

## 1. Where things stand today (grounded in the code, v2.13.0)

### The areas (game.js `PLACES`, 14 total)

| Place | Name | Kind | Notes |
|---|---|---|---|
| downtown | Downtown | outdoor (city) | 6 enterable storefronts on the street |
| neighborhood | Neighborhood | outdoor (suburb) | 3 enterable houses |
| park | Park | outdoor | fishing pond |
| beach | Beach | outdoor | sea drawn at the top of the scene |
| cafe | Café | indoor (iso) | entered from Downtown |
| market | Market | indoor (iso) | entered from Downtown |
| petshop | Pet Shop | indoor (iso) | entered from Downtown |
| arcade | Arcade | indoor (iso) | entered from Downtown |
| bank | Bank | indoor (flat) | entered from Downtown |
| club | Club | indoor (iso) | entered from Downtown |
| home | My Home | indoor (iso) | entered from Neighborhood |
| mia | Mia's House | indoor (iso) | entered from Neighborhood |
| leo | Leo's House | indoor (iso) | entered from Neighborhood |
| garage | Garage | indoor (flat) | **no building anywhere — dock/Map/drive only** |

Plus **My Rooms**, which is not a town place at all — it's the separate
`home.html` page, reached today only from the dock's "🛋️ My Rooms" tab.

### The bottom bar (`.dock` in index.html, styled in styles.css)

A full-width bar under the stage with two sections:

1. **"Go to"** — 12 teleport tabs (`data-go`, one per `PLACE_ORDER` place:
   Town, Houses, My Home, Garage, Market, Bank, Park, Beach, Café, Club,
   Arcade, Pet Shop) plus a 13th tab that is a plain link to `home.html`
   (My Rooms). Clicking a tab calls `goTo(place)`. The tab for the current
   place is highlighted (`.active`, toggled inside `goTo`).
   Mia's House and Leo's House have **no** tabs — they're only reachable by
   clicking the houses in the Neighborhood (or right-click → "Go inside").
2. **A hint label** — the bar's only non-travel content:
   *"🖱️ Right-click anything — people, buildings, Ash, yourself — for actions."*

Photo mode currently hides the dock along with the topbar and rails.

### How travel works today (`goTo(place)`, game.js)

Instant teleport, and a lot rides on it — the rework reuses it, never
replaces it. `goTo` validates the place, closes the Arcade / Decorate mode /
context menus, clears speech bubbles, fishing and café-shift state, sets
`S.place`, spawns the player at the **horizontal centre of the place's walk
range, y = .80**, with Ash beside them, seeds that place's NPCs, updates the
location chip and the dock's active tab, fires the first-visit bonus
(+8 XP), runs place hooks (Bank allowance hint, Poppy's Pet Shop welcome,
home visitor roll, Ash stick-gift roll), saves, and plays the door/click
sound and the right music. Callers today: dock tabs, the Map sheet,
building/house clicks, right-click "Go inside", and `drive()` (random
destination). All of those keep working unchanged.

### The existing "Map" (left rail, 🗺️ Map → `buildMap()`)

Already exists — but it's a **text list** in the slide-over sheet: one row
per `PLACE_ORDER` place with icon, name, "You are here / Visited /
Not visited yet · +8 XP", and a **Go** button. Not an illustrated map.

### Walking today

Click-to-move plus WASD held-key velocity. The player is **clamped** inside
each scene: outdoors x .05–.95, y .44–.95 (the top ~44% of an outdoor scene
is sky, skyline and rooftops — never walkable); flat interiors y .45–.95;
iso rooms .05–.95 on both axes with A\* pathfinding. **Walking into a screen
edge today does nothing** — the player just stops at the clamp. No edge
transitions exist. Outdoor scenes are side-view street scenes (horizon at
42% of the height); each place is a standalone screen with no shared world
coordinates, so "adjacency" is a design choice, grounded below in what each
scene actually shows.

---

## 2. Edge exits — walk off the screen

### The outdoor chain

The four outdoor scenes line up west→east in the order the street life
suggests (homes → shops → green → shore), matching the concept map:

```
Neighborhood ⇄ Downtown ⇄ Park ⇄ Beach
```

| From | Edge | To | Why this pairing |
|---|---|---|---|
| Neighborhood | **east** (right) | Downtown | Houses on one street, shops on the next — the suburb scene's houses face the same street Downtown's storefronts do |
| Downtown | **west** (left) | Neighborhood | Same street, other direction |
| Downtown | **east** (right) | Park | The far east of Downtown is already green (the big town tree stands at x .945); the Park is the green space past it |
| Park | **west** (left) | Downtown | Back toward the shops |
| Park | **east** (right) | Beach | The Park's pond sits on its east side (x .68) — water is already that way; the shore is the next step east |
| Beach | **west** (left) | Park | Back inland |

### Interior door exits

Interiors keep their existing entries (click the building/house, or
right-click → "Go inside" — both untouched). What changes is **leaving**:
today the only way out of an interior is the dock or the Map sheet, and both
teleport UI paths are being removed/reworked. So interiors gain one walk-out:

- **Walk to the bottom (south) edge of any interior → step outside** to the
  area that hosts it:
  - Café, Market, Pet Shop, Arcade, Bank, Club → **Downtown**
  - My Home, Mia's House, Leo's House → **Neighborhood**
  - Garage → **Neighborhood** (it's your house's garage; it has no street
    presence today, so its door opens onto your street. The map — §3 — is
    how you get *into* the Garage, same as today.)
- The bottom edge of an iso room is where the room's open side already faces
  the camera, so "walk out the bottom" reads as walking out the door.
- Entering still lands you inside as today; exiting is a walk, not a menu.

### Arrival

`goTo` currently spawns everyone centre-screen. Edge travel needs one
extension (map travel keeps the current centre spawn):

- Arrive from an **east exit** → spawn at the **west** side of the new area
  (x ≈ .08), same y-band as today (y = .80 outdoors).
- Arrive from a **west exit** → spawn at the **east** side (x ≈ .92).
- Arrive from an **interior door exit** → spawn on the host street in front
  of that building/house where it has one (the storefront's x on Downtown,
  the house's x in the Neighborhood), y = .80. Garage → in front of Your
  House.
- Ash arrives beside the player, exactly as `goTo` places him today.

### Edges that lead nowhere — the soft boundary

Every other edge is a **soft boundary**: the player stops at the clamp as
today, with a small readable cue so it never feels broken:

- **Outdoor north edge** (top): not a real edge — the walk band already ends
  at y .44 below the buildings/horizon. Nothing changes.
- **Outdoor south edge** (bottom): soft stop. A subtle bounce-back of a few
  pixels is optional polish, not required.
- **Beach east edge**: the sea. Soft stop, plus a signpost drawn at the
  shore end ("🌊 No swimming — the lifeguard is Ash, and he naps") —
  flavour text is Jacob's to veto. The Beach's **north** is water too, but
  the walk band never reaches it (same y .44 clamp), so nothing changes.
- **Interior north/west/east edges**: walls. Soft stop, as today (iso
  collision already handles furniture; the walls just stay walls).
- **Exit edges get a hint**: a soft golden glow strip + a small floating
  label on the walkable exit edges only (e.g. "Park ➜" on Downtown's east
  edge), shown in the concept inset. It must read at a glance and never
  cover gameplay: thin (≤ ~5% of width), hugging the edge, semi-transparent.
  Whether the glow is always-on or fades in when the player walks near the
  edge is an open pick for Jacob (§6).

### Trigger mechanics (for the builder, later)

- Detect the player *pushing past* an exit edge: in the flat/wasd movement
  code the player already clamps at .05/.95 — an exit fires when the player
  is at the clamp **and still steering into it** (held WASD direction or a
  click target beyond the edge). A click *on* the glow strip itself also
  counts as "walk there and out".
- Small cooldown after any `goTo` (~1 s) so arriving at x .08 holding D
  can't chain-bounce straight back. Arrival spawns already sit inside the
  clamp, so a plain position check alone must never fire an exit — intent
  (input toward the edge) is required.
- NPCs never take edge exits (they're per-place, as today). Ash follows via
  `goTo`'s existing placement. A thrown fetch ball stays behind (v2.13
  behaviour, unchanged).

---

## 3. The map screen

Club Penguin style: a full-stage illustrated map that opens **over** the
game (the game pauses behind it — nothing moves, no timers fire travel).

- **Opens from:** the new corner map button (§4), and the left rail's
  existing 🗺️ Map nav item — both open the same screen, so there's one map,
  not two. (The old text-list sheet is retired; its per-place facts —
  visited state, +8 XP first-visit — move onto the illustrated map.)
- **What's on it** (per the concept): one illustrated spot per place —
  all 12 `PLACE_ORDER` places **plus Mia's House and Leo's House** (14
  spots; the houses finally get a travel entry, which they lack today).
  Storefronts appear as mini-spots along Downtown's Main Street strip;
  houses inside the Neighborhood area; My Home carries a **"🛋️ My Rooms →"**
  sub-button that follows today's dock link to `home.html`, so My Rooms
  keeps exactly one obvious door, same as today.
- **Spot states:** current place gets the "YOU ARE HERE" pin; unvisited
  places show the "New! +8 XP" tag (same bonus `goTo` already pays);
  visited places show plain.
- **Click a spot → travel:** `goTo(place)`, centre spawn (as today), map
  closes. Clicking your current place's spot just closes the map.
- **Close:** the ✕ button (top-right of the map card), clicking outside the
  card, or Esc. Closing never travels.
- **Where it lives:** an overlay inside the stage wrap (like the Arcade
  overlay), so photo mode / decorate mode layering stays sane; opening the
  map exits nothing and disturbs nothing — Decorate mode, an open café
  shift, or a fishing session are exactly as `goTo`'s existing guards
  already handle when you *do* travel.
- **The look is Jacob's pick.** The concept is one option (pastel island,
  labeled pins, dashed walking paths). If he wants a different look
  (paper map, night map, denser/simpler), the concept gets redone before
  any code phase starts.

---

## 4. The corner map button

- **Where:** bottom-**left** corner of the stage, a round white button
  (~56 px) with 🗺️ and a tiny "MAP" caption — shown in the concept inset.
- **Why there:** the stage's top-left already holds the location chip and
  the top-right holds Decorate / Photo / Zoom — both stay exactly where
  they are. Bottom-left is empty in every scene today (toasts are top-
  centre, the photo bar and decorate bar are bottom-centre when active).
- **Must not cover:** the Decorate bar or Photo bar when they're open
  (they're bottom-centre; the button is bottom-left — no overlap, but the
  builder verifies at the game's minimum window size), Ash or the player
  spawn point (centre), and the exit-glow strips (the west glow sits
  *behind*/around the button's edge — glow is a strip on the very edge,
  the button floats inside it; walking west still triggers on intent, and
  clicking the glow beside the button still works).
- Keyboard: **M** opens the map too (nice-to-have; WASD players' hands are
  already on keys). Esc closes. Both are additions, nothing rebound.

---

## 5. Removing the bottom bar

- The `.dock` element and its styles go away; the stage gains the bar's
  height (the layout is flex — the stage simply grows). Photo mode's
  "hide the dock" rule goes with it (nothing to hide).
- `goTo`'s dock-highlight line (`$$("[data-go]")…`) is removed with the
  bar; the dock click wiring at the bottom of game.js goes too. Nothing
  else reads the dock.
- **Its one non-travel job moves:** the right-click hint
  ("🖱️ Right-click anything — people, buildings, Ash, yourself — for
  actions") relocates to **the map screen's footer** (it's in the concept),
  so the tip survives where a lost player would actually look. Optionally
  also a one-time toast on a fresh save's first minute — builder's call,
  default off.
- **Current-place display survives** without the bar: the location chip
  (top-left of the stage) already names the current place at all times,
  and the map shows "YOU ARE HERE". No replacement widget needed.
- The My Rooms door survives on the map (§3). The left rail, topbar, chat,
  quest cards — untouched.

---

## 6. What stays untouched

- **Building/house entry** — clicking a Downtown storefront or a
  Neighborhood house, and right-click → "Go inside", work exactly as today.
- **Right-click menus** everywhere (people, buildings, Ash, yourself).
- **WASD + click-to-move**, including iso-room A\* pathfinding and wall
  sliding. Edge exits hook into the existing clamps; movement feel inside a
  scene does not change.
- **`goTo` itself** — all its side effects (NPC seeding, first-visit XP,
  place hooks, saving, sounds, music) stay; the rework only adds callers
  (edges, map spots) and an arrival-position parameter.
- **`drive()`** — still teleports to a random other place, as today.
- **Saves** — no save keys change (`yoville-save-v1`, `yoworld-save`,
  `yoworld-wallet`, `yoworld-theme`), no new fields needed: visited flags
  already exist per place. Package `name` and appId untouched.
- **My Rooms** (`home.html` / `script.js`) — not part of this rework at
  all; its own Town pill already returns to town.
- The Arcade overlay, photo mode, decorate mode — unchanged, beyond the
  layering note in §3.

### Open picks for Jacob (defaults proposed)

1. **Map look** — the concept, or a redo in another style. *(Gate for
   everything.)*
2. **Exit glow** — always-on soft glow vs. fade-in when near the edge.
   *(Default: fade-in near the edge — cleaner scenes.)*
3. **Beach signpost flavour text** — keep, change, or no signpost.
   *(Default: keep, his wording wins.)*
4. **Garage door exit → Neighborhood** — or should it open onto Downtown?
   *(Default: Neighborhood, it's the house's garage.)*

---

## 7. Phased build plan (each phase gated on Jacob's go, as always)

- **Phase 1 — The map screen.** Illustrated map overlay per the approved
  concept; corner button + left-rail Map opens it; spots travel via
  `goTo` (centre spawn); old text-list sheet retired; dock still present
  during this phase (nothing breaks if Jacob stops here).
  *Proof: every spot travels to the right place; YOU ARE HERE and +8 XP
  tags correct on fresh and returning saves; Esc/✕/outside-click close.*
- **Phase 2 — Edge exits.** The outdoor chain (Neighborhood ⇄ Downtown ⇄
  Park ⇄ Beach) with intent-based triggers, arrival spawns, cooldown, and
  the exit-glow hints in the approved style.
  *Proof: walk every link both ways with WASD and with clicks; no
  bounce-back chains; soft edges stop cleanly everywhere else.*
- **Phase 3 — Interior doors out.** Bottom-edge exits for all 10
  interiors to their host areas, arrivals in front of the right
  building/house.
  *Proof: enter and walk out of every interior; Garage round-trip via
  map-in / walk-out; café shift and fishing state behave (goTo guards).*
- **Phase 4 — Bar removal.** Delete the dock, move the right-click hint
  to the map footer, remove the dock wiring from `goTo`, stage reclaims
  the height; full regression pass (photo mode, decorate, minimum window
  size, My Rooms round-trip).
  *Proof: no dead space, no orphaned code paths, everything in §6 still
  works; version bump + README/spec notes, per house rules.*

No phase starts without Jacob's personal go, and Phase 1 does not start
until he has picked the map look.
