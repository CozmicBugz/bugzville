/* ============================================================
   BugzVille — game logic. Single file, no build step.
   ============================================================ */
(function () {
"use strict";
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
var rnd = function (a, b) { return a + Math.random() * (b - a); };
var pick = function (a) { return a[(Math.random() * a.length) | 0]; };
var fmt = function (n) { return Math.round(n).toLocaleString("en-US"); };
var now = function () { return Date.now(); };
var today = function () { return new Date().toISOString().slice(0, 10); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
};
function shade(hex, amt) {
  var c = String(hex).replace("#", "");
  if (c.length === 3) c = c.split("").map(function (x) { return x + x; }).join("");
  var n = parseInt(c, 16);
  if (!isFinite(n)) return hex;
  var r = clamp(Math.round(((n >> 16) & 255) + 255 * amt), 0, 255);
  var g = clamp(Math.round(((n >> 8) & 255) + 255 * amt), 0, 255);
  var b = clamp(Math.round((n & 255) + 255 * amt), 0, 255);
  return "rgb(" + r + "," + g + "," + b + ")";
}

/* ---------------- DATA ---------------- */
var SKINS = ["#f6d3b3", "#eec2a0", "#d9a172", "#b87b4c", "#8d5a33", "#f2dcc9", "#c98f63"];
var HAIRS = ["#2b1b13", "#5b3a1e", "#a0602a", "#d9a441", "#e8d6b0", "#b5452b", "#7a4bd6", "#ff6fa5"];
var SHIRTS = ["#ff5c8a", "#8a5cff", "#3ecfa0", "#ffc247", "#6fb8ff", "#1b1430", "#ff8a4c", "#f4f0ff"];

var PLACES = {
  downtown:     { name: "Downtown",     kind: "outdoor", theme: "city",   n: 9, wx: [.16, .84] },
  neighborhood: { name: "Neighborhood", kind: "outdoor", theme: "suburb", n: 8, wx: [.14, .86] },
  park:         { name: "Park",         kind: "outdoor", theme: "park",   n: 8, wx: [.14, .86] },
  beach:        { name: "Beach",        kind: "outdoor", theme: "beach",  n: 7, wx: [.14, .86] },
  market:       { name: "Market",       kind: "indoor",  theme: "market", n: 8, wx: [.16, .84] },
  home:         { name: "My Home",      kind: "indoor",  theme: "home",   n: 1, wx: [.30, .70] },
  garage:       { name: "Garage",       kind: "indoor",  theme: "garage", n: 1, wx: [.30, .70] },
  cafe:         { name: "Café",         kind: "indoor",  theme: "cafe",   n: 4, wx: [.20, .80] },
  club:         { name: "Club",         kind: "indoor",  theme: "club",   n: 8, wx: [.16, .84] },
  arcade:       { name: "Arcade",       kind: "indoor",  theme: "arcade", n: 5, wx: [.16, .84] },
  petshop:      { name: "Pet Shop",     kind: "indoor",  theme: "petshop", n: 3, wx: [.16, .84] },
  bank:         { name: "Bank",         kind: "indoor",  theme: "bank",   n: 3, wx: [.25, .75] },
  mia:          { name: "Mia's House",  kind: "indoor",  theme: "home",   n: 1, wx: [.30, .70] },
  leo:          { name: "Leo's House",  kind: "indoor",  theme: "home",   n: 1, wx: [.30, .70] }
};
var PLACE_ORDER = ["downtown", "neighborhood", "home", "garage", "market", "bank", "park", "beach", "cafe", "club", "arcade", "petshop"];
var PLACE_ICON = { downtown: "🏙️", neighborhood: "🏘️", home: "🏠", garage: "🚗", market: "🛒", bank: "🏦", park: "🌳", beach: "🏖️", cafe: "☕", club: "🪩", arcade: "🕹️", petshop: "🐾" };

var ITEMS = [
  { id: "sofa-pink",   n: "Pink Sofa",       cat: "furniture", price: 180,  ic: "🛋️", kind: "sofa",    c: "#ff9ec4", desc: "Seat 2. Very sit-able." },
  { id: "sofa-mint",   n: "Mint Sofa",       cat: "furniture", price: 220,  ic: "🛋️", kind: "sofa",    c: "#9fe3cd", desc: "Cooler than it looks." },
  { id: "sofa-violet", n: "Velvet Sofa",     cat: "furniture", price: 340,  ic: "🛋️", kind: "sofa",    c: "#b79cff", desc: "Fancy living." },
  { id: "armchair",    n: "Armchair",        cat: "furniture", price: 140,  ic: "🪑", kind: "chair",   c: "#f2c27a", desc: "A single, dignified seat." },
  { id: "chair-mint",  n: "Bistro Chair",    cat: "furniture", price: 90,   ic: "🪑", kind: "chair",   c: "#8fd9c0", desc: "Small and cheerful." },
  { id: "table-round", n: "Round Table",     cat: "furniture", price: 160,  ic: "🪵", kind: "table",   c: "#c98b53", desc: "Holds your drinks." },
  { id: "table-glass", n: "Glass Table",     cat: "furniture", price: 280,  ic: "🍸", kind: "table",   c: "#bfe6f5", desc: "Very modern." },
  { id: "bed-pink",    n: "Pink Bed",        cat: "furniture", price: 300,  ic: "🛏️", kind: "bed",     c: "#ff9ec4", desc: "Sleep to restore energy." },
  { id: "bed-blue",    n: "Blue Bed",        cat: "furniture", price: 300,  ic: "🛏️", kind: "bed",     c: "#8fbcff", desc: "Deep sleep guaranteed." },
  { id: "rug-round",   n: "Round Rug",       cat: "furniture", price: 70,   ic: "⚪", kind: "rug",     c: "#ffd6e6", desc: "Under everything." },
  { id: "rug-stripe",  n: "Striped Rug",     cat: "furniture", price: 110,  ic: "🎨", kind: "rug",     c: "#cbb6ff", desc: "Bold floor choices." },
  { id: "lamp-floor",  n: "Floor Lamp",      cat: "furniture", price: 95,   ic: "💡", kind: "lamp",    c: "#ffe9a8", desc: "Click to switch on and off." },
  { id: "bookshelf",   n: "Bookshelf",       cat: "furniture", price: 200,  ic: "📚", kind: "shelf",   c: "#a86b3c", desc: "Read a book for XP." },
  { id: "tv",          n: "Big TV",          cat: "furniture", price: 420,  ic: "📺", kind: "tv",      c: "#2a2540", desc: "Watch something." },
  { id: "fridge",      n: "Fridge",          cat: "furniture", price: 260,  ic: "🧊", kind: "fridge",  c: "#dfe9f2", desc: "Snack for energy." },
  { id: "plant",       n: "Potted Palm",     cat: "furniture", price: 60,   ic: "🪴", kind: "plant",   c: "#5fbf7a", desc: "Alive, allegedly." },
  { id: "piano",       n: "Upright Piano",   cat: "furniture", price: 520,  ic: "🎹", kind: "piano",   c: "#2f2536", desc: "Play a tune for XP." },
  { id: "desk",        n: "Work Desk",       cat: "furniture", price: 240,  ic: "🖥️", kind: "desk",    c: "#8a6a4f", desc: "Do a shift for coins." },
  { id: "beanbag",     n: "Bean Bag",        cat: "furniture", price: 80,   ic: "🫧", kind: "beanbag", c: "#ffb4a2", desc: "Sink into it." },
  { id: "fireplace",   n: "Fireplace",       cat: "furniture", price: 380,  ic: "🔥", kind: "fire",    c: "#8a5a3c", desc: "Cosy on a cold night." },
  { id: "pooltable",   n: "Pool Table",      cat: "furniture", price: 460,  ic: "🎱", kind: "pool",    c: "#2f8f5b", desc: "Play a game for XP." },
  { id: "hottub",      n: "Hot Tub",         cat: "furniture", price: 600,  ic: "🛁", kind: "tub",     c: "#8fd3e8", desc: "Relax, restore energy." },
  { id: "counter-kitchen", n: "Kitchen Counter", cat: "furniture", price: 240, ic: "🍳", kind: "counter", c: "#b08954", desc: "Chop, stir, serve. (v2.16)" },
  { id: "tub-bath",    n: "Bathtub",         cat: "furniture", price: 320,  ic: "🛁", kind: "bath",    c: "#dceef5", desc: "A proper soak. (v2.16)" },
  { id: "toilet",      n: "Toilet",          cat: "furniture", price: 150,  ic: "🚽", kind: "toilet",  c: "#eef2f5", desc: "Every home needs one. (v2.16)" },
  { id: "dresser",     n: "Dresser",         cat: "furniture", price: 210,  ic: "🗄️", kind: "dresser", c: "#9a6a44", desc: "Four drawers of storage. (v2.16)" },
  { id: "wall-art",    n: "Framed Art",      cat: "decor", price: 85,  ic: "🖼️", kind: "art",    c: "#ffd6e6", desc: "Instant taste." },
  { id: "wall-clock",  n: "Wall Clock",      cat: "decor", price: 65,  ic: "🕰️", kind: "clock",  c: "#f3e6cf", desc: "It ticks." },
  { id: "poster",      n: "Band Poster",     cat: "decor", price: 55,  ic: "🎸", kind: "poster", c: "#7a4bd6", desc: "Loud." },
  { id: "cactus",      n: "Tiny Cactus",     cat: "decor", price: 35,  ic: "🌵", kind: "cactus", c: "#6cc08b", desc: "Low maintenance." },
  { id: "balloons",    n: "Balloon Bunch",   cat: "decor", price: 45,  ic: "🎈", kind: "balloon",c: "#ff7aa8", desc: "Party anywhere." },
  { id: "statue",      n: "Garden Gnome",    cat: "decor", price: 120, ic: "🧙", kind: "gnome",  c: "#ff8a4c", desc: "Guards the place." },
  { id: "neon",        n: "Neon Sign",       cat: "decor", price: 210, ic: "💠", kind: "neon",   c: "#8a5cff", desc: "Says your name in light." },
  { id: "wall-blush",  n: "Blush Wallpaper", cat: "wall", price: 90,  ic: "🟥", wall: "#ffd9e6", desc: "Soft pink walls." },
  { id: "wall-mint",   n: "Mint Wallpaper",  cat: "wall", price: 90,  ic: "🟩", wall: "#cdeee1", desc: "Fresh green walls." },
  { id: "wall-lilac",  n: "Lilac Wallpaper", cat: "wall", price: 90,  ic: "🟪", wall: "#e2d6ff", desc: "Dreamy violet walls." },
  { id: "wall-sand",   n: "Sand Wallpaper",  cat: "wall", price: 90,  ic: "🟨", wall: "#f5e6c8", desc: "Warm beige walls." },
  { id: "wall-ink",    n: "Ink Wallpaper",   cat: "wall", price: 140, ic: "⬛", wall: "#3a3357", desc: "Dark and dramatic." },
  { id: "floor-oak",   n: "Oak Floor",       cat: "floor", price: 120, ic: "🟫", floor: "#c89b6a", desc: "Classic wood." },
  { id: "floor-tile",  n: "Checker Tile",    cat: "floor", price: 150, ic: "⬜", floor: "#ece6f7", desc: "Black and white, sort of." },
  { id: "floor-rug",   n: "Plush Carpet",    cat: "floor", price: 130, ic: "🟪", floor: "#d8c9f2", desc: "Soft underfoot." },
  /* Building pieces (v2.16): the Build Mode stock — walls, doors,
     fences and paths, drawn as iso assets like the furniture. */
  { id: "wall-wood",   n: "Wooden Wall",     cat: "build", price: 60,  ic: "🪵", kind: "wallseg",     c: "#b08954", desc: "A wall segment, wood planks. (v2.16)" },
  { id: "wall-brick",  n: "Brick Wall",      cat: "build", price: 75,  ic: "🧱", kind: "wallseg",     c: "#b0563a", desc: "A wall segment, red brick. (v2.16)" },
  { id: "wall-white",  n: "White Wall",      cat: "build", price: 70,  ic: "⬜", kind: "wallseg",     c: "#e8e2d2", desc: "A wall segment, clean white. (v2.16)" },
  { id: "door-wood",   n: "Wooden Door",     cat: "build", price: 90,  ic: "🚪", kind: "doorpiece",   c: "#8a5a34", desc: "A door in its own frame. (v2.16)" },
  { id: "window-piece", n: "Window",         cat: "build", price: 65,  ic: "🪟", kind: "windowpiece", c: "#e8e2d2", desc: "A wall segment with a window. (v2.16)" },
  { id: "roof-red",    n: "Roof Piece",      cat: "build", price: 110, ic: "🏠", kind: "roofpiece",   c: "#b0402f", desc: "A sloped roof slab. (v2.16)" },
  { id: "fence-picket", n: "Picket Fence",   cat: "build", price: 30,  ic: "🌼", kind: "fence",       c: "#e8e2d2", desc: "One run of picket fence. (v2.16)" },
  { id: "gate-garden", n: "Garden Gate",     cat: "build", price: 55,  ic: "⛩️", kind: "gate",        c: "#8a5a34", desc: "A gate for the fence line. (v2.16)" },
  { id: "path-stone",  n: "Stone Path Tile", cat: "build", price: 15,  ic: "🪨", kind: "pathtile",    c: "#9aa3ad", desc: "One flat stone tile. (v2.16)" },
  { id: "lamp-post",   n: "Lamp Post",       cat: "build", price: 120, ic: "🏮", kind: "lamppost",    c: "#3a3f52", desc: "Street light for your lot. (v2.16)" },
  { id: "sign-wood",   n: "Wooden Sign",     cat: "build", price: 45,  ic: "🪧", kind: "sign",        c: "#a5713f", desc: "A sign post with a blank board. (v2.16)" },
  { id: "car-hatch",   n: "Little Hatch",    cat: "car", price: 1200, ic: "🚙", car: { body: "#ff7aa8", roof: "#ffd6e6", spd: 1.0,  seats: 2 }, desc: "Your first wheels." },
  { id: "car-convert", n: "Sunset Convertible", cat: "car", price: 5200, ic: "🚗", car: { body: "#e0326b", roof: "#ffd1e3", spd: 1.6, seats: 2, conv: true }, desc: "Top down, tunes up. The fast one. (v2.8)" },
  /* Arcade prizes (v2.6) — bought with tickets at the Prize Counter,
     never for coins, so the Shop's coin tabs skip them (prizeOnly) */
  { id: "acc-pixel",   n: "Pixel Shades",    cat: "prize", prize: 40,  ic: "👾", acc: "👾", desc: "Arcade-exclusive shades. Wear them from the Closet." },
  { id: "acc-halo",    n: "Star Halo",       cat: "prize", prize: 60,  ic: "🌟", acc: "🌟", desc: "A little star that hovers with you. Closet-wearable." },
  { id: "cab-mini",    n: "Retro Cabinet",   cat: "decor", prize: 80,  ic: "🕹️", kind: "cab", c: "#e0326b", prizeOnly: true, desc: "A tiny arcade cabinet for your place. Place it with Decorate." },
  { id: "plush-bug",   n: "Bug Plush",       cat: "decor", prize: 50,  ic: "🧸", kind: "beanbag", c: "#7ee08a", prizeOnly: true, desc: "A squishy bug friend. Place it with Decorate." },
  { id: "trophy-art",  n: "Champion Trophy", cat: "decor", prize: 100, ic: "🏆", kind: "art", c: "#ffc247", prizeOnly: true, desc: "Proof you beat the Arcade. Place it with Decorate." },
  { id: "car-sedan",   n: "Town Sedan",      cat: "car", price: 2400, ic: "🚗", car: { body: "#6fb8ff", roof: "#cfe8ff", spd: 1.15, seats: 4 }, desc: "Comfortable and sensible." },
  { id: "car-suv",     n: "Trail SUV",       cat: "car", price: 3800, ic: "🚙", car: { body: "#3ecfa0", roof: "#d6f6ec", spd: 1.25, seats: 5 }, desc: "Room for the whole crew." },
  { id: "car-truck",   n: "Pickup Truck",    cat: "car", price: 3100, ic: "🛻", car: { body: "#ff8a4c", roof: "#ffe0cc", spd: 1.1,  seats: 3 }, desc: "Hauls furniture for free." },
  { id: "car-sport",   n: "Violet Sport",    cat: "car", price: 6200, ic: "🏎️", car: { body: "#8a5cff", roof: "#e4dbff", spd: 1.75, seats: 2 }, desc: "Fast. Loud. Yours." },
  { id: "car-gold",    n: "Gold Cruiser",    cat: "car", price: 9500, ic: "🚘", car: { body: "#ffc247", roof: "#fff0c2", spd: 1.9,  seats: 2 }, desc: "Everyone waves at this one." },
  { id: "acc-cap",     n: "Bug Cap",         cat: "style", price: 150, ic: "🧢", acc: "🧢", desc: "Sporty. Very BugzVille." },
  { id: "acc-bow",     n: "Hair Bow",        cat: "style", price: 120, ic: "🎀", acc: "🎀", desc: "Cute on any hairstyle." },
  { id: "acc-shades",  n: "Sun Shades",      cat: "style", price: 220, ic: "🕶️", acc: "🕶️", desc: "Instant cool." },
  { id: "acc-phones",  n: "Headphones",      cat: "style", price: 320, ic: "🎧", acc: "🎧", desc: "For club nights." },
  { id: "acc-star",    n: "Star Shades",     cat: "style", price: 400, ic: "⭐", acc: "⭐", desc: "You ARE the star." },
  { id: "acc-crown",   n: "Gold Crown",      cat: "style", price: 800, ic: "👑", acc: "👑", desc: "Royalty of the Ville." },
  { id: "acc-flower",  n: "Flower Crown",    cat: "style", price: 260, ic: "🌸", acc: "🌸", desc: "Spring, worn year-round. (v2.8)" },
  { id: "acc-party",   n: "Party Hat",       cat: "style", price: 180, ic: "🎉", acc: "🎉", desc: "Always ready to celebrate. (v2.8)" },
  { id: "outfit-gown", n: "Golden Gown",     cat: "style", price: 900, ic: "👑", outfit: "gown", desc: "Unlocks the Golden Gown outfit in your Closet. (v2.8)" },
  { id: "outfit-vsuit", n: "Violet Suit",    cat: "style", price: 850, ic: "🟣", outfit: "vsuit", desc: "Unlocks the Violet Suit outfit in your Closet. (v2.8)" }
];
function itemDef(id) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i]; return null; }

/* Hair styles + accessories (v1.7) */
var HAIRSTYLES = [
  { id: "classic",  n: "Classic" },
  { id: "long",     n: "Long" },
  { id: "ponytail", n: "Ponytail" },
  { id: "bun",      n: "Top Bun" },
  { id: "mohawk",   n: "Mohawk" },
  { id: "bald",     n: "Bald" }
];
/* Accessory anchors (v2.10.1): the v1.7 offsets were eyeballed and
   the emoji floated off the head. These are measured: head box on the
   LPC sheets is x 21-42, hair top y≈13, eyes y≈25, ears y≈27 (64px
   cell, standing rows). y = the sprite-local Y the glyph's anchor
   point must land on; p "b" anchors the glyph's bottom edge, "c" its
   centre; bot/ctr are that anchor's offset from the text baseline in
   em, calibrated against the emoji font itself in Electron. dx is a
   sprite-local X shift. Sitting sprites (row 4) carry the head ~10px
   lower — the sprite renderer adds that. */
var ACC_ANCHOR = {
  "acc-phones": { p: "c", y: 21, ctr: -.34 },
  "acc-crown":  { p: "b", y: 15, bot: .19 },
  "acc-party":  { p: "b", y: 15, bot: .21, dx: 4 },
  "acc-cap":    { p: "b", y: 17, bot: .07 },
  "acc-flower": { p: "c", y: 13, ctr: -.34, dx: 6 },
  "acc-bow":    { p: "c", y: 12, ctr: -.32, dx: 6 },
  "acc-halo":   { p: "c", y: 4,  ctr: -.33 },
  "acc-shades": { p: "c", y: 25, ctr: -.345 },
  "acc-star":   { p: "c", y: 25, ctr: -.36 },
  "acc-pixel":  { p: "c", y: 24, ctr: -.345 }
};
function accAnchorFor(id) { return ACC_ANCHOR[id] || { p: "b", y: 15, bot: .19 }; }

var OUTFITS = [
  { id: "tee",    n: "Tee & Jeans",  ic: "👕", c: "#3a3357" },
  { id: "dress",  n: "Summer Dress", ic: "👗", c: "#ff5c8a" },
  { id: "hoodie", n: "Hoodie",       ic: "🧥", c: "#8a5cff" },
  { id: "suit",   n: "Sharp Suit",   ic: "🤵", c: "#1b1430" },
  { id: "shorts", n: "Shorts & Tee", ic: "🩳", c: "#3ecfa0" },
  { id: "denim",  n: "Denim Jacket", ic: "🧢", c: "#4a7fd6" },
  { id: "pjs",    n: "Cozy PJs",     ic: "🩱", c: "#b79cff" },
  { id: "swim",   n: "Swimwear",     ic: "🩲", c: "#ffc247" },
  /* shop-bought outfits (v2.8): base maps to an LPC garment family,
     locked names the Shop item that unlocks them */
  { id: "gown",   n: "Golden Gown",  ic: "👑", c: "#ffc247", base: "dress", locked: "outfit-gown" },
  { id: "vsuit",  n: "Violet Suit",  ic: "🟣", c: "#8a5cff", base: "suit",  locked: "outfit-vsuit" }
];

/* v2.14: the AI townsfolk (NPC_NAMES / NPC_LOOKS / CHATTER / REPLIES)
   were removed — the town is being prepped for real players. */

/* ---------------- SAVE ---------------- */
var SAVE_KEY = "yoville-save-v1";
function blankSave() {
  return {
    v: 1, started: false,
    player: { name: "You", skin: SKINS[0], hair: HAIRS[0], shirt: SHIRTS[0], hairStyle: "classic", accessory: null },
    coins: 1500, gems: 10, xp: 0, energy: 100, place: "downtown", outfit: "tee",
    owned: [], placed: {}, build: {}, walls: {}, floors: {}, cars: [], activeCar: null, catchBag: {},
    tickets: 0, /* Arcade tickets (v2.6) */
    clock: 600, weather: null,
    ash: { bond: 0, lastFedDay: -1, gifts: 0, day: 0, giftDay: -1, petDay: -1, petCount: 0,
           pet: { treats: 0, ball: false, collars: ["red"], collar: "red", ballDay: -1, ballCount: 0 } }, /* Ash care (v2.12); Pet Shop goods (v2.13) live in ash.pet */
    lastDay: today(), daily: { quests: {}, bonus: false },
    stats: { visits: 0, waves: 0, dances: 0, drives: 0, chats: 0, purchases: 0, shifts: 0 },
    flags: {}
  };
}
var S = blankSave();
function load() {
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      var w0 = JSON.parse(localStorage.getItem("yoworld-wallet") || "null");
      if (w0 && Number.isFinite(w0.coins)) S.coins = w0.coins;
      return false;
    }
    var d = JSON.parse(raw);
    if (!d || typeof d !== "object") return false;
    S = Object.assign(blankSave(), d);
    S.player = Object.assign(blankSave().player, d.player || {});
    S.stats = Object.assign(blankSave().stats, d.stats || {});
    S.daily = Object.assign({ quests: {}, bonus: false }, d.daily || {});
    S.placed = d.placed || {}; S.build = d.build || {}; S.walls = d.walls || {}; S.floors = d.floors || {};
    S.cars = d.cars || []; S.owned = d.owned || []; S.flags = d.flags || {}; S.catchBag = d.catchBag || {};
    delete S.friends; /* v2.14: NPC friendship retired — old saves load fine, the field is dropped */
    S.ash = Object.assign(blankSave().ash, d.ash || {}); /* v2.12: old saves get Ash defaults (bond 0) */
    S.ash.pet = Object.assign(blankSave().ash.pet, (d.ash && d.ash.pet) || {}); /* v2.13: pre-Pet-Shop saves get red collar, no ball, 0 treats */
    if (!Array.isArray(S.ash.pet.collars) || !S.ash.pet.collars.length) S.ash.pet.collars = ["red"];
    if (S.ash.pet.collars.indexOf("red") < 0) S.ash.pet.collars.unshift("red"); /* red is free, always owned */
    if (S.ash.pet.collars.indexOf(S.ash.pet.collar) < 0) S.ash.pet.collar = "red";
    /* shared wallet (v0.6): town and My Rooms use ONE coin purse */
    try {
      var w = JSON.parse(localStorage.getItem("yoworld-wallet") || "null");
      if (w && Number.isFinite(w.coins)) S.coins = w.coins;
    } catch (e) {}
    if (!PLACES[S.place]) S.place = "downtown";
    PLACE_ORDER.forEach(function (p) { if (!Array.isArray(S.placed[p])) S.placed[p] = []; });
    /* v2.10.1: a save that has a cosmetic (accessory / outfit unlock)
       placed as decor gets it handed back to the Closet — it stays in
       S.owned, only the bogus placement is removed. Never deleted. */
    var unplacedCosmetics = false;
    PLACE_ORDER.forEach(function (p) {
      S.placed[p] = S.placed[p].filter(function (it) {
        var d = itemDef(it.id);
        if (!d || !(d.acc || d.outfit)) return true;
        if (S.owned.indexOf(it.id) < 0) S.owned.push(it.id);
        unplacedCosmetics = true;
        return false;
      });
    });
    if (unplacedCosmetics) save();
    return !!S.started;
  } catch (e) { return false; }
}
var saveTimer = 0;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(function () {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(S));
      localStorage.setItem("yoworld-wallet", JSON.stringify({ coins: S.coins }));
    } catch (e) {}
  }, 150);
}

/* ---------------- LEVELS ---------------- */
function xpFor(lv) { return 60 + lv * 40; }
function levelOf(xp) {
  var lv = 1, acc = 0, need = xpFor(1);
  while (xp >= acc + need && lv < 99) { acc += need; lv++; need = xpFor(lv); }
  return { lv: lv, into: xp - acc, need: need };
}
function addXP(n) {
  var before = levelOf(S.xp).lv;
  S.xp += n;
  var after = levelOf(S.xp).lv;
  if (after > before) {
    var gems = (after - before) * 2;
    S.gems += gems;
    toast("Level " + after + "! +" + gems + " gems ◆");
    burst(0.5, 0.6, "#ffc247", 26);
    sfx("level");
  }
  updateHud(); save();
}

/* ---------------- QUESTS ---------------- */
var QUESTS = [
  { id: "visit3",  t: "Get around",     s: "Visit 3 different places",   goal: 3, coins: 200, gems: 1 },
  { id: "wave5",   t: "Say hello",      s: "Wave 5 times",           goal: 5, coins: 150, gems: 1 },
  { id: "buy1",    t: "Treat yourself", s: "Buy 1 thing in the shop",    goal: 1, coins: 100, gems: 1 },
  { id: "dance1",  t: "Feel the beat",  s: "Dance anywhere",             goal: 1, coins: 120, gems: 1 },
  { id: "drive1",  t: "Sunday driver",  s: "Go for a drive",             goal: 1, coins: 180, gems: 1 },
  { id: "chat3",   t: "Small talk",     s: "Send 3 chat messages",       goal: 3, coins: 130, gems: 1 },
  { id: "coins2k", t: "Coin collector", s: "Hold 2,000 coins at once",   goal: 1, coins: 250, gems: 2 },
  { id: "arcade1", t: "Game on",        s: "Play an arcade game",        goal: 1, coins: 150, gems: 1 }
];
function rollDay() {
  if (S.lastDay !== today()) {
    S.lastDay = today(); S.daily = { quests: {}, bonus: false }; S.energy = 100; save();
  }
}
function qProg(id) { rollDay(); return S.daily.quests[id] || 0; }
function qTick(id, n) {
  if (n === undefined) n = 1;
  rollDay();
  var q = null;
  for (var i = 0; i < QUESTS.length; i++) if (QUESTS[i].id === id) q = QUESTS[i];
  if (!q) return;
  var cur = qProg(id);
  if (cur >= q.goal) return;
  S.daily.quests[id] = clamp(cur + n, 0, q.goal);
  if (S.daily.quests[id] >= q.goal) {
    S.coins += q.coins; S.gems += q.gems;
    toast("Quest done: " + q.t + " +" + q.coins + " coins +" + q.gems + "◆");
    sfx("coin");
  }
  updateHud(); renderQuestMini(); save();
}

/* ---------------- AUDIO ---------------- */
var actx = null, sfxOn = true, volLevel = .8;
var masterGain = null, sfxBus = null, noiseBuf = null;
function audio() {
  if (!actx) {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    if (actx) {
      /* everything routes through one master gain (v2.3): the topbar
         volume slider and the mute toggle both drive it */
      masterGain = actx.createGain();
      masterGain.gain.value = volLevel;
      masterGain.connect(actx.destination);
      sfxBus = actx.createGain();
      sfxBus.connect(masterGain);
      noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
      var nd = noiseBuf.getChannelData(0);
      for (var ni = 0; ni < nd.length; ni++) nd[ni] = Math.random() * 2 - 1;
    }
  }
  return actx;
}
/* small synth helpers shared by sfx, footsteps and the music engine */
function tone(freq, t, dur, type, vol, dest, attack) {
  if (!actx || !dest) return;
  var o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + (attack || .01));
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(t + dur + .05);
}
function noiseHit(t, dur, vol, dest, fType, fFreq) {
  if (!actx || !dest || !noiseBuf) return;
  var src = actx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  var f = actx.createBiquadFilter(); f.type = fType; f.frequency.value = fFreq;
  var g = actx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t, Math.random() * .5); src.stop(t + dur + .02);
}
var sfxCounts = { step: 0, door: 0, ching: 0 };
function sfx(kind) {
  if (!sfxOn) return;
  var a = audio(); if (!a) return;
  if (a.state === "suspended") { try { a.resume(); } catch (e) {} }
  var t = a.currentTime;
  if (kind === "door") { /* two soft bells on entering a building (v2.3) */
    sfxCounts.door++;
    tone(1318.5, t, .34, "sine", .045, sfxBus);
    tone(1975.5, t + .09, .38, "sine", .04, sfxBus);
    return;
  }
  if (kind === "ching") { /* register ka-ching on money in (v2.3) */
    sfxCounts.ching++;
    tone(987.8, t, .16, "triangle", .05, sfxBus);
    tone(1318.5, t + .05, .18, "triangle", .05, sfxBus);
    tone(1568, t + .1, .24, "triangle", .045, sfxBus);
    noiseHit(t, .08, .018, sfxBus, "highpass", 7000);
    return;
  }
  var map = {
    coin: [880, 1320, .10, "triangle", .05], pop: [520, 700, .08, "sine", .04],
    step: [180, 150, .04, "sine", .012], level: [523, 1046, .35, "triangle", .06],
    click: [420, 380, .05, "square", .015], error: [220, 160, .16, "sawtooth", .03],
    drive: [140, 90, .25, "sawtooth", .03]
  };
  var d = map[kind] || map.click;
  var g = a.createGain(), o = a.createOscillator();
  o.type = d[3]; o.frequency.setValueAtTime(d[0], t);
  o.frequency.exponentialRampToValueAtTime(Math.max(40, d[1]), t + d[2]);
  g.gain.setValueAtTime(d[4], t);
  g.gain.exponentialRampToValueAtTime(.0001, t + d[2]);
  o.connect(g); g.connect(sfxBus || a.destination);
  o.start(t); o.stop(t + d[2] + .02);
}

/* ---------------- CANVAS ---------------- */
var stage = $("#stage");
var ctx = stage.getContext("2d");
var W = 0, H = 0, DPR = 1;
function resize() {
  var r = stage.getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  stage.width = Math.round(W * DPR); stage.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
window.addEventListener("resize", resize);

var player = { x: .5, y: .78, tx: .5, ty: .78, walk: 0, moving: false, action: null, actionT: 0, speed: .00042 };
/* Ash (v0.7): the player's black-and-tan dog — follows everywhere */
var ash = { x: .44, y: .82, walk: 0, moving: false, petAt: 0 };

/* Fishing (v0.8): cast at the Beach or the Park pond, sell at the Market */
var fishing = null;
var FISH = [
  { n: "Old Boot",    ic: "🥾", price: 1,  w: 8 },
  { n: "Minnow",      ic: "🐟", price: 6,  w: 30 },
  { n: "Sunny Perch", ic: "🐠", price: 12, w: 25 },
  { n: "Bluegill",    ic: "🐟", price: 18, w: 18 },
  { n: "Big Bass",    ic: "🐡", price: 30, w: 12 },
  { n: "Golden Koi",  ic: "✨", price: 90, w: 7 }
];
function startFishing() {
  if (S.place !== "beach" && S.place !== "park") { toast("No water here — try the Beach or the Park pond 🎣"); return; }
  if (fishing) { toast("Your line is already in the water…"); return; }
  fishing = { biteAt: now() + rnd(2000, 4500) };
  sfx("pop");
  say(S.player.name, "Fishing… 🎣", player.x, player.y - .12);
}
function doCatch() {
  var total = 0, i;
  for (i = 0; i < FISH.length; i++) total += FISH[i].w;
  var roll = Math.random() * total, f = FISH[0];
  for (i = 0; i < FISH.length; i++) { roll -= FISH[i].w; if (roll <= 0) { f = FISH[i]; break; } }
  S.catchBag[f.n] = (S.catchBag[f.n] || 0) + 1;
  fishing = null;
  burst(player.x + .06, player.y - .04, "#8fe0ef", 12);
  sfx("coin");
  say(S.player.name, "Caught a " + f.n + "! " + f.ic + " (" + f.price + "c at the Market)", player.x, player.y - .12);
  addXP(4);
  save();
}
function catchCount() {
  var n = 0; for (var k2 in S.catchBag) n += S.catchBag[k2];
  return n;
}
function sellCatch() {
  if (S.place !== "market") { toast("Sell your catch at the Market 🛒"); return; }
  if (!catchCount()) { toast("Your catch bag is empty — go fishing first 🎣"); return; }
  var total = 0;
  FISH.forEach(function (f) { total += (S.catchBag[f.n] || 0) * f.price; });
  var n = catchCount();
  S.catchBag = {};
  S.coins += total;
  updateHud();
  addXP(5);
  sfx("ching");
  toast("Sold " + n + " catch for +" + total + " coins 🐟");
  say(S.player.name, "Sold my catch! +" + total + " coins", player.x, player.y - .12);
  save();
}
function petAsh() {
  say("Ash", "Woof! 🐾", ash.x, ash.y - .12);
  spawnEmote(ash, "❤️");
  burst(ash.x, ash.y - .08, "#ff5c8a", 8);
  sfx("pop");
  if (now() - ash.petAt > 10000) { ash.petAt = now(); addXP(2); }
  ashPetBond(); /* v2.12: a little bond too — capped per day, below */
}

/* ---------------- ASH CARE (v2.12) ----------------
   Ash has a bond of his own now, kept in S.ash inside the town save
   (never a new save key): { bond, lastFedDay, gifts, day, giftDay,
   petDay, petCount }. "Day" is the IN-GAME day — the town clock
   (v2.5) runs ~10 real minutes per day, and S.ash.day counts the
   midnights the clock has wrapped past (see updateActors). Bond
   tiers mirror the NPC friendship tiers (10 / 30 / 60) and scale
   the feeding XP and the stick gifts. Feeding uses the Kitchen
   fridge's own snacks — the same SNACKS list My Rooms serves. */
var ASH_TREATS = ["a cheese stick 🧀", "a cookie 🍪", "an apple 🍎", "a leftover slice of pizza 🍕"];
var ashGiftRun = null; /* a stick delivery in progress (runtime only) */
function ashTier() { var b = (S.ash && S.ash.bond) || 0; return b >= 60 ? 3 : b >= 30 ? 2 : b >= 10 ? 1 : 0; }
function ashTierName() { return ["New pup", "Friendly", "Friend", "Best friend"][ashTier()]; }
function addAshBond(n) {
  var before = ashTier();
  S.ash.bond = Math.min(100, ((S.ash && S.ash.bond) || 0) + n);
  var after = ashTier();
  if (after > before && after === 2) { toast("Ash is now your Friend! ❤️🐾"); chatLine("Ash", "is now your Friend! ❤️"); }
  if (after > before && after >= 3) { toast("Ash is now your Best friend! ❤️🐾✨"); chatLine("Ash", "is now your Best friend! ❤️"); spawnEmote(ash, "💖"); }
  save();
}
/* The happy spin: drawAsh cycles his four facings while spinUntil
   lasts (with a little hop), and the follow code holds him in place
   — it reads as a joyful turn, not a glitch. */
function ashSpin() {
  ash.spinT0 = now(); ash.spinUntil = now() + 880; /* two full turns */
  spawnEmote(ash, "❤️");
  setTimeout(function () { spawnEmote(ash, "❤️"); }, 320);
  if (ashTier() >= 3) setTimeout(function () { spawnEmote(ash, "💖"); }, 160); /* Best friends get the sparkle treatment */
}
function feedAsh() {
  if (S.ash.lastFedDay === S.ash.day) {
    toast("Ash is full — he already had his treat today 🐶");
    say("Ash", "*happy panting* 🐾", ash.x, ash.y - .12);
    sfx("error");
    return;
  }
  var tier = ashTier();
  var xpGain = 4 + tier * 2;
  var treat = pick(ASH_TREATS);
  S.ash.lastFedDay = S.ash.day;
  addAshBond(6);
  addXP(xpGain);
  ashSpin();
  spawnEmote(ash, "🍖");
  say("Ash", "Woof woof! 🍖", ash.x, ash.y - .12);
  burst(ash.x, ash.y - .08, "#ffc247", 10);
  sfx("pop");
  toast("You fed Ash " + treat + " (+" + xpGain + " XP · Ash bond " + S.ash.bond + "❤️)");
  save();
}
/* Petting adds a little bond — at most 3 times per in-game day, so
   it can't be farmed — and sometimes earns a happy spin. */
function ashPetBond() {
  if (S.ash.petDay !== S.ash.day) { S.ash.petDay = S.ash.day; S.ash.petCount = 0; }
  if (S.ash.petCount >= 3) return;
  S.ash.petCount++;
  addAshBond(1);
  if (Math.random() < .3) ashSpin();
  save();
}
/* Stick gifts: once in a while — checked when you arrive somewhere
   and when the clock rolls into a new day, never twice in one
   in-game day — Ash trots right up to you carrying a stick (drawn
   at his mouth by drawAsh while ashGiftRun lasts) and drops it:
   coins or XP, scaled by his bond tier. */
function maybeAshGift(fromRollover) {
  if (!S.started || ashGiftRun || ballRun) return;
  if (S.ash.giftDay === S.ash.day) return;
  if (Math.random() > (fromRollover ? .3 : .18)) return;
  S.ash.giftDay = S.ash.day; /* the day is claimed up front — no double-fires */
  S.ash.gifts = (S.ash.gifts || 0) + 1;
  ashGiftRun = { t0: now() };
  save();
}
function deliverAshGift() {
  ashGiftRun = null;
  var tier = ashTier();
  say("Ash", "Woof! Look what I found! 🪵", ash.x, ash.y - .12);
  spawnEmote(ash, "🪵");
  burst(ash.x, ash.y - .08, "#ffc247", 12);
  sfx("coin");
  if (Math.random() < .5) {
    var c = 15 + tier * 10;
    S.coins += c; updateHud();
    toast("Ash brought you a stick! +" + c + " coins 🪵");
  } else {
    var x = 6 + tier * 3;
    toast("Ash brought you a stick! +" + x + " XP 🪵");
    addXP(x);
  }
  ashSpin();
  save();
}
function ashDayRollover() {
  S.ash.day = (S.ash.day || 0) + 1;
  save();
  maybeAshGift(true);
}

/* ---------------- PET SHOP GOODS (v2.13) ----------------
   Everything the Pet Shop sells lives in S.ash.pet inside the town
   save (never a new save key): premium-treat count, the fetch ball,
   and Ash's collar colours (owned list + the one he's wearing).
   Red is the default and stays free forever. The collar palette is
   the single source for every renderer — town drawAshCollar and
   drawAshFlat read collarDef(); My Rooms keeps a mirrored copy in
   script.js (separate page) reading the same save field. */
var COLLAR_COLORS = {
  red:    { n: "Red",    band: "#e5484d", shade: "rgba(120,20,28,.55)",  price: 0 },
  blue:   { n: "Blue",   band: "#3f7fbf", shade: "rgba(18,48,105,.55)",  price: 40 },
  green:  { n: "Green",  band: "#2faf7d", shade: "rgba(12,80,52,.55)",   price: 40 },
  purple: { n: "Purple", band: "#8a5cff", shade: "rgba(52,26,120,.55)",  price: 40 },
  gold:   { n: "Gold",   band: "#f0a613", shade: "rgba(146,97,26,.55)",  price: 40 }
};
var COLLAR_ORDER = ["red", "blue", "green", "purple", "gold"];
var TREAT_PRICE = 25, BALL_PRICE = 60;
function petState() {
  if (!S.ash.pet) S.ash.pet = blankSave().ash.pet;
  return S.ash.pet;
}
function collarDef() { return COLLAR_COLORS[petState().collar] || COLLAR_COLORS.red; }
/* A Gourmet Biscuit from the Pet Shop: double the bond and XP of a
   fridge-snack feed, and it still counts as the day's one feed. */
function feedAshPremium() {
  var pet = petState();
  if (pet.treats <= 0) { toast("No Gourmet Biscuits left — the Pet Shop sells them 🦴"); sfx("error"); return; }
  if (S.ash.lastFedDay === S.ash.day) {
    toast("Ash is full — he already had his treat today 🐶");
    say("Ash", "*happy panting* 🐾", ash.x, ash.y - .12);
    sfx("error");
    return;
  }
  var tier = ashTier();
  var xpGain = (4 + tier * 2) * 2;
  pet.treats--;
  S.ash.lastFedDay = S.ash.day;
  addAshBond(12);
  addXP(xpGain);
  ashSpin();
  spawnEmote(ash, "🦴");
  say("Ash", "Woof woof!! 🦴✨", ash.x, ash.y - .12);
  burst(ash.x, ash.y - .08, "#ffc247", 12);
  sfx("pop");
  toast("You fed Ash a Gourmet Biscuit 🦴 (+" + xpGain + " XP · Ash bond " + S.ash.bond + "❤️)");
  save();
}
/* Fetch (v2.13): throw the ball and Ash chases it down, picks it up
   (drawn at his mouth by drawAsh, like the stick) and brings it
   back. The follow code in updateActors steers him: phase "fly"
   (the ball is in the air — he runs to the landing spot), "fetch"
   (arrived — pick it up), "return" (carry it back to the player).
   +1 bond per fetch, capped at 3 per in-game day like petting. */
var ballRun = null; /* a fetch in progress (runtime only) */
function throwBall() {
  var pet = petState();
  if (!pet.ball) { toast("Ash needs a ball first — the Pet Shop sells one 🎾"); sfx("error"); return; }
  if (ballRun || ashGiftRun) { toast("Ash is already chasing something! 🐶"); sfx("error"); return; }
  var dir = { down: [0, .17], up: [0, -.17], left: [-.17, 0], right: [.17, 0] }[player.face || "down"];
  var tx = clamp(player.x + dir[0] + rnd(-.03, .03), .06, .94);
  var ty = clamp(player.y + dir[1] + rnd(-.02, .02), .06, .94);
  if (isIso() && blockedAt(tx, ty)) { tx = clamp(player.x + dir[0] * .45, .06, .94); ty = clamp(player.y + dir[1] * .45, .06, .94); }
  ballRun = { phase: "fly", x: tx, y: ty, fx: player.x, fy: player.y, t0: now() };
  say(S.player.name, "Fetch, Ash! 🎾", player.x, player.y - .12);
  sfx("pop");
}
function deliverBall() {
  ballRun = null;
  var pet = petState();
  say("Ash", "Woof! 🎾", ash.x, ash.y - .12);
  spawnEmote(ash, "🎾");
  burst(ash.x, ash.y - .08, "#b8e62e", 10);
  sfx("coin");
  if (pet.ballDay !== S.ash.day) { pet.ballDay = S.ash.day; pet.ballCount = 0; }
  if (pet.ballCount < 3) {
    pet.ballCount++;
    addAshBond(1);
    toast("Ash fetched the ball! 🎾 (Ash bond " + S.ash.bond + "❤️)");
  } else {
    toast("Ash fetched the ball! 🎾");
  }
  if (Math.random() < .4) ashSpin();
  save();
}

/* Buildings (v1.1): enterable storefronts on the Downtown street */
var BUILDINGS = [
  { place: "cafe",    x: .08,  icon: "☕", name: "Café",     color: "#a4713f" },
  { place: "market",  x: .235, icon: "🛒", name: "Market",   color: "#3f7fbf" },
  { place: "petshop", x: .39,  icon: "🐾", name: "Pet Shop", color: "#2faf7d" },
  { place: "arcade",  x: .545, icon: "🕹️", name: "Arcade",   color: "#e0326b" },
  { place: "bank",    x: .70,  icon: "🏦", name: "Bank",     color: "#5d6b82" },
  { place: "club",    x: .855, icon: "🪩", name: "Club",     color: "#7757c9" }
];
/* Houses (v1.2): three of the Neighborhood houses are real, enterable homes */
var HOUSES = [
  { place: "home", x: .1, icon: "🏠", name: "Your House" },
  { place: "mia",  x: .5, icon: "💛", name: "Mia's House" },
  { place: "leo",  x: .9, icon: "🎮", name: "Leo's House" }
];
var BUILDING_ISO = { cafe: [.07, .09], market: [.235, .09], petshop: [.40, .09], arcade: [.565, .09], bank: [.73, .09], club: [.895, .09] };
var HOUSE_ISO = { home: [.12, .10], mia: [.50, .08], leo: [.88, .10] };

function buildingAt(p) {
  if (S.place !== "downtown") return null;
  for (var i = 0; i < BUILDINGS.length; i++) {
    var bp = BUILDING_ISO[BUILDINGS[i].place];
    if (bp && Math.abs(p.x - bp[0]) < .085 && p.y > .0 && p.y < .25) return BUILDINGS[i];
  }
  return null;
}
function houseAt(p) {
  if (S.place !== "neighborhood") return null;
  for (var i = 0; i < HOUSES.length; i++) {
    var hp = HOUSE_ISO[HOUSES[i].place];
    if (hp && Math.abs(p.x - hp[0]) < .085 && p.y > .0 && p.y < .27) return HOUSES[i];
  }
  return null;
}
function seedHouse(place) {
  if (S.placed[place]) return;
  if (place === "mia") {
    S.placed.mia = [
      { id: "sofa-pink", x: .38, y: .72, s: 1, on: true },
      { id: "rug-round", x: .5, y: .8, s: 1, on: true },
      { id: "bookshelf", x: .68, y: .6, s: 1, on: true },
      { id: "plant", x: .3, y: .62, s: 1, on: true }
    ];
  } else if (place === "leo") {
    S.placed.leo = [
      { id: "sofa-mint", x: .62, y: .72, s: 1, on: true },
      { id: "tv", x: .62, y: .56, s: 1, on: true },
      { id: "table-round", x: .36, y: .74, s: 1, on: true },
      { id: "lamp-floor", x: .8, y: .62, s: 1, on: true }
    ];
  }
}
/* Right-click menus (v1.1): the world is the interface now */
var ctxEl = null;
function closeCtx() { if (ctxEl) { ctxEl.remove(); ctxEl = null; } }
function openCtx(clientX, clientY, title, items) {
  closeCtx();
  if (!items.length) return;
  var wrap = stage.parentElement;
  var wr = wrap.getBoundingClientRect();
  ctxEl = document.createElement("div");
  ctxEl.className = "ctxmenu";
  var html = title ? '<div class="ctx-head">' + esc(title) + "</div>" : "";
  items.forEach(function (it, i) {
    html += '<button data-ctx="' + i + '">' + it.label + "</button>";
  });
  ctxEl.innerHTML = html;
  wrap.appendChild(ctxEl);
  var x = clientX - wr.left, y = clientY - wr.top;
  x = Math.min(x, wr.width - 190); y = Math.min(y, wr.height - 40 - items.length * 38);
  ctxEl.style.left = Math.max(4, x) + "px";
  ctxEl.style.top = Math.max(4, y) + "px";
  items.forEach(function (it, i) {
    ctxEl.querySelector('[data-ctx="' + i + '"]').onclick = function () { closeCtx(); it.fn(); };
  });
}
function selfItems(p) {
  var items = [
    { label: "🚶 Walk here", fn: function () { fishing = null; setPlayerTarget(p.x, p.y); } },
    { label: "👋 Wave", fn: wave },
    { label: "💃 Dance", fn: dance },
    { label: "❤️ Love", fn: function () { spawnEmote(player, "❤️"); burst(player.x, player.y - .1, "#ff5c8a", 10); sfx("pop"); } },
    { label: "😄 Laugh", fn: function () { spawnEmote(player, "😄"); say(S.player.name, pick(["haha!", "😂", "lol!", "that's too funny"]), player.x, player.y - .12); } },
    { label: "🪑 Sit", fn: sitAction },
    { label: "😴 Sleep", fn: sleepButton }
  ];
  if (S.place === "bank") { rollDay(); if (!S.daily.bonus) items.push({ label: "🏦 Collect daily allowance", fn: collectAllowance }); }
  if (S.place === "beach" || S.place === "park") items.push({ label: "🎣 Fish", fn: startFishing });
  if (S.place === "market") items.push({ label: "🐟 Sell catch", fn: sellCatch });
  if (S.place === "cafe" || S.place === "market") items.push({ label: "💼 Work a shift", fn: startShift });
  if (shift && shift.order) items.push({ label: "🍽️ Serve counter order (+8c)", fn: serveOrder });
  var car = null;
  for (var i = 0; i < S.cars.length; i++) if (S.cars[i].id === S.activeCar) car = S.cars[i];
  if (car && car.park && car.park[S.place]) items.push({ label: "🔑 Drive", fn: drive });
  return items;
}

/* Jobs (v1.0): work a 30-second shift at the Café or the Market */
var shift = null;
var ORDERS = {
  cafe: ["One latte please! ☕", "A muffin to go! 🧁", "Hot cocoa, extra marshmallow! 🍫", "Tea for two! 🫖", "One espresso, quick! ⚡"],
  market: ["A bag of apples please! 🍎", "Where's the bread? 🍞", "Two milks, thanks! 🥛", "A dozen eggs! 🥚", "Cheese, the good kind! 🧀"]
};
function startShift() {
  if (S.place !== "cafe" && S.place !== "market") { toast("Work a shift at the Café or the Market 💼"); return; }
  if (shift) { toast("You're already on shift! Serve the counter orders 💼"); return; }
  var cd = S.flags["shift_" + S.place] || 0;
  if (now() - cd < 120000) { toast("You just worked here — the next shift opens soon 💼"); return; }
  shift = { place: S.place, endsAt: now() + 30000, nextOrder: now() + 1200, served: 0 };
  sfx("pop");
  say(S.player.name, "Shift started! Orders pop up at the counter — click one to serve it 💼", player.x, player.y - .12);
}
/* v2.14: with the townsfolk gone, shift orders appear at the
   counter as a ticket — click it (or right-click yourself for the
   Serve item) to serve. Same pay as serving a customer used to be. */
var SHIFT_COUNTER = { cafe: { x: .5, y: .3 }, market: { x: .5, y: .3 } };
function serveOrder() {
  if (!shift || !shift.order) return;
  var o = shift.order; shift.order = null;
  shift.served++;
  S.coins += 8;
  updateHud();
  addXP(2);
  sfx("coin");
  burst(o.x, o.y - .06, "#ffd166", 8);
  say(S.player.name, pick(["Order up! 😊", "Served! ⭐", "Here you go! 😋"]), o.x, o.y - .1);
  save();
}
function drawShiftOrder() {
  if (!shift || !shift.order) return;
  var s = posOf(shift.order);
  var bob = Math.sin(now() / 300) * 3;
  ctx.save();
  ctx.font = "26px serif"; ctx.textAlign = "center";
  ctx.strokeStyle = "rgba(255,209,102,.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.x, s.y - 58 + bob, 17 + Math.sin(now() / 300) * 2, 0, 6.29); ctx.stroke();
  ctx.fillText("🧾", s.x, s.y - 50 + bob);
  ctx.restore();
}
function endShift() {
  var pay = 25 + shift.served * 5;
  S.flags["shift_" + shift.place] = now();
  S.coins += pay;
  updateHud();
  addXP(6);
  sfx("coin");
  toast("Shift over! Served " + shift.served + " · pay +" + pay + " coins 💼");
  say(S.player.name, "Shift done! +" + pay + " coins 💼", player.x, player.y - .12);
  shift = null;
  save();
}

function drawFishing(t) {
  if (!fishing) return;
  var ps = posOf(player);
  var px = ps.x, py = ps.y;
  var bp2 = S.place === "beach"
    ? posOf({ x: player.x, y: Math.max(.06, player.y - .24) })
    : posOf({ x: .68, y: .55 });
  var bx = bp2.x, by = bp2.y + Math.sin(t * .003) * 3;
  ctx.strokeStyle = "#6b4a3a"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(px + 10, py - 34); ctx.lineTo(px + 34, py - 58); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(px + 34, py - 58); ctx.quadraticCurveTo((px + 34 + bx) / 2, Math.min(py - 58, by) - 26, bx, by); ctx.stroke();
  ellipse(bx, by, 5, 5, "#e5484d");
  ellipse(bx, by - 2.5, 5, 2.6, "#ffffff");
}
var npcs = [], particles = [], bubbles = [], emotes = [];
var camZoom = 1, photoMode = false, editMode = false, editGhost = null;
var editSel = null, dragItem = null, dragMoved = false;
var lastT = performance.now();
var loopRunning = false;

function makeNPCs(place) {
  /* v2.14: the town's people are gone — BugzVille is being prepped
     for real players on a future server, so the AI townsfolk, the
     Pet Shop's keeper and the house residents were all retired.
     Ash is his own entity (below) — the player's dog, and he stays. */
  npcs = [];
}

/* --- primitives --- */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}
function shadow(x, y, w, a) {
  /* soft drop shadow (v2.1): radial-gradient falloff instead of a hard
     ellipse, so sprites and furniture sit on the ground gently */
  if (a === undefined) a = .18;
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, .32);
  var g = ctx.createRadialGradient(0, 0, w * .2, 0, 0, w);
  g.addColorStop(0, "rgba(12,9,24," + a + ")");
  g.addColorStop(.7, "rgba(12,9,24," + (a * .45) + ")");
  g.addColorStop(1, "rgba(12,9,24,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, w, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function ellipse(x, y, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); ctx.fill();
}

function drawAshFlat(x, y, s, t) {
  var sitting = player.action === "sit" && !player.moving;
  shadow(x, y + 2, 21 * s, .18);
  var wag = Math.sin(t * .012 + ash.walk) * (ash.moving ? .5 : .25);
  ctx.strokeStyle = "#241d1a"; ctx.lineWidth = 4.5 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 17 * s, y - 14 * s);
  ctx.quadraticCurveTo(x - 26 * s, y - 22 * s + wag * 8 * s, x - 24 * s, y - 30 * s + wag * 10 * s); ctx.stroke();
  if (sitting) {
    ellipse(x, y - 12 * s, 13 * s, 13 * s, "#2b2320");
    ellipse(x + 2 * s, y - 4 * s, 10 * s, 6 * s, "#b07a45");
  } else {
    ellipse(x, y - 13 * s, 19 * s, 11 * s, "#2b2320");
    ellipse(x + 3 * s, y - 9 * s, 13 * s, 6 * s, "#b07a45");
    ctx.fillStyle = "#241d1a";
    ctx.fillRect(x - 13 * s, y - 8 * s, 5 * s, 8 * s);
    ctx.fillRect(x + 9 * s, y - 8 * s, 5 * s, 8 * s);
  }
  ellipse(x + 16 * s, y - 24 * s, 10 * s, 9 * s, "#2b2320");
  ellipse(x + 21 * s, y - 19 * s, 6 * s, 4.5 * s, "#b07a45");
  ctx.fillStyle = "#171210";
  ctx.beginPath();
  ctx.moveTo(x + 9 * s, y - 30 * s); ctx.lineTo(x + 13 * s, y - 38 * s); ctx.lineTo(x + 16 * s, y - 29 * s);
  ctx.closePath(); ctx.fill();
  ellipse(x + 18 * s, y - 25 * s, 1.8 * s, 1.8 * s, "#fff");
  ctx.fillStyle = collarDef().band; ctx.fillRect(x + 8 * s, y - 18 * s, 12 * s, 3.6 * s); /* v2.13: worn colour, flat fallback too */
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.font = "700 " + Math.round(10 * s) + "px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Ash", x, y + 14 * s);
}

function drawPersonFlat(x, y, s, look, opts) {
  opts = opts || {};
  var hair = opts.hair || look.hair, skin = opts.skin || look.skin;
  var shirt = opts.shirt || look.shirt, style = opts.style || "tee";
  var walk = opts.walk || 0, action = opts.action, actionT = opts.actionT || 0;
  var bob = Math.sin(walk * 2) * 1.1 * s;
  var swing = Math.sin(walk * 2) * 5 * s;
  var sitting = action === "sit";
  ctx.save(); ctx.translate(x, y - bob + (sitting ? 7 * s : 0));
  shadow(0, bob + 2 - (sitting ? 7 * s : 0), 13 * s, .16);
  var legC = style === "suit" ? "#2b2740" : (style === "dress" || style === "swim") ? skin : style === "pjs" ? "#e9e2ff" : "#3d4b6e";
  ctx.fillStyle = legC;
  if (sitting) { /* folded legs, feet forward (v1.8) */
    rr(-11 * s, -9 * s, 10.5 * s, 4.6 * s, 2.2 * s); ctx.fill();
    rr(.5 * s, -9 * s, 10.5 * s, 4.6 * s, 2.2 * s); ctx.fill();
    ctx.fillStyle = "#241d38";
    rr(-13.5 * s, -8.6 * s, 4.6 * s, 4 * s, 1.8 * s); ctx.fill();
    rr(8.9 * s, -8.6 * s, 4.6 * s, 4 * s, 1.8 * s); ctx.fill();
  } else {
    rr(-6 * s, -14 * s, 5 * s, 14 * s + swing, 2.4 * s); ctx.fill();
    rr(1 * s, -14 * s, 5 * s, 14 * s - swing, 2.4 * s); ctx.fill();
    ctx.fillStyle = "#241d38";
    rr(-6.5 * s, -2 * s + swing, 6 * s, 3.2 * s, 1.6 * s); ctx.fill();
    rr(.8 * s, -2 * s - swing, 6 * s, 3.2 * s, 1.6 * s); ctx.fill();
  }
  if (style === "dress") {
    ctx.fillStyle = shirt; ctx.beginPath();
    ctx.moveTo(-8 * s, -22 * s); ctx.lineTo(8 * s, -22 * s); ctx.lineTo(11 * s, -10 * s); ctx.lineTo(-11 * s, -10 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = shirt; rr(-8 * s, -30 * s, 16 * s, 18 * s, 6 * s); ctx.fill();
  if (style === "hoodie") { ctx.fillStyle = "rgba(0,0,0,.12)"; rr(-8 * s, -30 * s, 16 * s, 5 * s, 5 * s); ctx.fill(); }
  if (style === "suit") { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(-2.5 * s, -30 * s); ctx.lineTo(2.5 * s, -30 * s); ctx.lineTo(0, -23 * s); ctx.closePath(); ctx.fill(); }
  if (style === "denim") { ctx.fillStyle = "rgba(255,255,255,.22)"; rr(-8 * s, -30 * s, 3.4 * s, 18 * s, 3 * s); ctx.fill(); }
  ctx.fillStyle = skin;
  var armA = action === "wave" ? Math.sin(actionT * .012) * .5 - .45 : action === "dance" ? Math.sin(actionT * .014) * .7 - .3 : 0;
  ctx.save(); ctx.translate(-8 * s, -28 * s); ctx.rotate(armA); rr(-2.6 * s, 0, 4.6 * s, 12 * s, 2.2 * s); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(8 * s, -28 * s); ctx.rotate(-armA * .6); rr(-2 * s, 0, 4.6 * s, 12 * s, 2.2 * s); ctx.fill(); ctx.restore();
  ellipse(0, -37 * s, 8.2 * s, 8.6 * s, skin);
  /* hair styles (v1.7) */
  var hs = opts.hairStyle || "classic";
  ctx.fillStyle = hair;
  if (hs !== "bald") {
    ctx.beginPath(); ctx.arc(0, -39 * s, 8.6 * s, Math.PI * 1.04, Math.PI * 1.96); ctx.fill();
    rr(-8.6 * s, -39.5 * s, 17.2 * s, 5 * s, 3 * s); ctx.fill();
  }
  if (hs === "long") { ellipse(-8.4 * s, -30 * s, 2.9 * s, 9 * s, hair); ellipse(8.4 * s, -30 * s, 2.9 * s, 9 * s, hair); }
  if (hs === "ponytail") { ctx.save(); ctx.translate(8.6 * s, -40 * s); ctx.rotate(.5); ellipse(0, 6 * s, 2.8 * s, 7.5 * s, hair); ctx.restore(); }
  if (hs === "bun") ellipse(0, -48.6 * s, 4.3 * s, 4.3 * s, hair);
  if (hs === "mohawk") { ctx.fillStyle = hair; rr(-2.3 * s, -53 * s, 4.6 * s, 11 * s, 2.2 * s); ctx.fill(); }
  if (style === "pjs" || style === "dress") { ellipse(-8 * s, -34 * s, 2.6 * s, 5 * s, hair); ellipse(8 * s, -34 * s, 2.6 * s, 5 * s, hair); }
  ellipse(-2.8 * s, -37 * s, .95 * s, 1.25 * s, "#2b2233");
  ellipse(2.8 * s, -37 * s, .95 * s, 1.25 * s, "#2b2233");
  ctx.strokeStyle = "#2b2233"; ctx.lineWidth = 1.1 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, -34 * s, 2.4 * s, .15 * Math.PI, .85 * Math.PI); ctx.stroke();
  ctx.globalAlpha = .3;
  ellipse(-5.2 * s, -34 * s, 1.7 * s, 1.1 * s, "#ff7a9c");
  ellipse(5.2 * s, -34 * s, 1.7 * s, 1.1 * s, "#ff7a9c");
  ctx.globalAlpha = 1;
  /* accessory (v2.10.1): same measured anchors as the sprite path,
     mapped onto the flat head (hair top ≈ -45.6s, eyes ≈ -37s) */
  if (opts.accessory) {
    var anchF = accAnchorFor(opts.accId);
    var flatY = { "acc-phones": -36, "acc-crown": -44, "acc-party": -44, "acc-cap": -42.5, "acc-flower": -45, "acc-bow": -46, "acc-halo": -53, "acc-shades": -36.5, "acc-star": -36.5, "acc-pixel": -37 }[opts.accId];
    var FF = Math.round((opts.accSize || 15) * s);
    ctx.font = FF + "px serif";
    ctx.textAlign = "center";
    ctx.fillText(opts.accessory, (anchF.dx || 0) * .8 * s, (flatY !== undefined ? flatY : -44) * s - (anchF.p === "b" ? anchF.bot : anchF.ctr) * FF);
  }
  ctx.restore();
}

/* ---------------- MUSIC (v2.3) ----------------
   Two cozy loops sequenced live with WebAudio — no audio files.
   Town: warm pad chords (Cmaj7–Am7–Fmaj7–G6), a soft root/fifth bass
   and a wandering pentatonic melody at 72bpm. Club: a 112bpm groove
   (kick, hats, minor bass line, stabs). Each theme has its own gain;
   entering/leaving the Club crossfades. Starts on the first user
   interaction (autoplay rules) via startMusic(). */
var music = { on: false, mode: "town", townGain: null, clubGain: null, timer: null, step: 0, nextT: 0 };
var MUS_CHORDS = [
  { pad: [60, 64, 67, 71], root: 36 }, /* Cmaj7 */
  { pad: [57, 60, 64, 67], root: 33 }, /* Am7   */
  { pad: [53, 57, 60, 64], root: 29 }, /* Fmaj7 */
  { pad: [55, 59, 62, 64], root: 31 }  /* G6    */
];
var MUS_PENT = [72, 74, 76, 79, 81, 84, 81, 79];
var MUS_CLUB_ROOTS = [33, 29, 36, 31]; /* A1 F1 C2 G1 */
var melIdx = 3;
function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function kickDrum(t, dest) {
  if (!actx) return;
  var o = actx.createOscillator(), g = actx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(42, t + .11);
  g.gain.setValueAtTime(.20, t);
  g.gain.exponentialRampToValueAtTime(.0001, t + .16);
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(t + .2);
}
function scheduleStep(n, t) {
  if (music.mode === "club") {
    var cs = n % 16, cbar = Math.floor(n / 16) % 4, dest = music.clubGain;
    if (cs % 4 === 0) kickDrum(t, dest);
    if (cs % 4 === 2) noiseHit(t, .05, .045, dest, "highpass", 6000);
    if ([0, 3, 6, 8, 11, 14].indexOf(cs) >= 0)
      tone(mf(MUS_CLUB_ROOTS[cbar] + (cs === 11 ? 12 : 0)), t, .16, "triangle", .085, dest);
    if (cs === 0 && cbar % 2 === 1)
      [57, 60, 64].forEach(function (m) { tone(mf(m + 12), t, .18, "square", .018, dest); });
    return;
  }
  var s8 = n % 8, bar = Math.floor(n / 8) % 4, ch = MUS_CHORDS[bar], tg = music.townGain;
  if (s8 === 0) {
    ch.pad.forEach(function (m) { tone(mf(m), t, 3.4, "triangle", .026, tg, .5); });
    tone(mf(ch.root), t, 1.6, "sine", .07, tg);
  }
  if (s8 === 4) tone(mf(ch.root + 7), t, 1.4, "sine", .05, tg);
  if (Math.random() < .5) {
    melIdx = Math.max(0, Math.min(MUS_PENT.length - 1, melIdx + pick([-2, -1, -1, 0, 1, 1, 2])));
    tone(mf(MUS_PENT[melIdx]), t, .5, "sine", .038, tg);
  }
}
function scheduleMusic() {
  if (!music.on || !actx) return;
  while (music.nextT < actx.currentTime + (music.mode === "club" ? .3 : .42)) {
    scheduleStep(music.step, music.nextT);
    music.nextT += music.mode === "club" ? 60 / 112 / 4 : 60 / 72 / 2;
    music.step++;
  }
}
function startMusic() {
  if (music.on) return;
  var a = audio(); if (!a) return;
  if (a.state === "suspended") { try { a.resume(); } catch (e) {} }
  music.townGain = a.createGain();
  music.townGain.gain.value = music.mode === "town" ? .9 : 0;
  music.townGain.connect(masterGain);
  music.clubGain = a.createGain();
  music.clubGain.gain.value = music.mode === "club" ? .85 : 0;
  music.clubGain.connect(masterGain);
  music.on = true;
  setRainSound(!!(S.weather && S.weather.kind === "rain")); /* rain loop joins once audio exists (v2.5) */
  music.step = 0;
  music.nextT = a.currentTime + .1;
  music.timer = setInterval(scheduleMusic, 110);
}
function setMusicMode(m) {
  music.mode = m;
  if (!music.on || !actx) return;
  var t = actx.currentTime;
  music.townGain.gain.setTargetAtTime(m === "town" ? .9 : 0, t, .6);
  music.clubGain.gain.setTargetAtTime(m === "club" ? .85 : 0, t, .6);
}

/* ---------------- FOOTSTEPS (v2.3) ----------------
   Surface-aware steps, fired by distance walked (see updateActors):
   rustling noise on grass/sand, a woody knock indoors at home, a
   click on tile/pavement. Alternating pitch keeps them human. */
var stepAcc = 0, stepFlip = false, lastPX = -1, lastPY = -1;
function sfxStep() {
  if (!sfxOn) return;
  var a = audio(); if (!a) return;
  if (a.state === "suspended") { try { a.resume(); } catch (e) {} }
  sfxCounts.step++;
  var p = PLACES[S.place], surf;
  if (p.theme === "beach") surf = "sand";
  else if (p.kind === "outdoor") surf = p.theme === "city" ? "pave" : "grass";
  else surf = (p.theme === "home" || p.theme === "cafe") ? "wood" : "tile";
  stepFlip = !stepFlip;
  var t = a.currentTime;
  if (surf === "grass") noiseHit(t, .055, .045, sfxBus, "lowpass", stepFlip ? 540 : 430);
  else if (surf === "sand") noiseHit(t, .07, .04, sfxBus, "lowpass", stepFlip ? 860 : 740);
  else if (surf === "wood") tone(stepFlip ? 208 : 178, t, .06, "triangle", .05, sfxBus);
  else tone(stepFlip ? 336 : 292, t, .035, "square", .02, sfxBus);
}

/* ---------------- THE ARCADE (v2.6) ----------------
   Cabinets line the back of the iso Arcade room; clicking one opens
   a mini-game overlay. Games pay coins scaled to score plus Arcade
   Tickets (S.tickets), traded at the Prize Counter for exclusives. */
var ARCADE_CABS = [
  { id: "whack",   x: .22, y: .17, icon: "🐛", name: "Whack-a-Bug",  col: "#3ecfa0" },
  { id: "memory",  x: .50, y: .13, icon: "🃏", name: "Memory Match", col: "#6fb8ff" },
  { id: "catcher", x: .78, y: .17, icon: "🪙", name: "Coin Catcher", col: "#ffc247" },
  { id: "prizes",  x: .90, y: .55, icon: "🎁", name: "Prizes",       col: "#ff5c8a" }
];
function arcadeCabAt(p) {
  if (S.place !== "arcade") return null;
  for (var i = 0; i < ARCADE_CABS.length; i++)
    if (distPx(ARCADE_CABS[i], p) < 58 * (W / 900) + 12) return ARCADE_CABS[i];
  return null;
}

/* ---------------- THE PET SHOP (v2.13) ----------------
   Downtown's sixth storefront: an iso room with a self-serve
   counter and two shelves of pet goods. Clicking the counter (or
   either shelf) opens the Pet Shop sheet — treats, the fetch ball
   and collar colours, all paid from the shared wallet. */
var PETSHOP_PROPS = [
  { id: "shelfL",  x: .14, y: .30, icon: "🦴", name: "Treat Shelf",      r: 58 },
  { id: "counter", x: .50, y: .20, icon: "🐾", name: "Pet Shop Counter", r: 105 },
  { id: "shelfR",  x: .86, y: .30, icon: "🎾", name: "Toy Shelf",        r: 58 }
];
function petshopPropAt(p) {
  if (S.place !== "petshop") return null;
  for (var i = 0; i < PETSHOP_PROPS.length; i++)
    if (distPx(PETSHOP_PROPS[i], p) < PETSHOP_PROPS[i].r * (W / 900) + 12) return PETSHOP_PROPS[i];
  return null;
}
var arc = { game: null, timers: [], raf: 0, over: false, score: 0 };
function arcEvery(fn, ms) { var id = setInterval(fn, ms); arc.timers.push(id); return id; }
function arcCleanup() {
  arc.timers.forEach(function (id) { clearInterval(id); });
  arc.timers = [];
  if (arc.raf) { cancelAnimationFrame(arc.raf); arc.raf = 0; }
  var b = $("#arcBody"); if (b) b.onpointermove = null;
}
function closeArcade() {
  arcCleanup(); arc.game = null;
  var o = $("#arcadeOverlay"); if (o) o.hidden = true;
}
function arcHud(scoreLabel, timeLeft, extra) {
  $("#arcScore").textContent = scoreLabel;
  $("#arcTime").textContent = (timeLeft != null ? "⏱ " + timeLeft + "s" : "") + (extra || "");
  $("#arcTickets").textContent = "🎟 " + (S.tickets || 0);
}
function arcAward(coins, tickets, label) {
  S.coins += coins; S.tickets = (S.tickets || 0) + tickets;
  updateHud(); save(); sfx("ching");
  qTick("arcade1", 1);
  var foot = $("#arcFoot"); foot.innerHTML = "";
  var msg = document.createElement("div");
  msg.className = "arc-result";
  msg.textContent = label + "  ·  +" + coins + " coins · +" + tickets + " 🎟";
  var again = document.createElement("button");
  again.className = "arc-btn"; again.type = "button"; again.textContent = "↻ Play again";
  again.onclick = function () { openArcade(arc.game); };
  var done = document.createElement("button");
  done.className = "arc-btn ghost"; done.type = "button"; done.textContent = "Done";
  done.onclick = closeArcade;
  foot.appendChild(msg); foot.appendChild(again); foot.appendChild(done);
  arcHud("Score " + arc.score, null);
}
function openArcade(game) {
  arcCleanup();
  arc.game = game; arc.over = false; arc.score = 0;
  $("#arcadeOverlay").hidden = false;
  $("#arcFoot").innerHTML = "";
  var body = $("#arcBody"); body.innerHTML = "";
  if (game === "whack") { $("#arcTitle").textContent = "🐛 Whack-a-Bug"; startWhack(body); }
  else if (game === "memory") { $("#arcTitle").textContent = "🃏 Memory Match"; startMemory(body); }
  else if (game === "catcher") { $("#arcTitle").textContent = "🪙 Coin Catcher"; startCatcher(body); }
  sfx("click");
}
function startWhack(body) {
  var grid = document.createElement("div"); grid.className = "whack-grid";
  var holes = [];
  for (var i = 0; i < 9; i++) {
    var b = document.createElement("button");
    b.className = "whack-hole"; b.type = "button"; b.textContent = "🕳️";
    grid.appendChild(b); holes.push(b);
  }
  body.appendChild(grid);
  var timeLeft = 30, cur = -1, golden = false;
  arcHud("Score 0", timeLeft);
  function spawn() {
    if (arc.over) return;
    if (cur >= 0) { holes[cur].textContent = "🕳️"; holes[cur].classList.remove("up"); }
    cur = Math.floor(Math.random() * 9);
    golden = Math.random() < .18;
    holes[cur].textContent = golden ? "🪲" : "🐛";
    holes[cur].classList.add("up");
  }
  holes.forEach(function (h, idx) {
    h.onclick = function () {
      if (arc.over || idx !== cur) return;
      arc.score += golden ? 3 : 1;
      sfx("pop");
      h.textContent = "💥"; h.classList.remove("up");
      cur = -1;
      arcHud("Score " + arc.score, timeLeft);
      setTimeout(spawn, 140);
    };
  });
  spawn();
  arcEvery(spawn, 760);
  arcEvery(function () {
    timeLeft--;
    if (timeLeft <= 0) {
      arc.over = true; arcCleanup();
      arcAward(arc.score * 2, Math.floor(arc.score / 3), "Time! Final score " + arc.score);
    } else arcHud("Score " + arc.score, timeLeft);
  }, 1000);
}
function startMemory(body) {
  var icons = ["🐛", "🦋", "🍓", "🌟", "🍄", "🐞"];
  var deck = icons.concat(icons);
  for (var s = deck.length - 1; s > 0; s--) { var r = Math.floor(Math.random() * (s + 1)); var tmp = deck[s]; deck[s] = deck[r]; deck[r] = tmp; }
  var grid = document.createElement("div"); grid.className = "mem-grid";
  body.appendChild(grid);
  var first = null, lock = false, matched = 0, secs = 0;
  arcHud("Pairs 0 / 6", null, "⏱ 0s");
  deck.forEach(function (ic) {
    var c = document.createElement("button");
    c.className = "mem-card"; c.type = "button"; c.textContent = "🪲"; c.dataset.icon = ic;
    c.onclick = function () {
      if (lock || c.classList.contains("open") || arc.over) return;
      c.classList.add("open"); c.textContent = ic; sfx("click");
      if (!first) { first = c; return; }
      if (first.dataset.icon === ic) {
        first.classList.add("won"); c.classList.add("won"); first = null; matched++;
        arc.score = matched;
        arcHud("Pairs " + matched + " / 6", null, "⏱ " + secs + "s");
        sfx("pop");
        if (matched === 6) {
          arc.over = true; arcCleanup();
          arcAward(60 + Math.max(0, 60 - secs), secs <= 45 ? 8 : 5, "All pairs found in " + secs + "s!");
        }
      } else {
        lock = true; var a = first; first = null;
        setTimeout(function () {
          a.classList.remove("open"); a.textContent = "🪲";
          c.classList.remove("open"); c.textContent = "🪲";
          lock = false;
        }, 650);
      }
    };
    grid.appendChild(c);
  });
  arcEvery(function () { secs++; if (!arc.over) arcHud("Pairs " + matched + " / 6", null, "⏱ " + secs + "s"); }, 1000);
}
function startCatcher(body) {
  var cv = document.createElement("canvas");
  cv.width = 460; cv.height = 300; cv.className = "catcher-cv";
  body.appendChild(cv);
  var c2 = cv.getContext("2d");
  var basketX = 230, items = [], lives = 3, timeLeft = 30, ended = false;
  var last = performance.now(), spawnT = 0;
  body.onpointermove = function (e) {
    var r = cv.getBoundingClientRect();
    basketX = clamp((e.clientX - r.left) * (460 / r.width), 30, 430);
  };
  function hearts() { return " " + "❤️".repeat(Math.max(0, lives)); }
  arcHud("Score 0", timeLeft, hearts());
  function endGame(reason) {
    if (ended) return;
    ended = true; arc.over = true; arcCleanup();
    arcAward(arc.score * 2, Math.floor(arc.score / 3), reason + " Caught " + arc.score + "!");
  }
  arcEvery(function () {
    timeLeft--;
    if (timeLeft <= 0) endGame("Time!");
    else arcHud("Score " + arc.score, timeLeft, hearts());
  }, 1000);
  function frame(nowT) {
    if (arc.over) return;
    var dt = Math.min(50, nowT - last); last = nowT;
    spawnT -= dt;
    if (spawnT <= 0) {
      spawnT = 380 + Math.random() * 320;
      var roll = Math.random();
      items.push({ x: 20 + Math.random() * 420, y: -16, vy: 125 + Math.random() * 95, kind: roll < .14 ? "boot" : (roll < .32 ? "gold" : "coin") });
    }
    var grd = c2.createLinearGradient(0, 0, 0, 300);
    grd.addColorStop(0, "#241b3a"); grd.addColorStop(1, "#3a2c5c");
    c2.fillStyle = grd; c2.fillRect(0, 0, 460, 300);
    items = items.filter(function (it) {
      it.y += it.vy * dt / 1000;
      if (it.y > 258 && Math.abs(it.x - basketX) < 44) {
        if (it.kind === "boot") {
          lives--; sfx("error");
          if (lives <= 0) { endGame("Boot bonk!"); return false; }
        } else { arc.score += it.kind === "gold" ? 3 : 1; sfx("pop"); }
        arcHud("Score " + arc.score, timeLeft, hearts());
        return false;
      }
      return it.y < 312;
    });
    c2.font = "24px serif"; c2.textAlign = "center";
    items.forEach(function (it) {
      if (it.kind === "gold") {
        c2.fillStyle = "rgba(255,210,63,.5)";
        c2.beginPath(); c2.arc(it.x, it.y - 8, 13, 0, 6.29); c2.fill();
      }
      c2.fillText(it.kind === "boot" ? "🥾" : "🪙", it.x, it.y);
    });
    c2.font = "34px serif";
    c2.fillText("🧺", basketX, 292);
    arc.raf = requestAnimationFrame(frame);
  }
  arc.raf = requestAnimationFrame(frame);
}
/* the Prize Counter sheet: tickets in, exclusives out */
function buildPrizes() {
  var list = ITEMS.filter(function (i) { return i.prize; });
  var html = '<p class="hint">You have <b>🎟 ' + (S.tickets || 0) + "</b> Arcade tickets. Win more at the cabinets — prizes land in your Closet (wearables) or your Decorate drawer.</p>" +
    '<div class="grid">' + list.map(function (it) {
      var ownedIt = S.owned.indexOf(it.id) >= 0;
      var can = (S.tickets || 0) >= it.prize;
      return '<div class="item ' + (ownedIt ? "owned" : "") + '">' +
        '<div class="thumb">' + it.ic + "</div>" +
        '<div class="nm">' + esc(it.n) + "</div>" +
        '<div class="ds">' + esc(it.desc) + "</div>" +
        '<div class="row"><span class="price">🎟 ' + it.prize + "</span>" +
        '<button class="buy" data-prize="' + it.id + '"' + ((!can || ownedIt) ? " disabled" : "") + ">" + (ownedIt ? "Owned" : "Trade") + "</button></div></div>";
    }).join("") + "</div>";
  $("#sheetBody").innerHTML = html;
  $$("#sheetBody [data-prize]").forEach(function (b) {
    b.onclick = function () {
      var it = itemDef(b.dataset.prize);
      if (!it || S.owned.indexOf(it.id) >= 0) return;
      if ((S.tickets || 0) < it.prize) { toast("Not enough tickets — play some games! 🎟"); sfx("error"); return; }
      S.tickets -= it.prize; S.owned.push(it.id);
      save(); sfx("ching"); burst(.5, .5, "#ffc247", 14);
      toast(it.n + " is yours! 🎁");
      buildPrizes();
    };
  });
}

/* the Pet Shop sheet (v2.13): coins in, Ash goods out. Treats are a
   consumable count (repeat buys), the ball is own-once, and collars
   are own-once each — buying one puts it straight on Ash, and owned
   colours can be re-worn from here for free. Red is always free. */
function buildPetShop() {
  var pet = petState();
  var html = '<p class="hint">The sign over the counter reads: "Everything here is for him." 🐾 You have <b>' + fmt(S.coins) + "</b> coins — " +
    "🦴 <b>" + pet.treats + "</b> Gourmet Biscuit" + (pet.treats === 1 ? "" : "s") + " in your pocket" +
    (pet.ball ? ", a 🎾 Fetch Ball" : "") + ", and Ash is wearing his <b>" + collarDef().n + "</b> collar.</p>";
  html += '<div class="section-t">For Ash</div><div class="grid">';
  /* premium treats — repeatable */
  html += '<div class="item">' +
    '<div class="thumb">🦴</div>' +
    '<div class="nm">Gourmet Biscuit</div>' +
    '<div class="ds">A premium treat. Feeding Ash one gives <b>double</b> the bond and XP of a fridge snack — and still counts as his one feed for the day. You have <b>' + pet.treats + "</b>.</div>" +
    '<div class="row">' + money(TREAT_PRICE) +
    '<button class="buy" data-pet-treat="1"' + (S.coins < TREAT_PRICE ? " disabled" : "") + ">Buy</button></div></div>";
  /* the fetch ball — own once */
  html += '<div class="item ' + (pet.ball ? "owned" : "") + '">' +
    '<div class="thumb">🎾</div>' +
    '<div class="nm">Fetch Ball</div>' +
    '<div class="ds">Unlocks <b>🎾 Throw Ball</b> on Ash\'s right-click menu. He chases it down and brings it back — +1 bond per fetch, up to 3 a day.</div>' +
    '<div class="row">' + money(BALL_PRICE) +
    '<button class="buy" data-pet-ball="1"' + ((pet.ball || S.coins < BALL_PRICE) ? " disabled" : "") + ">" + (pet.ball ? "Owned" : "Buy") + "</button></div></div>";
  html += "</div>";
  /* collar colours — own once each, wear from here */
  html += '<div class="section-t">Collar colours</div><div class="grid">';
  html += COLLAR_ORDER.map(function (id) {
    var c = COLLAR_COLORS[id];
    var ownedC = pet.collars.indexOf(id) >= 0;
    var wearing = pet.collar === id;
    var btn;
    if (wearing) btn = '<button class="buy" data-pet-collar="' + id + '" disabled>Wearing</button>';
    else if (ownedC) btn = '<button class="buy" data-pet-collar="' + id + '">Wear</button>';
    else btn = '<button class="buy" data-pet-collar="' + id + '"' + (S.coins < c.price ? " disabled" : "") + ">Buy</button>";
    return '<div class="item ' + (wearing ? "owned" : "") + '">' +
      '<div class="thumb" style="background:linear-gradient(150deg,' + c.band + "," + c.band + ')">🐶</div>' +
      '<div class="nm">' + c.n + " Collar</div>" +
      '<div class="ds">' + (id === "red" ? "The classic. Always free, always his." : "Ash's collar, in " + c.n.toLowerCase() + " — shows everywhere he goes, town and My Rooms alike.") + "</div>" +
      '<div class="row">' + (id === "red" ? '<span class="price">Free</span>' : money(c.price)) + btn + "</div></div>";
  }).join("");
  html += '</div><p class="hint">Buying a collar puts it straight on Ash. Switch between the colours you own any time — here, for free.</p>';
  $("#sheetBody").innerHTML = html;
  function petBuy(price, apply, label) {
    if (S.coins < price) { toast("Not enough coins"); sfx("error"); return; }
    S.coins -= price; S.stats.purchases++;
    apply();
    addXP(Math.max(4, Math.round(price / 25)));
    updateHud(); save(); sfx("ching");
    burst(.5, .55, "#ffc247", 18);
    toast(label);
    buildPetShop();
  }
  var tb = $("#sheetBody [data-pet-treat]");
  if (tb) tb.onclick = function () {
    petBuy(TREAT_PRICE, function () { petState().treats++; }, "Bought a Gourmet Biscuit 🦴");
  };
  var bb = $("#sheetBody [data-pet-ball]");
  if (bb) bb.onclick = function () {
    if (petState().ball) { toast("Ash already has his ball 🎾"); return; }
    petBuy(BALL_PRICE, function () { petState().ball = true; }, "Bought the Fetch Ball 🎾 — right-click Ash to throw it!");
  };
  $$("#sheetBody [data-pet-collar]").forEach(function (b) {
    b.onclick = function () {
      var id = b.dataset.petCollar, c = COLLAR_COLORS[id], p2 = petState();
      if (!c || p2.collar === id) return;
      if (p2.collars.indexOf(id) >= 0) { /* already owned — just wear it */
        p2.collar = id; save(); sfx("pop");
        toast("Ash is wearing his " + c.n + " collar now 🐶");
        buildPetShop();
        return;
      }
      petBuy(c.price, function () { petState().collars.push(id); petState().collar = id; }, "Bought the " + c.n + " Collar — Ash is wearing it! 🐶");
    };
  });
}

/* ---------------- DAY, NIGHT & WEATHER (v2.5) ----------------
   A gentle town clock: a full day takes ~10 real minutes and the
   time of day persists in the town save (S.clock, minutes 0-1439),
   so an evening in progress is still an evening when you come back.
   Sky/light grading is computed from the clock every frame; NPC
   schedules react to the phase, and weather fronts (clear / rain /
   snow) roll through on their own schedule, also persisted. Rain
   gets a soft WebAudio noise loop under the same master gain. */
var DAY_LEN_MS = 600000; /* 10 real minutes per game day */
function clockMinutes() { var c = Number(S.clock); if (!isFinite(c)) c = 600; return ((c % 1440) + 1440) % 1440; }
function phaseOf(m) {
  if (m >= 300 && m < 600) return "morning";
  if (m >= 600 && m < 1020) return "day";
  if (m >= 1020 && m < 1260) return "golden";
  return "night";
}
function darkFactor() { /* 0 = full day, ~.8 = deep night */
  var m = clockMinutes();
  if (m < 270) return .8;
  if (m < 390) return lerp(.8, 0, (m - 270) / 120);
  if (m < 1050) return 0;
  if (m < 1170) return lerp(0, .25, (m - 1050) / 120);
  if (m < 1290) return lerp(.25, .8, (m - 1170) / 120);
  return .8;
}
function warmFactor() { /* golden-hour warmth, mornings get a little too */
  var m = clockMinutes();
  if (m >= 990 && m < 1110) return Math.sin((m - 990) / 120 * Math.PI) * .85;
  if (m >= 330 && m < 450) return Math.sin((m - 330) / 120 * Math.PI) * .45;
  return 0;
}
function fmtClock() {
  var m = clockMinutes(), h = Math.floor(m / 60), mm = Math.floor(m % 60);
  var h12 = h % 12; if (h12 === 0) h12 = 12;
  return h12 + ":" + (mm < 10 ? "0" : "") + mm + " " + (h < 12 ? "AM" : "PM");
}
var PHASE_ICON = { morning: "🌅", day: "☀️", golden: "🌇", night: "🌙" };
function updateClockChip() {
  var el = $("#clockText"), ic = $("#clockIcon");
  if (!el) return;
  el.textContent = fmtClock();
  var w = S.weather && S.weather.kind;
  ic.textContent = w === "rain" ? "🌧️" : w === "snow" ? "❄️" : PHASE_ICON[phaseOf(clockMinutes())];
}
/* weather fronts */
function ensureWeather() {
  if (!S.weather || !S.weather.kind || now() > (S.weather.until || 0)) rollWeather();
}
function rollWeather() {
  var prev = S.weather && S.weather.kind;
  var r = Math.random();
  var kind = r < .55 ? "clear" : r < .8 ? "rain" : "snow";
  S.weather = { kind: kind, until: now() + rnd(180000, 360000) };
  save();
  onWeatherChange(kind, prev);
}
function onWeatherChange(kind, prev) {
  setRainSound(kind === "rain");
  updateClockChip();
  if (S.started && prev && prev !== kind) {
    if (kind === "rain") toast("Rain rolling in 🌧️ — everyone's ducking under awnings");
    else if (kind === "snow") toast("Snow! ❄️ Wrap up warm");
    else if (kind === "clear" && prev !== "clear") toast("The sky is clearing up ☀️");
  }
}
/* soft rain loop: filtered noise under the master gain (v2.5) */
var rainNodes = null;
function setRainSound(on2) {
  if (on2) {
    if (rainNodes || !actx || !noiseBuf || !masterGain) return;
    var src = actx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var f = actx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 850;
    var g = actx.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(masterGain);
    src.start();
    g.gain.setTargetAtTime(.05, actx.currentTime, .9);
    rainNodes = { src: src, g: g };
  } else if (rainNodes) {
    var rn = rainNodes; rainNodes = null;
    try { rn.g.gain.setTargetAtTime(0, actx.currentTime, .35); } catch (e) {}
    setTimeout(function () { try { rn.src.stop(); } catch (e) {} }, 1200);
  }
}
/* phase changes move the town clock's mood (v2.14: no townsfolk
   left to send home — the lines are town announcements now). */
var lastPhase = null;
function onPhaseChange(ph, prev) {
  updateClockChip();
  if (ph === "night" && prev !== "night") {
    chatLine("Town", "Night falls over BugzVille 🌙", true);
  }
  if (ph === "morning" && prev === "night") {
    chatLine("Town", "A new morning in BugzVille ☀️", true);
  }
}
/* the day/night + weather grading pass, drawn over the world */
function drawDayGrade(place) {
  var dk = darkFactor(), wm = warmFactor();
  if (isIso()) dk *= .55;
  else if (place.kind === "indoor") dk *= .45;
  if (wm > 0.01) { ctx.fillStyle = "rgba(255,150,60," + (wm * .15).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); }
  if (dk > 0.01) { ctx.fillStyle = "rgba(13,18,52," + (dk * .52).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); }
}
var RAIN = [];
function drawRain(t) {
  if (!RAIN.length) for (var i = 0; i < 110; i++) RAIN.push({ x: Math.random(), y: Math.random(), s: .9 + Math.random() * .7 });
  ctx.strokeStyle = "rgba(174,194,224,.5)"; ctx.lineWidth = 1.2; ctx.lineCap = "round";
  ctx.beginPath();
  for (var j = 0; j < RAIN.length; j++) {
    var f = RAIN[j];
    f.y += f.s * .012; f.x += f.s * .0016;
    if (f.y > 1) { f.y = -.03; f.x = Math.random(); }
    var fx = f.x * W, fy = f.y * H;
    ctx.moveTo(fx, fy); ctx.lineTo(fx - 3, fy + 13 * f.s);
  }
  ctx.stroke();
  /* puddles shimmering on the ground */
  var hz = H * .42 + 20;
  ctx.fillStyle = "rgba(190,215,245,.20)";
  for (var p2 = 0; p2 < 7; p2++) {
    var px3 = ((p2 * 149) % 900) / 900 * W + 20;
    var py3 = hz + 34 + ((p2 * 83) % Math.max(40, H - hz - 70));
    ctx.beginPath(); ctx.ellipse(px3, py3, 26 + Math.sin(t * .003 + p2 * 2) * 5, 5, 0, 0, 6.29); ctx.fill();
  }
}
/* test/debug probe for the clock + weather */
window.__bzWorld = {
  clock: function () { return Math.round(clockMinutes()); },
  phase: function () { return phaseOf(clockMinutes()); },
  dark: function () { return Math.round(darkFactor() * 100) / 100; },
  weather: function () { return S.weather ? S.weather.kind : "none"; },
  setClock: function (m) { S.clock = m; lastPhase = phaseOf(clockMinutes()); updateClockChip(); save(); },
  setWeather: function (k) { S.weather = { kind: k, until: now() + 360000 }; onWeatherChange(k, null); save(); },
  rainSound: function () { return !!rainNodes; }
};

/* test probe (v2.16): read-only actor positions for automated checks */
window.__bzPos = function () { return { x: player.x, y: player.y, ax: ash.x, ay: ash.y, place: S.place, act: player.action, splashes: splashCount }; };

/* ---------------- LPC pixel sprites (v1.9) ----------------
   People (and Ash) are now drawn from Liberated Pixel Cup sprite
   layers in assets/lpc/ (see CREDITS.md). Each character's layers are
   composited once into a cached 576x320 sheet: rows 0-3 are the walk
   cycle (up/left/down/right, 9 frames of 64px), row 4 is the sit
   pose, one frame per direction. The Closet axes map onto layer
   variants: skin tone -> body/head variant, hair style+colour ->
   hair variant, outfit+shirt -> torso/legs variants. Layers are
   palette variants generated from Jacob's SKINS/HAIRS/SHIRTS hexes.
   If a sheet's layers have not loaded yet (or a file is missing),
   drawing falls back to the old code-drawn bodies. */
var LPC_DIR_ROW = { up: 0, left: 1, down: 2, right: 3 };
var LPC_GARMENT = SHIRTS.concat(["#4a7fd6", "#b79cff"]); /* c0..c9 — mirrors the asset generator */
var LPC_NPC_GENDER = { Mia: "f", Leo: "m", Asher: "m", Nora: "f", Pip: "f", Junie: "f", Marco: "m", Tess: "f", Otis: "m", Wren: "f", Dax: "m", Lola: "f" };
var lpcImgs = {}, lpcSheets = {}, lpcBad = {};
function lpcImg(name) {
  var im = lpcImgs[name];
  if (!im) {
    im = new Image();
    im.onerror = function () { lpcBad[name] = 1; };
    im.src = "assets/lpc/" + name;
    lpcImgs[name] = im;
  }
  return im;
}
function lpcSpec(look, opts) {
  var outfit = opts.style || "tee";
  for (var oi2 = 0; oi2 < OUTFITS.length; oi2++) if (OUTFITS[oi2].id === outfit && OUTFITS[oi2].base) outfit = OUTFITS[oi2].base; /* shop outfits wear their base garment family (v2.8) */
  var g = opts.gender || (look.name && LPC_NPC_GENDER[look.name]) || (outfit === "dress" ? "f" : "m");
  if (outfit === "dress") g = "f";
  /* garment colour: dress/suit/denim wear their outfit colour (passed
     in as opts.shirt); the casual outfits wear the Closet shirt colour */
  var gHex = (outfit === "dress" || outfit === "suit" || outfit === "denim") ? (opts.shirt || look.shirt) : look.shirt;
  var gi = LPC_GARMENT.indexOf(gHex); if (gi < 0) gi = 0;
  var skinI = SKINS.indexOf(look.skin); if (skinI < 0) skinI = 0;
  var hairI = HAIRS.indexOf(look.hair); if (hairI < 0) hairI = 0;
  var hsMap = { classic: "plain", long: "long", ponytail: "ponytail", bun: "bun", mohawk: "mohawk", bald: "bald" };
  var torso, legs = null;
  if (outfit === "dress") torso = "dress_c" + gi;
  else if (outfit === "suit") torso = "torso_formal_" + g + "_c" + gi;
  else if (outfit === "swim") torso = "torso_sleeveless_" + g + "_c" + gi;
  else if (outfit === "hoodie" || outfit === "denim" || outfit === "pjs") torso = "torso_long_" + g + "_c" + gi;
  else torso = "torso_tshirt_" + g + "_c" + gi;
  if (outfit === "suit") legs = "legs_formal_" + g + "_p0";
  else if (outfit === "shorts") legs = "legs_shorts_" + g + "_sh0";
  else if (outfit === "swim") { var shi = SHIRTS.indexOf(gHex); legs = "legs_shorts_" + g + "_sh" + (shi < 0 ? 1 : shi + 1); }
  else if (outfit === "pjs") legs = "legs_pants_" + g + "_p1";
  else if (outfit !== "dress") legs = "legs_pants_" + g + "_p0";
  return { g: g, skinI: skinI, hairI: hairI, hs: hsMap[opts.hairStyle || "classic"] || "plain", torso: torso, legs: legs };
}
function lpcLayers(spec) {
  var names = [];
  if (spec.hs === "ponytail") names.push("hair_ponybg_h" + spec.hairI + ".png");
  names.push("body_" + spec.g + "_s" + spec.skinI + ".png");
  if (spec.legs) names.push(spec.legs + ".png");
  names.push("shoes_" + spec.g + ".png");
  names.push(spec.torso + ".png");
  names.push("head_" + spec.g + "_s" + spec.skinI + ".png");
  if (spec.hs === "ponytail") names.push("hair_ponyfg_h" + spec.hairI + ".png");
  else if (spec.hs !== "bald") names.push("hair_" + spec.hs + "_h" + spec.hairI + ".png");
  return names;
}
function lpcSheet(spec) {
  var key = spec.g + "|" + spec.skinI + "|" + spec.hairI + "|" + spec.hs + "|" + spec.torso + "|" + spec.legs;
  if (lpcSheets[key]) return lpcSheets[key];
  var names = lpcLayers(spec), imgs = [];
  for (var i = 0; i < names.length; i++) {
    if (lpcBad[names[i]]) return null;
    var im = lpcImg(names[i]);
    if (!im.complete || !im.naturalWidth) return null; /* still loading: flat fallback this frame */
    imgs.push(im);
  }
  var cv = document.createElement("canvas");
  cv.width = 576; cv.height = 320;
  var c2 = cv.getContext("2d");
  for (var j = 0; j < imgs.length; j++) c2.drawImage(imgs[j], 0, 0);
  lpcSheets[key] = cv;
  return cv;
}
function lpcPreload() {
  var names = [], g, i, j;
  for (var a = 0; a < 2; a++) {
    g = a ? "f" : "m";
    for (i = 0; i < SKINS.length; i++) { names.push("body_" + g + "_s" + i + ".png"); names.push("head_" + g + "_s" + i + ".png"); }
    names.push("shoes_" + g + ".png");
    for (j = 0; j < LPC_GARMENT.length; j++) {
      names.push("torso_tshirt_" + g + "_c" + j + ".png");
      names.push("torso_long_" + g + "_c" + j + ".png");
      names.push("torso_formal_" + g + "_c" + j + ".png");
      names.push("torso_sleeveless_" + g + "_c" + j + ".png");
      names.push("legs_pants_" + g + "_p0.png"); names.push("legs_pants_" + g + "_p1.png");
      names.push("legs_formal_" + g + "_p0.png");
    }
    for (j = 0; j <= SHIRTS.length; j++) names.push("legs_shorts_" + g + "_sh" + j + ".png");
  }
  for (j = 0; j < LPC_GARMENT.length; j++) names.push("dress_c" + j + ".png");
  var styles = ["plain", "long", "bun", "mohawk"];
  for (i = 0; i < HAIRS.length; i++) {
    for (j = 0; j < styles.length; j++) names.push("hair_" + styles[j] + "_h" + i + ".png");
    names.push("hair_ponyfg_h" + i + ".png"); names.push("hair_ponybg_h" + i + ".png");
  }
  names.push("ash.png");
  for (i = 0; i < names.length; i++) lpcImg(names[i]);
}
function drawPersonSprite(x, y, s, look, opts) {
  var sheet = lpcSheet(lpcSpec(look, opts));
  if (!sheet) return false;
  var dir = LPC_DIR_ROW[opts.face || "down"];
  if (dir === undefined) dir = 2;
  var sitting = opts.action === "sit";
  var row = sitting ? 4 : dir, col = 0;
  if (!sitting && opts.moving) col = 1 + (Math.floor((opts.walk || 0) * 1.15) % 8);
  var D = 58 * s, bounce = 0;
  if (!opts.moving && !sitting) {
    if (opts.action === "wave") bounce = -Math.abs(Math.sin((opts.actionT || 0) * .012)) * 2.2 * s;
    else if (opts.action === "dance") bounce = -Math.abs(Math.sin((opts.actionT || 0) * .014)) * 3.2 * s;
  }
  shadow(x, y + 2, 13 * s, .16);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, col * 64, row * 64, 64, 64, x - D / 2, y - D + 5 * s + bounce, D, D);
  ctx.restore();
  /* accessories stay as emoji overlays, anchored to the sprite's
     head from the measured table (v2.10.1): the sprite is drawn at
     (x - D/2, y - D + 5s) with D = 58s over a 64px cell, so a
     sprite-local point (px, py) lands at (x + (px-32)*58/64*s,
     y - 53s + py*58/64*s). Sitting (row 4) heads sit ~10px lower. */
  if (opts.accessory) {
    var anch = accAnchorFor(opts.accId);
    var F = Math.round((opts.accSize || 15) * s);
    var pyT = anch.y + (sitting ? 10 : 0);
    var txA = x + (anch.dx || 0) * (58 / 64) * s;
    var tyA = y - 53 * s + pyT * (58 / 64) * s + bounce;
    ctx.save();
    ctx.font = F + "px serif";
    ctx.textAlign = "center";
    ctx.fillText(opts.accessory, txA, tyA - (anch.p === "b" ? anch.bot : anch.ctr) * F);
    ctx.restore();
  }
  return true;
}
function drawPerson(x, y, s, look, opts) {
  opts = opts || {};
  if (!drawPersonSprite(x, y, s, look, opts)) drawPersonFlat(x, y, s, look, opts);
}
/* Ash's sprite: bluecarrot16's LPC dog, recoloured black-and-tan.
   Sheet is 4x5 cells of 32px: rows right/back/front/left/front-idle;
   cols 0-2 walk, col 3 = lying (side rows), sitting (front/back). */
var ashImg = null, ashImgBad = false;
/* Ash's red collar (v2.1, re-anchored v2.10.1): a tracked overlay on
   the LPC dog sprite — the v1.9 pixel-painted collar looked wrong, so
   the band is drawn at neck anchors measured off the sheet for every
   row/frame class. The v2.10.1 pass re-measured the silhouette cell
   by cell: the old side-view bands sat ON the cheek (x 20.5-23 is
   inside the head), the back-view band's endpoints floated outside
   the body (x 10/22 vs a x 11-21 silhouette), the sitting-back band
   crossed open air, and the sitting-front tag hung below the body.
   Now: side views get a diagonal band at the base of the jaw,
   front/back views a horizontal band under the chin / across the
   neck line, and the front views get his little gold tag. */
function drawAshCollar(x, y, s, row, col) {
  var D = 52 * s, u = D / 32;
  var ox = x - D / 2, oy = y - D + 4 * s;
  var pts = null, tag = null;
  if (row === 0 && col < 3) pts = [[19, 11.5], [21.5, 18.8]];         /* walking right */
  else if (row === 0) pts = [[17.5, 13.5], [19.5, 20]];               /* lying, head right */
  else if (row === 1 && col < 3) pts = [[12.5, 14.5], [19.5, 14.5]];  /* walking away */
  else if (row === 1) pts = [[14.5, 9.5], [17, 14.5]];                 /* sitting, back view */
  else if (row === 3 && col < 3) pts = [[13, 11.5], [10.5, 18.8]];     /* walking left */
  else if (row === 3) pts = [[14.5, 13.5], [12.5, 20]];                /* lying, head left */
  else if (row === 4 && col === 2) { pts = [[12.5, 22.5], [19.5, 22.5]]; tag = [16, 25.5]; } /* sitting front */
  else if (row === 4) { pts = [[12.5, 21], [19.5, 21]]; tag = [16, 24]; }                    /* front idle */
  else { pts = [[12.5, 20.5], [19.5, 20.5]]; tag = [16, 23.8]; }       /* front walk */
  var cd = collarDef(); /* v2.13: the colour Ash is wearing (red by default) */
  ctx.save();
  ctx.strokeStyle = cd.band; ctx.lineCap = "round";
  ctx.lineWidth = 2.7 * u;
  ctx.beginPath();
  ctx.moveTo(ox + pts[0][0] * u, oy + pts[0][1] * u);
  ctx.lineTo(ox + pts[1][0] * u, oy + pts[1][1] * u);
  ctx.stroke();
  ctx.strokeStyle = cd.shade; ctx.lineWidth = 1 * u;
  ctx.beginPath();
  ctx.moveTo(ox + pts[0][0] * u, oy + (pts[0][1] + 1.6) * u);
  ctx.lineTo(ox + pts[1][0] * u, oy + (pts[1][1] + 1.6) * u);
  ctx.stroke();
  if (tag) {
    ctx.fillStyle = "#ffc247";
    ctx.beginPath(); ctx.arc(ox + tag[0] * u, oy + tag[1] * u, 1.6 * u, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(146,97,26,.85)"; ctx.lineWidth = .7 * u; ctx.stroke();
  }
  ctx.restore();
}
function drawAsh(x, y, s, t) {
  if (!ashImg && !ashImgBad) {
    ashImg = new Image();
    ashImg.onerror = function () { ashImgBad = true; };
    ashImg.src = "assets/lpc/ash.png";
  }
  if (!ashImg || !ashImg.complete || !ashImg.naturalWidth) { drawAshFlat(x, y, s, t); return; }
  var face = ash.face || "down";
  var sitting = player.action === "sit" && !player.moving;
  var spinning = ash.spinUntil && now() < ash.spinUntil;
  var row, col;
  if (spinning) {
    /* v2.12 happy spin: cycle the four facings at 110ms a quarter —
       walk rows all the way round, so he visibly turns full circle */
    var spinDirs = ["down", "right", "up", "left"];
    face = spinDirs[Math.floor((now() - ash.spinT0) / 110) % 4];
    row = face === "right" ? 0 : face === "up" ? 1 : face === "left" ? 3 : 2;
    col = Math.floor((now() - ash.spinT0) / 110) % 3;
  } else if (sitting) {
    if (face === "up") { row = 1; col = 3; }
    else if (face === "down") { row = 4; col = 2; }
    else if (face === "left") { row = 3; col = 3; }
    else { row = 0; col = 3; }
  } else {
    row = face === "right" ? 0 : face === "up" ? 1 : face === "left" ? 3 : 2;
    if (face === "down" && !ash.moving) row = 4;
    col = ash.moving ? Math.floor(ash.walk * .45) % 3 : 0;
  }
  var D = 52 * s;
  var hop = spinning ? Math.abs(Math.sin((now() - ash.spinT0) / 95)) * 3.5 * s : 0; /* v2.12: the spin hops */
  shadow(x, y + 2, 21 * s, .18);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ashImg, col * 32, row * 32, 32, 32, x - D / 2, y - D + 4 * s - hop, D, D);
  ctx.restore();
  drawAshCollar(x, y - hop, s, row, col);
  if (ashGiftRun) {
    /* v2.12: the stick he's carrying, held at his mouth */
    var mx = x + 2 * s, my = y - 24 * s;
    if (face === "right") { mx = x + 10 * s; my = y - 22 * s; }
    else if (face === "left") { mx = x - 10 * s; my = y - 22 * s; }
    else if (face === "up") { mx = x; my = y - 30 * s; }
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(mx - 7 * s, my + 3 * s); ctx.lineTo(mx + 7 * s, my - 3 * s); ctx.stroke();
    ctx.strokeStyle = "#a4713f"; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.moveTo(mx + 2 * s, my - 1 * s); ctx.lineTo(mx + 6 * s, my - 6 * s); ctx.stroke();
    ctx.restore();
  }
  if (ballRun && ballRun.phase === "return") {
    /* v2.13: the fetched ball, carried at his mouth like the stick */
    var bx2 = x + 2 * s, by2 = y - 23 * s;
    if (face === "right") { bx2 = x + 11 * s; by2 = y - 21 * s; }
    else if (face === "left") { bx2 = x - 11 * s; by2 = y - 21 * s; }
    else if (face === "up") { bx2 = x; by2 = y - 29 * s; }
    ctx.save();
    ctx.fillStyle = "#c8e64a";
    ctx.beginPath(); ctx.arc(bx2, by2, 5.2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.3 * s;
    ctx.beginPath(); ctx.arc(bx2 - 2.4 * s, by2, 3.4 * s, -.9, .9); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx2 + 2.4 * s, by2, 3.4 * s, Math.PI - .9, Math.PI + .9); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.font = "700 " + Math.round(10 * s) + "px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Ash", x, y + 14 * s);
}

/* --- scenes --- */
var SKIES = {
  city:   ["#1b2340", "#3b4b7a", "#6b7fb5", "#9fb2d8"],
  suburb: ["#243a5e", "#4c6d9c", "#8fa8cc", "#c9d8e8"],
  park:   ["#2c4a3a", "#4e7a5c", "#8ab48c", "#c3dcc2"],
  beach:  ["#2a4f7a", "#5b93c9", "#a9d2ef", "#ffe6c4"],
  market: ["#3a2b4a", "#6b4a7a", "#b98fb0", "#f0d0c8"]
};
function drawSky(theme) {
  var s = SKIES[theme] || SKIES.city;
  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, s[0]); g.addColorStop(.42, s[1]); g.addColorStop(.74, s[2]); g.addColorStop(1, s[3]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function drawStars(t) {
  for (var i = 0; i < 46; i++) {
    var x = ((i * 97) % 1000) / 1000 * W, y = ((i * 53) % 400) / 400 * H * .45;
    ctx.globalAlpha = .3 + .35 * Math.sin(t * .0018 + i);
    ctx.fillStyle = "#fff"; ctx.fillRect(x, y, 1.7, 1.7);
  }
  ctx.globalAlpha = 1;
}
/* --- Isometric interiors (v1.5): homes, Café, Market, Club ---
   Room coords (u,v in 0..1) project onto a diamond floor with two
   back walls. Everything in an iso place is positioned via posOf(). */
var ISO_PLACES = { home: 1, mia: 1, leo: 1, cafe: 1, market: 1, club: 1, arcade: 1, petshop: 1, bank: 1, garage: 1, downtown: 1, neighborhood: 1, park: 1, beach: 1 }; /* v2.15: EVERYTHING is iso */
function isIso(place) { return !!ISO_PLACES[place || S.place]; }
function isoGeom() {
  var pl = PLACES[S.place];
  if (pl && pl.kind === "outdoor") {
    var hw2 = Math.min(W * .47, H * .74);
    return { cx: W / 2, ty: H * .25, hw: hw2, hh: hw2 * .5, wh: H * .30 };
  }
  var hw = Math.min(W * .42, H * .60);
  return { cx: W / 2, ty: H * .36, hw: hw, hh: hw * .5, wh: H * .30 };
}
function isoToScreen(u, v) {
  var g = isoGeom();
  return { x: g.cx + (u - v) * g.hw, y: g.ty + (u + v) * g.hh };
}
function screenToIso(px, py) {
  var g = isoGeom();
  var a = (px - g.cx) / g.hw, b = (py - g.ty) / g.hh;
  return { x: (a + b) / 2, y: (b - a) / 2 };
}
function posOf(e) {
  if (isIso()) { var s = isoToScreen(e.x, e.y); return { x: s.x, y: s.y, d: e.x + e.y }; }
  return { x: e.x * W, y: e.y * H, d: e.y };
}
function drawIsoRoom(t) {
  var g = isoGeom();
  var wall = S.walls[S.place] || "#efe6ff";
  var floor = S.floors[S.place] || "#c89b6a";
  var theme = (PLACES[S.place] || {}).theme;
  /* backdrop + two back walls */
  var bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, shade(wall, -.16)); bg.addColorStop(1, shade(wall, -.30));
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  var topL = { x: g.cx - g.hw, y: g.ty + g.hh }, topR = { x: g.cx + g.hw, y: g.ty + g.hh }, topC = { x: g.cx, y: g.ty };
  ctx.fillStyle = shade(wall, -.05);
  ctx.beginPath(); ctx.moveTo(topC.x, topC.y); ctx.lineTo(topL.x, topL.y); ctx.lineTo(topL.x, topL.y - g.wh); ctx.lineTo(topC.x, topC.y - g.wh); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(wall, .04);
  ctx.beginPath(); ctx.moveTo(topC.x, topC.y); ctx.lineTo(topR.x, topR.y); ctx.lineTo(topR.x, topR.y - g.wh); ctx.lineTo(topC.x, topC.y - g.wh); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.05)"; ctx.lineWidth = 1;
  for (var wi = 1; wi < 5; wi++) {
    var f1 = wi / 5;
    ctx.beginPath();
    ctx.moveTo(topC.x + (topL.x - topC.x) * f1, topC.y + (topL.y - topC.y) * f1);
    ctx.lineTo(topC.x + (topL.x - topC.x) * f1, topC.y + (topL.y - topC.y) * f1 - g.wh * .92);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(topC.x + (topR.x - topC.x) * f1, topC.y + (topR.y - topC.y) * f1);
    ctx.lineTo(topC.x + (topR.x - topC.x) * f1, topC.y + (topR.y - topC.y) * f1 - g.wh * .92);
    ctx.stroke();
  }
  /* wall accents per theme */
  function wallQuad(u0, u1, h0, h1, right) {
    var a = right ? isoToScreen(u0, 0) : isoToScreen(0, u0);
    var b = right ? isoToScreen(u1, 0) : isoToScreen(0, u1);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - g.wh * h1); ctx.lineTo(b.x, b.y - g.wh * h1);
    ctx.lineTo(b.x, b.y - g.wh * h0); ctx.lineTo(a.x, a.y - g.wh * h0);
    ctx.closePath();
  }
  if (theme === "home" || theme === "cafe") {
    wallQuad(.22, .62, .30, .88, false);
    var wg = ctx.createLinearGradient(0, g.ty - g.wh, 0, g.ty);
    if (darkFactor() > .5) { wg.addColorStop(0, "#16224d"); wg.addColorStop(1, "#2c3f6e"); } /* night sky through the window (v2.5) */
    else { wg.addColorStop(0, "#8fd0ff"); wg.addColorStop(1, "#d7f0ff"); }
    ctx.fillStyle = wg; ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.stroke();
    var wa = isoToScreen(0, .42), wb = isoToScreen(0, .22), wc = isoToScreen(0, .62);
    ctx.beginPath();
    ctx.moveTo(wa.x, wa.y - g.wh * .88); ctx.lineTo(wa.x, wa.y - g.wh * .30);
    ctx.moveTo(wb.x, wb.y - g.wh * .59); ctx.lineTo(wc.x, wc.y - g.wh * .59);
    ctx.stroke();
  }
  if (theme === "cafe") {
    wallQuad(.30, .72, .34, .82, true);
    ctx.fillStyle = "#3a2c22"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = "rgba(255,240,214,.85)";
    for (var ml = 0; ml < 3; ml++) {
      var m1 = isoToScreen(.36 + ml * .02, 0), m2 = isoToScreen(.62 - ml * .02, 0);
      ctx.beginPath(); ctx.moveTo(m1.x, m1.y - g.wh * (.68 - ml * .11)); ctx.lineTo(m2.x, m2.y - g.wh * (.68 - ml * .11)); ctx.stroke();
    }
  }
  if (theme === "market") {
    for (var sh = 0; sh < 3; sh++) {
      wallQuad(.14, .86, .26 + sh * .22, .36 + sh * .22, true);
      ctx.fillStyle = sh % 2 ? "#a4713f" : "#8a5a30"; ctx.fill();
    }
    var boxCols = ["#ff8a4c", "#3ecfa0", "#6fb8ff", "#ffc247", "#ff5c8a"];
    for (var bx = 0; bx < 6; bx++) {
      var bp = isoToScreen(.2 + bx * .11, 0);
      ctx.fillStyle = boxCols[bx % 5];
      ctx.fillRect(bp.x - 9, bp.y - g.wh * .36 - 10, 18, 12);
    }
  }
  if (theme === "club") {
    ctx.globalAlpha = .40;
    for (var ci2 = 0; ci2 < 4; ci2++) {
      var hue = (t * .06 + ci2 * 90) % 360;
      var cg = ctx.createRadialGradient(W * (.2 + ci2 * .2), H * .08, 10, W * (.2 + ci2 * .2), H * .08, W * .3);
      cg.addColorStop(0, "hsla(" + hue + ",90%,65%,.55)"); cg.addColorStop(1, "transparent");
      ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(g.cx, 0); ctx.lineTo(g.cx, g.ty - g.wh - 14); ctx.stroke();
    ellipse(g.cx, g.ty - g.wh - 2, 17, 17, "#e8e4f5");
    /* sweeping disco beams (v2.1): two spots circle the floor, beams
       fan down from the ball and pool where they land */
    for (var bm = 0; bm < 2; bm++) {
      var ba = t * .00055 + bm * Math.PI;
      var bsx = g.cx + Math.cos(ba) * g.hw * .58, bsy = g.ty + g.hh + Math.sin(ba) * g.hh * .62;
      var bhue = (t * .05 + bm * 160) % 360;
      ctx.fillStyle = "hsla(" + bhue + ",95%,68%,.13)";
      ctx.beginPath();
      ctx.moveTo(g.cx, g.ty - g.wh - 2);
      ctx.lineTo(bsx - 26, bsy); ctx.lineTo(bsx + 26, bsy);
      ctx.closePath(); ctx.fill();
      var bpg = ctx.createRadialGradient(bsx, bsy, 2, bsx, bsy, 44);
      bpg.addColorStop(0, "hsla(" + bhue + ",95%,70%,.30)"); bpg.addColorStop(1, "transparent");
      ctx.fillStyle = bpg;
      ctx.beginPath(); ctx.ellipse(bsx, bsy, 44, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(138,92,255,.5)";
    for (var sp2 = 0; sp2 < 8; sp2++) ctx.fillRect(g.cx - 14 + (sp2 % 4) * 9, g.ty - g.wh - 14 + ((sp2 / 4) | 0) * 10, 4, 4);
  }
  if (theme === "arcade") {
    /* neon sign + glowing cabinets along the back (v2.6) */
    ctx.save();
    ctx.font = "900 " + Math.round(30 * (W / 900)) + "px Nunito, sans-serif"; ctx.textAlign = "center";
    ctx.shadowColor = "#ff5c8a"; ctx.shadowBlur = 22;
    ctx.fillStyle = "#ffd7ea";
    ctx.fillText("A R C A D E", g.cx, g.ty - g.wh + 38);
    ctx.restore();
  }
  if (theme === "petshop") {
    /* a warm hanging sign + paw prints up the left wall (v2.13) */
    ctx.save();
    ctx.font = "900 " + Math.round(26 * (W / 900)) + "px Nunito, sans-serif"; ctx.textAlign = "center";
    ctx.shadowColor = "#2faf7d"; ctx.shadowBlur = 12;
    ctx.fillStyle = "#eafff5";
    ctx.fillText("🐾 PET SHOP", g.cx, g.ty - g.wh + 36);
    ctx.restore();
    ctx.save();
    ctx.font = Math.round(17 * (W / 900)) + "px serif"; ctx.textAlign = "center";
    ctx.globalAlpha = .5;
    for (var paw = 0; paw < 3; paw++) {
      var pwp = isoToScreen(0, .30 + paw * .17);
      ctx.fillText("🐾", pwp.x + 14, pwp.y - g.wh * (.42 + paw * .07));
    }
    ctx.restore();
  }
  /* diamond-tile floor */
  var COLS = 10, ROWS = 8;
  for (var i = 0; i < COLS; i++) {
    for (var j = 0; j < ROWS; j++) {
      var u0 = i / COLS, v0 = j / ROWS, u1 = (i + 1) / COLS, v1 = (j + 1) / ROWS;
      var pT = isoToScreen(u0, v0), pR = isoToScreen(u1, v0), pB = isoToScreen(u1, v1), pL = isoToScreen(u0, v1);
      ctx.fillStyle = shade(floor, ((i + j) % 2 ? -.045 : .045));
      ctx.beginPath(); ctx.moveTo(pT.x, pT.y); ctx.lineTo(pR.x, pR.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(pL.x, pL.y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(60,35,10,.10)"; ctx.lineWidth = 1; ctx.stroke();
    }
  }
  ctx.strokeStyle = shade(wall, -.28); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(topL.x, topL.y); ctx.lineTo(topC.x, topC.y); ctx.lineTo(topR.x, topR.y); ctx.stroke();
  if (theme === "bank") {
    /* the Bank's counter in iso (v2.15): front-centre, click it for
       the daily allowance — same deal as the flat counter was */
    var bp3 = isoToScreen(.5, .78);
    var sc3 = W / 900, cw3 = 250 * sc3, ch3 = 52 * sc3;
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.beginPath(); ctx.ellipse(bp3.x, bp3.y + 4, cw3 * .55, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#7a5c3e"; rr(bp3.x - cw3 / 2, bp3.y - ch3, cw3, ch3, 8); ctx.fill();
    ctx.fillStyle = "#ffd166"; rr(bp3.x - cw3 / 2, bp3.y - ch3, cw3, 10 * sc3, 8); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "900 " + Math.round(12 * sc3) + "px Nunito, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("BANK OF BUGZVILLE", bp3.x, bp3.y - ch3 + 30 * sc3);
    rollDay();
    if (!S.daily.bonus) {
      var bob3 = Math.sin(t * .004) * 4;
      ctx.font = Math.round(24 * sc3) + "px serif";
      ctx.fillText("💰", bp3.x, bp3.y - ch3 - 24 + bob3);
      ctx.fillStyle = "#7a4a00"; ctx.font = "900 " + Math.round(12.5 * sc3) + "px Nunito, sans-serif";
      ctx.fillText("Daily allowance — click the counter!", bp3.x, bp3.y - ch3 - 36 + bob3);
    } else {
      ctx.fillStyle = "rgba(27,20,48,.65)"; ctx.font = "900 " + Math.round(12.5 * sc3) + "px Nunito, sans-serif";
      ctx.fillText("🏦 Allowance paid today ✓", bp3.x, bp3.y - ch3 - 10);
    }
  }
  if (theme === "garage") {
    /* workbench + a stack of tyres (v2.15) */
    var gp1 = isoToScreen(.22, .26), sc4 = W / 900;
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.beginPath(); ctx.ellipse(gp1.x, gp1.y + 4, 52 * sc4, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#5d6b82"; rr(gp1.x - 55 * sc4, gp1.y - 40 * sc4, 110 * sc4, 40 * sc4, 6); ctx.fill();
    ctx.fillStyle = "#39445c"; rr(gp1.x - 55 * sc4, gp1.y - 40 * sc4, 110 * sc4, 10 * sc4, 6); ctx.fill();
    ctx.font = Math.round(15 * sc4) + "px serif"; ctx.textAlign = "center";
    ctx.fillText("🔧", gp1.x - 30 * sc4, gp1.y - 44 * sc4);
    ctx.fillText("🛠️", gp1.x + 28 * sc4, gp1.y - 44 * sc4);
    var gp2 = isoToScreen(.80, .32);
    for (var ti2 = 0; ti2 < 3; ti2++) {
      ctx.fillStyle = ti2 % 2 ? "#23232a" : "#2e2e36";
      ctx.beginPath(); ctx.ellipse(gp2.x, gp2.y - ti2 * 11 * sc4, 17 * sc4, 12 * sc4, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#8b93a5";
      ctx.beginPath(); ctx.ellipse(gp2.x, gp2.y - ti2 * 11 * sc4, 6 * sc4, 4 * sc4, 0, 0, 6.29); ctx.fill();
    }
  }
  if (theme === "petshop") {
    /* the counter + shelves stand on the floor too (v2.13, same
       draw-after-floor rule as the Arcade cabinets) */
    PETSHOP_PROPS.forEach(function (prop) {
      var pp = isoToScreen(prop.x, prop.y);
      var sc = W / 900;
      if (prop.id === "counter") {
        var cw2 = 190 * sc, ch2 = 54 * sc;
        ctx.fillStyle = "rgba(0,0,0,.25)";
        ctx.beginPath(); ctx.ellipse(pp.x, pp.y + 4, cw2 * .55, 9, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = "#a4713f"; rr(pp.x - cw2 / 2, pp.y - ch2, cw2, ch2, 8); ctx.fill();
        ctx.fillStyle = "#c98b53"; rr(pp.x - cw2 / 2, pp.y - ch2, cw2, ch2 * .26, 8); ctx.fill();
        ctx.fillStyle = shade("#a4713f", -.25); rr(pp.x - cw2 / 2, pp.y - 12 * sc, cw2, 12 * sc, 6); ctx.fill();
        ctx.font = Math.round(20 * sc) + "px serif"; ctx.textAlign = "center";
        ctx.fillText("🦴", pp.x - cw2 * .32, pp.y - ch2 + 4);
        ctx.fillText("🎾", pp.x, pp.y - ch2 + 4);
        ctx.fillText("🧸", pp.x + cw2 * .32, pp.y - ch2 + 4);
        ctx.font = Math.round(24 * sc) + "px serif";
        ctx.fillText("🐾", pp.x, pp.y - ch2 * .38);
        ctx.fillStyle = "#fff"; ctx.font = "800 " + Math.round(10.5 * sc) + "px Nunito, sans-serif";
        ctx.fillText("Counter — click to shop", pp.x, pp.y - ch2 - 7);
      } else {
        var sw2 = 58 * sc, sh2 = 88 * sc;
        ctx.fillStyle = "rgba(0,0,0,.25)";
        ctx.beginPath(); ctx.ellipse(pp.x, pp.y + 4, sw2 * .6, 8, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = "#8a5a30"; rr(pp.x - sw2 / 2, pp.y - sh2, sw2, sh2, 6); ctx.fill();
        var goods = ["#ff8a4c", "#3ecfa0", "#6fb8ff", "#ffc247", "#ff5c8a", "#b8e62e"];
        for (var sr = 0; sr < 3; sr++) {
          ctx.fillStyle = "#a4713f"; ctx.fillRect(pp.x - sw2 / 2 + 3, pp.y - sh2 + 12 + sr * (sh2 * .3), sw2 - 6, 3);
          for (var sb = 0; sb < 3; sb++) {
            ctx.fillStyle = goods[(sr * 3 + sb + (prop.id === "shelfR" ? 2 : 0)) % goods.length];
            ctx.fillRect(pp.x - sw2 / 2 + 7 + sb * (sw2 * .3), pp.y - sh2 + 12 + sr * (sh2 * .3) - 10, sw2 * .24, 10);
          }
        }
        ctx.font = Math.round(18 * sc) + "px serif"; ctx.textAlign = "center";
        ctx.fillText(prop.icon, pp.x, pp.y - sh2 + 2);
        ctx.fillStyle = "#fff"; ctx.font = "800 " + Math.round(10.5 * sc) + "px Nunito, sans-serif";
        ctx.fillText(prop.name, pp.x, pp.y - sh2 - 7);
      }
    });
  }
  if (theme === "arcade") {
    /* cabinets draw AFTER the floor tiles (v2.6 fix): the back-row
       machines and the Prize Counter stand on the floor, not under it */
    ARCADE_CABS.forEach(function (cab) {
      var cp = isoToScreen(cab.x, cab.y);
      var cw = 62 * (W / 900), chh = 72 * (W / 900);
      ctx.fillStyle = "rgba(0,0,0,.25)";
      ctx.beginPath(); ctx.ellipse(cp.x, cp.y + 4, cw * .55, 9, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = cab.col; rr(cp.x - cw / 2, cp.y - chh, cw, chh, 8); ctx.fill();
      ctx.fillStyle = shade(cab.col, -.3); rr(cp.x - cw / 2, cp.y - 13, cw, 13, 6); ctx.fill();
      ctx.save();
      ctx.shadowColor = "#bfefff"; ctx.shadowBlur = 12;
      ctx.fillStyle = "#dff6ff"; rr(cp.x - cw * .32, cp.y - chh + 9, cw * .64, chh * .42, 5); ctx.fill();
      ctx.restore();
      ctx.font = Math.round(19 * (W / 900)) + "px serif"; ctx.textAlign = "center";
      ctx.fillText(cab.icon, cp.x, cp.y - chh + 9 + chh * .31);
      ctx.fillStyle = "#fff"; ctx.font = "800 " + Math.round(10.5 * (W / 900)) + "px Nunito, sans-serif";
      ctx.fillText(cab.name, cp.x, cp.y - chh - 7);
    });
  }
  /* warm lamp pools after dark (v2.5): placed lamps light the room */
  var dkIso = darkFactor();
  if (dkIso > .25) {
    (S.placed[S.place] || []).forEach(function (it) {
      var d2 = itemDef(it.id);
      if (d2 && d2.kind === "lamp" && it.on !== false) {
        var lp = isoToScreen(it.x, it.y);
        var lg2 = ctx.createRadialGradient(lp.x, lp.y - 30, 4, lp.x, lp.y - 30, 95);
        lg2.addColorStop(0, "rgba(255,205,110," + (.36 * dkIso).toFixed(3) + ")"); lg2.addColorStop(1, "rgba(255,205,110,0)");
        ctx.fillStyle = lg2; ctx.fillRect(lp.x - 95, lp.y - 125, 190, 190);
      }
    });
  }
}

/* --- iso pathfinding (v1.5): A* over a grid, furniture blocks cells --- */
function blockedAt(u, v) {
  if (u < .045 || u > .955 || v < .045 || v > .955) return true;
  if (S.place === "arcade") { /* cabinets are solid (v2.6) */
    for (var ai = 0; ai < ARCADE_CABS.length; ai++)
      if (Math.abs(ARCADE_CABS[ai].x - u) < .075 && Math.abs(ARCADE_CABS[ai].y - v) < .07) return true;
  }
  if (S.place === "petshop") { /* counter + shelves are solid (v2.13) */
    if (Math.abs(u - .50) < .17 && Math.abs(v - .20) < .055) return true;
    if (Math.abs(u - .14) < .065 && Math.abs(v - .30) < .075) return true;
    if (Math.abs(u - .86) < .065 && Math.abs(v - .30) < .075) return true;
  }
  if (S.place === "neighborhood" && S.build) { /* Build Mode pieces are solid (v2.17) */
    var bc = buildCellOf(u, v);
    if (bc) {
      var bk = buildOccupied(bc.cu, bc.cv, null);
      if (bk) { var bd = itemDef(S.build[bk].id); if (bd && !BUILD_FLAT[bd.kind]) return true; }
    }
  }
  if (S.place === "neighborhood") { /* the fenced yard is solid; the gate gap at the path is open (v2.16) */
    if (Math.abs(v - .30) < .016 && u > .028 && u < .222 && !(u > .098 && u < .142)) return true;
    if (Math.abs(u - .035) < .014 && v > .168 && v < .30) return true;
    if (Math.abs(u - .215) < .014 && v > .168 && v < .30) return true;
  }
  if (S.place === "downtown") { /* storefront footprints are solid (v2.15) */
    for (var bi2 = 0; bi2 < BUILDINGS.length; bi2++) {
      var bp4 = BUILDING_ISO[BUILDINGS[bi2].place];
      if (bp4 && Math.abs(u - bp4[0]) < .082 && v < .19) return true;
    }
  }
  if (S.place === "neighborhood") { /* house footprints are solid (v2.15) */
    for (var hi3 = 0; hi3 < HOUSES.length; hi3++) {
      var hp3 = HOUSE_ISO[HOUSES[hi3].place];
      if (hp3 && Math.abs(u - hp3[0]) < .088 && v < .23) return true;
    }
  }
  if (S.place === "park") { /* the fishing pond (v2.15) */
    var pdx = (u - .68) / .17, pdy = (v - .55) / .17;
    if (pdx * pdx + pdy * pdy < 1) return true;
  }
  if (S.place === "beach" && v < .30) return true; /* the sea (v2.15) */
  if (S.place === "bank" && Math.abs(u - .5) < .21 && Math.abs(v - .78) < .06) return true; /* the counter (v2.15) */
  if (S.place === "garage") { /* workbench + tyres (v2.15) */
    if (Math.abs(u - .22) < .10 && Math.abs(v - .26) < .07) return true;
    if (Math.abs(u - .80) < .06 && Math.abs(v - .32) < .06) return true;
  }
  var placed = S.placed[S.place] || [];
  for (var i = 0; i < placed.length; i++) {
    var def = itemDef(placed[i].id);
    if (!def || def.kind === "rug") continue;
    var r = ["sofa", "bed", "pool", "tub", "piano", "shelf", "tv", "desk", "fire", "fridge"].indexOf(def.kind) >= 0 ? .078 : (["art", "poster", "clock", "neon"].indexOf(def.kind) >= 0 ? .028 : .055);
    if (Math.abs(placed[i].x - u) < r && Math.abs(placed[i].y - v) < r * .92) return true;
  }
  return false;
}
var PGRID = 24;
function cellFree(cx, cy) { return !blockedAt((cx + .5) / PGRID, (cy + .5) / PGRID); }
function findPath(su, sv, tu, tv) {
  var sx = clamp(Math.floor(su * PGRID), 0, PGRID - 1), sy = clamp(Math.floor(sv * PGRID), 0, PGRID - 1);
  var tx = clamp(Math.floor(tu * PGRID), 0, PGRID - 1), ty = clamp(Math.floor(tv * PGRID), 0, PGRID - 1);
  var remapped = false;
  if (!cellFree(tx, ty)) {
    remapped = true;
    var found = null, bestD = Infinity;
    for (var j = 0; j < PGRID; j++) for (var i = 0; i < PGRID; i++) {
      if (!cellFree(i, j)) continue;
      var dd = (i - tx) * (i - tx) + (j - ty) * (j - ty);
      if (dd < bestD) { bestD = dd; found = [i, j]; }
    }
    if (found) { tx = found[0]; ty = found[1]; }
  }
  var key = function (x, y) { return y * PGRID + x; };
  var open = [{ x: sx, y: sy, g: 0, f: 0 }], came = {}, gScore = {}, closed = {};
  gScore[key(sx, sy)] = 0;
  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (open.length) {
    var bi = 0;
    for (var oi = 1; oi < open.length; oi++) if (open[oi].f < open[bi].f) bi = oi;
    var cur = open.splice(bi, 1)[0], ck = key(cur.x, cur.y);
    if (closed[ck]) continue;
    closed[ck] = 1;
    if (cur.x === tx && cur.y === ty) {
      var path = [], node = cur;
      while (node) { path.unshift({ x: (node.x + .5) / PGRID, y: (node.y + .5) / PGRID }); node = came[key(node.x, node.y)]; }
      path.shift();
      if (!remapped) path.push({ x: tu, y: tv });
      return path;
    }
    for (var di = 0; di < dirs.length; di++) {
      var nx = cur.x + dirs[di][0], ny = cur.y + dirs[di][1];
      if (nx < 0 || ny < 0 || nx >= PGRID || ny >= PGRID) continue;
      if (!cellFree(nx, ny)) continue;
      if (dirs[di][0] !== 0 && dirs[di][1] !== 0 && (!cellFree(cur.x + dirs[di][0], cur.y) || !cellFree(cur.x, cur.y + dirs[di][1]))) continue;
      var ng = cur.g + ((dirs[di][0] !== 0 && dirs[di][1] !== 0) ? 1.414 : 1), nk = key(nx, ny);
      if (gScore[nk] !== undefined && gScore[nk] <= ng) continue;
      gScore[nk] = ng; came[nk] = cur;
      open.push({ x: nx, y: ny, g: ng, f: ng + Math.abs(nx - tx) + Math.abs(ny - ty) });
    }
  }
  return [{ x: tu, y: tv }];
}
function stepActor(a, dt, speed, walkRate) {
  var t = (a.path && a.path.length) ? a.path[0] : { x: a.tx, y: a.ty };
  var dx = t.x - a.x, dy = t.y - a.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d < .008) {
    if (a.path && a.path.length) { a.path.shift(); return stepActor(a, dt, speed, walkRate); }
    return false;
  }
  var st = Math.min(d, speed * dt);
  a.x += dx / d * st; a.y += dy / d * st;
  a.walk += dt * walkRate;
  /* facing for the LPC sprites (v1.9): judge direction on screen, so
     convert world deltas through the iso projection in iso rooms */
  var sdx = dx, sdy = dy;
  if (isIso()) { sdx = dx - dy; sdy = (dx + dy) * .5; }
  a.face = Math.abs(sdx) > Math.abs(sdy) ? (sdx > 0 ? "right" : "left") : (sdy > 0 ? "down" : "up");
  return true;
}
function setActorTarget(a, x, y) {
  if (isIso()) {
    a.tx = clamp(x, .06, .94); a.ty = clamp(y, .06, .94);
    a.path = findPath(a.x, a.y, a.tx, a.ty);
  } else {
    a.tx = clamp(x, .05, .95); a.ty = clamp(y, .44, .95); a.path = null;
  }
}
function setPlayerTarget(x, y) {
  pendingSplash = null; pendingKnock = null;
  setActorTarget(player, x, y);
  if (!isIso()) player.ty = clamp(y, PLACES[S.place].kind === "indoor" ? .45 : .44, .95);
  player.action = null; player.actionT = 0;
}

/* ---------------- BUILD MODE (v2.17) ----------------
   A grid over the front lot of My Home in the Neighborhood. Pick a
   piece in the build bar, click a cell to build it (coins), click a
   placed piece to remove it (full refund). Pieces live in S.build,
   keyed by their anchor cell, and block movement like real things. */
var LOT = { u0: .04, v0: .34, cols: 8, rows: 6, cell: .05 };
var buildMode = false, buildSel = null, buildRot = 0, buildHover = null;
var BUILD_FP2 = { wallseg: 1, doorpiece: 1, windowpiece: 1, roofpiece: 1, fence: 1, gate: 1, sofa: 1, bed: 1, counter: 1, dresser: 1, shelf: 1, table: 1, tv: 1, fridge: 1, piano: 1, pool: 1, fire: 1, bath: 1, desk: 1 };
var BUILD_FLAT = { pathtile: 1, rug: 1 };
function buildFootprint(def, r) {
  if (def && BUILD_FP2[def.kind]) return r ? { w: 1, d: 2 } : { w: 2, d: 1 };
  return { w: 1, d: 1 };
}
function buildCellOf(u, v) {
  var cu = Math.floor((u - LOT.u0) / LOT.cell), cv = Math.floor((v - LOT.v0) / LOT.cell);
  if (cu < 0 || cv < 0 || cu >= LOT.cols || cv >= LOT.rows) return null;
  return { cu: cu, cv: cv };
}
function buildCellCenter(cu, cv) { return { x: LOT.u0 + (cu + .5) * LOT.cell, y: LOT.v0 + (cv + .5) * LOT.cell }; }
function buildSceneryBlocked(cu, cv) {
  var c = buildCellCenter(cu, cv);
  return Math.hypot(c.x - .07, c.y - .44) < .06 || Math.hypot(c.x - .30, c.y - .48) < .06;
}
function buildOccupied(cu, cv, ignoreKey) {
  for (var key in S.build) {
    if (key === ignoreKey) continue;
    var e = S.build[key], parts = key.split(","), au = +parts[0], av = +parts[1];
    var fp = buildFootprint(itemDef(e.id), e.r || 0);
    if (cu >= au && cu < au + fp.w && cv >= av && cv < av + fp.d) return key;
  }
  return null;
}
function buildCanPlace(cu, cv, def, r) {
  var fp = buildFootprint(def, r);
  for (var i = 0; i < fp.w; i++) for (var j = 0; j < fp.d; j++) {
    var cu2 = cu + i, cv2 = cv + j;
    if (cu2 >= LOT.cols || cv2 >= LOT.rows) return false;
    if (buildSceneryBlocked(cu2, cv2)) return false;
    if (buildOccupied(cu2, cv2, null)) return false;
  }
  return true;
}
function buildEntryAt(u, v) {
  var cell = buildCellOf(u, v); if (!cell) return null;
  var key = buildOccupied(cell.cu, cell.cv, null);
  return key ? { key: key, e: S.build[key] } : null;
}
function renderBuildBar() {
  var host = $("#buildItems"); if (!host) return;
  var items = ITEMS.filter(function (i) { return (i.cat === "build" || i.cat === "furniture") && i.kind; });
  host.innerHTML = items.map(function (i) {
    var on = buildSel === i.id;
    return '<button class="decor-chip' + (on ? " on" : "") + '" data-bchip="' + i.id + '"><span class="ic">' + i.ic + "</span>" + esc(i.n) + ' <span class="cnt">' + i.price + "c</span></button>";
  }).join("");
  $$("[data-bchip]", host).forEach(function (b) {
    b.onclick = function () {
      buildSel = buildSel === b.dataset.bchip ? null : b.dataset.bchip;
      renderBuildBar(); sfx("click");
    };
  });
}
function enterBuild() {
  if (editMode) exitDecorate();
  buildMode = true; buildSel = null; buildHover = null;
  $("#btnBuild").classList.add("on");
  $("#buildBar").hidden = false;
  renderBuildBar();
  toast("Building on your lot — pick a piece, click a cell 🧱");
  sfx("click");
}
function exitBuild() {
  buildMode = false; buildSel = null; buildHover = null;
  var b = $("#btnBuild"); if (b) b.classList.remove("on");
  var bar = $("#buildBar"); if (bar) bar.hidden = true;
  save();
}
function drawBuildGrid() {
  for (var cu = 0; cu < LOT.cols; cu++) for (var cv = 0; cv < LOT.rows; cv++) {
    var u0 = LOT.u0 + cu * LOT.cell, v0 = LOT.v0 + cv * LOT.cell;
    var blockedCell = buildSceneryBlocked(cu, cv) || !!buildOccupied(cu, cv, null);
    isoDiamond(u0 + .002, v0 + .002, u0 + LOT.cell - .002, v0 + LOT.cell - .002,
      blockedCell ? "rgba(255,90,90,.10)" : ((cu + cv) % 2 ? "rgba(255,255,255,.10)" : "rgba(255,255,255,.20)"));
  }
  if (buildHover && buildSel) {
    var def = itemDef(buildSel), fp = buildFootprint(def, buildRot);
    var ok = buildCanPlace(buildHover.cu, buildHover.cv, def, buildRot) && S.coins >= (def ? def.price : 0);
    for (var i = 0; i < fp.w; i++) for (var j = 0; j < fp.d; j++) {
      var hu = LOT.u0 + (buildHover.cu + i) * LOT.cell, hv = LOT.v0 + (buildHover.cv + j) * LOT.cell;
      isoDiamond(hu + .002, hv + .002, hu + LOT.cell - .002, hv + LOT.cell - .002, ok ? "rgba(90,255,140,.35)" : "rgba(255,70,70,.35)");
    }
    var ctr = { x: LOT.u0 + (buildHover.cu + fp.w / 2) * LOT.cell, y: LOT.v0 + (buildHover.cv + fp.d / 2) * LOT.cell };
    var sp = posOf(ctr);
    ctx.globalAlpha = .65;
    drawFurniture({ id: buildSel, r: buildRot, on: true }, sp.x, sp.y, (W / 900), performance.now());
    ctx.globalAlpha = 1;
  }
}
function buildClick(p) {
  var cell = buildCellOf(p.x, p.y);
  if (buildSel) {
    var def = itemDef(buildSel); if (!def || !cell) return;
    if (!buildCanPlace(cell.cu, cell.cv, def, buildRot)) { toast("Can't build there — the cell is taken or off the lot"); sfx("error"); return; }
    if (S.coins < def.price) { toast("Not enough coins — that piece costs " + def.price + "c"); sfx("error"); return; }
    S.coins -= def.price;
    S.build[cell.cu + "," + cell.cv] = { id: buildSel, r: buildRot };
    updateHud(); save(); sfx("pop");
    toast("Built " + def.n + " (−" + def.price + "c) 🧱");
    renderBuildBar();
    return;
  }
  if (cell) {
    var hit = buildEntryAt(p.x, p.y);
    if (hit) {
      var d2 = itemDef(hit.e.id);
      delete S.build[hit.key];
      if (d2) { S.coins += d2.price; toast("Removed " + d2.n + " — refunded " + d2.price + "c"); }
      updateHud(); save(); sfx("click");
    }
  }
}

/* ---------------- SCENERY ACTIONS (v2.18) ----------------
   Fixed scenery you can use: park benches to sit on, signs to read,
   doors to knock on, and water to splash in. Walk-to actions use a
   pending slot that fires when the player arrives. */
var pendingSplash = null, pendingKnock = null, splashCount = 0;
var SCENERY = [
  { place: "park", x: .30, y: .72, kind: "bench", name: "Park Bench" },
  { place: "park", x: .80, y: .32, kind: "bench", name: "Park Bench" },
  { place: "park", x: .135, y: .86, kind: "sign", name: "Park Sign", text: "🌳 BugzVille Park — keep to the paths, and the pond is for splashing, not swimming." },
  { place: "beach", x: .88, y: .80, kind: "sign", name: "Beach Sign", text: "🏖️ The Beach — no lifeguard on duty. Splash responsibly." },
  { place: "neighborhood", x: .245, y: .335, kind: "sign", name: "Wooden Sign", text: "🪧 A blank sign. It says nothing, proudly." }
];
function sceneryAt(p) {
  var best = null, bd = .06;
  for (var i = 0; i < SCENERY.length; i++) {
    var sc = SCENERY[i]; if (sc.place !== S.place) continue;
    var d = Math.hypot(sc.x - p.x, sc.y - p.y);
    if (d < bd) { bd = d; best = sc; }
  }
  return best;
}
function waterAt(p) {
  if (S.place === "park") {
    var dx = (p.x - .68) / .20, dy = (p.y - .55) / .20;
    if (dx * dx + dy * dy < 1) return "pond";
  }
  if (S.place === "beach" && p.y < .30) return "sea";
  return null;
}
function sitScenery(sc) {
  setPlayerTarget(sc.x, sc.y + .055);
  player.action = "sit"; player.actionT = 0;
  say(S.player.name, "Ahh, comfy. 🪑", player.x, player.y - .12);
  sfx("pop");
}
function splashAt(kind, p) {
  var ex, ey;
  if (kind === "pond") {
    var dx = player.x - .68, dy = player.y - .55, d = Math.hypot(dx, dy) || 1;
    ex = .68 + dx / d * .215; ey = .55 + dy / d * .215;
  } else { ex = clamp(player.x, .06, .94); ey = .335; }
  setPlayerTarget(ex, ey);
  pendingSplash = { x: ex, y: ey };
  sfx("click");
}
function doSplash() {
  pendingSplash = null;
  splashCount++;
  burst(player.x, player.y - .03, "#7fd4ff", 16);
  burst(player.x, player.y - .03, "#ffffff", 8);
  say(S.player.name, "💦 Splash!", player.x, player.y - .12);
  sfx("pop");
}
function knockOn(h) {
  var hp = HOUSE_ISO[h.place]; if (!hp) return;
  setPlayerTarget(hp[0], hp[1] + .15);
  pendingKnock = { name: h.name, place: h.place, x: hp[0], y: hp[1] };
  sfx("click");
}
function doKnock() {
  var k = pendingKnock; pendingKnock = null;
  say(S.player.name, "Knock knock! 🚪", player.x, player.y - .12);
  sfx("pop");
  setTimeout(function () {
    toast(k.place === "home" ? "🚪 You knocked on your own door. Nobody answers. Obviously." : "🚪 " + k.name + ": …silence. Nobody's home.");
  }, 900);
}
function seedCafe() {
  if (S.placed.cafe) return;
  S.placed.cafe = [
    { id: "table-round", x: .32, y: .64, s: 1, on: true },
    { id: "chair-mint", x: .32, y: .76, s: 1, on: true },
    { id: "table-round", x: .68, y: .64, s: 1, on: true },
    { id: "chair-mint", x: .68, y: .76, s: 1, on: true },
    { id: "plant", x: .14, y: .58, s: 1, on: true }
  ];
}

/* Bank counter (v1.8): collect the daily allowance in person */
function collectAllowance() {
  rollDay();
  if (S.daily.bonus) { toast("Allowance already collected today — come back tomorrow 🏦"); sfx("error"); return; }
  var amount = 150 + Math.floor(Math.random() * 251);
  S.coins += amount; S.daily.bonus = true;
  updateHud(); save(); sfx("ching");
  burst(.5, .8, "#ffc247", 18);
  toast("Daily allowance: +" + amount + " coins 🏦");
  say(S.player.name, "Allowance day! +" + amount + " coins 🏦", player.x, player.y - .12);
}
/* ---------------- THE ISOMETRIC TOWN (v2.15) ----------------
   The outdoor places join the interiors on the same iso projection:
   one diamond ground per place, buildings and houses as iso boxes
   along the back edges, trees and lamps as iso billboards. All
   positions are world coords (u,v in 0..1) via posOf/isoToScreen,
   so movement, A* and clicks needed no second system. */
function isoDiamond(u0, v0, u1, v1, fill) {
  var a = isoToScreen(u0, v0), b = isoToScreen(u1, v0), c = isoToScreen(u1, v1), d = isoToScreen(u0, v1);
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
}
function isoBox(u, v, w, d, hPx, top, left, right) {
  var u0 = u - w / 2, u1 = u + w / 2, v0 = v - d / 2, v1 = v + d / 2;
  var tT = isoToScreen(u0, v0), tR = isoToScreen(u1, v0), tB = isoToScreen(u1, v1), tL = isoToScreen(u0, v1);
  ctx.fillStyle = "rgba(0,0,0,.20)";
  ctx.beginPath(); ctx.ellipse((tL.x + tR.x) / 2, tB.y + 3, (tB.x - tL.x) * .52, 7, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = left;
  ctx.beginPath(); ctx.moveTo(tL.x, tL.y); ctx.lineTo(tB.x, tB.y); ctx.lineTo(tB.x, tB.y - hPx); ctx.lineTo(tL.x, tL.y - hPx); ctx.closePath(); ctx.fill();
  ctx.fillStyle = right;
  ctx.beginPath(); ctx.moveTo(tR.x, tR.y); ctx.lineTo(tB.x, tB.y); ctx.lineTo(tB.x, tB.y - hPx); ctx.lineTo(tR.x, tR.y - hPx); ctx.closePath(); ctx.fill();
  ctx.fillStyle = top;
  ctx.beginPath(); ctx.moveTo(tT.x, tT.y - hPx); ctx.lineTo(tR.x, tR.y - hPx); ctx.lineTo(tB.x, tB.y - hPx); ctx.lineTo(tL.x, tL.y - hPx); ctx.closePath(); ctx.fill();
  return { x: (tT.x + tB.x) / 2, y: (tT.y + tB.y) / 2 - hPx };
}
function isoLabel(x, y, text) {
  var sc = W / 900;
  ctx.font = "800 " + Math.round(12 * sc) + "px Nunito, sans-serif";
  var w = ctx.measureText(text).width + 18;
  ctx.fillStyle = "rgba(23,26,46,.85)";
  rr(x - w / 2, y - 17, w, 21, 10); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  ctx.fillText(text, x, y - 2);
}
function drawIsoBuilding(b, t) {
  var bp = BUILDING_ISO[b.place]; if (!bp) return;
  var hPx = H * (.125 + ((b.place.length * 37) % 3) * .02);
  var top = isoBox(bp[0], bp[1], .125, .125, hPx, b.color, shade(b.color, -.42), shade(b.color, -.6));
  isoDiamond(bp[0] - .022, bp[1] + .052, bp[0] + .022, bp[1] + .08, "#171a2e"); /* the door */
  /* lit windows on the front face */
  ctx.fillStyle = darkFactor() > .3 ? "rgba(255,233,168,.95)" : "rgba(220,238,255,.75)";
  for (var wnd = 0; wnd < 4; wnd++) {
    var wfu = .22 + (wnd % 2) * .5, wfv = .34 + Math.floor(wnd / 2) * .36;
    var wp2 = isoToScreen(bp[0] - .0625 + wfu * .125, bp[1] + .0625);
    ctx.fillRect(wp2.x - 3, wp2.y - hPx * wfv - 3, 6, 6);
  }
  var glow = b.place === "club" && darkFactor() > .3;
  if (glow) { ctx.save(); ctx.shadowColor = "#c9a6ff"; ctx.shadowBlur = 16; }
  isoLabel(top.x, top.y - 6, b.icon + " " + b.name);
  if (glow) ctx.restore();
}
function drawIsoHouse(hs, i, t) {
  var hp = HOUSE_ISO[hs.place]; if (!hp) return;
  var cols = ["#e8e2d2", "#c98b9b", "#9bb8c9"];
  isoBox(hp[0], hp[1], .15, .15, H * .115, "#6b4a3a", shade(cols[i % 3], -.14), cols[i % 3]);
  var top = isoBox(hp[0], hp[1], .095, .095, H * .175, "#54382a", "#6b4a3a", "#63452f");
  isoDiamond(hp[0] - .02, hp[1] + .055, hp[0] + .02, hp[1] + .082, "#5a3f2f");
  isoLabel(top.x, top.y - 6, hs.icon + " " + hs.name);
}
function drawIsoTree(u, v, s) {
  var p = posOf({ x: u, y: v });
  ctx.fillStyle = "rgba(0,0,0,.18)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 16 * s, 5 * s, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#6b4a3a"; ctx.fillRect(p.x - 3 * s, p.y - 26 * s, 6 * s, 26 * s);
  ellipse(p.x, p.y - 34 * s, 20 * s, 16 * s, "#3f7a52");
  ellipse(p.x - 9 * s, p.y - 28 * s, 14 * s, 11 * s, "#4a8c5f");
  ellipse(p.x + 8 * s, p.y - 40 * s, 13 * s, 11 * s, "#35704a");
}
function drawIsoXmasTree(u, v, t) {
  var p = posOf({ x: u, y: v });
  var s = (W / 900) * 1.15, tx2 = p.x, ty2 = p.y + 4;
  ctx.fillStyle = "#6b4a3a"; ctx.fillRect(tx2 - 5 * s, ty2 - 14 * s, 10 * s, 14 * s);
  for (var tier = 0; tier < 3; tier++) {
    var twd = 40 * s * (1 - tier * .24), tyy = ty2 - 14 * s - tier * 30 * s;
    ctx.fillStyle = tier % 2 ? "#2e7d46" : "#359457";
    ctx.beginPath();
    ctx.moveTo(tx2 - twd, tyy); ctx.lineTo(tx2 + twd, tyy); ctx.lineTo(tx2, tyy - 42 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.beginPath();
    ctx.moveTo(tx2 - twd * .55, tyy - 14 * s); ctx.lineTo(tx2 + twd * .55, tyy - 14 * s); ctx.lineTo(tx2, tyy - 42 * s);
    ctx.closePath(); ctx.fill();
  }
}
function drawIsoXmasBulbs(u, v, t) {
  var p = posOf({ x: u, y: v });
  var s = (W / 900) * 1.15, tx2 = p.x, ty2 = p.y + 4;
  var bulbCols = ["#ff5c5c", "#ffd35c", "#5cc8ff", "#ff8ad8", "#9dff70"];
  for (var b3 = 0; b3 < 14; b3++) {
    var bx2 = tx2 + Math.sin(b3 * 2.4) * 34 * s * (1 - (b3 % 3) * .2);
    var by2 = ty2 - 22 * s - b3 * 6.4 * s;
    ctx.globalAlpha = .55 + .45 * Math.sin(t * .004 + b3 * 1.7);
    ellipse(bx2, by2, 3.2 * s, 3.2 * s, bulbCols[b3 % bulbCols.length]);
  }
  ctx.globalAlpha = 1;
  ellipse(tx2, ty2 - 128 * s, 5.5 * s, 5.5 * s, "#ffe066");
}
function drawIsoLamp(u, v, dkNow) {
  var p = posOf({ x: u, y: v });
  ctx.strokeStyle = "rgba(30,32,48,.85)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 44); ctx.stroke();
  if (dkNow > .25) {
    var lg = ctx.createRadialGradient(p.x, p.y - 44, 2, p.x, p.y - 44, 48);
    lg.addColorStop(0, "rgba(255,216,140," + (.5 * dkNow).toFixed(3) + ")"); lg.addColorStop(1, "rgba(255,216,140,0)");
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(p.x, p.y - 44, 48, 0, 6.29); ctx.fill();
  }
  ellipse(p.x, p.y - 44, 4.5, 4.5, dkNow > .25 ? "#ffe9b0" : "#cfd6e4");
}
/* iso fence run between two world points (v2.16 scenery: the same
   picket fence players can buy as the fence-picket building piece) */
function drawIsoFence(u0, v0, u1, v1) {
  var steps = Math.max(2, Math.round(Math.hypot(u1 - u0, v1 - v0) / .028));
  var tops = [];
  ctx.strokeStyle = "#ddd5c2"; ctx.lineWidth = 3.5;
  for (var fi = 0; fi <= steps; fi++) {
    var fu = u0 + (u1 - u0) * fi / steps, fv = v0 + (v1 - v0) * fi / steps;
    var fp2 = isoToScreen(fu, fv);
    ctx.fillStyle = "rgba(0,0,0,.15)";
    ctx.beginPath(); ctx.ellipse(fp2.x, fp2.y + 2, 7, 2.6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#ece5d3"; ctx.fillRect(fp2.x - 2.2, fp2.y - 24, 4.4, 24);
    tops.push(fp2);
  }
  ctx.strokeStyle = "rgba(236,229,211,.9)"; ctx.lineWidth = 3;
  [17, 8].forEach(function (hh) {
    ctx.beginPath();
    tops.forEach(function (tp2, ti) { var yy = tp2.y - hh; if (ti === 0) ctx.moveTo(tp2.x, yy); else ctx.lineTo(tp2.x, yy); });
    ctx.stroke();
  });
}
function drawIsoSign(u, v, text) {
  var p = isoToScreen(u, v);
  ctx.fillStyle = "#7a5230"; ctx.fillRect(p.x - 2.5, p.y - 40, 5, 40);
  ctx.fillStyle = "#a5713f"; rr(p.x - 26, p.y - 58, 52, 20, 4); ctx.fill();
  ctx.strokeStyle = "rgba(60,38,18,.6)"; ctx.lineWidth = 1.6; rr(p.x - 26, p.y - 58, 52, 20, 4); ctx.stroke();
  if (text) {
    ctx.font = "800 " + Math.round(10.5 * (W / 900)) + "px Nunito, sans-serif";
    ctx.fillStyle = "#fff7e8"; ctx.textAlign = "center";
    ctx.fillText(text, p.x, p.y - 44);
  }
}
function drawIsoBench(u, v) {
  isoBox(u, v, .115, .05, H * .030, "#8a5a34", "#a5713f", "#96683c");
  isoBox(u, v - .038, .115, .018, H * .078, "#8a5a34", "#a5713f", "#96683c");
}
function flowerScatter(seedBase, n, area, avoid) {
  var cols = ["#ff8ad8", "#ffd35c", "#ffffff", "#ff6b6b", "#c99aff"];
  for (var fi = 0; fi < n; fi++) {
    var fx = area[0] + ((fi * 137 + seedBase * 61) % 89) / 89 * (area[2] - area[0]);
    var fy = area[1] + ((fi * 89 + seedBase * 37) % 83) / 83 * (area[3] - area[1]);
    if (avoid && avoid(fx, fy)) continue;
    var fp = isoToScreen(fx, fy);
    ctx.fillStyle = cols[(fi + seedBase) % cols.length];
    ctx.fillRect(fp.x - 1.6, fp.y - 1.6, 3.2, 3.2);
    ctx.fillStyle = "rgba(46,110,64,.8)";
    ctx.fillRect(fp.x - .8, fp.y + 1.2, 1.6, 2.6);
  }
}
function tuftScatter(seedBase, n, area, avoid) {
  ctx.strokeStyle = "rgba(38,92,52,.75)"; ctx.lineWidth = 1.6;
  for (var ti = 0; ti < n; ti++) {
    var tx3 = area[0] + ((ti * 149 + seedBase * 43) % 91) / 91 * (area[2] - area[0]);
    var ty3 = area[1] + ((ti * 97 + seedBase * 29) % 79) / 79 * (area[3] - area[1]);
    if (avoid && avoid(tx3, ty3)) continue;
    var tp = isoToScreen(tx3, ty3);
    ctx.beginPath();
    ctx.moveTo(tp.x - 3, tp.y); ctx.lineTo(tp.x - 1.5, tp.y - 5);
    ctx.moveTo(tp.x, tp.y); ctx.lineTo(tp.x + .5, tp.y - 6);
    ctx.moveTo(tp.x + 3, tp.y); ctx.lineTo(tp.x + 2.5, tp.y - 4.5);
    ctx.stroke();
  }
}
function drawIsoTownStatic(theme, t) {
  drawSky(theme);
  var dkNow = darkFactor();
  if (theme === "city" || dkNow > .5) drawStars(t);
  if (dkNow > .5) {
    ellipse(W * .82, H * .10, 22, 22, "#fdf3d0");
    ellipse(W * .845, H * .085, 19, 19, (SKIES[theme] || SKIES.city)[1]);
  } else {
    ellipse(W * .80, H * .11, 26, 26, theme === "beach" ? "#fff1c9" : "#fff8d8");
    ctx.globalAlpha = .22; ellipse(W * .80, H * .11, 44, 44, "#fff"); ctx.globalAlpha = 1;
  }
  var g = isoGeom();
  /* distant hills / skyline silhouette behind the diamond */
  var far = theme === "beach" ? "#2a6b8a" : theme === "park" ? "#2f5a44" : "#2b3450";
  ctx.fillStyle = far; ctx.globalAlpha = .75;
  ctx.beginPath(); ctx.moveTo(0, g.ty + g.hh * .55);
  for (var x = 0; x <= W; x += 24) ctx.lineTo(x, g.ty + g.hh * .55 - 24 - Math.sin(x * .006 + (theme === "park" ? 2 : 0)) * 20);
  ctx.lineTo(W, g.ty + g.hh * .55); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  /* the ground diamond, checker-shaded like the room floors */
  var groundC = theme === "beach" ? "#f0d9a8" : theme === "park" ? "#5f9e6b" : theme === "suburb" ? "#79b657" : "#7d879f";
  var COLS = 12, ROWS = 12;
  for (var i = 0; i < COLS; i++) {
    for (var j = 0; j < ROWS; j++) {
      var u0 = i / COLS, v0 = j / ROWS, u1 = (i + 1) / COLS, v1 = (j + 1) / ROWS;
      var base = groundC;
      if (theme === "beach" && v0 < .34) base = "#57a8cf"; /* the sea */
      isoDiamond(u0, v0, u1, v1, shade(base, ((i + j) % 2 ? -.04 : .04)));
    }
  }
  ctx.strokeStyle = "rgba(40,35,60,.25)"; ctx.lineWidth = 2;
  var cT = isoToScreen(0, 0), cR = isoToScreen(1, 0), cB = isoToScreen(1, 1), cL = isoToScreen(0, 1);
  ctx.beginPath(); ctx.moveTo(cT.x, cT.y); ctx.lineTo(cR.x, cR.y); ctx.lineTo(cB.x, cB.y); ctx.lineTo(cL.x, cL.y); ctx.closePath(); ctx.stroke();
  if (theme === "city") {
    isoDiamond(.435, 0, .565, 1, "rgba(40,44,66,.45)");
    isoDiamond(0, .435, 1, .565, "rgba(40,44,66,.45)");
    isoDiamond(.435, .435, .565, .565, "rgba(255,255,255,.07)");
    BUILDINGS.forEach(function (b) { drawIsoBuilding(b, t); });
    drawIsoXmasTree(.945, .36, t);
    drawIsoTree(.045, .60, 1);
    drawIsoLamp(.40, .40, dkNow); drawIsoLamp(.62, .62, dkNow);
    drawIsoLamp(.14, .66, dkNow); drawIsoLamp(.86, .40, dkNow);
  }
  if (theme === "suburb") {
    HOUSES.forEach(function (hs, hi) { drawIsoHouse(hs, hi, t); });
    var decoCols = ["#a89bc9", "#8bc9a8", "#c9b28b", "#9bb8c9"];
    [[.07, .44], [.07, .74], [.93, .44], [.93, .74]].forEach(function (dp, di) {
      isoBox(dp[0], dp[1], .11, .11, H * .10, "#5d4a3a", shade(decoCols[di % 4], -.14), decoCols[di % 4]);
    });
    isoDiamond(0, .80, 1, .94, "rgba(60,58,70,.45)");
    HOUSES.forEach(function (hs) {
      var hp = HOUSE_ISO[hs.place];
      if (hp) isoDiamond(hp[0] - .028, .26, hp[0] + .028, .80, "rgba(215,205,185,.55)");
    });
    drawIsoTree(.30, .48, 1); drawIsoTree(.68, .52, 1.1); drawIsoTree(.45, .30, .9);
    drawIsoLamp(.30, .78, dkNow); drawIsoLamp(.70, .78, dkNow);
    /* v2.16: My Home's fenced front yard — picket fence + gate gap on
       the path, built from the same fence asset players can buy */
    flowerScatter(11, 12, [.05, .35, .95, .75], function (x, y) { return y > .78; });
    tuftScatter(5, 12, [.05, .35, .95, .75], function (x, y) { return y > .78; });
    drawIsoFence(.035, .30, .098, .30); drawIsoFence(.142, .30, .215, .30);
    drawIsoFence(.035, .30, .035, .175); drawIsoFence(.215, .30, .215, .175);
    drawIsoSign(.245, .335, "");
  }
  if (theme === "park") {
    isoDiamond(.465, 0, .535, 1, "#c9b18a");
    isoDiamond(0, .465, 1, .535, "#c9b18a");
    var pond = posOf({ x: .68, y: .55 });
    ellipse(pond.x, pond.y, g.hw * .19, g.hw * .095, "#3d7ea6");
    ellipse(pond.x, pond.y - 2, g.hw * .165, g.hw * .08, "#57a8cf");
    [[.12, .18], [.30, .12], [.88, .20], [.10, .62], [.90, .78], [.24, .86], [.52, .16]].forEach(function (tp) { drawIsoTree(tp[0], tp[1], 1.05); });
    drawIsoLamp(.20, .42, dkNow); drawIsoLamp(.82, .34, dkNow); drawIsoLamp(.48, .82, dkNow);
    /* v2.16: stone path tiles (the path-stone asset) from the cross
       path to the pond, and a wooden park sign by the entrance */
    [[.545, .50], [.585, .515], [.625, .53]].forEach(function (pt) { isoDiamond(pt[0] - .026, pt[1] - .026, pt[0] + .026, pt[1] + .026, "#9aa3ad"); });
    drawIsoSign(.135, .86, "Park");
    /* v2.18 detail: benches, flower beds and grass tufts */
    drawIsoBench(.30, .72); drawIsoBench(.80, .32);
    var parkAvoid = function (x, y) {
      if (x > .44 && x < .56) return true;
      if (y > .44 && y < .56) return true;
      var pdx = (x - .68) / .22, pdy = (y - .55) / .22;
      return pdx * pdx + pdy * pdy < 1;
    };
    flowerScatter(3, 30, [.06, .08, .94, .92], parkAvoid);
    tuftScatter(7, 22, [.06, .08, .94, .92], parkAvoid);
  }
  if (theme === "beach") {
    drawIsoTree(.90, .52, 1.1); drawIsoTree(.08, .58, 1);
    /* v2.18 detail: an umbrella, a towel and scattered shells */
    var umb = isoToScreen(.30, .55);
    ctx.strokeStyle = "#8a5a34"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(umb.x, umb.y); ctx.lineTo(umb.x + 6, umb.y - 44); ctx.stroke();
    ctx.fillStyle = "#ff5c8a";
    ctx.beginPath(); ctx.moveTo(umb.x - 30, umb.y - 38); ctx.lineTo(umb.x + 42, umb.y - 38); ctx.lineTo(umb.x + 6, umb.y - 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.beginPath(); ctx.moveTo(umb.x - 6, umb.y - 38); ctx.lineTo(umb.x + 18, umb.y - 38); ctx.lineTo(umb.x + 6, umb.y - 58); ctx.closePath(); ctx.fill();
    isoDiamond(.335, .545, .395, .60, "#6fb8ff");
    isoDiamond(.345, .555, .385, .59, "#ffd6e6");
    ctx.fillStyle = "rgba(255,252,245,.9)";
    [[.52, .66], [.60, .78], [.44, .84], [.72, .62], [.20, .74]].forEach(function (sh) {
      var shp = isoToScreen(sh[0], sh[1]);
      ctx.beginPath(); ctx.arc(shp.x, shp.y, 3, Math.PI, 0); ctx.fill();
    });
    drawIsoSign(.88, .80, "Beach");
    drawIsoFence(.055, .72, .055, .86); drawIsoFence(.055, .86, .17, .86);
  }
}
function drawIsoTownLive(theme, t) {
  if (theme === "city") drawIsoXmasBulbs(.945, .36, t);
  if (theme === "beach") {
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2;
    for (var wv = 0; wv < 3; wv++) {
      ctx.beginPath();
      for (var uu = 0; uu <= 1.001; uu += .05) {
        var wp = isoToScreen(uu, .325 + wv * .014 + Math.sin(uu * 9 + t * .002 + wv * 2) * .006);
        if (uu === 0) ctx.moveTo(wp.x, wp.y); else ctx.lineTo(wp.x, wp.y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    for (var gi = 0; gi < 22; gi++) {
      var gp = isoToScreen(((gi * 173) % 997) / 997, .04 + ((gi * 61) % 26) / 100);
      var ga = Math.sin(t * .004 + gi * 1.93);
      if (ga <= .15) continue;
      ctx.globalAlpha = (ga - .15) * .5;
      ctx.fillRect(gp.x, gp.y, 5 + (gi % 4) * 2.5, 1.7);
    }
    ctx.globalAlpha = 1;
  }
}
/* the static town (sky, ground, buildings, trees, lamps) is rendered
   once per place/size/light-bucket into an offscreen canvas — the
   per-frame cost of the iso town is then one drawImage plus the
   small live pass (bulbs, waves) and the actors (v2.15 perf) */
var townStatic = { key: "", cv: null };
function drawIsoTown(theme, t) {
  var key = S.place + "|" + W + "x" + H + "|" + Math.round(darkFactor() * 12);
  if (townStatic.key !== key) {
    townStatic.key = key;
    if (!townStatic.cv) townStatic.cv = document.createElement("canvas");
    townStatic.cv.width = Math.max(2, Math.round(W * DPR)); townStatic.cv.height = Math.max(2, Math.round(H * DPR));
    var realCtx = ctx;
    ctx = townStatic.cv.getContext("2d");
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawIsoTownStatic(theme, t);
    ctx = realCtx;
  }
  ctx.drawImage(townStatic.cv, 0, 0, W, H);
  drawIsoTownLive(theme, t);
}

/* --- furniture --- */
function drawFurniture(it, x, y, s, t) {
  var def = itemDef(it.id); if (!def) return;
  ctx.save(); ctx.translate(x, y);
  /* 4-direction facing (v1.6): 1/2 flip the sprite, 2 shades the "back", 3 nudges it */
  var rot = it.r || 0;
  if (rot === 1 || rot === 2) ctx.scale(-1, 1);
  else if (rot === 3) ctx.scale(.92, 1);
  var col = def.c || "#ccc";
  switch (def.kind) {
    case "sofa":
      shadow(0, 2, 40 * s, .18);
      ctx.fillStyle = shade(col, -.12); rr(-40 * s, -26 * s, 80 * s, 26 * s, 8 * s); ctx.fill();
      ctx.fillStyle = col; rr(-38 * s, -34 * s, 76 * s, 20 * s, 7 * s); ctx.fill();
      ctx.fillStyle = shade(col, .1);
      rr(-34 * s, -30 * s, 30 * s, 13 * s, 5 * s); ctx.fill();
      rr(4 * s, -30 * s, 30 * s, 13 * s, 5 * s); ctx.fill();
      break;
    case "chair":
      shadow(0, 2, 18 * s, .16);
      ctx.fillStyle = shade(col, -.1); rr(-15 * s, -20 * s, 30 * s, 20 * s, 6 * s); ctx.fill();
      ctx.fillStyle = col; rr(-14 * s, -38 * s, 28 * s, 22 * s, 6 * s); ctx.fill();
      break;
    case "table":
      shadow(0, 2, 26 * s, .14);
      ctx.fillStyle = shade(col, -.25); rr(-3 * s, -20 * s, 6 * s, 20 * s, 2 * s); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -22 * s, 26 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case "bed":
      shadow(0, 2, 46 * s, .16);
      ctx.fillStyle = "#8a6a4f"; rr(-44 * s, -20 * s, 88 * s, 20 * s, 6 * s); ctx.fill();
      ctx.fillStyle = col; rr(-40 * s, -30 * s, 80 * s, 22 * s, 8 * s); ctx.fill();
      ctx.fillStyle = "#fff"; rr(-38 * s, -40 * s, 26 * s, 14 * s, 6 * s); ctx.fill();
      ctx.fillStyle = shade(col, -.15); rr(10 * s, -30 * s, 30 * s, 20 * s, 5 * s); ctx.fill();
      break;
    case "rug":
      ctx.globalAlpha = .95; ellipse(0, 0, 52 * s, 17 * s, col);
      ctx.globalAlpha = .5; ellipse(0, 0, 40 * s, 12 * s, shade(col, .25));
      ctx.globalAlpha = 1;
      break;
    case "lamp":
      shadow(0, 2, 12 * s, .14);
      ctx.fillStyle = "#8a8296"; rr(-2 * s, -54 * s, 4 * s, 54 * s, 2 * s); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(-14 * s, -54 * s); ctx.lineTo(14 * s, -54 * s); ctx.lineTo(9 * s, -70 * s); ctx.lineTo(-9 * s, -70 * s);
      ctx.closePath(); ctx.fill();
      if (it.on !== false) { ctx.globalAlpha = .35; ellipse(0, -56 * s, 24 * s, 14 * s, "#fff2b0"); ctx.globalAlpha = 1; }
      break;
    case "shelf":
      shadow(0, 2, 24 * s, .16);
      ctx.fillStyle = col; rr(-24 * s, -70 * s, 48 * s, 70 * s, 4 * s); ctx.fill();
      for (var r = 0; r < 3; r++) {
        ctx.fillStyle = shade(col, -.3); ctx.fillRect(-22 * s, -62 * s + r * 22 * s, 44 * s, 3 * s);
        var bc = ["#ff5c8a", "#6fb8ff", "#3ecfa0", "#ffc247", "#8a5cff"];
        for (var b = 0; b < 5; b++) {
          ctx.fillStyle = bc[(b + r) % 5];
          ctx.fillRect(-20 * s + b * 8 * s, -60 * s + r * 22 * s, 6 * s, 16 * s);
        }
      }
      break;
    case "tv":
      shadow(0, 2, 32 * s, .16);
      ctx.fillStyle = "#2a2540"; rr(-34 * s, -46 * s, 68 * s, 40 * s, 6 * s); ctx.fill();
      var hue = (t * .05) % 360;
      var tg = ctx.createLinearGradient(-30 * s, -44 * s, 30 * s, -10 * s);
      tg.addColorStop(0, "hsl(" + hue + ",80%,60%)");
      tg.addColorStop(1, "hsl(" + ((hue + 90) % 360) + ",80%,55%)");
      ctx.fillStyle = tg; rr(-30 * s, -42 * s, 60 * s, 32 * s, 3 * s); ctx.fill();
      ctx.fillStyle = "#2a2540"; rr(-10 * s, -8 * s, 20 * s, 6 * s, 2 * s); ctx.fill();
      break;
    case "fridge":
      shadow(0, 2, 20 * s, .16);
      ctx.fillStyle = col; rr(-20 * s, -74 * s, 40 * s, 74 * s, 6 * s); ctx.fill();
      ctx.fillStyle = shade(col, -.18); ctx.fillRect(-20 * s, -46 * s, 40 * s, 3 * s);
      ctx.fillStyle = "#9aa6b8"; rr(10 * s, -68 * s, 4 * s, 14 * s, 2 * s); ctx.fill();
      break;
    case "plant":
    case "cactus":
      shadow(0, 2, 14 * s, .14);
      ctx.fillStyle = "#c98b53"; rr(-10 * s, -14 * s, 20 * s, 14 * s, 3 * s); ctx.fill();
      ctx.fillStyle = col;
      if (def.kind === "cactus") {
        rr(-4 * s, -40 * s, 8 * s, 28 * s, 4 * s); ctx.fill();
        rr(-10 * s, -32 * s, 6 * s, 10 * s, 3 * s); ctx.fill();
        rr(4 * s, -36 * s, 6 * s, 12 * s, 3 * s); ctx.fill();
      } else {
        for (var l = 0; l < 5; l++) {
          var a = -Math.PI / 2 + (l - 2) * .45;
          ctx.save(); ctx.translate(0, -16 * s); ctx.rotate(a + Math.sin(t * .002) * .02);
          ellipse(0, -14 * s, 5 * s, 16 * s, col);
          ctx.restore();
        }
      }
      break;
    case "piano":
      shadow(0, 2, 30 * s, .18);
      ctx.fillStyle = col; rr(-34 * s, -56 * s, 68 * s, 56 * s, 5 * s); ctx.fill();
      ctx.fillStyle = "#fff"; rr(-28 * s, -26 * s, 56 * s, 10 * s, 2 * s); ctx.fill();
      ctx.fillStyle = "#1b1430";
      for (var pk = 0; pk < 12; pk++) ctx.fillRect(-26 * s + pk * 4.6 * s, -26 * s, 2 * s, 6 * s);
      break;
    case "desk":
      shadow(0, 2, 30 * s, .16);
      ctx.fillStyle = shade(col, -.2);
      rr(-30 * s, -24 * s, 5 * s, 24 * s, 2 * s); ctx.fill();
      rr(25 * s, -24 * s, 5 * s, 24 * s, 2 * s); ctx.fill();
      ctx.fillStyle = col; rr(-32 * s, -30 * s, 64 * s, 8 * s, 3 * s); ctx.fill();
      ctx.fillStyle = "#2a2540"; rr(-14 * s, -52 * s, 28 * s, 20 * s, 3 * s); ctx.fill();
      ctx.fillStyle = "#8fd3ff"; rr(-12 * s, -50 * s, 24 * s, 16 * s, 2 * s); ctx.fill();
      break;
    case "beanbag":
      shadow(0, 2, 22 * s, .16);
      ellipse(0, -12 * s, 22 * s, 14 * s, col);
      ellipse(0, -16 * s, 16 * s, 10 * s, shade(col, .12));
      break;
    case "cab": /* the Retro Cabinet prize (v2.6): a mini arcade machine */
      shadow(0, 2, 20 * s, .18);
      ctx.fillStyle = col; rr(-17 * s, -52 * s, 34 * s, 52 * s, 5 * s); ctx.fill();
      ctx.fillStyle = shade(col, -.3); rr(-17 * s, -10 * s, 34 * s, 10 * s, 4 * s); ctx.fill();
      ctx.save();
      ctx.shadowColor = "#bfefff"; ctx.shadowBlur = 8 * s;
      ctx.fillStyle = "#dff6ff"; rr(-12 * s, -46 * s, 24 * s, 22 * s, 3 * s); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#3ecfa0"; ctx.font = Math.round(11 * s) + "px serif"; ctx.textAlign = "center";
      ctx.fillText("🐛", 0, -30 * s);
      ctx.fillStyle = "#ff5c5c"; ellipse(-7 * s, -16 * s, 3.4 * s, 3.4 * s, "#ff5c5c");
      ctx.fillStyle = "#ffc247"; ellipse(6 * s, -16 * s, 3 * s, 3 * s, "#ffc247");
      break;
    case "fire":
      shadow(0, 2, 30 * s, .16);
      ctx.fillStyle = col; rr(-30 * s, -52 * s, 60 * s, 52 * s, 5 * s); ctx.fill();
      ctx.fillStyle = "#2a1a12"; rr(-20 * s, -40 * s, 40 * s, 30 * s, 4 * s); ctx.fill();
      var fh = 14 * s + Math.sin(t * .01) * 3 * s;
      ctx.fillStyle = "#ff8a3c"; ctx.beginPath();
      ctx.moveTo(-10 * s, -12 * s); ctx.quadraticCurveTo(0, -12 * s - fh, 10 * s, -12 * s); ctx.fill();
      ctx.fillStyle = "#ffd166"; ctx.beginPath();
      ctx.moveTo(-5 * s, -12 * s); ctx.quadraticCurveTo(0, -12 * s - fh * .6, 5 * s, -12 * s); ctx.fill();
      break;
    case "pool":
      shadow(0, 2, 36 * s, .18);
      ctx.fillStyle = col; rr(-38 * s, -32 * s, 76 * s, 32 * s, 6 * s); ctx.fill();
      ctx.fillStyle = "#1f6b45"; rr(-34 * s, -29 * s, 68 * s, 26 * s, 4 * s); ctx.fill();
      ellipse(-18 * s, -16 * s, 4 * s, 4 * s, "#ff5c8a");
      ellipse(18 * s, -16 * s, 4 * s, 4 * s, "#ffc247");
      ellipse(0, -16 * s, 4 * s, 4 * s, "#fff");
      break;
    case "tub":
      shadow(0, 2, 34 * s, .16);
      ctx.fillStyle = "#e8f4fa"; rr(-34 * s, -30 * s, 68 * s, 30 * s, 14 * s); ctx.fill();
      ctx.fillStyle = col; rr(-30 * s, -27 * s, 60 * s, 20 * s, 10 * s); ctx.fill();
      ctx.globalAlpha = .5;
      for (var st = 0; st < 3; st++) ellipse(-10 * s + st * 10 * s, -34 * s - st * 8 * s + Math.sin(t * .003 + st) * 3, 7 * s, 4 * s, "#fff");
      ctx.globalAlpha = 1;
      break;
    case "art":
    case "poster":
      ctx.fillStyle = "#fff"; rr(-20 * s, -30 * s, 40 * s, 30 * s, 3 * s); ctx.fill();
      ctx.fillStyle = col; rr(-16 * s, -26 * s, 32 * s, 22 * s, 2 * s); ctx.fill();
      ellipse(-4 * s, -18 * s, 6 * s, 6 * s, "rgba(255,255,255,.6)");
      break;
    case "clock":
      ellipse(0, -16 * s, 13 * s, 13 * s, "#fff");
      ctx.strokeStyle = "#3a3357"; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.arc(0, -16 * s, 13 * s, 0, Math.PI * 2); ctx.stroke();
      var ca = t * .001;
      ctx.beginPath(); ctx.moveTo(0, -16 * s); ctx.lineTo(Math.cos(ca) * 8 * s, -16 * s + Math.sin(ca) * 8 * s); ctx.stroke();
      break;
    case "balloon":
      var bcols = ["#ff7aa8", "#ffc247", "#6fb8ff", "#3ecfa0", "#8a5cff"];
      for (var bl = 0; bl < 5; bl++) {
        var bx2 = (bl - 2) * 9 * s, by2 = -60 * s + Math.sin(t * .002 + bl) * 4 * s;
        ctx.strokeStyle = "rgba(80,70,110,.5)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(bx2, by2 + 12 * s); ctx.stroke();
        ellipse(bx2, by2, 8 * s, 10 * s, bcols[bl]);
      }
      break;
    case "gnome":
      shadow(0, 2, 10 * s, .14);
      ctx.fillStyle = "#3a6fb0"; rr(-9 * s, -20 * s, 18 * s, 20 * s, 5 * s); ctx.fill();
      ellipse(0, -24 * s, 8 * s, 8 * s, "#f6d3b3");
      ctx.fillStyle = "#fff"; ctx.beginPath();
      ctx.moveTo(-4 * s, -24 * s); ctx.quadraticCurveTo(0, -18 * s, 4 * s, -24 * s); ctx.fill();
      ctx.fillStyle = "#e0326b"; ctx.beginPath();
      ctx.moveTo(-9 * s, -28 * s); ctx.lineTo(0, -44 * s); ctx.lineTo(9 * s, -28 * s); ctx.closePath(); ctx.fill();
      break;
    case "neon":
      var label = (S.player.name || "YOU").toUpperCase().slice(0, 8);
      ctx.font = "700 " + Math.round(20 * s) + "px Fredoka, sans-serif";
      ctx.textAlign = "center";
      ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.fillStyle = col;
      ctx.fillText(label, 0, -20 * s);
      ctx.shadowBlur = 0; ctx.fillStyle = "#fff";
      ctx.fillText(label, 0, -20 * s);
      break;
    /* --- v2.16: bathroom/kitchen furniture + building pieces --- */
    case "counter":
      shadow(0, 2, 46 * s, .16);
      ctx.fillStyle = shade(col, -.15); rr(-48 * s, -38 * s, 96 * s, 38 * s, 4 * s); ctx.fill();
      ctx.fillStyle = shade(col, .28); rr(-52 * s, -44 * s, 104 * s, 9 * s, 3 * s); ctx.fill();
      ctx.strokeStyle = shade(col, -.35); ctx.lineWidth = 2 * s;
      ctx.strokeRect(-30 * s, -32 * s, 26 * s, 24 * s); ctx.strokeRect(4 * s, -32 * s, 26 * s, 24 * s);
      ellipse(-17 * s, -20 * s, 2.4 * s, 2.4 * s, "#3a2c1c"); ellipse(17 * s, -20 * s, 2.4 * s, 2.4 * s, "#3a2c1c");
      break;
    case "bath":
      shadow(0, 2, 50 * s, .16);
      ctx.fillStyle = col; rr(-54 * s, -32 * s, 108 * s, 32 * s, 13 * s); ctx.fill();
      ctx.fillStyle = "#a8d4ea"; ctx.beginPath(); ctx.ellipse(0, -30 * s, 46 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#c8cfd6"; rr(-54 * s, -44 * s, 8 * s, 16 * s, 3 * s); ctx.fill();
      ellipse(-50 * s, -46 * s, 5 * s, 3 * s, "#c8cfd6");
      break;
    case "toilet":
      shadow(0, 2, 20 * s, .14);
      ctx.fillStyle = col; rr(-13 * s, -52 * s, 26 * s, 22 * s, 4 * s); ctx.fill();
      ctx.fillStyle = shade(col, -.08); ctx.beginPath(); ctx.ellipse(0, -24 * s, 17 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(0, -26 * s, 12 * s, 8.5 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade(col, -.15); rr(-10 * s, -12 * s, 20 * s, 12 * s, 4 * s); ctx.fill();
      break;
    case "dresser":
      shadow(0, 2, 42 * s, .16);
      ctx.fillStyle = col; rr(-44 * s, -56 * s, 88 * s, 56 * s, 4 * s); ctx.fill();
      ctx.strokeStyle = shade(col, -.3); ctx.lineWidth = 2 * s;
      for (var dr = 0; dr < 2; dr++) for (var dc = 0; dc < 2; dc++)
        ctx.strokeRect((-38 + dc * 42) * s, (-50 + dr * 26) * s, 36 * s, 20 * s);
      ctx.fillStyle = "#3a2c1c";
      for (var dr2 = 0; dr2 < 2; dr2++) for (var dc2 = 0; dc2 < 2; dc2++)
        ellipse((-20 + dc2 * 42) * s, (-40 + dr2 * 26) * s, 2.4 * s, 2.4 * s, "#3a2c1c");
      break;
    case "wallseg":
      shadow(0, 2, 48 * s, .15);
      ctx.fillStyle = col; rr(-48 * s, -80 * s, 96 * s, 80 * s, 3 * s); ctx.fill();
      ctx.fillStyle = shade(col, .18); rr(-48 * s, -80 * s, 96 * s, 8 * s, 3 * s); ctx.fill();
      ctx.strokeStyle = shade(col, -.22); ctx.lineWidth = 2 * s;
      if (it.id === "wall-brick") {
        for (var br = 0; br < 4; br++) { ctx.beginPath(); ctx.moveTo(-48 * s, (-60 + br * 16) * s); ctx.lineTo(48 * s, (-60 + br * 16) * s); ctx.stroke(); }
      } else if (it.id === "wall-wood") {
        for (var wp3 = -1; wp3 < 2; wp3++) { ctx.beginPath(); ctx.moveTo(wp3 * 24 * s, -72 * s); ctx.lineTo(wp3 * 24 * s, 0); ctx.stroke(); }
      }
      break;
    case "doorpiece":
      shadow(0, 2, 48 * s, .15);
      ctx.fillStyle = "#e8e2d2"; rr(-48 * s, -80 * s, 96 * s, 80 * s, 3 * s); ctx.fill();
      ctx.fillStyle = col; rr(-17 * s, -74 * s, 34 * s, 74 * s, 4 * s); ctx.fill();
      ctx.strokeStyle = shade(col, -.3); ctx.lineWidth = 2 * s; ctx.strokeRect(-11 * s, -66 * s, 22 * s, 24 * s); ctx.strokeRect(-11 * s, -36 * s, 22 * s, 24 * s);
      ellipse(10 * s, -38 * s, 3 * s, 3 * s, "#ffc247");
      break;
    case "windowpiece":
      shadow(0, 2, 48 * s, .15);
      ctx.fillStyle = col; rr(-48 * s, -80 * s, 96 * s, 80 * s, 3 * s); ctx.fill();
      var wg = ctx.createLinearGradient(-20 * s, -68 * s, 20 * s, -28 * s);
      wg.addColorStop(0, "#cfeeff"); wg.addColorStop(1, "#7fb8d9");
      ctx.fillStyle = wg; rr(-21 * s, -68 * s, 42 * s, 42 * s, 3 * s); ctx.fill();
      ctx.strokeStyle = shade(col, -.35); ctx.lineWidth = 3 * s; ctx.strokeRect(-21 * s, -68 * s, 42 * s, 42 * s);
      ctx.beginPath(); ctx.moveTo(0, -68 * s); ctx.lineTo(0, -26 * s); ctx.moveTo(-21 * s, -47 * s); ctx.lineTo(21 * s, -47 * s); ctx.stroke();
      break;
    case "roofpiece":
      shadow(0, 2, 52 * s, .15);
      ctx.fillStyle = shade(col, -.18);
      ctx.beginPath(); ctx.moveTo(-54 * s, 0); ctx.lineTo(54 * s, 0); ctx.lineTo(28 * s, -34 * s); ctx.lineTo(-28 * s, -34 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col; rr(-32 * s, -44 * s, 64 * s, 12 * s, 4 * s); ctx.fill();
      ctx.strokeStyle = shade(col, -.3); ctx.lineWidth = 2 * s;
      for (var rf = -2; rf < 3; rf++) { ctx.beginPath(); ctx.moveTo(rf * 18 * s, -2 * s); ctx.lineTo(rf * 11 * s, -32 * s); ctx.stroke(); }
      break;
    case "fence":
      shadow(0, 2, 46 * s, .10);
      ctx.fillStyle = col;
      for (var fp = -1; fp < 2; fp++) {
        ctx.beginPath();
        ctx.moveTo((fp * 34 - 5) * s, 0); ctx.lineTo((fp * 34 - 5) * s, -30 * s); ctx.lineTo((fp * 34) * s, -36 * s); ctx.lineTo((fp * 34 + 5) * s, -30 * s); ctx.lineTo((fp * 34 + 5) * s, 0);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = shade(col, -.10); rr(-46 * s, -27 * s, 92 * s, 5 * s, 2 * s); ctx.fill(); rr(-46 * s, -13 * s, 92 * s, 5 * s, 2 * s); ctx.fill();
      break;
    case "gate":
      shadow(0, 2, 40 * s, .12);
      ctx.fillStyle = shade(col, -.25); rr(-44 * s, -40 * s, 8 * s, 40 * s, 3 * s); ctx.fill(); rr(36 * s, -40 * s, 8 * s, 40 * s, 3 * s); ctx.fill();
      ctx.fillStyle = col; rr(-36 * s, -34 * s, 72 * s, 30 * s, 4 * s); ctx.fill();
      ctx.strokeStyle = shade(col, -.3); ctx.lineWidth = 2.5 * s;
      ctx.beginPath(); ctx.moveTo(-36 * s, -34 * s); ctx.lineTo(36 * s, -4 * s); ctx.moveTo(-36 * s, -4 * s); ctx.lineTo(36 * s, -34 * s); ctx.stroke();
      ellipse(28 * s, -19 * s, 3 * s, 3 * s, "#ffc247");
      break;
    case "pathtile":
      ctx.globalAlpha = .96; ellipse(0, 0, 50 * s, 16 * s, col);
      ctx.globalAlpha = .55; ellipse(-6 * s, -2 * s, 36 * s, 10 * s, shade(col, .22));
      ctx.globalAlpha = 1;
      break;
    case "lamppost":
      shadow(0, 2, 12 * s, .14);
      ctx.fillStyle = col; rr(-3 * s, -78 * s, 6 * s, 78 * s, 2 * s); ctx.fill();
      ctx.fillStyle = shade(col, .25); rr(-11 * s, -96 * s, 22 * s, 20 * s, 5 * s); ctx.fill();
      if (it.on !== false) { ctx.globalAlpha = .4; ellipse(0, -86 * s, 26 * s, 16 * s, "#fff2b0"); ctx.globalAlpha = 1; ellipse(0, -86 * s, 6 * s, 6 * s, "#ffe9a8"); }
      break;
    case "sign":
      shadow(0, 2, 14 * s, .12);
      ctx.fillStyle = shade(col, -.25); rr(-3 * s, -58 * s, 6 * s, 58 * s, 2 * s); ctx.fill();
      ctx.fillStyle = col; rr(-30 * s, -58 * s, 60 * s, 24 * s, 4 * s); ctx.fill();
      ctx.strokeStyle = shade(col, -.35); ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(-22 * s, -49 * s); ctx.lineTo(22 * s, -49 * s); ctx.moveTo(-22 * s, -41 * s); ctx.lineTo(12 * s, -41 * s); ctx.stroke();
      break;
  }
  if (rot === 2) { /* seen from behind */
    ctx.fillStyle = "rgba(27,20,48,.15)";
    rr(-42 * s, -72 * s, 84 * s, 74 * s, 10 * s); ctx.fill();
  }
  ctx.restore();
}

function drawCar(def, x, y, s) {
  var body = def.car.body, roof = def.car.roof;
  ctx.save(); ctx.translate(x, y);
  shadow(0, 4, 40 * s, .22);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-40 * s, 0); ctx.lineTo(-38 * s, -14 * s); ctx.lineTo(-16 * s, -16 * s);
  ctx.lineTo(-6 * s, -30 * s); ctx.lineTo(18 * s, -30 * s); ctx.lineTo(30 * s, -16 * s);
  ctx.lineTo(40 * s, -12 * s); ctx.lineTo(40 * s, 0);
  ctx.closePath(); ctx.fill();
  if (def.car.conv) {
    /* convertible (v2.8): no roof box — seat humps + a low windshield */
    ctx.fillStyle = shade(body, -.25);
    rr(-2 * s, -27 * s, 9 * s, 8 * s, 3 * s); ctx.fill();
    rr(10 * s, -27 * s, 9 * s, 8 * s, 3 * s); ctx.fill();
    ctx.fillStyle = roof; rr(-8 * s, -31 * s, 26 * s, 5 * s, 2 * s); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.5)"; rr(-6 * s, -30 * s, 22 * s, 3 * s, 2 * s); ctx.fill();
  } else {
    ctx.fillStyle = roof; rr(-4 * s, -28 * s, 22 * s, 10 * s, 3 * s); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.55)";
    rr(-2 * s, -26 * s, 9 * s, 7 * s, 2 * s); ctx.fill();
    rr(9 * s, -26 * s, 8 * s, 7 * s, 2 * s); ctx.fill();
  }
  ellipse(-24 * s, 0, 8 * s, 8 * s, "#241d38");
  ellipse(26 * s, 0, 8 * s, 8 * s, "#241d38");
  ellipse(-24 * s, 0, 3.4 * s, 3.4 * s, "#cfc8dd");
  ellipse(26 * s, 0, 3.4 * s, 3.4 * s, "#cfc8dd");
  ellipse(39 * s, -9 * s, 2.6 * s, 2 * s, "#fff3c4");
  ctx.restore();
}

function burst(x, y, color, n) {
  if (n === undefined) n = 14;
  for (var i = 0; i < n; i++) {
    particles.push({ x: x, y: y, vx: rnd(-.0016, .0016), vy: rnd(-.0035, -.0006), life: 1, color: color, size: rnd(1.6, 3.6) });
  }
}

/* --- main loop --- */
/* Christmas in BugzVille (v0.6): falling snow on outdoor places */
var SNOW = [];
function drawSnow(t) {
  if (!SNOW.length) {
    for (var i = 0; i < 90; i++) SNOW.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, s: .5 + Math.random(), o: Math.random() * 6.28 });
  }
  ctx.fillStyle = "#ffffff";
  for (var j = 0; j < SNOW.length; j++) {
    var f = SNOW[j];
    f.y += f.s * .0009; if (f.y > 1) { f.y = -.02; f.x = Math.random(); }
    var fx = f.x * W + Math.sin(t * .001 + f.o) * 14;
    ctx.globalAlpha = .35 + f.r * .22;
    ctx.beginPath(); ctx.arc(fx, f.y * H, f.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ---------------- AMBIENT LIFE (v2.1) ----------------
   Butterflies at the Park, birds crossing outdoor skies, steam over
   the Café counter. All driven from the existing rAF loop (updates in
   updateActors, drawing in draw) — no extra timers, tiny budgets. */
var amb = { birds: [], birdT: 3500, steam: [], steamT: 0 };
var ambFlies = [
  { ax: .30, ay: .66, ph: 0.0, col: "#ff8ad8" },
  { ax: .55, ay: .76, ph: 2.1, col: "#ffd35c" },
  { ax: .76, ay: .62, ph: 4.2, col: "#8ad8ff" }
];
function updateAmbient(dt) {
  var place = PLACES[S.place];
  if (place && place.kind === "outdoor") {
    amb.birdT -= dt;
    if (amb.birdT <= 0 && amb.birds.length < 2) {
      amb.birdT = rnd(7000, 15000);
      var dirn = Math.random() < .5 ? 1 : -1;
      amb.birds.push({ x: dirn > 0 ? -.06 : 1.06, y: rnd(.07, .20), vx: dirn * rnd(.00006, .00011), ph: rnd(0, 6.28) });
    }
  }
  for (var b = amb.birds.length - 1; b >= 0; b--) {
    amb.birds[b].x += amb.birds[b].vx * dt;
    if (amb.birds[b].x < -.1 || amb.birds[b].x > 1.1) amb.birds.splice(b, 1);
  }
  /* café steam: wisps rise in screen space from the back counter and
     from any tables the player has placed in the Café */
  if (S.place === "cafe") {
    amb.steamT -= dt;
    if (amb.steamT <= 0) {
      amb.steamT = 280;
      var srcs = [{ x: .34, y: .12 }, { x: .62, y: .12 }];
      (S.placed.cafe || []).forEach(function (it) { var d = itemDef(it.id); if (d && d.kind === "table") srcs.push({ x: it.x, y: it.y }); });
      var sp = pick(srcs), spp = posOf(sp);
      amb.steam.push({ sx: spp.x + rnd(-6, 6), sy: spp.y - 24 * (W / 900), life: 1, seed: rnd(0, 6.28) });
      if (amb.steam.length > 14) amb.steam.shift();
    }
  } else if (amb.steam.length) amb.steam = [];
  for (var st = amb.steam.length - 1; st >= 0; st--) {
    var wm = amb.steam[st];
    wm.life -= dt / 2400;
    wm.sy -= dt * .022;
    wm.sx += Math.sin(now() * .002 + wm.seed) * dt * .006;
    if (wm.life <= 0) amb.steam.splice(st, 1);
  }
}
function drawAmbient(t) {
  var k = W / 900;
  ctx.strokeStyle = "rgba(27,20,48,.55)"; ctx.lineCap = "round"; ctx.lineWidth = 2 * k;
  var birdLoop = (PLACES[S.place] && PLACES[S.place].kind === "outdoor") ? amb.birds.length : 0;
  for (var b = 0; b < birdLoop; b++) {
    var bd = amb.birds[b];
    var bx = bd.x * W, by = bd.y * H + Math.sin(t * .003 + bd.ph) * 3;
    var flap = Math.sin(t * .012 + bd.ph) * 4.5 * k;
    ctx.beginPath();
    ctx.moveTo(bx - 8 * k, by - flap);
    ctx.quadraticCurveTo(bx - 3 * k, by + 2.5 * k, bx, by);
    ctx.quadraticCurveTo(bx + 3 * k, by + 2.5 * k, bx + 8 * k, by - flap);
    ctx.stroke();
  }
  if (S.place === "park") {
    for (var f = 0; f < ambFlies.length; f++) {
      var fl = ambFlies[f];
      var fx = (fl.ax + Math.sin(t * .00013 + fl.ph) * .09) * W;
      var fy = (fl.ay + Math.sin(t * .00009 + fl.ph * 2) * .05) * H + Math.sin(t * .004 + fl.ph) * 5;
      var fw = .45 + .55 * Math.abs(Math.sin(t * .016 + fl.ph));
      ctx.save(); ctx.translate(fx, fy);
      ctx.fillStyle = fl.col;
      ctx.beginPath(); ctx.ellipse(-3.4 * k * fw, -1 * k, 3.6 * k * fw, 2.6 * k, -.5, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(3.4 * k * fw, -1 * k, 3.6 * k * fw, 2.6 * k, .5, 0, 6.29); ctx.fill();
      ctx.fillStyle = "rgba(27,20,48,.8)";
      ctx.beginPath(); ctx.ellipse(0, 0, 1.1 * k, 3 * k, 0, 0, 6.29); ctx.fill();
      ctx.restore();
    }
  }
  for (var s2 = 0; s2 < amb.steam.length; s2++) {
    var wm2 = amb.steam[s2];
    var age2 = 1 - wm2.life;
    var wa = Math.sin(Math.PI * clamp(age2, 0, 1));
    ctx.globalAlpha = .13 * wa;
    ctx.fillStyle = "#aebdd6";
    ctx.beginPath(); ctx.arc(wm2.sx, wm2.sy, (5 + age2 * 12) * k, 0, 6.29); ctx.fill();
    ctx.globalAlpha = .26 * wa;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(wm2.sx, wm2.sy, (3.4 + age2 * 8) * k, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function draw(t) {
  var dt = Math.min(48, t - lastT); lastT = t;
  if (!W || !H) resize();
  var place = PLACES[S.place] || PLACES.downtown;
  var wall = S.walls[S.place] || "#efe6ff";
  var floor = S.floors[S.place] || "#c89b6a";

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (camZoom !== 1) {
    ctx.translate(W / 2, H / 2); ctx.scale(camZoom, camZoom); ctx.translate(-W / 2, -H / 2);
  }

  if (isIso() && place.kind === "outdoor") {
    drawIsoTown(place.theme, t);
  } else if (isIso()) {
    drawIsoRoom(t);
  }

  if (buildMode && S.place === "neighborhood") drawBuildGrid();
  var k = W / 900;
  var list = [];
  (S.placed[S.place] || []).forEach(function (it) {
    var idef = itemDef(it.id);
    var isp = posOf(it);
    list.push({ t: "item", d: isp.d - (idef && idef.kind === "rug" ? .6 : 0), sp: isp, it: it });
  });
  if (S.place === "neighborhood" && S.build) {
    for (var bkey in S.build) {
      var be = S.build[bkey], bparts = bkey.split(","), bau = +bparts[0], bav = +bparts[1];
      var bdef = itemDef(be.id); if (!bdef) continue;
      var bfp = buildFootprint(bdef, be.r || 0);
      var bctr = { x: LOT.u0 + (bau + bfp.w / 2) * LOT.cell, y: LOT.v0 + (bav + bfp.d / 2) * LOT.cell };
      var bsp = posOf(bctr);
      list.push({ t: "item", d: bsp.d - (BUILD_FLAT[bdef.kind] ? .6 : 0), sp: bsp, it: { id: be.id, r: be.r || 0, on: true } });
    }
  }
  if (ballRun && ballRun.phase !== "return") { /* v2.13: the loose ball, in the air or waiting to be fetched */
    var blp = ballRun.phase === "fly"
      ? (function () { var pr = clamp((now() - ballRun.t0) / 480, 0, 1); return { x: lerp(ballRun.fx, ballRun.x, pr), y: lerp(ballRun.fy, ballRun.y, pr), arc: Math.sin(pr * Math.PI) }; })()
      : { x: ballRun.x, y: ballRun.y, arc: 0 };
    var bsp = posOf(blp);
    list.push({ t: "ball", d: bsp.d, sp: bsp, arc: blp.arc });
  }
  var asp = posOf(ash); list.push({ t: "ash", d: asp.d, sp: asp });
  var psp = posOf(player); list.push({ t: "player", d: psp.d, sp: psp });
  list.sort(function (a, b) { return a.d - b.d; });

  for (var q = 0; q < list.length; q++) {
    var o = list[q];
    if (o.t === "item") {
      drawFurniture(o.it, o.sp.x, o.sp.y, (o.it.s || 1) * k, t);
      if (editMode && editSel === o.it) {
        ctx.strokeStyle = "rgba(138,92,255,.85)"; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.ellipse(o.sp.x, o.sp.y, 36 * k, 13 * k, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (o.t === "ball") {
      /* v2.13: tennis ball — arcs while thrown, sits on the ground waiting */
      var bLift = (o.arc || 0) * 34 * k;
      shadow(o.sp.x, o.sp.y + 2, 8 * k, .20);
      ctx.save();
      ctx.fillStyle = "#c8e64a";
      ctx.beginPath(); ctx.arc(o.sp.x, o.sp.y - 5 * k - bLift, 6 * k, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.4 * k;
      ctx.beginPath(); ctx.arc(o.sp.x - 3 * k, o.sp.y - 5 * k - bLift, 4.2 * k, -.9, .9); ctx.stroke();
      ctx.beginPath(); ctx.arc(o.sp.x + 3 * k, o.sp.y - 5 * k - bLift, 4.2 * k, Math.PI - .9, Math.PI + .9); ctx.stroke();
      ctx.restore();
    } else if (o.t === "ash") {
      drawAsh(o.sp.x, o.sp.y, k * 1.0, t);
    } else {
      var outfit = null;
      for (var oi = 0; oi < OUTFITS.length; oi++) if (OUTFITS[oi].id === S.outfit) outfit = OUTFITS[oi];
      var accDef = S.player.accessory ? itemDef(S.player.accessory) : null;
      drawPerson(o.sp.x, o.sp.y, k * 1.15,
        { skin: S.player.skin, hair: S.player.hair, shirt: S.player.shirt },
        { style: S.outfit, shirt: outfit ? outfit.c : S.player.shirt, walk: player.walk, action: player.action, actionT: player.actionT,
          hairStyle: S.player.hairStyle, face: player.face, moving: player.moving, accessory: accDef ? accDef.acc : null, accId: accDef ? accDef.id : null, accSize: accDef && accDef.id === "acc-phones" ? 18 : 15 });
      ctx.font = "900 " + Math.round(11.5 * k) + "px Nunito, sans-serif";
      ctx.textAlign = "center"; ctx.fillStyle = "rgba(27,20,48,.78)";
      ctx.fillText(S.player.name, o.sp.x, o.sp.y + 12 * k);
      if (player.action === "sleep") {
        ctx.font = Math.round(16 * k) + "px serif";
        ctx.fillText("💤", o.sp.x + 16 * k, o.sp.y - 50 * k + Math.sin(t * .004) * 3);
      }
    }
  }

  var car = null;
  for (var ci = 0; ci < S.cars.length; ci++) if (S.cars[ci].id === S.activeCar) car = S.cars[ci];
  if (car && (place.kind === "outdoor" || S.place === "garage")) { /* v2.15: cars park in the iso town + garage */
    var cdef = itemDef(car.itemId);
    var cp = (car.park && car.park[S.place]) || { x: .64, y: .87 };
    if (cdef) { var cps = posOf(cp); drawCar(cdef, cps.x, cps.y, k * 1.15); }
  }

  for (var pi = 0; pi < particles.length; pi++) {
    var p = particles[pi];
    var psp2 = posOf(p);
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(psp2.x, psp2.y, p.size * k, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawAmbient(t);

  if (editMode && editGhost) {
    var gsp = posOf(editGhost);
    ctx.globalAlpha = .82;
    drawFurniture(editGhost, gsp.x, gsp.y, (editGhost.s || 1) * k, t);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(138,92,255,.7)"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.ellipse(gsp.x, gsp.y, 34 * k, 12 * k, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  if (camZoom !== 1) ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawDayGrade(place); /* day/night + golden-hour grading (v2.5) */
  if (photoMode) {
    var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .72);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.35)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  if (place.kind === "outdoor" && S.weather) {
    /* weather fronts (v2.5): snow reuses the v0.6 snowfall, rain is new */
    if (S.weather.kind === "snow") drawSnow(t);
    else if (S.weather.kind === "rain") drawRain(t);
  }
  drawFishing(t);
  drawBubbles(t);
  drawShiftOrder();
  drawEmotes(t);
  updateParticles(dt);
  updateActors(dt);
  requestAnimationFrame(draw);
}

/* a background tab pauses rAF; restart the loop when the page comes back */
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && !loopRunning && S.started) { loopRunning = true; lastT = performance.now(); requestAnimationFrame(draw); }
});

function updateParticles(dt) {
  for (var i = particles.length - 1; i >= 0; i--) {
    var p = particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .000012 * dt; p.life -= .0018 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

var clockUiT = 0, clockSaveT = 0;
function updateActors(dt) {
  /* the town clock + weather fronts advance with the world (v2.5) */
  var prevClockMin = clockMinutes();
  S.clock = prevClockMin + dt * (1440 / DAY_LEN_MS);
  /* v2.12: a new in-game day begins when the advance crosses 1440.
     (Comparing normalised clock values instead would false-fire on
     the first frame's tiny negative dt — the clock blips from 600
     to 599.98 for one frame at loop start.) */
  if (prevClockMin + dt * (1440 / DAY_LEN_MS) >= 1440) ashDayRollover();
  var phNow = phaseOf(clockMinutes());
  if (lastPhase === null) lastPhase = phNow;
  else if (phNow !== lastPhase) { var prevPh = lastPhase; lastPhase = phNow; onPhaseChange(phNow, prevPh); }
  ensureWeather();
  clockUiT += dt; clockSaveT += dt;
  if (clockUiT > 900) { clockUiT = 0; updateClockChip(); }
  if (clockSaveT > 20000) { clockSaveT = 0; save(); }
  if (fishing && now() >= fishing.biteAt) doCatch();
  if (pendingSplash && !player.moving && Math.hypot(player.x - pendingSplash.x, player.y - pendingSplash.y) < .06) doSplash();
  if (pendingKnock && !player.moving && Math.hypot(player.x - pendingKnock.x, player.y - (pendingKnock.y + .15)) < .06) doKnock();
  if (shift) {
    if (now() >= shift.endsAt) {
      endShift();
    } else if (!shift.order && now() >= shift.nextOrder) {
      shift.nextOrder = now() + rnd(3000, 5000);
      var cp = SHIFT_COUNTER[shift.place] || { x: .5, y: .3 };
      shift.order = { x: cp.x, y: cp.y, at: now() };
      say("🧾 Order", pick(ORDERS[shift.place]), cp.x, cp.y - .1);
    } else if (shift.order && now() - shift.order.at > 12000) {
      shift.order = null; /* the order went cold */
    }
  }
  if (player.action) {
    player.actionT += dt;
    var dur = player.action === "wave" ? 1400 : player.action === "dance" ? 4000 : Infinity;
    if (player.actionT > dur) { player.action = null; player.actionT = 0; }
  }
  if (!updateKeyboardMove(dt)) player.moving = stepActor(player, dt, player.speed, .013);
  /* distance-based footsteps on the local surface (v2.3) */
  if (lastPX >= 0) {
    stepAcc += Math.hypot(player.x - lastPX, player.y - lastPY);
    if (player.moving && stepAcc > .05) { stepAcc = 0; sfxStep(); }
    if (!player.moving) stepAcc = 0;
  }
  lastPX = player.x; lastPY = player.y;
  if (!player.moving) player.walk = 0;

  /* Ash (v0.7): trail just behind the player; settle when they stop.
     In iso rooms he steers around furniture (v1.5). */
  var aTx = player.x - .045, aTy = player.y + .022;
  if (player.action === "sit") { aTx = player.x + .05; aTy = player.y + .018; }
  if (ashGiftRun) { aTx = player.x; aTy = player.y; } /* v2.12: a stick to deliver — right up to you */
  if (ballRun) { /* v2.13 fetch: chase the ball down, then bring it back */
    if (ballRun.phase === "fly" && now() - ballRun.t0 > 480) ballRun.phase = "fetch";
    if (ballRun.phase === "return") { aTx = player.x; aTy = player.y; }
    else { aTx = ballRun.x; aTy = ballRun.y; }
  }
  var adx = aTx - ash.x, ady = aTy - ash.y;
  var ad = Math.sqrt(adx * adx + ady * ady);
  if (ash.spinUntil && now() < ash.spinUntil) {
    ash.moving = false; /* v2.12: mid happy-spin — he stays put */
  } else if (ad > .012) {
    var aStep = Math.min(ad, .00055 * dt);
    var anx = ash.x + adx / ad * aStep, any = ash.y + ady / ad * aStep;
    var aox = ash.x, aoy = ash.y;
    if (!isIso() || !blockedAt(anx, any)) { ash.x = anx; ash.y = any; }
    else if (!blockedAt(anx, ash.y)) ash.x = anx;
    else if (!blockedAt(ash.x, any)) ash.y = any;
    var aProg = Math.sqrt((ash.x - aox) * (ash.x - aox) + (ash.y - aoy) * (ash.y - aoy));
    if (isIso() && aProg < aStep * .35 && ad > .03) {
      /* v2.17: fully stuck (e.g. a built wall between him and you) —
         path around it with the same A* the player uses */
      if (!ash.path || !ash.path.length) ash.path = findPath(ash.x, ash.y, aTx, aTy);
      if (ash.path && ash.path.length) {
        var wp = ash.path[0];
        var wdx = wp.x - ash.x, wdy = wp.y - ash.y, wd = Math.sqrt(wdx * wdx + wdy * wdy);
        if (wd < .015) ash.path.shift();
        else { var ws = Math.min(wd, aStep); ash.x += wdx / wd * ws; ash.y += wdy / wd * ws; }
      }
    } else if (aProg >= aStep * .35) ash.path = null;
    ash.walk += dt * .02;
    ash.moving = true;
    var asdx = adx, asdy = ady;
    if (isIso()) { asdx = adx - ady; asdy = (adx + ady) * .5; }
    ash.face = Math.abs(asdx) > Math.abs(asdy) ? (asdx > 0 ? "right" : "left") : (asdy > 0 ? "down" : "up");
  } else {
    ash.moving = false;
    if (ashGiftRun) deliverAshGift(); /* v2.12: he made it — the stick is dropped */
    else if (ballRun && ballRun.phase === "fetch") { ballRun.phase = "return"; sfx("pop"); } /* v2.13: ball picked up */
    else if (ballRun && ballRun.phase === "return") deliverBall(); /* v2.13: fetched! */
  }

  updateAmbient(dt);
}

/* Speech bubbles (v1.7): one canvas bubble per character, following
   them as they walk. say() resolves the speaker to a live character
   reference so the bubble tracks them. */
function say(who, text, x, y) {
  var ref = null;
  if (who === S.player.name) ref = player;
  else if (who === "Ash") ref = ash;
  else { for (var i = 0; i < npcs.length; i++) if (npcs[i].name === who) { ref = npcs[i]; break; } }
  bubbles.push({ who: who, text: text, x: x, y: y, ref: ref, until: now() + 4200 });
  if (bubbles.length > 6) bubbles.shift();
}
function drawBubbles(t) {
  var k = W / 900;
  var fontPx = Math.max(10, Math.round(11.5 * k));
  ctx.font = "700 " + fontPx + "px Nunito, sans-serif";
  var stack = {};
  for (var i = bubbles.length - 1; i >= 0; i--) {
    var b = bubbles[i];
    if (now() > b.until) { bubbles.splice(i, 1); continue; }
    var anchor = b.ref ? posOf(b.ref) : posOf(b);
    var skey = b.ref || b.who;
    var si = stack[skey] || 0; stack[skey] = si + 1;
    var maxW = 148 * k, words = String(b.text).split(" "), lines = [], line = "";
    for (var w = 0; w < words.length; w++) {
      var test = line ? line + " " + words[w] : words[w];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[w]; }
      else line = test;
    }
    if (line) lines.push(line);
    if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] = lines[2].slice(0, 18) + "…"; }
    var tw = 0;
    lines.forEach(function (L) { tw = Math.max(tw, ctx.measureText(L).width); });
    var bw = tw + 18 * k, bh = lines.length * (fontPx + 3) + 11 * k;
    var bx = clamp(anchor.x, bw / 2 + 6, W - bw / 2 - 6);
    var by = anchor.y - 64 * k - bh - si * (bh + 5);
    if (by < 4) by = 4;
    ctx.save();
    ctx.globalAlpha = Math.min(1, clamp((b.until - now()) / 350, 0, 1) + .15);
    ctx.shadowColor = "rgba(27,20,48,.18)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
    ctx.fillStyle = "#ffffff";
    rr(bx - bw / 2, by, bw, bh, 9 * k); ctx.fill();
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    var tailX = clamp(anchor.x, bx - bw / 2 + 12, bx + bw / 2 - 12);
    ctx.beginPath();
    ctx.moveTo(tailX - 5 * k, by + bh - 1); ctx.lineTo(tailX + 5 * k, by + bh - 1); ctx.lineTo(anchor.x, by + bh + 7 * k);
    ctx.closePath(); ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.fillStyle = "#1b1430"; ctx.textAlign = "center";
    for (var li = 0; li < lines.length; li++) {
      ctx.fillText(lines[li], bx, by + 8 * k + fontPx + li * (fontPx + 3));
    }
    ctx.restore();
  }
}
/* Floating emotes (v1.7): 👋 ❤️ 🎵 😄 rise and fade above a character */
function spawnEmote(ref, emoji) {
  if (!ref) return;
  emotes.push({ ref: ref, emoji: emoji, t0: now() });
  if (emotes.length > 24) emotes.shift();
}
function drawEmotes(t) {
  var k = W / 900;
  for (var i = emotes.length - 1; i >= 0; i--) {
    var em = emotes[i];
    var age = (now() - em.t0) / 1700;
    if (age >= 1) { emotes.splice(i, 1); continue; }
    var p = posOf(em.ref);
    ctx.save();
    ctx.globalAlpha = age < .7 ? 1 : 1 - (age - .7) / .3;
    ctx.font = Math.round((19 + Math.sin(age * Math.PI) * 5) * k) + "px serif";
    ctx.textAlign = "center";
    ctx.fillText(em.emoji, p.x + Math.sin(age * 5 + em.t0) * 4 * k, p.y - 66 * k - age * 40 * k);
    ctx.restore();
  }
}

/* ---------------- CLICKING ---------------- */
function stagePixel(e) {
  var r = stage.getBoundingClientRect();
  var cx = e.clientX - r.left, cy = e.clientY - r.top;
  if (camZoom !== 1) {
    cx = (cx - W / 2) / camZoom + W / 2;
    cy = (cy - H / 2) / camZoom + H / 2;
  }
  return { x: cx, y: cy };
}
function stagePos(e) {
  var px = stagePixel(e);
  if (isIso()) return screenToIso(px.x, px.y);
  return { x: px.x / W, y: px.y / H };
}
function distPx(a, px) { var s = posOf(a); return Math.hypot(s.x - px.x, s.y - px.y); }

stage.addEventListener("pointerdown", function (e) {
  if (e.button !== 0 && e.pointerType === "mouse") return;
  try { stage.focus({ preventScroll: true }); } catch (err) {}
  var p = stagePos(e);
  var px = stagePixel(e);
  var k = W / 900;

  if (buildMode) { buildClick(p); return; }

  if (editMode) {
    if (!Array.isArray(S.placed[S.place])) S.placed[S.place] = [];
    var placed0 = S.placed[S.place];
    if (editGhost) {
      if (isIso() && (p.x < .03 || p.x > .97 || p.y < .03 || p.y > .97)) { toast("That's the wall — drop it on the floor"); return; }
      var dropped = { id: editGhost.id, x: clamp(p.x, .04, .96), y: clamp(p.y, .04, .96), s: editGhost.s || 1, on: editGhost.on, r: editGhost.r || 0, uid: "p" + now() };
      placed0.push(dropped);
      editGhost = null; editSel = dropped; save(); sfx("pop"); toast("Placed ✓ — drag to move, R to rotate");
      renderDecorBar();
      return;
    }
    for (var i = placed0.length - 1; i >= 0; i--) {
      var it = placed0[i];
      if (distPx(it, px) < 46 * k) {
        editSel = it; dragItem = it; dragMoved = false;
        sfx("click"); renderDecorBar();
        return;
      }
    }
    editSel = null; renderDecorBar();
    if (!isIso() && p.y < .40 && PLACES[S.place].kind === "indoor") return;
    if (isIso() && (p.x < .03 || p.x > .97 || p.y < .03 || p.y > .97)) return;
    setPlayerTarget(p.x, p.y);
    return;
  }

  /* 0) the Bank counter comes first — Ash likes to nap right in front of it (v1.8) */
  if (S.place === "bank" && Math.abs(p.x - .5) < .20 && p.y > .68 && p.y < .92) { collectAllowance(); return; }

  /* 0.2) Arcade cabinets (v2.6): click a machine to play, the counter to trade */
  var cabHit = arcadeCabAt(px);
  if (cabHit) {
    if (cabHit.id === "prizes") openSheet("prizes"); else openArcade(cabHit.id);
    return;
  }

  /* 0.25) Pet Shop counter + shelves (v2.13): click to shop for Ash */
  var propHit = petshopPropAt(px);
  if (propHit) { openSheet("petshop"); return; }

  /* 0.5) Ash — he's a good boy (v0.7) */
  if (distPx({ x: ash.x, y: ash.y }, px) < 54 * k + 14) {
    petAsh();
    return;
  }

  /* 1) a shift order waiting at the counter (v2.14) */
  if (shift && shift.order && distPx(shift.order, px) < 62 * k + 14) { serveOrder(); return; }

  /* 2) objects */
  var placed = S.placed[S.place] || [];
  var obj = null, objD = Infinity;
  for (var j = 0; j < placed.length; j++) {
    var dd = distPx(placed[j], px);
    if (dd < 46 * k && dd < objD) { obj = placed[j]; objD = dd; }
  }
  if (obj) { interactWith(obj); return; }

  var car = null;
  for (var ci = 0; ci < S.cars.length; ci++) if (S.cars[ci].id === S.activeCar) car = S.cars[ci];
  if (car && (PLACES[S.place].kind === "outdoor" || S.place === "garage")) {
    var cp = car.park && car.park[S.place];
    if (cp && distPx(cp, px) < 60 * k) { drive(); return; }
  }

  /* 2.5) buildings + houses: click to walk in (v1.1 / v1.2) */
  var bld = buildingAt(p) || houseAt(p);
  if (bld) { goTo(bld.place); toast("Welcome to " + bld.name + "! " + bld.icon); return; }

  /* 3) walk — in iso rooms this follows the A* path around furniture */
  fishing = null;
  if (isIso() && (p.x < .02 || p.x > .98 || p.y < .02 || p.y > .98)) return;
  setPlayerTarget(p.x, p.y);
  sfx("click");
});

/* the held item follows the pointer while decorating; placed items drag */
stage.addEventListener("pointermove", function (e) {
  if (buildMode) {
    var bp = stagePos(e);
    buildHover = buildCellOf(bp.x, bp.y);
    return;
  }
  if (!editMode) return;
  if (editGhost) {
    var gp = stagePos(e);
    editGhost.x = clamp(gp.x, .03, .97);
    editGhost.y = clamp(gp.y, .03, .97);
  }
  if (dragItem) {
    var dp = stagePos(e);
    dragItem.x = clamp(dp.x, .04, .96);
    dragItem.y = clamp(dp.y, .04, .96);
    dragMoved = true;
    var bar = $("#decorBar");
    if (bar && !bar.hidden) {
      var br = bar.getBoundingClientRect();
      bar.classList.toggle("drop-hot", e.clientX >= br.left && e.clientX <= br.right && e.clientY >= br.top && e.clientY <= br.bottom);
    }
  }
});
/* dropping a dragged item on the drawer stores it back in the inventory */
document.addEventListener("pointerup", function (e) {
  if (!dragItem) return;
  var bar = $("#decorBar");
  var stored = false;
  if (bar && !bar.hidden) {
    var br = bar.getBoundingClientRect();
    if (e.clientX >= br.left && e.clientX <= br.right && e.clientY >= br.top && e.clientY <= br.bottom) {
      var arr = S.placed[S.place] || [];
      var ix = arr.indexOf(dragItem);
      if (ix >= 0) arr.splice(ix, 1);
      if (editSel === dragItem) editSel = null;
      stored = true;
      toast("Stored back in your inventory 📦");
      sfx("pop");
    }
    bar.classList.remove("drop-hot");
  }
  if (!stored && dragMoved) save();
  dragItem = null; dragMoved = false;
  if (editMode) renderDecorBar();
});

/* right-click menus (v1.1): actions live on the world, not on buttons */
stage.addEventListener("contextmenu", function (e) {
  e.preventDefault();
  if (!S.started || editMode) return;
  var p = stagePos(e);
  var px = stagePixel(e);
  var k = W / 900;
  var bH = houseAt(p);
  var b = buildingAt(p) || bH;
  if (b) {
    var bItems = [
      { label: "🚪 Go inside", fn: function () { goTo(b.place); toast("Welcome to " + b.name + "! " + b.icon); } }
    ];
    if (bH) bItems.push({ label: "🚪 Knock on the door", fn: (function (h) { return function () { knockOn(h); }; })(bH) });
    openCtx(e.clientX, e.clientY, b.icon + " " + b.name, bItems);
    return;
  }
  var scHit = sceneryAt(p);
  if (scHit) {
    if (scHit.kind === "bench") {
      openCtx(e.clientX, e.clientY, "🪑 " + scHit.name, [
        { label: "🪑 Sit on the bench", fn: (function (sc) { return function () { sitScenery(sc); }; })(scHit) }
      ]);
    } else {
      openCtx(e.clientX, e.clientY, "🪧 " + scHit.name, [
        { label: "🪧 Read the sign", fn: (function (sc) { return function () { setPlayerTarget(sc.x, sc.y + .05); toast(sc.text); sfx("click"); }; })(scHit) }
      ]);
    }
    return;
  }
  var wHit = waterAt(p);
  if (wHit) {
    openCtx(e.clientX, e.clientY, "💦 Water", [
      { label: "💦 Splash", fn: (function (k2, pp) { return function () { splashAt(k2, pp); }; })(wHit, p) }
    ]);
    return;
  }
  var cabCtx = arcadeCabAt(px);
  if (cabCtx) {
    openCtx(e.clientX, e.clientY, cabCtx.icon + " " + cabCtx.name, [
      cabCtx.id === "prizes"
        ? { label: "🎁 Trade tickets", fn: function () { openSheet("prizes"); } }
        : { label: "▶️ Play", fn: function () { openArcade(cabCtx.id); } }
    ]);
    return;
  }
  var propCtx = petshopPropAt(px);
  if (propCtx) {
    openCtx(e.clientX, e.clientY, propCtx.icon + " " + propCtx.name, [
      { label: "🛒 Shop for Ash", fn: function () { openSheet("petshop"); } }
    ]);
    return;
  }
  if (distPx(ash, px) < 54 * k + 14) {
    var ashItems = [
      { label: "🐾 Pet Ash", fn: petAsh },
      { label: "🍖 Feed Ash", fn: feedAsh }
    ];
    if (petState().treats > 0) ashItems.push({ label: "🦴 Feed Premium Treat (" + petState().treats + ")", fn: feedAshPremium }); /* v2.13 */
    if (petState().ball) ashItems.push({ label: "🎾 Throw Ball", fn: throwBall }); /* v2.13 */
    ashItems.push({ label: "❤️ Love", fn: function () { spawnEmote(ash, "❤️"); petAsh(); } });
    openCtx(e.clientX, e.clientY, "🐶 Ash · " + ashTierName() + (S.ash.bond ? " · " + S.ash.bond + "❤️" : ""), ashItems);
    return;
  }
  var placed = S.placed[S.place] || [];
  var obj = null, od = Infinity;
  for (var j = 0; j < placed.length; j++) {
    var dd = distPx(placed[j], px);
    if (dd < 50 * k && dd < od) { obj = placed[j]; od = dd; }
  }
  if (obj) {
    var def = itemDef(obj.id);
    openCtx(e.clientX, e.clientY, def ? def.n : "Item", [
      { label: "✨ Use", fn: (function (o) { return function () { interactWith(o); }; })(obj) }
    ]);
    return;
  }
  openCtx(e.clientX, e.clientY, S.player.name, selfItems(p));
});
document.addEventListener("pointerdown", function (e) {
  if (ctxEl && !ctxEl.contains(e.target)) closeCtx();
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCtx(); });

/* keyboard walking (v2.8.1): WASD / arrows are HELD-key velocity
   movement in SCREEN directions. The old code nudged the click-to-move
   target once per keydown event, so movement was gated by the OS key-
   repeat rate (press, ~500ms stall, then lurch) and every nudge re-ran
   the pathfinder — the "delayed" feel. And the nudges were in world
   (u,v) axes, which the iso projection rotates 45° on screen, so in
   iso rooms every key went the wrong way. Now keydown/keyup maintain
   a held-set (repeat events ignored) and updateActors integrates a
   continuous velocity each frame, converting the screen direction to
   world direction through the inverse iso projection in iso rooms. */
var heldDirs = { up: false, down: false, left: false, right: false };
var keyShift = false;
var KEY_DIRS = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right" };
function keyEventDir(e) {
  var dir = KEY_DIRS[e.code];
  if (!dir && e.key && e.key.length === 1) {
    var k = e.key.toLowerCase();
    if (k === "w") dir = "up"; else if (k === "s") dir = "down";
    else if (k === "a") dir = "left"; else if (k === "d") dir = "right";
  }
  return dir;
}
function typingTarget(e) {
  var tag = (e.target && e.target.tagName) || "";
  return tag === "INPUT" || tag === "TEXTAREA" || !!(e.target && e.target.isContentEditable);
}
document.addEventListener("keydown", function (e) {
  keyShift = !!e.shiftKey;
  var dir = keyEventDir(e);
  if (!dir) return;
  if (!S.started || editMode || typingTarget(e)) return;
  e.preventDefault();
  if (e.repeat) return;
  heldDirs[dir] = true;
  if (!loopRunning) { loopRunning = true; lastT = performance.now(); requestAnimationFrame(draw); }
});
document.addEventListener("keyup", function (e) {
  keyShift = !!e.shiftKey;
  var dir = keyEventDir(e);
  if (dir) heldDirs[dir] = false;
});
window.addEventListener("blur", function () {
  heldDirs.up = heldDirs.down = heldDirs.left = heldDirs.right = false;
  keyShift = false;
});
/* one frame of keyboard movement; returns true while any movement key
   is held (keyboard control overrides the click-to-move path) */
function updateKeyboardMove(dt) {
  if (editMode) return false;
  var sx = (heldDirs.right ? 1 : 0) - (heldDirs.left ? 1 : 0);
  var sy = (heldDirs.down ? 1 : 0) - (heldDirs.up ? 1 : 0);
  if (!sx && !sy) return false;
  var sl = Math.sqrt(sx * sx + sy * sy); sx /= sl; sy /= sl;
  /* screen direction -> world direction (inverse iso projection) */
  var wdx, wdy;
  if (isIso()) {
    var a = sx, b = sy * 2; /* isoToScreen: dx=(du-dv)*hw, dy=(du+dv)*hh with hh=hw/2 */
    wdx = (a + b) / 2; wdy = (b - a) / 2;
  } else { wdx = sx; wdy = sy; }
  var wl = Math.sqrt(wdx * wdx + wdy * wdy); wdx /= wl; wdy /= wl;
  /* taking the keys cancels the click-path, fishing and any pose —
     exactly what a fresh ground click does */
  player.path = null;
  fishing = null;
  if (player.action) { player.action = null; player.actionT = 0; }
  var step = player.speed * (keyShift ? 1.6 : 1) * dt;
  var ox = player.x, oy = player.y;
  var nx = player.x + wdx * step, ny = player.y + wdy * step;
  if (isIso()) {
    /* axis-separated collision: slide along furniture, don't stick */
    if (!blockedAt(nx, player.y)) player.x = nx;
    if (!blockedAt(player.x, ny)) player.y = ny;
    player.x = clamp(player.x, .05, .95); player.y = clamp(player.y, .05, .95);
  } else {
    var minY = (PLACES[S.place] && PLACES[S.place].kind === "indoor") ? .45 : .44;
    player.x = clamp(nx, .05, .95);
    player.y = clamp(ny, minY, .95);
  }
  player.tx = player.x; player.ty = player.y;
  player.moving = Math.hypot(player.x - ox, player.y - oy) > .00001;
  if (player.moving) {
    player.walk += dt * .013;
    player.face = Math.abs(sx) > Math.abs(sy) ? (sx > 0 ? "right" : "left") : (sy > 0 ? "down" : "up");
  }
  return true;
}

/* ---------------- TOAST ---------------- */
function toast(msg) {
  var host = $("#toasts"); if (!host) return;
  var el = document.createElement("div");
  el.className = "toast"; el.textContent = msg;
  host.appendChild(el);
  while (host.children.length > 3) host.removeChild(host.firstChild);
  setTimeout(function () {
    el.style.transition = "opacity .3s, transform .3s";
    el.style.opacity = "0"; el.style.transform = "translateY(-6px)";
  }, 2100);
  setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2500);
}

/* ---------------- INTERACTIONS ---------------- */
function interactWith(it) {
  var def = itemDef(it.id); if (!def) return;
  switch (def.kind) {
    case "bed": sleepAction(it); break;
    case "sofa": case "chair": case "beanbag": sitOn(it); break;
    case "tv": say(S.player.name, "Watching something good 📺", player.x, player.y - .12); addXP(2); sfx("click"); break;
    case "fridge": case "tub": eat(def); break;
    case "table": say(S.player.name, "Nice table.", player.x, player.y - .12); sfx("click"); break;
    case "shelf": addXP(5); say(S.player.name, "Learned something new 📚 +5 XP", player.x, player.y - .12); sfx("pop"); break;
    case "piano": addXP(4); say(S.player.name, "🎵 plink plonk 🎵 +4 XP", player.x, player.y - .12); sfx("coin"); break;
    case "pool": addXP(6); say(S.player.name, "Nice shot! 🎱 +6 XP", player.x, player.y - .12); sfx("pop"); break;
    case "desk": work(); break;
    case "fire": say(S.player.name, "Warm 🔥", player.x, player.y - .12); burst(it.x, it.y - .06, "#ffb347", 8); sfx("pop"); break;
    case "sign":
      toast("🪧 A blank sign. It says nothing, proudly."); sfx("click");
      break;
    case "lamp":
      it.on = (it.on === false) ? true : false;
      save(); sfx("click"); toast(it.on === false ? "Lamp off" : "Lamp on");
      break;
    default: say(S.player.name, def.desc, player.x, player.y - .12); sfx("click");
  }
}
function sitOn(it) {
  setPlayerTarget(it.x, it.y + .03);
  player.action = "sit"; player.actionT = 0;
  say(S.player.name, "Ahh, comfy.", it.x, it.y - .12);
  sfx("pop");
}
function sleepAction(it) {
  if (it) { setPlayerTarget(it.x, it.y + .03); }
  player.action = "sleep"; player.actionT = 0;
  say(S.player.name, "Sleeping… 💤", player.x, player.y - .12);
  S.energy = 100; updateHud(); save(); sfx("level");
  toast("Energy restored ⚡");
}
function eat(def) {
  if (S.energy >= 100) { toast("Not hungry right now"); return; }
  S.energy = clamp(S.energy + 25, 0, 100);
  updateHud(); save();
  say(S.player.name, def.kind === "tub" ? "So relaxing 🛁" : "Yum 🍪", player.x, player.y - .12);
  burst(player.x, player.y - .1, "#3ecfa0", 10);
  sfx("pop");
}
function work() {
  if (S.energy < 15) { toast("Too tired — eat or sleep first"); sfx("error"); return; }
  S.energy -= 15; S.stats.shifts++;
  var pay = 120 + levelOf(S.xp).lv * 12;
  S.coins += pay;
  addXP(10); updateHud(); save();
  toast("Worked a shift: +" + pay + " coins");
  sfx("coin"); qTick("coins2k");
}
function wave() {
  player.action = "wave"; player.actionT = 0;
  S.stats.waves++; qTick("wave5");
  spawnEmote(player, "👋");
  say(S.player.name, pick(["Hey everyone! 👋", "Hi hi!", "Hello town!", "👋👋"]), player.x, player.y - .12);
  sfx("pop"); addXP(3); burst(player.x, player.y - .1, "#8a5cff", 8);
}
function dance() {
  player.action = "dance"; player.actionT = 0;
  S.stats.dances++; qTick("dance1");
  spawnEmote(player, "🎵");
  say(S.player.name, pick(["🕺", "💃", "Feeling the beat!", "Dance party!"]), player.x, player.y - .12);
  addXP(4); sfx("coin");
}
function sitAction() {
  var placed = S.placed[S.place] || [];
  var seat = null;
  for (var i = 0; i < placed.length; i++) {
    var d = itemDef(placed[i].id);
    if (d && (d.kind === "sofa" || d.kind === "chair" || d.kind === "beanbag")) { seat = placed[i]; break; }
  }
  if (seat) sitOn(seat);
  else {
    player.action = "sit"; player.actionT = 0;
    say(S.player.name, "Sitting on the floor, sure.", player.x, player.y - .12);
    sfx("pop");
  }
}
function sleepButton() {
  var placed = S.placed[S.place] || [];
  var bed = null;
  for (var i = 0; i < placed.length; i++) { var d = itemDef(placed[i].id); if (d && d.kind === "bed") { bed = placed[i]; break; } }
  if (bed) sleepAction(bed);
  else { toast("No bed here — buy one or go home 🛏️"); openSheet("shop", "furniture"); }
}
function drive() {
  var car = null;
  for (var i = 0; i < S.cars.length; i++) if (S.cars[i].id === S.activeCar) car = S.cars[i];
  if (!car) { openSheet("dealer"); toast("You need a car first 🚗"); return; }
  S.stats.drives++; qTick("drive1");
  say(S.player.name, pick(["Vroom! 🏎️", "Off for a drive!", "Beep beep!"]), player.x, player.y - .12);
  burst(player.x, player.y - .06, "#6fb8ff", 16);
  sfx("drive"); addXP(6);
  var options = PLACE_ORDER.filter(function (p) { return p !== S.place; });
  var next = pick(options);
  toast("Driving to " + PLACES[next].name + "…");
  setTimeout(function () { goTo(next); }, 850);
}

/* ---------------- NAV ---------------- */
function goTo(place) {
  if (buildMode && place !== "neighborhood") exitBuild();
  if (!PLACES[place]) return;
  closeArcade(); /* never leave a mini-game running behind you (v2.6) */
  if (editMode) exitDecorate();
  bubbles = []; emotes = [];
  amb.birds = []; /* no birds indoors (v2.1) */
  closeCtx();
  fishing = null;
  if (shift && shift.place !== place) shift = null;
  S.place = place;
  ballRun = null; /* v2.13: a thrown ball stays behind — Ash keeps the ball itself, it's his */
  var p = PLACES[place];
  player.x = player.tx = (p.wx[0] + p.wx[1]) / 2;
  player.y = player.ty = .80;
  player.path = null;
  player.action = null; player.actionT = 0;
  ash.x = player.x - .05; ash.y = .83; ash.moving = false;
  seedHouse(place); if (place === "cafe") seedCafe();
  makeNPCs(place);
  $("#locName").textContent = p.name;
  var bb = $("#btnBuild"); if (bb) bb.style.display = place === "neighborhood" ? "" : "none";
  $$("[data-go]").forEach(function (b) { b.classList.toggle("active", b.dataset.go === place); });
  var car = null;
  for (var i = 0; i < S.cars.length; i++) if (S.cars[i].id === S.activeCar) car = S.cars[i];
  if (car) {
    car.park = car.park || {};
    if (!car.park[place]) car.park[place] = { x: .64, y: .87 };
  }
  S.stats.visits++;
  if (!S.flags["visited_" + place]) {
    S.flags["visited_" + place] = 1;
    addXP(8);
    toast("First visit to " + p.name + "! +8 XP");
  }
  qTick("visit3");
  maybeAshGift(false); /* v2.12: Ash may have found a stick */
  if (place === "bank") { /* daily allowance hint, once a day (v1.8) */
    rollDay();
    if (!S.daily.bonus && !S.flags["bankHint_" + today()]) {
      S.flags["bankHint_" + today()] = 1;
      setTimeout(function () { toast("Your daily allowance is waiting at the counter 💰"); }, 700);
    }
  }
  if (place === "petshop") { /* v2.14: self-serve — no shopkeeper any more */
    setTimeout(function () { toast("Welcome to the Pet Shop! 🐾 Click the counter to shop"); }, 650);
  }
  save();
  sfx(PLACES[place].kind === "indoor" ? "door" : "click"); /* door chime indoors (v2.3) */
  setMusicMode(place === "club" ? "club" : "town"); /* Club theme crossfade (v2.3) */
}

/* ---------------- HUD ---------------- */
function updateHud() {
  $("#coinCount").textContent = fmt(S.coins);
  $("#gemCount").textContent = fmt(S.gems);
  updateClockChip();
  var L = levelOf(S.xp);
  $("#chipLevel").textContent = "Lv " + L.lv;
  $("#chipName").textContent = S.player.name;
  $("#chipFace").textContent = (S.player.name || "Y")[0].toUpperCase();
  $("#chipFace").style.background = "linear-gradient(150deg, " + S.player.shirt + ", " + shade(S.player.shirt, -.25) + ")";
  $("#chipXp").style.width = Math.round(L.into / L.need * 100) + "%";
}
function renderQuestMini() {
  rollDay();
  var host = $("#questMini"); if (!host) return;
  host.innerHTML = QUESTS.slice(0, 4).map(function (q) {
    var cur = clamp(qProg(q.id), 0, q.goal), done = cur >= q.goal;
    return '<div class="quest ' + (done ? "done" : "") + '">' +
      '<div class="qt"><span>' + (done ? "✅ " : "") + esc(q.t) + "</span><span>" + cur + "/" + q.goal + "</span></div>" +
      '<div class="qs">' + esc(q.s) + "</div>" +
      '<div class="prog"><i style="width:' + (cur / q.goal * 100) + '%"></i></div>' +
      '<div class="rw">+' + q.coins + " coins · +" + q.gems + "◆</div></div>";
  }).join("");
}
/* ---------------- CHAT ---------------- */
function chatLine(who, text, sys) {
  var log = $("#chatLog");
  var d = document.createElement("div");
  d.className = "msg" + (sys ? " sys" : "");
  if (sys) d.textContent = text;
  else d.innerHTML = '<b style="color:' + (who === S.player.name ? "#8a5cff" : "#e0326b") + '">' + esc(who) + ":</b> " + esc(text);
  log.appendChild(d);
  log.scrollTop = log.scrollHeight;
  while (log.children.length > 120) log.removeChild(log.firstChild);
}
$("#chatForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var inp = $("#chatInput"), v = inp.value.trim();
  if (!v) return;
  inp.value = "";
  chatLine(S.player.name, v);
  say(S.player.name, v, player.x, player.y - .12);
  S.stats.chats++; qTick("chat3"); addXP(2);
});

/* ---------------- SHEETS ---------------- *//* ---------------- SHEETS ---------------- */
var sheet = $("#sheet"), scrim = $("#scrim");
var sheetKind = null;

var SHEET_META = {
  shop: ["Shop", "Furniture, decor, wallpaper, floors & style"],
  dealer: ["Car lot", "Buy a car, then park it anywhere"],
  closet: ["Closet", "Change your look"],
  map: ["Town map", "Walk anywhere"],
  quests: ["Daily quests", "Resets each day"],
  bank: ["Bank", "Coins, gems and your daily allowance — or collect it at the counter"],
  prizes: ["Prize Counter", "Trade Arcade tickets for exclusive goodies"],
  petshop: ["Pet Shop", "Treats, toys and collars for Ash — self-serve at the counter"],
  profile: ["Your profile", "Everything you've done"],
  decorate: ["Decorate", "Wallpaper, floors & placed items for this place"]
};
function openSheet(kind, arg) {
  sheetKind = kind;
  $("#sheetTabs").hidden = true;
  $("#sheetTabs").innerHTML = "";
  var meta = SHEET_META[kind] || ["", ""];
  $("#sheetTitle").textContent = meta[0];
  $("#sheetSub").textContent = meta[1];
  $("#sheetBody").innerHTML = "";
  if (kind === "shop") buildShop(arg || "furniture");
  else if (kind === "dealer") buildDealer();
  else if (kind === "closet") buildCloset();
  else if (kind === "map") buildMap();
  else if (kind === "quests") buildQuests();
  else if (kind === "bank") buildBank();
  else if (kind === "profile") buildProfile();
  else if (kind === "decorate") buildDecorate();
  else if (kind === "prizes") buildPrizes();
  else if (kind === "petshop") buildPetShop();
  sheet.classList.add("show");
  scrim.classList.add("show");
  sfx("click");
}
function closeSheet() {
  sheet.classList.remove("show");
  scrim.classList.remove("show");
  /* v1.6: decorate mode is owned by enterDecorate/exitDecorate now —
     closing the Walls & Floors sheet no longer exits it. */
  sheetKind = null;
}
$("#sheetClose").onclick = closeSheet;
scrim.onclick = closeSheet;
document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

function money(n) {
  return '<span class="price"><span style="display:inline-block;width:13px;height:13px;border-radius:50%;background:linear-gradient(160deg,#ffd977,#f0a613);box-shadow:inset 0 0 0 1.5px #ffe9b0"></span>' + fmt(n) + "</span>";
}
function wireBuy() {
  $$("[data-buy]", $("#sheetBody")).forEach(function (btn) {
    btn.onclick = function () {
      var it = itemDef(btn.dataset.buy);
      if (!it) return;
      if (S.owned.indexOf(it.id) >= 0 || S.cars.some(function (c) { return c.itemId === it.id; })) { toast("You already own that"); return; }
      if (S.coins < it.price) { toast("Not enough coins"); sfx("error"); return; }
      S.coins -= it.price; S.stats.purchases++;
      if (it.cat === "car") {
        var id = "c" + now();
        S.cars.push({ id: id, itemId: it.id, park: {} });
        S.activeCar = id;
        toast("Bought the " + it.n + "! It's parked outside 🚗");
      } else {
        S.owned.push(it.id);
        toast("Bought " + it.n + "!");
      }
      addXP(Math.max(4, Math.round(it.price / 25)));
      qTick("buy1"); qTick("coins2k");
      updateHud(); save(); sfx("ching");
      burst(.5, .55, "#ffc247", 18);
      if (sheetKind === "shop") buildShop(it.cat);
      else if (sheetKind === "dealer") buildDealer();
    };
  });
}

function buildShop(cat) {
  var tabs = $("#sheetTabs");
  tabs.hidden = false;
  tabs.innerHTML = [["furniture", "Furniture"], ["build", "Building"], ["decor", "Decor"], ["wall", "Wallpaper"], ["floor", "Floors"], ["style", "Style"]]
    .map(function (x) { return '<button data-cat="' + x[0] + '" class="' + (x[0] === cat ? "on" : "") + '">' + x[1] + "</button>"; })
    .join("");
  $$("[data-cat]", tabs).forEach(function (b) { b.onclick = function () { buildShop(b.dataset.cat); }; });
  var items = ITEMS.filter(function (i) { return i.cat === cat && !i.prizeOnly; }); /* ticket prizes stay at the Arcade (v2.6) */
  $("#sheetBody").innerHTML = '<div class="grid">' + items.map(function (it) {
    var owned = S.owned.indexOf(it.id) >= 0;
    var can = S.coins >= it.price;
    return '<div class="item ' + (owned ? "owned" : "") + '">' +
      '<div class="thumb">' + it.ic + "</div>" +
      '<div class="nm">' + esc(it.n) + "</div>" +
      '<div class="ds">' + esc(it.desc) + "</div>" +
      '<div class="row">' + money(it.price) +
      '<button class="buy" data-buy="' + it.id + '"' + ((!can || owned) ? " disabled" : "") + ">" + (owned ? "Owned" : "Buy") + "</button></div></div>";
  }).join("") + "</div>" +
  '<p class="hint">Bought items go to your decorations. Hit <b>Decorate</b> in any place to place them, and click a placed item to pick it back up.</p>';
  wireBuy();
}

function buildDealer() {
  var cars = ITEMS.filter(function (i) { return i.cat === "car"; });
  $("#sheetBody").innerHTML = '<div class="section-t">Cars for sale</div><div class="grid">' + cars.map(function (it) {
    var owned = S.cars.some(function (c) { return c.itemId === it.id; });
    var can = S.coins >= it.price;
    return '<div class="item ' + (owned ? "owned" : "") + '">' +
      '<div class="thumb" style="background:linear-gradient(150deg,' + it.car.roof + "," + it.car.body + ')">' + it.ic + "</div>" +
      '<div class="nm">' + esc(it.n) + "</div>" +
      '<div class="ds">' + esc(it.desc) + "<br>Speed ×" + it.car.spd + " · " + it.car.seats + " seats</div>" +
      '<div class="row">' + money(it.price) +
      '<button class="buy" data-buy="' + it.id + '"' + ((!can || owned) ? " disabled" : "") + ">" + (owned ? "In garage" : "Buy") + "</button></div></div>";
  }).join("") + '</div><div class="section-t">Your garage</div><div id="garageList"></div>';
  wireBuy();
  renderGarage();
}
function renderGarage() {
  var box = $("#garageList"); if (!box) return;
  if (!S.cars.length) {
    box.innerHTML = '<div class="empty"><span class="big">🚗</span>No cars yet. Buy one above and it\'ll be parked where you are.</div>';
    return;
  }
  box.innerHTML = S.cars.map(function (c) {
    var def = itemDef(c.itemId); if (!def) return "";
    var active = c.id === S.activeCar;
    return '<div class="h-row">' +
      '<span class="sw" style="background:linear-gradient(150deg,' + def.car.roof + "," + def.car.body + ')"></span>' +
      "<span><span class=\"t\">" + esc(def.n) + '</span><br><span class="s">' + (active ? "Active — parked nearby" : "In the garage") + "</span></span>" +
      '<button class="act ' + (active ? "ghost" : "") + '" data-car="' + c.id + '">' + (active ? "Park here" : "Drive this") + "</button></div>";
  }).join("");
  $$("[data-car]", box).forEach(function (b) {
    b.onclick = function () {
      var id = b.dataset.car;
      for (var i = 0; i < S.cars.length; i++) {
        if (S.cars[i].id === id) {
          S.activeCar = id;
          S.cars[i].park = S.cars[i].park || {};
          S.cars[i].park[S.place] = { x: .64, y: .87 };
        }
      }
      save(); renderGarage(); toast("Car parked outside 🚗"); sfx("click");
    };
  });
}

function buildCloset() {
  var accOwned = ITEMS.filter(function (i) { return i.acc && S.owned.indexOf(i.id) >= 0; }); /* any wearable, incl. Arcade prizes (v2.6) */
  var accHtml = accOwned.length
    ? '<div class="grid">' +
      '<div class="item ' + (!S.player.accessory ? "owned" : "") + '">' +
        '<div class="thumb">🚫</div><div class="nm">No accessory</div>' +
        '<div class="row"><button class="buy" data-acc="" style="margin-left:0;width:100%">' + (!S.player.accessory ? "Wearing" : "Wear") + "</button></div></div>" +
      accOwned.map(function (i) {
        return '<div class="item ' + (S.player.accessory === i.id ? "owned" : "") + '">' +
          '<div class="thumb">' + i.ic + "</div>" +
          '<div class="nm">' + esc(i.n) + "</div>" +
          '<div class="row"><button class="buy" data-acc="' + i.id + '" style="margin-left:0;width:100%">' + (S.player.accessory === i.id ? "Wearing" : "Wear") + "</button></div></div>";
      }).join("") + "</div>"
    : '<p class="hint">No accessories yet — buy caps, bows, shades and more in the Shop, under the <b>Style</b> tab.</p>';
  $("#sheetBody").innerHTML =
    '<div class="section-t">Outfits</div><div class="grid">' + OUTFITS.map(function (o) {
      var lockedOut = o.locked && S.owned.indexOf(o.locked) < 0; /* shop outfits unlock on purchase (v2.8) */
      return '<div class="item ' + (S.outfit === o.id ? "owned" : "") + '">' +
        '<div class="thumb" style="background:linear-gradient(150deg,' + shade(o.c, .45) + "," + o.c + ')">' + o.ic + "</div>" +
        '<div class="nm">' + esc(o.n) + "</div>" +
        '<div class="row"><button class="buy" data-outfit="' + o.id + '" style="margin-left:0;width:100%">' + (S.outfit === o.id ? "Wearing" : lockedOut ? "🛒 In the Shop" : "Wear") + "</button></div></div>";
    }).join("") + "</div>" +
    '<div class="section-t">Hair style</div><div class="chips-row" id="hsPick"></div>' +
    '<div class="section-t">Accessories</div>' + accHtml +
    '<div class="section-t">Hair colour</div><div class="swatches" id="hairPick"></div>' +
    '<div class="section-t">Skin tone</div><div class="swatches" id="skinPick"></div>' +
    '<div class="section-t">Name</div><div class="field"><input id="nameEdit" maxlength="14" value="' + esc(S.player.name) + '" /></div>' +
    '<button class="btn-ghost" id="saveName" style="margin-top:8px">Save name</button>';
  $("#hsPick").innerHTML = HAIRSTYLES.map(function (h) {
    return '<button data-hs="' + h.id + '" class="' + (S.player.hairStyle === h.id ? "on" : "") + '">' + esc(h.n) + "</button>";
  }).join("");
  $("#hsPick").onclick = function (e) {
    var b = e.target.closest("[data-hs]"); if (!b) return;
    S.player.hairStyle = b.dataset.hs; save(); buildCloset(); sfx("click");
  };
  $$("[data-acc]", $("#sheetBody")).forEach(function (b) {
    b.onclick = function () {
      S.player.accessory = b.dataset.acc || null;
      save(); buildCloset(); sfx("click");
      toast(S.player.accessory ? "Accessory on ✨" : "Accessory off");
    };
  });
  $("#hairPick").innerHTML = HAIRS.map(function (h) {
    return '<button data-hair="' + h + '" style="background:' + h + '" class="' + (S.player.hair === h ? "on" : "") + '" aria-label="hair colour"></button>';
  }).join("");
  $("#skinPick").innerHTML = SKINS.map(function (s) {
    return '<button data-skin="' + s + '" style="background:' + s + '" class="' + (S.player.skin === s ? "on" : "") + '" aria-label="skin tone"></button>';
  }).join("");
  $("#hairPick").onclick = function (e) {
    var b = e.target.closest("[data-hair]"); if (!b) return;
    S.player.hair = b.dataset.hair; save(); buildCloset(); sfx("click");
  };
  $("#skinPick").onclick = function (e) {
    var b = e.target.closest("[data-skin]"); if (!b) return;
    S.player.skin = b.dataset.skin; save(); buildCloset(); sfx("click");
  };
  $$("[data-outfit]", $("#sheetBody")).forEach(function (b) {
    b.onclick = function () {
      var o = null;
      for (var i = 0; i < OUTFITS.length; i++) if (OUTFITS[i].id === b.dataset.outfit) o = OUTFITS[i];
      if (o && o.locked && S.owned.indexOf(o.locked) < 0) { openSheet("shop", "style"); toast("That outfit is in the Shop — Style tab 🛒"); return; }
      S.outfit = b.dataset.outfit; save(); buildCloset(); sfx("click"); toast("Looking good ✨");
    };
  });
  $("#saveName").onclick = function () {
    var v = $("#nameEdit").value.trim().slice(0, 14);
    if (!v) { toast("Pick a name first"); return; }
    S.player.name = v; updateHud(); save(); toast("Name saved"); sfx("coin");
  };
}

function buildMap() {
  $("#sheetBody").innerHTML = '<div class="section-t">Go anywhere</div>' + PLACE_ORDER.map(function (p) {
    var pl = PLACES[p], here = S.place === p, visited = !!S.flags["visited_" + p];
    return '<div class="h-row ' + (here ? "here" : "") + '">' +
      '<span class="sw" style="display:grid;place-items:center;font-size:18px;background:#f2ecff">' + PLACE_ICON[p] + "</span>" +
      "<span><span class=\"t\">" + esc(pl.name) + '</span><br><span class="s">' + (here ? "You are here" : visited ? "Visited" : "Not visited yet · +8 XP") + "</span></span>" +
      '<button class="act ' + (here ? "ghost" : "") + '" data-warp="' + p + '">' + (here ? "Here" : "Go") + "</button></div>";
  }).join("");
  $$("[data-warp]", $("#sheetBody")).forEach(function (b) {
    b.onclick = function () { goTo(b.dataset.warp); closeSheet(); };
  });
}

function buildQuests() {
  rollDay();
  $("#sheetBody").innerHTML = '<div class="section-t">Today</div>' + QUESTS.map(function (q) {
    var cur = clamp(qProg(q.id), 0, q.goal), done = cur >= q.goal;
    return '<div class="quest ' + (done ? "done" : "") + '" style="padding:12px">' +
      '<div class="qt"><span>' + (done ? "✅ " : "") + esc(q.t) + "</span><span>" + cur + "/" + q.goal + "</span></div>" +
      '<div class="qs">' + esc(q.s) + "</div>" +
      '<div class="prog"><i style="width:' + (cur / q.goal * 100) + '%"></i></div>' +
      '<div class="rw">Reward: +' + q.coins + " coins · +" + q.gems + "◆</div></div>";
  }).join("") + '<p class="hint">Quests reset every day. Level up to earn gems, and trade gems for coins at the bank.</p>';
}

function buildBank() {
  rollDay();
  var ready = !S.daily.bonus;
  $("#sheetBody").innerHTML =
    '<div class="stat-grid">' +
    '<div class="stat"><div class="k">Coins</div><div class="v">' + fmt(S.coins) + "</div></div>" +
    '<div class="stat"><div class="k">Gems</div><div class="v">' + fmt(S.gems) + " ◆</div></div></div>" +
    '<button class="btn-primary" id="bonusBtn"' + (ready ? "" : " disabled") + ">" + (ready ? "🏦 Collect daily allowance (150–400 coins)" : "🏦 Allowance already collected today") + "</button>" +
    '<div class="section-t">Trade gems for coins</div>' +
    '<div class="h-row"><span class="sw" style="display:grid;place-items:center;background:#f2ecff;font-size:17px">◆</span>' +
    '<span><span class="t">1 gem → 250 coins</span><br><span class="s">You have ' + fmt(S.gems) + " gems</span></span>" +
    '<button class="act" id="gem1"' + (S.gems < 1 ? " disabled" : "") + ">Trade 1</button></div>" +
    '<div class="h-row"><span class="sw" style="display:grid;place-items:center;background:#f2ecff;font-size:17px">◆</span>' +
    '<span><span class="t">5 gems → 1,500 coins</span><br><span class="s">Best value</span></span>' +
    '<button class="act" id="gem5"' + (S.gems < 5 ? " disabled" : "") + ">Trade 5</button></div>" +
    '<div class="section-t">Work a shift</div>' +
    '<div class="h-row"><span class="sw" style="display:grid;place-items:center;background:#e6f6ef;font-size:17px">🖥️</span>' +
    '<span><span class="t">Desk job — 15 energy</span><br><span class="s">Earns coins and XP</span></span>' +
    '<button class="act" id="workBtn"' + (S.energy < 15 ? " disabled" : "") + ">Work</button></div>" +
    '<p class="hint">Energy refills daily, and by eating or sleeping at home.</p>';

  var bb = $("#bonusBtn");
  if (bb) bb.onclick = function () { collectAllowance(); buildBank(); };
  var g1 = $("#gem1");
  if (g1) g1.onclick = function () { tradeGems(1, 250); };
  var g5 = $("#gem5");
  if (g5) g5.onclick = function () { tradeGems(5, 1500); };
  var wb = $("#workBtn");
  if (wb) wb.onclick = function () { work(); buildBank(); };
}
function tradeGems(n, coins) {
  if (S.gems < n) { toast("Not enough gems"); sfx("error"); return; }
  S.gems -= n; S.coins += coins;
  updateHud(); save(); sfx("ching");
  toast("+" + fmt(coins) + " coins for " + n + " gem" + (n > 1 ? "s" : ""));
  buildBank();
}

function buildProfile() {
  var L = levelOf(S.xp);
  var placedCount = PLACE_ORDER.reduce(function (n, p) { return n + (S.placed[p] || []).length; }, 0);
  var visited = PLACE_ORDER.filter(function (p) { return S.flags["visited_" + p]; }).length;
  $("#sheetBody").innerHTML =
    '<div class="profile-hero">' +
    '<div class="big" style="background:linear-gradient(150deg,' + S.player.shirt + "," + shade(S.player.shirt, -.3) + ')">' + esc((S.player.name || "Y")[0].toUpperCase()) + "</div>" +
    "<div><h2 style=\"font-size:20px\">" + esc(S.player.name) + "</h2>" +
    '<div class="s" style="font-size:12.5px;color:#7b6f9b;font-weight:800">Level ' + L.lv + " · " + L.into + "/" + L.need + " XP to next</div>" +
    '<div class="energy"><i style="width:' + Math.round(L.into / L.need * 100) + '%"></i></div></div></div>' +
    '<div class="stat-grid">' +
    '<div class="stat"><div class="k">Coins</div><div class="v">' + fmt(S.coins) + "</div></div>" +
    '<div class="stat"><div class="k">Gems</div><div class="v">' + fmt(S.gems) + " ◆</div></div>" +
    '<div class="stat"><div class="k">Energy</div><div class="v">' + Math.round(S.energy) + "%</div></div>" +
    '<div class="stat"><div class="k">Places visited</div><div class="v">' + visited + "/" + PLACE_ORDER.length + "</div></div>" +
    '<div class="stat"><div class="k">Furniture owned</div><div class="v">' + S.owned.length + "</div></div>" +
    '<div class="stat"><div class="k">Items placed</div><div class="v">' + placedCount + "</div></div>" +
    '<div class="stat"><div class="k">Cars</div><div class="v">' + S.cars.length + "</div></div>" +
    '<div class="stat"><div class="k">Waves</div><div class="v">' + S.stats.waves + "</div></div>" +
    '<div class="stat"><div class="k">Dances</div><div class="v">' + S.stats.dances + "</div></div>" +
    '<div class="stat"><div class="k">Drives</div><div class="v">' + S.stats.drives + "</div></div>" +
    '<div class="stat"><div class="k">Messages sent</div><div class="v">' + S.stats.chats + "</div></div>" +
    '<div class="stat"><div class="k">Shifts worked</div><div class="v">' + S.stats.shifts + "</div></div>" +
    "</div>" +
    '<div class="section-t">Energy</div><div class="energy"><i style="width:' + Math.round(S.energy) + '%"></i></div>' +
    '<p class="hint">Everything here is saved on this computer. Use the Closet to change your look and name.</p>';
}

function buildDecorate() {
  /* v2.10.1: only genuinely placeable pieces (a decor render kind)
     belong here — accessories and outfit unlocks are Closet-only
     cosmetics and must never show up as placeable decor. */
  var owned = S.owned.filter(function (id) { var d = itemDef(id); return d && !!d.kind; });
  var wallTab = '<div class="section-t">This place</div>' +
    '<div class="h-row"><span class="sw" style="background:' + (S.walls[S.place] || "#efe6ff") + '"></span>' +
    '<span><span class="t">Wallpaper</span><br><span class="s">' + (S.walls[S.place] ? "Custom" : "Default") + "</span></span>" +
    '<button class="act ghost" id="resetWalls">Reset</button></div>' +
    '<div class="h-row"><span class="sw" style="background:' + (S.floors[S.place] || "#c89b6a") + '"></span>' +
    '<span><span class="t">Floor</span><br><span class="s">' + (S.floors[S.place] ? "Custom" : "Default") + "</span></span>" +
    '<button class="act ghost" id="resetFloors">Reset</button></div>';

  var wallsOwned = ITEMS.filter(function (i) { return i.cat === "wall" && S.owned.indexOf(i.id) >= 0; });
  var floorsOwned = ITEMS.filter(function (i) { return i.cat === "floor" && S.owned.indexOf(i.id) >= 0; });

  var palette = '<div class="section-t">Place furniture</div>';
  if (!owned.length) {
    palette += '<div class="empty"><span class="big">🛍️</span>Nothing to place yet — buy furniture in the Shop, then come back here.</div>';
  } else {
    palette += '<div class="pal" id="pal"></div>';
  }
  var wallPal = "";
  if (wallsOwned.length) {
    wallPal = '<div class="section-t">Wallpaper you own</div><div class="pal" id="wallPal">' +
      wallsOwned.map(function (i) { return '<button data-wall="' + i.id + '" title="' + esc(i.n) + '" style="background:' + i.wall + '"></button>'; }).join("") + "</div>";
  }
  var floorPal = "";
  if (floorsOwned.length) {
    floorPal = '<div class="section-t">Floors you own</div><div class="pal" id="floorPal">' +
      floorsOwned.map(function (i) { return '<button data-floor="' + i.id + '" title="' + esc(i.n) + '" style="background:' + i.floor + '"></button>'; }).join("") + "</div>";
  }
  var placedHere = S.placed[S.place] || [];
  var listed = '<div class="section-t">Placed here (' + placedHere.length + ')</div>';
  if (!placedHere.length) listed += '<div class="empty" style="padding:8px">Nothing placed in ' + esc(PLACES[S.place].name) + " yet.</div>";
  else {
    listed += placedHere.map(function (it, idx) {
      var d = itemDef(it.id);
      return '<div class="h-row"><span class="sw" style="display:grid;place-items:center;background:#f6f1ff;font-size:18px">' + (d ? d.ic : "?") + "</span>" +
        '<span><span class="t">' + esc(d ? d.n : "Item") + '</span><br><span class="s">placed</span></span>' +
        '<button class="act ghost" data-remove="' + idx + '">Remove</button></div>';
    }).join("");
  }

  $("#sheetBody").innerHTML = wallTab + palette + wallPal + floorPal + listed +
    '<p class="hint">Pick an item above, then click the room to drop it. While decorating you can drag placed items to move them, press R to rotate, and drag an item onto the bottom drawer to store it.</p>';

  if (owned.length) {
    $("#pal").innerHTML = owned.map(function (id) {
      var d = itemDef(id);
      return '<button data-pick="' + id + '" title="' + esc(d.n) + '">' + d.ic + "</button>";
    }).join("");
    $$("[data-pick]", $("#pal")).forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.pick;
        editGhost = { id: id, x: .5, y: .7, s: 1, on: true, r: 0 };
        editMode = true;
        $$("#pal button").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        closeSheet();
        $("#btnDecorate").classList.add("on");
        $("#decorBar").hidden = false;
        renderDecorBar();
        toast("Click the room to place it");
      };
    });
  }
  if (wallsOwned.length) {
    $$("[data-wall]", $("#wallPal")).forEach(function (b) {
      b.onclick = function () {
        var d = itemDef(b.dataset.wall);
        if (d) { S.walls[S.place] = d.wall; save(); buildDecorate(); toast("Wallpaper changed"); sfx("pop"); }
      };
    });
  }
  if (floorsOwned.length) {
    $$("[data-floor]", $("#floorPal")).forEach(function (b) {
      b.onclick = function () {
        var d = itemDef(b.dataset.floor);
        if (d) { S.floors[S.place] = d.floor; save(); buildDecorate(); toast("Floor changed"); sfx("pop"); }
      };
    });
  }
  $$("[data-remove]", $("#sheetBody")).forEach(function (b) {
    b.onclick = function () {
      S.placed[S.place].splice(Number(b.dataset.remove), 1);
      save(); buildDecorate(); sfx("click");
    };
  });
  var rw = $("#resetWalls");
  if (rw) rw.onclick = function () { delete S.walls[S.place]; save(); buildDecorate(); };
  var rf = $("#resetFloors");
  if (rf) rf.onclick = function () { delete S.floors[S.place]; save(); buildDecorate(); };
}

/* ---------------- DECORATE MODE (v1.6) ---------------- */
function enterDecorate() {
  editMode = true; editSel = null; editGhost = null;
  $("#btnDecorate").classList.add("on");
  $("#decorBar").hidden = false;
  renderDecorBar();
  toast("Decorating " + PLACES[S.place].name + " — pick an item below 🛋️");
  sfx("click");
}
function exitDecorate() {
  editMode = false; editGhost = null; editSel = null; dragItem = null; dragMoved = false;
  $("#btnDecorate").classList.remove("on");
  var bar = $("#decorBar"); if (bar) bar.hidden = true;
  save();
}
function renderDecorBar() {
  var host = $("#decorItems"); if (!host) return;
  var owned = S.owned.filter(function (id) { var d = itemDef(id); return d && (d.cat === "furniture" || d.cat === "decor" || d.cat === "build"); });
  if (!owned.length) {
    host.innerHTML = '<div class="decor-empty">Nothing to place yet — buy furniture &amp; decor in the Shop 🛍️</div>';
    return;
  }
  var placedHere = S.placed[S.place] || [];
  host.innerHTML = owned.map(function (id) {
    var d = itemDef(id);
    var cnt = 0;
    placedHere.forEach(function (it) { if (it.id === id) cnt++; });
    var on = editGhost && editGhost.id === id;
    return '<button class="decor-chip' + (on ? " on" : "") + '" data-chip="' + id + '"><span class="ic">' + d.ic + "</span>" + esc(d.n) + (cnt ? '<span class="cnt">' + cnt + " here</span>" : "") + "</button>";
  }).join("");
  $$("[data-chip]", host).forEach(function (b) {
    b.onclick = function () {
      editSel = null;
      editGhost = { id: b.dataset.chip, x: player.x, y: player.y, s: 1, on: true, r: 0 };
      renderDecorBar();
      toast("Click the room to drop it — R rotates");
      sfx("click");
    };
  });
}
function rotateHeld() {
  var target = editGhost || editSel;
  if (!target) { toast("Pick an item, or click a placed one first"); return; }
  target.r = ((target.r || 0) + 1) % 4;
  if (!editGhost) save();
  sfx("click");
}
function storeHeld() {
  if (editGhost) { editGhost = null; renderDecorBar(); toast("Put back 📦"); return; }
  if (editSel) {
    var arr = S.placed[S.place] || [];
    var ix = arr.indexOf(editSel);
    if (ix >= 0) arr.splice(ix, 1);
    editSel = null; save(); renderDecorBar();
    toast("Stored back in your inventory 📦"); sfx("pop");
    return;
  }
  toast("Select a placed item first");
}

/* ---------------- WIRING ---------------- */
$$("[data-open]").forEach(function (b) {
  b.onclick = function () { openSheet(b.dataset.open); };
});
$$("[data-go]").forEach(function (b) {
  b.onclick = function () { goTo(b.dataset.go); };
});
$("#arcClose").onclick = closeArcade;
$("#coinPill").onclick = function () { openSheet("bank"); };
$("#gemPill").onclick = function () { openSheet("bank"); };
$("#clockPill").onclick = function () {
  var ph = phaseOf(clockMinutes());
  var w = S.weather ? S.weather.kind : "clear";
  toast("It's " + fmtClock() + " — " + ph + " in BugzVille" + (w === "clear" ? ", clear skies" : w === "rain" ? ", raining 🌧️" : ", snowing ❄️"));
  sfx("click");
};
$("#profileBtn").onclick = function () { openSheet("profile"); };
/* v1.1: the old Actions dock buttons are gone — every action now lives
   in the right-click menus (see the contextmenu handler above). */

$("#soundBtn").onclick = function () {
  sfxOn = !sfxOn;
  this.classList.toggle("off", !sfxOn);
  if (masterGain && actx) masterGain.gain.setTargetAtTime(sfxOn ? volLevel : 0, actx.currentTime, .03);
  if (sfxOn) sfx("pop");
  toast(sfxOn ? "Sound on" : "Sound off");
};
/* volume slider + music start on first interaction (v2.3) */
$("#volSlider").addEventListener("input", function () {
  volLevel = this.value / 100;
  if (masterGain && actx) masterGain.gain.setTargetAtTime(sfxOn ? volLevel : 0, actx.currentTime, .03);
});
document.addEventListener("pointerdown", function () { startMusic(); });
/* test/debug probe for the audio engine state */
window.__bzAudio = {
  mode: function () { return music.mode; },
  playing: function () { return music.on; },
  ctx: function () { return actx ? actx.state : "none"; },
  on: function () { return sfxOn; },
  vol: function () { return masterGain ? Math.round(masterGain.gain.value * 100) / 100 : -1; },
  town: function () { return music.townGain ? Math.round(music.townGain.gain.value * 100) / 100 : -1; },
  club: function () { return music.clubGain ? Math.round(music.clubGain.gain.value * 100) / 100 : -1; },
  counts: function () { return { step: sfxCounts.step, door: sfxCounts.door, ching: sfxCounts.ching }; }
};
/* Photo mode (v2.7): clean capture mode. The camera button hides the
   UI chrome and opens a small capture bar; Capture rasterises the
   stage canvas (with an optional BugzVille frame + watermark) and
   downloads a real PNG. Poses trigger the player's emotes/actions. */
var photoFrame = true, poseIdx = 0;
function setPhotoMode(on) {
  photoMode = on;
  $("#btnPhoto").classList.toggle("on", on);
  document.body.classList.toggle("photo-on", on);
  $("#photoBar").hidden = !on;
  if (on) toast("Photo mode 📷 — Capture saves a real PNG");
}
var POSES = [
  { label: "👋 Wave", fn: function () { wave(); } },
  { label: "💃 Dance", fn: function () { dance(); } },
  { label: "❤️ Love", fn: function () { spawnEmote(player, "❤️"); burst(player.x, player.y - .1, "#ff5c8a", 12); sfx("pop"); } },
  { label: "🪑 Sit", fn: function () { sitAction(); } }
];
function photoPose() {
  var p = POSES[poseIdx % POSES.length]; poseIdx++;
  p.fn();
  toast("Pose: " + p.label);
}
function capturePhoto() {
  var out = document.createElement("canvas");
  out.width = stage.width; out.height = stage.height;
  var octx = out.getContext("2d");
  octx.drawImage(stage, 0, 0);
  if (photoFrame) {
    var u = stage.width / 900, bw = Math.max(10, Math.round(14 * u));
    octx.strokeStyle = "#ffffff"; octx.lineWidth = bw;
    octx.strokeRect(bw / 2, bw / 2, out.width - bw, out.height - bw);
    octx.font = "900 " + Math.round(20 * u) + "px Nunito, sans-serif";
    octx.textAlign = "right";
    octx.shadowColor = "rgba(0,0,0,.45)"; octx.shadowBlur = 6 * u;
    octx.fillStyle = "#ffffff";
    octx.fillText("🪲 BugzVille", out.width - 22 * u, out.height - 20 * u);
  }
  var a = document.createElement("a");
  a.download = "bugzville-photo-" + Date.now() + ".png";
  a.href = out.toDataURL("image/png");
  document.body.appendChild(a); a.click(); a.remove();
  sfx("pop");
  toast("Photo saved 📸");
  return a.href.length;
}
window.__bzPhoto = { capture: capturePhoto, mode: function () { return photoMode; }, set: setPhotoMode };
$("#btnPhoto").onclick = function () { setPhotoMode(!photoMode); };
$("#photoSnap").onclick = capturePhoto;
$("#photoPose").onclick = photoPose;
$("#photoFrameBtn").onclick = function () {
  photoFrame = !photoFrame;
  this.textContent = photoFrame ? "🖼️ Frame: on" : "🖼️ Frame: off";
};
$("#photoExit").onclick = function () { setPhotoMode(false); };
$("#btnZoom").onclick = function () {
  camZoom = camZoom === 1 ? 1.35 : 1;
  this.classList.toggle("on", camZoom !== 1);
  toast(camZoom === 1 ? "Zoom out" : "Zoom in");
};
$("#btnDecorate").onclick = function () {
  if (editMode) { exitDecorate(); toast("Done decorating"); }
  else enterDecorate();
};
$("#btnBuild").onclick = function () {
  if (buildMode) { exitBuild(); toast("Done building"); }
  else enterBuild();
};
$("#buildDone").onclick = function () { exitBuild(); toast("Done building"); };
$("#buildRotate").onclick = function () { buildRot = buildRot ? 0 : 1; sfx("click"); };
$("#decorDone").onclick = function () { exitDecorate(); toast("Done decorating"); };
$("#decorRotate").onclick = function () { rotateHeld(); };
$("#decorStore").onclick = function () { storeHeld(); };
$("#decorWalls").onclick = function () { openSheet("decorate"); };
document.addEventListener("keydown", function (e) {
  if (buildMode) {
    if (e.key === "r" || e.key === "R") buildRot = buildRot ? 0 : 1;
    else if (e.key === "Escape") exitBuild();
    return;
  }
  if (!editMode) return;
  var tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.key === "r" || e.key === "R") rotateHeld();
  else if (e.key === "Delete" || e.key === "Backspace") storeHeld();
  else if (e.key === "Escape") exitDecorate();
});

/* ---------------- CHARACTER CREATOR ---------------- */
var draft = { name: "", skin: SKINS[0], hair: HAIRS[0], shirt: SHIRTS[0], style: "tee", hairStyle: "classic" };
function previewAvatar() {
  var c = $("#previewCanvas");
  if (!c) return;
  var pc = c.getContext("2d");
  var old = ctx;
  /* draw a person onto the preview using a throwaway context by temporarily swapping */
  ctx = pc;
  pc.setTransform(1, 0, 0, 1, 0, 0);
  pc.clearRect(0, 0, c.width, c.height);
  var g = pc.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, "#f3ecff"); g.addColorStop(1, "#ffe4ef");
  pc.fillStyle = g; pc.fillRect(0, 0, c.width, c.height);
  pc.save(); pc.translate(0, 40);
  drawPerson(100, 210, 3.0, { skin: draft.skin, hair: draft.hair, shirt: draft.shirt }, { style: draft.style, hairStyle: draft.hairStyle, shirt: OUTFITS.filter(function (o) { return o.id === draft.style; })[0] ? OUTFITS.filter(function (o) { return o.id === draft.style; })[0].c : draft.shirt });
  pc.restore();
  ctx = old;
}
function swatchRow(hostId, values, key, label) {
  var host = $(hostId);
  if (!host) return;
  host.innerHTML = values.map(function (v) {
    return '<button data-k="' + key + '" data-v="' + v + '" style="background:' + v + '" aria-label="' + label + '"></button>';
  }).join("");
  $$("button", host).forEach(function (b) {
    if (draft[key] === b.dataset.v) b.classList.add("on");
    b.onclick = function () {
      draft[key] = b.dataset.v;
      $$("button", host).forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      previewAvatar();
    };
  });
}
function styleRow() {
  var host = $("#styleRow");
  if (!host) return;
  host.innerHTML = OUTFITS.filter(function (o) { return !o.locked; }).map(function (o) { /* shop outfits aren't starter picks (v2.8) */
    return '<button data-style="' + o.id + '" style="background:' + o.c + ';border-radius:10px" title="' + esc(o.n) + '"></button>';
  }).join("");
  $$("button", host).forEach(function (b) {
    if (draft.style === b.dataset.style) b.classList.add("on");
    b.onclick = function () {
      draft.style = b.dataset.style;
      $$("button", host).forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      previewAvatar();
    };
  });
}
function hairStyleRow() {
  var host = $("#hairStyleRow");
  if (!host) return;
  host.innerHTML = HAIRSTYLES.map(function (h) {
    return '<button data-hs="' + h.id + '" class="' + (draft.hairStyle === h.id ? "on" : "") + '">' + esc(h.n) + "</button>";
  }).join("");
  $$("button", host).forEach(function (b) {
    b.onclick = function () {
      draft.hairStyle = b.dataset.hs;
      $$("button", host).forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      previewAvatar();
    };
  });
}
function showCreator() {
  $("#creator").classList.remove("hide");
  swatchRow("#skinRow", SKINS, "skin", "skin");
  swatchRow("#hairRow", HAIRS, "hair", "hair");
  swatchRow("#shirtRow", SHIRTS, "shirt", "shirt");
  styleRow();
  hairStyleRow();
  previewAvatar();
}
$("#nameInput").addEventListener("input", function () { draft.name = this.value; });
$("#startBtn").onclick = function () {
  var name = ($("#nameInput").value || "").trim().slice(0, 14) || "You";
  S.player.name = name;
  S.player.skin = draft.skin;
  S.player.hair = draft.hair;
  S.player.hairStyle = draft.hairStyle;
  S.player.shirt = draft.shirt;
  S.outfit = draft.style;
  S.started = true;
  save();
  $("#creator").classList.add("hide");
  startGame();
};

/* ---------------- MAIN MENU (v2.10) ---------------- */
/* The menu is the first screen on launch, for new and returning
   players alike. VERSIONS is the in-game changelog — one entry per
   released version, notes condensed from the README version history.
   CREDITS_MD is CREDITS.md embedded verbatim so the LPC sprite
   attributions are readable without leaving the game. */
var VERSIONS = [
  { v: "2.18.0", t: "Detail & Actions", n: "The town gets its finishing touches: flower beds and grass tufts in the Park and the Neighborhood, benches by the Park paths, and a beach umbrella, towel and shells on the sand. And there is more to DO: right-click a park bench (or a café chair) to sit down properly, read the Park and Beach signs, knock on the Neighborhood doors and see who answers (nobody — the town is yours now), and splash in the Park pond or at the edge of the sea. The Café has tables and chairs now, too." },
  { v: "2.17.0", t: "Grid Building", n: "Your home lot in the Neighborhood is now a building plot. Hit Build and the lot lights up as an isometric grid: pick a piece — walls, doors, fences, gates, paths, lamps, signs and furniture too — and click a cell to build it for coins. Click a placed piece to remove it for a full refund. Pieces are solid, so you and Ash path around your walls and fences, and the whole layout saves with your town. The Build button lives in the Neighborhood, next to Decorate." },
  { v: "2.16.0", t: "Building Assets & Furniture", n: "A new Building tab in the Shop stocks real building pieces: wooden, brick and white wall segments, a door, a window wall, a roof piece, picket fence, a garden gate, stone path tiles, a lamp post and a wooden sign — all drawn as game assets in the same style as the furniture. The kitchen counter, bathtub, toilet and dresser join the furniture shelf too. And the pieces are out in the world, not just in the shop: My Home has a picket-fenced front yard with a gate on the path, stone tiles lead to the Park pond, wooden signs mark the Park and the Beach, and a fenced corner appeared at the Beach." },
  { v: "2.15.0", t: "The Whole Town, Isometric", n: "Every last corner of BugzVille now renders in the same isometric projection: Downtown, the Neighborhood, the Park and the Beach are iso diamonds with the storefronts and houses standing as little 3D boxes along the back, trees and lamps planted on the grid, the Park pond and the Beach sea laid into the ground itself. The Bank and the Garage come along too — the Bank keeps its clickable allowance counter, the Garage gains a workbench and a stack of tyres, and your car now parks properly in the iso town. WASD and click-to-move travel in true screen directions outdoors (the v2.8.1 fix, now everywhere), A* pathfinding routes you around buildings, houses, the pond and the sea, and fishing, driving, weather, day/night and photo mode all work on the new ground." },
  { v: "2.14.0", t: "The Quiet Town", n: "The AI townsfolk have moved out — Mia, Leo, Poppy and the whole cast are gone, and so are friendship hearts, gifts to NPCs, house parties and home visitors. The town is being prepped for real players on a future server. Shops are self-serve now: the Pet Shop counter and shelves open the sheet directly, and Café/Market shift orders arrive as tickets at the counter — click one to serve it. Ash stays, of course: he is your dog, and feeding, fetch, stick gifts and collars all work exactly as before. Mia's and Leo's houses stay too, as quiet empty houses with their furniture. Old saves load fine — the old friendship data is simply dropped." },
  { v: "2.13.0", t: "The Pet Shop", n: "Downtown gains a sixth storefront: the Pet Shop, where Poppy minds the counter. Everything in it is for Ash. Gourmet Biscuits (25c) are premium treats — feed him one from his right-click menu for double the bond and XP of a fridge snack. The Fetch Ball (60c) unlocks Throw Ball: Ash chases it down, picks it up and brings it back, +1 bond a fetch (up to 3 a day). And collar colours (40c each — Blue, Green, Purple, Gold) replace his classic red anywhere he goes: town, My Rooms and the Yard all draw the collar he's actually wearing, and red stays free forever. Purchases live in your town save, so an old save just wakes up with the red collar, no ball and an empty treat pocket." },
  { v: "2.12.0", t: "Ash care", n: "Ash has a bond of his own now. Right-click him and Feed Ash — a fridge snack, once per in-game day — or feed him from the My Rooms Kitchen (grab a snack from the fridge, then click Ash to share it). Feeding and petting grow his bond through the same tiers as your town friendships (Friendly, Friend, Best friend), and he does a happy spin with hearts every time he's fed — Best friends get extra sparkle. And now and then, when you arrive somewhere or a new day rolls in, Ash trots up carrying a stick and drops it at your feet for coins or XP — the better your bond, the better the gift. His bond lives in your town save, so it follows you between town and rooms." },
  { v: "2.11.1", t: "Yard photos", n: "The Yard takes photos now. Photo mode's Save photo button used to wave you indoors — the Yard is a CSS scene with no canvas to rasterise — but now the game captures the Yard itself into the same framed BugzVille PNG as the indoor rooms, white border and watermark included. Rain, snow and night shots included, whatever the sky is doing. Nothing else changed: the Yard is still the same CSS scene it always was." },
  { v: "2.11.0", t: "The catch-up release", n: "Everything since the auto-update release, packaged: the main menu (Play / Continue, this Version History, Credits) and the cosmetics patch (accessories measured onto your head, Ash's collar fixed in town and My Rooms, cosmetics out of the Decorate drawers). The Windows installer ships with this release — it is built on a real Windows runner by the repo's GitHub Actions workflow, the route that also delivered the v2.9.0 installer after the local build machine's Wine setup stalled. And this is the first newer release a v2.9.0 install can pull down by itself: if you are reading this on 2.9.0, check for the purple banner." },
  { v: "2.10.1", t: "Cosmetics patch", n: "Accessories sit ON your head now: every Closet wearable (Headphones, Gold Crown, Pixel Shades, Star Halo, Flower Crown, Party Hat, and the rest) was re-anchored to the sprite's actual head — measured off the sprite sheets, for every facing. Ash's red collar got the same treatment in town and My Rooms, where it used to lie across his back like a plank; it hugs his neck now, gold tag and all. My Rooms name tags stopped floating and sit just above each head. And cosmetics are Closet-only: they no longer appear in any Decorate drawer, and if an old save had one placed as decor it is handed back to your Closet, never deleted." },
  { v: "2.10.0", t: "Main menu", n: "The game opens on a main menu now: Play (or Continue, when you already have a character), this Version History browser, and a Credits page for the sprite artists. The version label still comes live from the app itself, never typed by hand." },
  { v: "2.9.0", t: "Auto-update", n: "Packaged builds check the GitHub Releases feed a few seconds after launch, download a newer version quietly in the background, and show a purple 'Restart to update' banner when it is ready. The Windows installer build was deferred (the build machine's Wine setup stalled fetching 32-bit libraries) rather than faked; the portable .exe stays the Windows download and never auto-updates, by design." },
  { v: "2.8.1", t: "WASD that actually walks", n: "Keyboard movement rebuilt: WASD and arrow keys are now held-key velocity movement in screen directions everywhere — press and you move instantly, release and you stop; diagonals are speed-normalized, furniture collision slides instead of sticking, Shift runs, and clicking still takes over with pathfinding. Plus live version labels on the start screen and in the topbar of both pages." },
  { v: "2.8.0", t: "Backlog polish", n: "Ash finally wears his red collar in My Rooms too. The Shop's Style tab grows a Flower Crown and a Party Hat, plus two outfits to unlock — the Golden Gown and the Violet Suit. And the Car Lot gets a second car: the Sunset Convertible." },
  { v: "2.7.0", t: "Photo mode + house parties", n: "The camera button is a real camera: hide the UI, Capture saves an actual PNG with a BugzVille frame and watermark, Pose strikes a pose (Ash sits with you). My Rooms gets a matching Save photo button. And you can throw a party — invite friends you have reached 30 hearts with and they come over, wander, sit on your furniture and compliment your decorating." },
  { v: "2.6.0", t: "The Arcade", n: "Downtown gains a fifth storefront, the Arcade: a neon iso room lined with glowing cabinets. Whack-a-Bug (golden beetles worth triple), Memory Match (six pairs against the clock) and Coin Catcher (grab coins, dodge boots) pay coins plus Arcade Tickets, and the Prize Counter trades tickets for exclusives — Pixel Shades, a Star Halo, a Retro Cabinet, a Bug Plush and a Champion Trophy. Plus a daily quest for your first game of the day." },
  { v: "2.5.0", t: "Day & night + weather", n: "BugzVille keeps time: a town clock (a full day in about ten real minutes, saved with your game) rolls through morning, day, golden hour and night — crescent moon, streetlamps, lit windows, a glowing Club sign, warm lamp pools indoors. Townies keep schedules: most head home at night, the Club gets busier. Weather fronts roll through on their own — clear, rain (streaks, puddles, a soft rain loop) and snow — and the Yard in My Rooms shares the same sky." },
  { v: "2.4.0", t: "Isometric room engine", n: "My Rooms grew up: the Living Room, Bedroom and Kitchen render on a real isometric canvas engine (the Yard keeps the classic scene). Furniture is true iso blocks with footprints and height — bookshelves you can walk behind. Edit Room is grid-based: green/red ghost preview, click to place, drag to move, rotate in 90° steps, drag back to store. Old layouts migrate onto the grid. Lighting got moodier too: window light shaft with drifting dust, lamp and stove glow, soft shadows, a sparkle when you set a piece down." },
  { v: "2.3.0", t: "Sound pass", n: "BugzVille has music, all synthesized live with WebAudio (no audio files): a calm town theme drifts under the town, and the Club crossfades to a dance groove with kick, hats and bass. A volume slider joins the mute button. Footsteps change with the ground — grass, sand, wood, tile — doors chime, and the register goes ka-ching when you buy, sell your catch, trade gems or collect your allowance." },
  { v: "2.2.0", t: "NPC friendships & gifts", n: "Everyone in town keeps a friendship score with you: saying hi, waving back and giving gifts earn hearts. Right-click anyone and Give a gift to hand over a fish from your catch bag or a piece of decor — everyone has favourites that earn double. Tiers run New face → Friendly → Friend → Best friend, and at 30 hearts Friends drop by My Home now and then, leaving coins or a fish by the door." },
  { v: "2.1.0", t: "Alive Town polish", n: "The town breathes: butterflies drift around the Park, birds cross the sky, steam curls over the Café counter, the Club's disco ball sweeps two coloured beams, and sunlight shimmers on the Beach sea and the Park pond. Character shadows became soft gradients — and Ash got his red collar back, drawn as a tracked overlay with a little gold tag." },
  { v: "2.0.1", t: "My Rooms toolbar fix", n: "The rooms scene toolbar is now three stacked pill groups (actions / themes / rooms) that wrap independently, so nothing overlaps or slides away and every pill centres its label — verified at 1280×800 and 1000×700, all 15 pills visible and clickable." },
  { v: "2.0.0", t: "My Rooms joins the sprite era", n: "Jake, Mia, Leo and Ash in My Rooms are now the same LPC pixel sprites as town, reusing the exact same sprite sheets: Mia and Leo wear their town looks, Ash is the town dog, and Jake keeps your town skin and hair while his shirt follows the rooms Wardrobe. Click-to-move plays a real walk cycle. If a sheet ever fails to load, the old CSS figures quietly stay instead." },
  { v: "1.9.0", t: "Real LPC pixel sprites", n: "The code-drawn people are gone: everyone in town is a proper Liberated Pixel Cup pixel character with direction-aware walk cycles and a real sit pose, built from layered paper-doll art. The Closet drives the sprites — skin tone picks the body, hair style and colour pick the hair, outfit picks the clothes. Ash is a real sprite too (bluecarrot16's LPC dog, recoloured black-and-tan). Full artist credits live in CREDITS.md and the in-game Credits page." },
  { v: "1.8.0", t: "Living townies & the Bank counter", n: "NPCs have little routines: they stroll between the Downtown storefronts, claim free sofas and chairs and actually sit on them, wave when you wander past, and sometimes walk over when you say hi. The Bank grew a counter — click it to collect your daily allowance (150–400 coins, the same daily claim as the Bank sheet, no double-dipping)." },
  { v: "1.7.0", t: "Closet, bubbles & emotes", n: "Six hair styles (Classic, Long, Ponytail, Top Bun, Mohawk, Bald) in the creator and the Closet, plus a Shop Style tab selling accessories you equip in the Closet and wear everywhere. Speech became per-character: canvas bubbles follow whoever is talking. And emotes float — Wave pops 👋s over you and your neighbours, and right-clicking anyone offers Love, Dance together and Laugh." },
  { v: "1.6.0", t: "Decorate mode, for real", n: "The Decorate button opens a proper decorating mode in town: a bottom inventory drawer with everything you own, click-to-drop placement, drag to move, R / Rotate through 4 facings, and drag-to-drawer (or Store) to put things away. Wallpaper and floors live in the drawer too. My Rooms gets the same treatment — shop purchases land in a real inventory and Edit Room places, drags, rotates and stores pieces per room." },
  { v: "1.5.0", t: "Isometric interiors", n: "My Home, Mia's and Leo's houses, the Café, the Market and the Club become 2.5D isometric rooms: diamond-tile checker floors, two back walls, per-place wall dressing. Click-to-move pathfinds around furniture (A* over a room grid), NPCs path too, and Ash steers around furniture to stay by your side. Outdoor places, the Garage and the Bank keep the classic view." },
  { v: "1.4.0", t: "Renamed to BugzVille", n: "Jacob picked a new name (2026-12-15): the game formerly known as YoWorld/YoVille is now BugzVille everywhere it shows — window title, town and rooms branding, welcome text, this repo. Internal save keys and the app ID were deliberately left unchanged, so existing saved games carry over untouched." },
  { v: "1.3.0", t: "Two new room themes", n: "My Rooms grows to seven themes: Beach House (sandy walls, aqua sky, striped beach rug, coral sofa, beach umbrella) and Cozy Cabin (log walls, night-forest window, plaid rug, wood stove with a real flickering fire). Both work in every room, Kitchen fridge included." },
  { v: "1.2.0", t: "Real houses on the street", n: "Three Neighborhood houses get name plates and working doors: Your House, Mia's House and Leo's House. Click (or right-click → Go inside) to visit — Mia and Leo are home when you drop by, their places seeded with furniture, and you can chat with them like any town friend." },
  { v: "1.1.0", t: "Point-and-click world", n: "The Actions dock buttons are gone; the world is the interface now, Club Penguin style. Right-click anything for a menu: people (Say hi / Serve order), Ash (Pet), placed furniture (Use), buildings (Go inside), or yourself and the ground (Walk here, Wave, Dance, Sit, Sleep, plus context actions like Fish, Sell catch, Work a shift, Drive). Downtown gains four real storefront buildings — Café, Market, Bank, Club." },
  { v: "1.0.0", t: "Jobs", n: "A Work action in the town dock: at the Café or the Market, start a 30-second shift — customers get order markers and call out their orders; tap them to serve (+8 coins, +2 XP) before the order expires. Shift pay is 25 coins plus 5 per serve. Leaving quits the shift, and each workplace has a 2-minute cooldown." },
  { v: "0.9.0", t: "The Kitchen", n: "My Rooms gains a fourth room with a tile floor: a fridge, a stove and a breakfast table, styled per theme. Click the fridge for a random snack (+2 XP) while Mia or Leo comments; click the stove to cook a random dish for +10–20 coins and +8 XP, with a one-minute cooldown saved with the game." },
  { v: "0.8.0", t: "Gone fishing", n: "A Fish action in the dock: cast at the Beach (into the sea) or the Park (new fishing pond), wait for a bite, and reel in anything from an Old Boot (1 coin) to a Golden Koi (90 coins). Catches collect in a saved catch bag; Sell at the Market turns the whole bag into coins — into the shared wallet, so fishing money spends in your rooms too." },
  { v: "0.7.0", t: "Ash by your side", n: "Ash the dog is now your companion in town: black-and-tan with a red collar and a wagging tail, he trots behind you through every place, settles when you stop, sits beside you when you sit, and comes along when you travel. Click him for a bark, hearts and +2 XP. The wandering NPC who used to share his name now goes by Asher." },
  { v: "0.6.0", t: "One wallet + Christmas", n: "Town and My Rooms now spend from the same coin purse — a shared wallet save both games read on load and write on every save; earn in town, spend in your rooms, and back. Plus Christmas in town: falling snow on every outdoor place (not the beach), snow settling on the ground, and a big twinkling Christmas tree in Downtown." },
  { v: "0.5.0", t: "The merge", n: "Copilot's YoVille town game (10 places — Downtown, Houses, My Home, Garage, Market, Bank, Park, Beach, Café, Club — walking, cars, shops, quests, saving) and the YoWorld room game ship as ONE app. The town is the front door; the dock's My Rooms button opens the room game, and its Town button brings you back. A merge fix put game.js, home.html and rooms.css into the Electron build file list — without them the packaged app would have shipped broken." }
];
var CREDITS_MD = "# Sprite Credits\n\nBugzVille v1.9 draws its people and Ash from **Liberated Pixel Cup (LPC)** pixel art.\nThe layered sheets live in `assets/lpc/` and were generated from the Universal LPC\nSpritesheet Character Generator sources, palette-remapped to BugzVille's own colours.\n\nSource: https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator\n(credit data below is taken from that project's CREDITS.csv for exactly the files used).\n\nLicences are a mix of **OGA-BY 3.0**, **CC-BY-SA 3.0**, **GPL 3.0** (and CC0 where noted).\nOGA-BY / CC-BY require this attribution; CC-BY-SA / GPL apply to the sprite artwork as\nnoted per item.\n\n## Universal LPC assets used\n\n### Body — male\n- Files: `spritesheets/body/bodies/male/` (walk + sit sheets)\n- Artists: bluecarrot16, JaidynReiman, Benjamin K. Smith (BenCreating), Evert, Eliza Wyatt (ElizaWy), TheraHedwig, MuffinElZangano, Durrani, Johannes Sjölund (wulax), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Body — female\n- Files: `spritesheets/body/bodies/female/` (walk + sit sheets)\n- Artists: Benjamin K. Smith (BenCreating), bluecarrot16, TheraHedwig, Evert, MuffinElZangano, Durrani, Pierre Vigier (pvigier), ElizaWy, Matthew Krohn (makrohn), Johannes Sjölund (wulax), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Head — human male\n- Files: `spritesheets/head/heads/human/male/` (walk + sit sheets)\n- Artists: bluecarrot16, Benjamin K. Smith (BenCreating), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Head — human female\n- Files: `spritesheets/head/heads/human/female/` (walk + sit sheets)\n- Artists: bluecarrot16, Benjamin K. Smith (BenCreating), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/\n\n### Hair — plain (Closet \"Classic\")\n- Files: `spritesheets/hair/plain/adult/` (walk + sit sheets)\n- Artists: JaidynReiman, Manuel Riecke (MrBeast), Joe White\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Hair — long\n- Files: `spritesheets/hair/long/adult/` (walk + sit sheets)\n- Artists: JaidynReiman, Manuel Riecke (MrBeast)\n- Licences: CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Hair — ponytail (back + front layers)\n- Files: `spritesheets/hair/ponytail/adult/` (walk + sit sheets)\n- Artists: JaidynReiman, Manuel Riecke (MrBeast)\n- Licences: CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Hair — bangs bun (Closet \"Top Bun\")\n- Files: `spritesheets/hair/bangs_bun/adult/` (walk + sit sheets)\n- Artists: ElizaWy, bluecarrot16\n- Licences: CC0\n- Source: https://opengameart.org/content/lpc-hair\n\n### Hair — longhawk (Closet \"Mohawk\")\n- Files: `spritesheets/hair/longhawk/adult/` (walk + sit sheets)\n- Artists: JaidynReiman, Manuel Riecke (MrBeast)\n- Licences: CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### T-shirt — male\n- Files: `spritesheets/torso/clothes/shortsleeve/tshirt/male/` (walk + sit sheets)\n- Artists: ElizaWy, JaidynReiman, Stephen Challener (Redshrike), Johannes Sjölund (wulax)\n- Licences: OGA-BY 3.0\n- Source: https://opengameart.org/content/lpc-revised-character-basics\n\n### T-shirt — female\n- Files: `spritesheets/torso/clothes/shortsleeve/tshirt/female/` (walk + sit sheets)\n- Artists: ElizaWy, JaidynReiman, Stephen Challener (Redshrike), Johannes Sjölund (wulax)\n- Licences: OGA-BY 3.0\n- Source: https://opengameart.org/content/lpc-revised-character-basics\n\n### Long-sleeve top — male (hoodie / denim / PJs / female suit)\n- Files: `spritesheets/torso/clothes/longsleeve/longsleeve/male/` (walk + sit sheets)\n- Artists: JaidynReiman, Johannes Sjölund (wulax)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/lpc-medieval-fantasy-character-sprites\n\n### Long-sleeve top — female (hoodie / denim / PJs)\n- Files: `spritesheets/torso/clothes/longsleeve/longsleeve/female/` (walk + sit sheets)\n- Artists: bluecarrot16, ElizaWy, JaidynReiman, Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Formal suit top — male\n- Files: `spritesheets/torso/clothes/longsleeve/formal/male/` (walk + sit sheets)\n- Artists: bluecarrot16, Thane Brimhall (pennomi), laetissima, Stephen Challener (Redshrike), Johannes Sjölund (wulax)\n- Licences: CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/lpc-medieval-fantasy-character-sprites\n\n### Sleeveless top — male (swim)\n- Files: `spritesheets/torso/clothes/sleeveless/sleeveless/male/` (walk + sit sheets)\n- Artists: bluecarrot16, Matthew Krohn (makrohn), JaidynReiman, Marcel van de Steeg (MadMarcel), Nila122, Johannes Sjölund (wulax), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/lpc-female-orcogregoblintroll-base-walkcycle\n\n### Sleeveless top — female (swim)\n- Files: `spritesheets/torso/clothes/sleeveless/sleeveless/female/` (walk + sit sheets)\n- Artists: ElizaWy, JaidynReiman, Matthew Krohn (makrohn), Marcel van de Steeg (MadMarcel), Stephen Challener (Redshrike), Johannes Sjölund (wulax)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/lpc-female-orcogregoblintroll-base-walkcycle\n\n### Slit dress — female\n- Files: `spritesheets/dress/slit/female/` (walk + sit sheets)\n- Artists: Nila122, ElizaWy, bluecarrot16\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 2.0, GPL 3.0\n- Source: https://opengameart.org/content/lpc-clothes-and-hair\n\n### Pants — male\n- Files: `spritesheets/legs/pants/male/` (walk + sit sheets)\n- Artists: bluecarrot16, JaidynReiman, ElizaWy, Matthew Krohn (makrohn), Johannes Sjölund (wulax), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, GPL 3.0, CC-BY-SA 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Pants — female (thin)\n- Files: `spritesheets/legs/pants/thin/` (walk + sit sheets)\n- Artists: bluecarrot16, JaidynReiman, ElizaWy, Joe White, Matthew Krohn (makrohn), Johannes Sjölund (wulax), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, GPL 3.0, CC-BY-SA 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Formal trousers — male\n- Files: `spritesheets/legs/formal/male/` (walk + sit sheets)\n- Artists: bluecarrot16, JaidynReiman, ElizaWy, Johannes Sjölund (wulax), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Formal trousers — female (thin)\n- Files: `spritesheets/legs/formal/thin/` (walk + sit sheets)\n- Artists: bluecarrot16, JaidynReiman, ElizaWy, Johannes Sjölund (wulax), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles\n\n### Shorts — male\n- Files: `spritesheets/legs/shorts/shorts/male/` (walk + sit sheets)\n- Artists: JaidynReiman, ElizaWy, Bluecarrot16, Johannes Sjölund (wulax), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0, GPL 3.0\n- Source: https://github.com/ElizaWy/LPC/tree/main/Characters/Clothing\n\n### Shorts — female (thin)\n- Files: `spritesheets/legs/shorts/shorts/thin/` (walk + sit sheets)\n- Artists: ElizaWy, JaidynReiman, Johannes Sjölund (wulax), Stephen Challener (Redshrike)\n- Licences: OGA-BY 3.0\n- Source: https://github.com/ElizaWy/LPC/tree/main/Characters/Clothing\n\n### Shoes — male\n- Files: `spritesheets/feet/shoes/basic/male/` (walk + sit sheets)\n- Artists: JaidynReiman, bluecarrot16, Johannes Sjölund (wulax)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/lpc-medieval-fantasy-character-sprites\n\n### Shoes — female (thin)\n- Files: `spritesheets/feet/shoes/basic/thin/` (walk + sit sheets)\n- Artists: JaidynReiman, Joe White, Johannes Sjölund (wulax)\n- Licences: OGA-BY 3.0, CC-BY-SA 3.0, GPL 3.0\n- Source: https://opengameart.org/content/lpc-medieval-fantasy-character-sprites\n\n## Ash the dog\n\n- File: `dog.png` from **[LPC] Cats and Dogs** by **bluecarrot16** (recoloured black-and-tan for Ash)\n- Licences: CC-BY 3.0 / GPL 3.0 / GPL 2.0 / OGA-BY 3.0\n- Source: https://opengameart.org/content/lpc-cats-and-dogs\n\n## Palette definitions\n\n- ULPC palette ramps (body / hair / cloth) from the same generator project, used to\n  recolour the base sheets to BugzVille's SKINS / HAIRS / SHIRTS colours.\n";

/* tiny markdown renderer — just enough for CREDITS.md (headings,
   bold, code, links, bullet lists), everything escaped first */
function mdLite(md) {
  var escHtml = function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
  var inline = function (s) {
    s = escHtml(s);
    s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    return s;
  };
  var out = [], inList = false;
  function closeList() { if (inList) { out.push("</ul>"); inList = false; } }
  String(md).split("\n").forEach(function (line) {
    var t = line.trim();
    if (/^###\s/.test(t)) { closeList(); out.push("<h4>" + inline(t.slice(4)) + "</h4>"); }
    else if (/^##\s/.test(t)) { closeList(); out.push("<h3>" + inline(t.slice(3)) + "</h3>"); }
    else if (/^#\s/.test(t)) { closeList(); out.push("<h2>" + inline(t.slice(2)) + "</h2>"); }
    else if (/^-\s/.test(t)) { if (!inList) { out.push("<ul>"); inList = true; } out.push("<li>" + inline(t.slice(2)) + "</li>"); }
    else if (t === "") { closeList(); }
    else { closeList(); out.push("<p>" + inline(t) + "</p>"); }
  });
  closeList();
  return out.join("");
}

function menuView(name) {
  $("#menuMain").hidden = name !== "main";
  $("#menuHistoryView").hidden = name !== "history";
  $("#menuCreditsView").hidden = name !== "credits";
}
function showMenu() {
  $("#menu").classList.remove("hide");
  menuView("main");
}
$("#menuPlay").onclick = function () {
  $("#menu").classList.add("hide");
  if (hadSave) {
    $("#creator").classList.add("hide");
    startGame();
  } else {
    showCreator();
  }
};
$("#menuHistory").onclick = function () { menuView("history"); };
$("#menuCredits").onclick = function () { menuView("credits"); };
$$("[data-menu-back]").forEach(function (b) { b.onclick = function () { menuView("main"); }; });
$("#creatorBack").onclick = function () {
  $("#creator").classList.add("hide");
  showMenu();
};
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  var c = $("#creator");
  if (c && !c.classList.contains("hide") && $("#app").hidden) {
    c.classList.add("hide");
    showMenu();
  }
});
(function buildVersionHistory() {
  var sel = $("#verSelect");
  if (!sel) return;
  sel.innerHTML = VERSIONS.map(function (e) {
    return '<option value="' + e.v + '">v' + e.v + " — " + esc(e.t) + "</option>";
  }).join("");
  var show = function () {
    var e = VERSIONS[0];
    VERSIONS.forEach(function (x) { if (x.v === sel.value) e = x; });
    $("#verNotes").innerHTML = "<h3>v" + e.v + " — " + esc(e.t) + "</h3><p>" + esc(e.n) + "</p>";
  };
  sel.onchange = show;
  show();
})();
$("#creditsBody").innerHTML = mdLite(CREDITS_MD);

/* ---------------- BOOT ---------------- */
/* version labels (v2.8.1): always the LIVE app version — from the
   Electron preload (app.getVersion() in main), falling back to
   package.json when running in a plain browser. Never hard-coded. */
function fillVersionLabels() {
  var apply = function (ver) {
    if (!ver) return;
    $$("[data-ver]").forEach(function (el) { el.textContent = " · v" + ver; });
    $$("[data-ver-full]").forEach(function (el) { el.textContent = "BugzVille v" + ver; });
  };
  if (window.yoworldApp && window.yoworldApp.version) apply(window.yoworldApp.version);
  else if (window.fetch) fetch("package.json").then(function (r) { return r.json(); }).then(function (j) { apply(j.version); }).catch(function () {});
}
fillVersionLabels();
/* auto-update notice (v2.9.0): main checks the GitHub Releases feed
   and downloads in the background; when a build is ready, offer the
   restart here. The incoming version is named in the banner. */
if (window.yoworldApp && window.yoworldApp.onUpdate) {
  window.yoworldApp.onUpdate(function (u) {
    if (!u) return;
    if (u.state === "available") toast("⬆️ Update v" + u.version + " downloading…");
    else if (u.state === "downloaded") {
      var b = $("#updateBanner"), t = $("#updateText");
      if (b && t) { t.textContent = "⬆️ v" + u.version + " is ready — "; b.hidden = false; }
    }
  });
  var ubBtn = $("#updateBtn");
  if (ubBtn) ubBtn.onclick = function () { if (window.yoworldApp.installUpdate) window.yoworldApp.installUpdate(); };
}
lpcPreload();
function startGame() {
  $("#app").hidden = false;
  resize();
  rollDay();
  ensureWeather(); /* a weather front is always rolling (v2.5) */
  lastPhase = phaseOf(clockMinutes());
  updateHud();
  renderQuestMini();
  goTo(S.place);
  chatLine("Town", "Welcome to BugzVille, " + S.player.name + "! Click to walk — and right-click anything (buildings, furniture, Ash, even yourself) for actions. Try walking into the Café downtown!", true);
  chatLine("Town", "Try the Shop for furniture, the Car lot for wheels, and the Bank for your daily bonus.", true);
  if (!loopRunning) { loopRunning = true; lastT = performance.now(); requestAnimationFrame(draw); }
}

var hadSave = load();
/* v2.10: the main menu is always the first screen. Play starts a new
   character in the creator; with a save the button reads Continue
   and walks straight into town. The creator stays hidden until then. */
$("#creator").classList.add("hide");
$("#menuPlay").textContent = hadSave ? "▶ Continue" : "▶ Play";
showMenu();
window.addEventListener("beforeunload", function () {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    localStorage.setItem("yoworld-wallet", JSON.stringify({ coins: S.coins }));
  } catch (e) {}
});
})();
