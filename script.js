const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const room = $("#room");
const avatar = $("#avatar");
const coinCount = $("#coinCount");
const toast = $("#toast");
const chatBubble = $("#chatBubble");
const shopDrawer = $("#shopDrawer");
const backdrop = $("#backdrop");
let save = {};
try { save = JSON.parse(localStorage.getItem("yoworld-save") || "{}"); } catch {}
let coins = Number.isFinite(save.coins) ? save.coins : 1240;
/* shared wallet (v0.6): town and My Rooms use ONE coin purse */
try {
  const w = JSON.parse(localStorage.getItem("yoworld-wallet") || "null");
  if (w && Number.isFinite(w.coins)) coins = w.coins;
} catch {}
let editMode = false;
/* v1.6: decorate inventory + placed decor (new fields in the same save) */
let inv = Array.isArray(save.inv) ? save.inv.slice() : [];
let decor = Array.isArray(save.decor) ? save.decor : [];
/* v2.10.1: cosmetics are Closet-only — they live in the town save and
   must never appear as room decor. Any stowaway found in the rooms
   inventory/decor is handed back: credited to the town save's owned
   list when one exists, otherwise held in this save (heldCosmetics)
   until it can be. Never deleted. */
const ROOM_COSMETICS = { "Pixel Shades": "acc-pixel", "Star Halo": "acc-halo", "Bug Cap": "acc-cap", "Hair Bow": "acc-bow", "Sun Shades": "acc-shades", "Headphones": "acc-phones", "Star Shades": "acc-star", "Gold Crown": "acc-crown", "Flower Crown": "acc-flower", "Party Hat": "acc-party", "Golden Gown": "outfit-gown", "Violet Suit": "outfit-vsuit" };
let heldCosmetics = Array.isArray(save.heldCosmetics) ? save.heldCosmetics.slice() : [];
{
  let foundCosmetic = false;
  const pullCosmetics = (list, isDecor) => list.filter((entry) => {
    const name = isDecor ? (entry && entry.item) : entry;
    if (name && ROOM_COSMETICS[name]) { foundCosmetic = true; if (!heldCosmetics.includes(name)) heldCosmetics.push(name); return false; }
    return true;
  });
  inv = pullCosmetics(inv, false);
  decor = pullCosmetics(decor, true);
  if (heldCosmetics.length) {
    try {
      const t = JSON.parse(localStorage.getItem("yoville-save-v1") || "null");
      if (t && Array.isArray(t.owned)) {
        heldCosmetics.forEach((n) => { const id = ROOM_COSMETICS[n]; if (id && !t.owned.includes(id)) t.owned.push(id); });
        localStorage.setItem("yoville-save-v1", JSON.stringify(t));
        heldCosmetics = [];
      }
    } catch {}
  }
  if (foundCosmetic) setTimeout(() => persist(), 0);
}
let currentRoomName = "living";
let pendingInv = null;
let selDecor = null;
/* v2.4: iso room layouts live in their own field of the same save */
let isoSave = (save.iso && typeof save.iso === "object") ? save.iso : null;
const ITEM_ICONS = { "Potted Palm": "🪴", "Cozy Chair": "🪑", "Happy Lamp": "💡", "Beach Poster": "🖼️", "Telescope": "🔭", "Bookshelf": "📚", "Gaming Desk": "🖥️", "Christmas Tree": "🎄" };
let questCount = Number.isFinite(save.quest) ? save.quest : 0;
let visitedThemes = new Set(save.visited || []);
let questRewarded = !!save.rewarded;
let currentTheme = "galaxy";
let outfit = Number.isFinite(save.outfit) ? save.outfit : 0;
let xp = Number.isFinite(save.xp) ? save.xp : 0;
let bonusDate = save.bonusDate || "";
let lastCook = save.lastCook || 0;
function level() { return 12 + Math.floor(xp / 100); }
function gainXP(amount, why) {
  const before = level();
  xp += amount;
  const badge = $(".level");
  if (badge) badge.textContent = level();
  if (level() > before) showToast(`Level up! You are now level ${level()} 🎉`);
  persist();
}
coinCount.textContent = formatCoins(coins);
{ const badge = $(".level"); if (badge) badge.textContent = level(); }
function persist() {
  try {
    localStorage.setItem("yoworld-save", JSON.stringify({ coins, quest: questCount, visited: [...visitedThemes], rewarded: questRewarded, outfit, xp, bonusDate, lastCook, inv, decor, iso: isoSave, heldCosmetics }));
    localStorage.setItem("yoworld-wallet", JSON.stringify({ coins }));
    localStorage.setItem("yoworld-theme", currentTheme);
  } catch {}
}
function updateQuest() {
  questCount = Math.max(questCount, visitedThemes.size);
  questCount = Math.min(5, questCount);
  $("#questText").textContent = `${questCount}/5`;
  $("#questProgress").style.width = `${questCount * 20}%`;
  if (questCount >= 5 && !questRewarded) {
    questRewarded = true;
    coins += 150;
    coinCount.textContent = formatCoins(coins);
    showToast("Daily quest complete! +150 coins 🎉");
  }
  persist();
}
let audioContext = null;
let ambienceGain = null;

function setAmbience(enabled) {
  if (enabled) {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      ambienceGain = audioContext.createGain();
      ambienceGain.gain.value = 0.018;
      ambienceGain.connect(audioContext.destination);

      [261.63, 329.63, 392.00].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.value = 0.15 / (index + 1);
        oscillator.connect(gain);
        gain.connect(ambienceGain);
        oscillator.start();
      });
    }
    audioContext.resume();
  } else if (audioContext) {
    audioContext.suspend();
  }
}

let soundEnabled = false;
$("#soundToggle").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  setAmbience(soundEnabled);
  showToast(soundEnabled ? "Room ambience on" : "Room ambience off");
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

function formatCoins(value) {
  return value.toLocaleString("en-US");
}

room.addEventListener("click", (event) => {
  if (typeof isoHandlesRoom === "function" && isoHandlesRoom()) return; /* v2.4: the iso canvas owns clicks in indoor rooms */
  if (editMode) {
    /* v1.6: with an inventory item in hand, a room click places it */
    if (pendingInv && ROOM_COSMETICS[pendingInv]) { pendingInv = null; showToast("That's a Closet cosmetic — it can't be placed as decor"); return; } /* v2.10.1 */
    if (pendingInv && !event.target.closest(".decor-piece")) {
      const rect = room.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      const ix = inv.indexOf(pendingInv);
      if (ix >= 0) inv.splice(ix, 1);
      decor.push({ item: pendingInv, icon: ITEM_ICONS[pendingInv] || "🎁", x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, r: 0, room: currentRoomName });
      pendingInv = null;
      persist(); renderDecor(); renderDecorChips();
      showToast("Placed! Drag it to move it, Rotate to turn it");
    }
    return;
  }
  if (event.target.closest(".furniture") || event.target.closest(".npc") || event.target.closest(".avatar") || event.target.closest(".decor-piece")) return;
  const rect = room.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  if (y > 34 && y < 88) {
    jakeWalkTo(Math.max(10, Math.min(86, x))); /* v2.0: LPC walk cycle + facing */
    avatar.style.setProperty("--x", `${Math.max(10, Math.min(86, x))}%`);
    avatar.style.setProperty("--y", `${Math.max(48, Math.min(78, y))}%`);
    avatar.classList.add("walking");
    setTimeout(() => avatar.classList.remove("walking"), 650);
  }
});

$("#npc").addEventListener("click", (event) => {
  event.stopPropagation();
  const lines = ["Hi Jake! Ready for an adventure?", "I found the cutest lamp today.", "Let's decorate this place together!"];
  const line = lines[Math.floor(Math.random() * lines.length)];
  chatBubble.textContent = line;
  chatBubble.classList.add("show");
  clearTimeout(chatBubble.timer);
  chatBubble.timer = setTimeout(() => chatBubble.classList.remove("show"), 2600);
});

$("#chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#chatInput");
  const text = input.value.trim();
  if (!text) return;
  const message = document.createElement("div");
  message.className = "chat-message";
  message.innerHTML = `<div class="chat-avatar" style="background:#82b9a7">J</div><div><strong>Jake</strong><p></p></div>`;
  $("p", message).textContent = text;
  $("#chatFeed").append(message);
  $("#chatFeed").scrollTop = $("#chatFeed").scrollHeight;
  input.value = "";
  gainXP(2);
  setTimeout(() => {
    const replies = [
      ["Mia", "mia", "That sounds fun! 💛"],
      ["Leo", "leo", "Yo, for real!"],
      ["Mia", "mia", "Come check out the yard later! 🌳"],
      ["Leo", "leo", "Ash agrees, he told me. 🐾"],
    ];
    const [name, cls, text] = replies[Math.floor(Math.random() * replies.length)];
    const reply = document.createElement("div");
    reply.className = "chat-message";
    reply.innerHTML = `<div class="chat-avatar ${cls}">${name[0]}</div><div><strong></strong><p></p></div>`;
    $("strong", reply).textContent = name;
    $("p", reply).textContent = text;
    $("#chatFeed").append(reply);
    $("#chatFeed").scrollTop = $("#chatFeed").scrollHeight;
  }, 900);
});

$$("[data-right-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    $$("[data-right-tab]").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    const activity = tab.dataset.rightTab === "activity";
    $("#chatFeed").hidden = activity;
    $("#activityFeed").hidden = !activity;
  });
});

function openShop() {
  shopDrawer.classList.add("open");
  shopDrawer.setAttribute("aria-hidden", "false");
  backdrop.classList.add("show");
}

function closeShop() {
  shopDrawer.classList.remove("open");
  shopDrawer.setAttribute("aria-hidden", "true");
  backdrop.classList.remove("show");
}

$$(".nav-item").forEach((item) => {
  item.addEventListener("click", () => {
    $$(".nav-item").forEach((nav) => nav.classList.remove("active"));
    item.classList.add("active");
    if (item.dataset.panel === "shop") openShop();
    else if (item.dataset.panel === "wardrobe") {
      avatar.classList.remove(`outfit-${outfit}`);
      outfit = (outfit + 1) % OUTFITS.length;
      if (outfit) avatar.classList.add(`outfit-${outfit}`);
      applyJakeOutfit(); /* v2.0: swap Jake's LPC shirt to match */
      persist();
      showToast(`Outfit: ${OUTFITS[outfit]}`);
    }
    else if (item.dataset.panel === "friends") openFriends();
  });
});

$("#closeShop").addEventListener("click", closeShop);
backdrop.addEventListener("click", () => { closeShop(); closeFriends(); });

$("#editButton").addEventListener("click", () => {
  editMode = !editMode;
  room.classList.toggle("edit-mode", editMode);
  $("#editButton").innerHTML = editMode
    ? '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg> Done'
    : '<svg viewBox="0 0 24 24"><path d="M4 20h4l11-11-4-4L4 16v4Zm9-13 4 4" /></svg> Edit Room';
  const drawer = $("#decorDrawer");
  if (drawer) drawer.hidden = !editMode;
  if (editMode) { renderDecorChips(); showToast("Decorating — pick an item from the drawer below"); }
  else { pendingInv = null; selDecor = null; if (typeof isoEditReset === "function") isoEditReset(); renderDecor(); showToast("Room saved"); }
});

/* ===== v1.6: decorate drawer — inventory, drag, rotate, store ===== */
function renderDecorChips() {
  const host = $("#decorChips");
  if (!host) return;
  if (!inv.length) {
    host.innerHTML = '<div class="decor-empty">Your inventory is empty — buy something in the Shop and it lands here 🛍️</div>';
    return;
  }
  const counts = {};
  inv.forEach((name) => { if (!ROOM_COSMETICS[name]) counts[name] = (counts[name] || 0) + 1; }); /* v2.10.1: cosmetics never render as chips */
  host.innerHTML = "";
  Object.keys(counts).forEach((name) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "decor-chip" + (pendingInv === name ? " on" : "");
    b.innerHTML = `<span class="ic">${ITEM_ICONS[name] || "🎁"}</span>${name}<span class="cnt">${counts[name]}</span>`;
    b.addEventListener("click", () => {
      pendingInv = pendingInv === name ? null : name;
      renderDecorChips();
      if (pendingInv) showToast(`Tap the room to place the ${name}`);
    });
    host.appendChild(b);
  });
}
function renderDecor() {
  $$(".decor-piece", room).forEach((el) => el.remove());
  if (typeof isoHandlesRoom === "function" && isoHandlesRoom()) return; /* v2.4: decor lives on the iso canvas indoors */
  decor.forEach((d) => {
    if (d.room !== currentRoomName) return;
    const el = document.createElement("div");
    el.className = "decor-piece" + (selDecor === d ? " sel" : "");
    el.textContent = d.icon;
    el.style.left = `${d.x}%`;
    el.style.top = `${d.y}%`;
    el.style.transform = `translate(-50%,-85%) rotate(${d.r || 0}deg)`;
    el.title = d.item;
    el.addEventListener("click", (event) => {
      event.stopPropagation();
      if (!editMode) { showToast(d.item); return; }
      selDecor = d; renderDecor();
    });
    el.addEventListener("dblclick", (event) => {
      event.stopPropagation();
      if (!editMode) return;
      d.r = ((d.r || 0) + 90) % 360;
      persist(); renderDecor();
    });
    el.addEventListener("pointerdown", (event) => {
      if (!editMode) return;
      event.stopPropagation();
      selDecor = d;
      el.setPointerCapture(event.pointerId);
      const move = (ev) => {
        const rect = room.getBoundingClientRect();
        d.x = Math.max(4, Math.min(96, ((ev.clientX - rect.left) / rect.width) * 100));
        d.y = Math.max(18, Math.min(94, ((ev.clientY - rect.top) / rect.height) * 100));
        el.style.left = `${d.x}%`;
        el.style.top = `${d.y}%`;
        const drawer = $("#decorDrawer");
        if (drawer && !drawer.hidden) {
          const dr = drawer.getBoundingClientRect();
          drawer.classList.toggle("drop-hot", ev.clientX >= dr.left && ev.clientX <= dr.right && ev.clientY >= dr.top && ev.clientY <= dr.bottom);
        }
      };
      const up = (ev) => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        const drawer = $("#decorDrawer");
        let stored = false;
        if (drawer && !drawer.hidden) {
          const dr = drawer.getBoundingClientRect();
          drawer.classList.remove("drop-hot");
          if (ev.clientX >= dr.left && ev.clientX <= dr.right && ev.clientY >= dr.top && ev.clientY <= dr.bottom) {
            const ix = decor.indexOf(d);
            if (ix >= 0) decor.splice(ix, 1);
            inv.push(d.item);
            if (selDecor === d) selDecor = null;
            stored = true;
            showToast(`${d.item} stored back in your inventory 📦`);
          }
        }
        persist(); renderDecor(); renderDecorChips();
        if (!stored) renderDecor();
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
    });
    room.appendChild(el);
  });
}
const rotateBtn = $("#decorRotateBtn");
if (rotateBtn) rotateBtn.addEventListener("click", () => {
  if (typeof isoHandlesRoom === "function" && isoHandlesRoom()) { isoRotateSelected(); return; } /* v2.4 */
  if (!selDecor) { showToast("Click a placed piece first"); return; }
  selDecor.r = ((selDecor.r || 0) + 90) % 360;
  persist(); renderDecor();
});

$$(".furniture").forEach((item) => {
  item.addEventListener("click", (event) => {
    event.stopPropagation();
    if (editMode) {
      showToast(`${item.dataset.name} moved`);
    } else {
      showToast(item.dataset.name);
    }
  });
});

/* ===== v0.9: Kitchen — fridge snacks + stove cooking ===== */
const SNACKS = ["a leftover slice of pizza 🍕", "a cheese stick 🧀", "grapes 🍇", "a cookie 🍪", "yogurt 🥄", "an apple 🍎"];
const SNACK_LINES = ["Mia: Midnight snack run? Same. 💛", "Leo: Save me a bite! 😄", "Mia: The fridge light is our nightlight now.", "Leo: Chef Jake strikes again."];
const DISHES = ["Pancakes", "Grilled cheese", "Pasta", "Stir fry", "Tomato soup", "Quesadillas"];
/* ===== v2.12: Ash care — the bond lives in the TOWN save =====
   Feeding and the bond are town systems (game.js); the rooms read
   and write S.ash inside yoville-save-v1 directly, exactly like the
   cosmetics hand-back above. "Day" is the town's in-game day
   counter (S.ash.day), advanced by the town clock — one feed per
   in-game day, the same rule as town. */
let heldSnack = null;
function townAshRead() {
  try {
    const t = JSON.parse(localStorage.getItem("yoville-save-v1") || "null");
    if (!t || typeof t !== "object") return null;
    t.ash = Object.assign({ bond: 0, lastFedDay: -1, gifts: 0, day: 0, giftDay: -1, petDay: -1, petCount: 0 }, t.ash || {});
    return t;
  } catch { return null; }
}
function townAshWrite(t) {
  try { localStorage.setItem("yoville-save-v1", JSON.stringify(t)); } catch {}
}
function ashTierOf(bond) { return bond >= 60 ? 3 : bond >= 30 ? 2 : bond >= 10 ? 1 : 0; }
function roomsAshSpin() {
  const a = isoChars.ash;
  a.spinT0 = performance.now(); a.spinUntil = a.spinT0 + 880; /* two full turns, like town */
}
function roomsFeedAsh() {
  const t = townAshRead();
  if (!t) return false; /* no town save yet — nothing to bond with */
  const a = t.ash;
  if (a.lastFedDay === a.day) {
    showToast("Ash is full — he already had his treat today 🐶");
    return true; /* handled — the snack stays in your hand */
  }
  const xpGain = 4 + ashTierOf(a.bond) * 2;
  const snack = heldSnack;
  heldSnack = null;
  a.lastFedDay = a.day;
  a.bond = Math.min(100, a.bond + 6);
  townAshWrite(t);
  roomsAshSpin();
  gainXP(xpGain);
  chatBubble.textContent = "Ash: Woof woof! 🍖";
  chatBubble.classList.add("show");
  clearTimeout(chatBubble.timer);
  chatBubble.timer = setTimeout(() => chatBubble.classList.remove("show"), 2400);
  showToast(`You fed Ash ${snack} (+${xpGain} XP · Ash bond ${a.bond}❤️)`);
  return true;
}
function roomsPetBond() {
  const t = townAshRead();
  if (!t) return;
  const a = t.ash;
  if (a.petDay !== a.day) { a.petDay = a.day; a.petCount = 0; }
  if (a.petCount >= 3) return;
  a.petCount++;
  a.bond = Math.min(100, a.bond + 1);
  townAshWrite(t);
  if (Math.random() < .3) roomsAshSpin();
}
/* v2.4: the logic lives in named functions so the iso canvas can
   trigger the exact same interactions as the old DOM pieces */
function fridgeSnack() {
  if (editMode) return;
  const snack = SNACKS[Math.floor(Math.random() * SNACKS.length)];
  heldSnack = snack; /* v2.12: you're holding it — Ash would love a bite */
  gainXP(2);
  const tAsh = townAshRead();
  showToast(tAsh && tAsh.ash.lastFedDay !== tAsh.ash.day ? `You grabbed ${snack} — click Ash to share it 🐶` : `You grabbed ${snack}`);
  chatBubble.textContent = SNACK_LINES[Math.floor(Math.random() * SNACK_LINES.length)];
  chatBubble.classList.add("show");
  clearTimeout(chatBubble.timer);
  chatBubble.timer = setTimeout(() => chatBubble.classList.remove("show"), 2600);
}
function stoveCook() {
  if (editMode) return;
  const nowMs = Date.now();
  if (nowMs - lastCook < 60000) { showToast("The stove is still hot — give it a minute 🍳"); return; }
  lastCook = nowMs;
  const dish = DISHES[Math.floor(Math.random() * DISHES.length)];
  const pay = 10 + Math.floor(Math.random() * 11);
  coins += pay;
  coinCount.textContent = formatCoins(coins);
  gainXP(8);
  persist();
  showToast(`You cooked ${dish}! +${pay} coins 🍳`);
}
const fridgeEl = $(".fridge");
if (fridgeEl) fridgeEl.addEventListener("click", fridgeSnack);
const stoveEl = $(".stove");
if (stoveEl) stoveEl.addEventListener("click", stoveCook);

$$(".shop-item").forEach((item) => {
  item.addEventListener("click", () => {
    const cost = Number(item.dataset.cost);
    if (coins < cost) {
      showToast("You need more coins");
      return;
    }
    coins -= cost;
    coinCount.textContent = formatCoins(coins);
    inv.push(item.dataset.item);
    persist();
    renderDecorChips();
    showToast(`${item.dataset.item} added to your inventory — Edit Room to place it`);
    closeShop();
    if (item.dataset.themeLink) setTheme(item.dataset.themeLink);
  });
});

const THEMES = {
  galaxy: "Galaxy Loft",
  cozy: "Cozy Reading Room",
  gamer: "Gamer Hangout",
  christmas: "Christmas Cozy Room",
  sunset: "Sunset Beach Room",
  beach: "Beach House",
  cabin: "Cozy Cabin",
};
function setTheme(name, announce = true) {
  if (!THEMES[name]) name = "galaxy";
  currentTheme = name;
  room.classList.remove("theme-galaxy", "theme-cozy", "theme-gamer", "theme-christmas", "theme-sunset", "theme-beach", "theme-cabin");
  room.classList.add(`theme-${name}`);
  $$(".theme-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.theme === name));
  visitedThemes.add(name);
  updateQuest();
  if (typeof isoRebuild === "function") isoRebuild(); /* v2.4: theme props + tints follow the theme */
  if (announce) showToast(`${THEMES[name]} — room saved`);
}
$$(".theme-btn").forEach((btn) => btn.addEventListener("click", () => setTheme(btn.dataset.theme)));
let savedTheme = "galaxy";
try { savedTheme = localStorage.getItem("yoworld-theme") || "galaxy"; } catch {}
setTheme(savedTheme, false);

$("#npcLeo").addEventListener("click", (event) => {
  event.stopPropagation();
  const lines = ["Yo! Check out the new themes up top.", "I call dibs on the gaming desk.", "Ash has been guarding that rug all day."];
  chatBubble.textContent = lines[Math.floor(Math.random() * lines.length)];
  chatBubble.classList.add("show");
  clearTimeout(chatBubble.timer);
  chatBubble.timer = setTimeout(() => chatBubble.classList.remove("show"), 2600);
});

$("#pet").addEventListener("click", (event) => {
  event.stopPropagation();
  /* v2.12: in the Kitchen, a fridge snack in hand feeds Ash instead */
  if (heldSnack && currentRoomName === "kitchen" && roomsFeedAsh()) return;
  roomsPetBond(); /* v2.12: a little bond, same per-day cap as town */
  chatBubble.textContent = "Ash: Woof! 🐾";
  chatBubble.classList.add("show");
  clearTimeout(chatBubble.timer);
  chatBubble.timer = setTimeout(() => chatBubble.classList.remove("show"), 2000);
  showToast("You pet Ash. He is a good boy.");
  gainXP(5);
});

$("#coinStar").addEventListener("click", (event) => {
  event.stopPropagation();
  coins += 25;
  coinCount.textContent = formatCoins(coins);
  persist();
  gainXP(10);
  showToast("+25 coins — star collected!");
  const star = event.currentTarget;
  star.style.left = `${18 + Math.random() * 62}%`;
  star.style.top = `${44 + Math.random() * 22}%`;
});

const OUTFITS = ["Everyday", "Sunny Yellow", "Galaxy Purple", "Forest Green"];
if (outfit) avatar.classList.add(`outfit-${outfit}`);

const friendsDrawer = $("#friendsDrawer");
function openFriends() {
  friendsDrawer.classList.add("open");
  friendsDrawer.setAttribute("aria-hidden", "false");
  backdrop.classList.add("show");
}
function closeFriends() {
  friendsDrawer.classList.remove("open");
  friendsDrawer.setAttribute("aria-hidden", "true");
  backdrop.classList.remove("show");
}
$("#closeFriends").addEventListener("click", closeFriends);
$$(".friend-row").forEach((row) => {
  row.addEventListener("click", () => {
    closeFriends();
    if (row.dataset.friend === "Ash") {
      chatBubble.textContent = "Ash: Woof! 🐾";
      showToast("You pet Ash. He is a good boy.");
    } else {
      chatBubble.textContent = row.dataset.friend === "Mia" ? "Mia: Hi Jake! Love this room! 💛" : "Leo: Yo! Come visit my place!";
      showToast(`You said hi to ${row.dataset.friend}`);
    }
    chatBubble.classList.add("show");
    clearTimeout(chatBubble.timer);
    chatBubble.timer = setTimeout(() => chatBubble.classList.remove("show"), 2400);
  });
});

/* v2.5: the Yard shares the town's sky — the town save's clock and
   weather are read on every room switch, so rain, snow and night
   follow you home (CSS overlays live in rooms.css) */
function applyTownSky() {
  let night = false, wx = "";
  try {
    const t = JSON.parse(localStorage.getItem("yoville-save-v1") || "null");
    if (t) {
      const m = ((Number(t.clock) || 600) % 1440 + 1440) % 1440;
      night = m >= 1260 || m < 300;
      if (t.weather && t.weather.kind) wx = t.weather.kind;
    }
  } catch {}
  room.classList.toggle("wx-night", night);
  room.classList.toggle("wx-rain", wx === "rain");
  room.classList.toggle("wx-snow", wx === "snow");
}
function setRoom(name) {
  currentRoomName = name;
  applyTownSky();
  renderDecor();
  /* v2.4: indoor rooms run on the iso canvas; the Yard keeps the CSS scene */
  if (typeof ISO_ROOMS !== "undefined" && ISO_ROOMS.includes(name)) { room.classList.add("iso-on"); isoEnter(name); }
  else { room.classList.remove("iso-on"); if (typeof isoLeave === "function") isoLeave(); }
  room.classList.toggle("in-bedroom", name === "bedroom");
  room.classList.toggle("in-yard", name === "yard");
  room.classList.toggle("in-kitchen", name === "kitchen");
  $$(".room-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.room === name));
  showToast(name === "bedroom" ? "Bedroom — cozy!" : name === "yard" ? "The Yard — fresh air!" : name === "kitchen" ? "Kitchen — what's cooking?" : "Living Room");
  gainXP(5);
}
$$(".room-btn").forEach((btn) => btn.addEventListener("click", () => setRoom(btn.dataset.room)));

$("#bonusButton").addEventListener("click", () => {
  const today = new Date().toISOString().slice(0, 10);
  if (bonusDate === today) { showToast("Daily bonus already claimed — come back tomorrow!"); return; }
  bonusDate = today;
  const amount = 25 + Math.floor(Math.random() * 4) * 25;
  coins += amount;
  coinCount.textContent = formatCoins(coins);
  gainXP(15);
  showToast(`Daily bonus: +${amount} coins 🎁`);
});

$("#cameraButton").addEventListener("click", () => {
  room.classList.toggle("photo-mode");
  $("#photoSaveButton").hidden = !room.classList.contains("photo-mode");
  showToast(room.classList.contains("photo-mode") ? "Photo mode on" : "Photo mode off");
});

$("#profileButton").addEventListener("click", () => showToast(`Jake · Level ${level()} · ${xp} XP`));

/* ===== v2.4: isometric room engine =====
   Living / Bedroom / Kitchen render on a canvas with the same iso
   projection family as the town interiors (v1.5): a 10x8 diamond
   grid, two back walls (right one darker), checker floor, depth
   sorting by u+v so characters walk behind tall furniture. The Yard
   keeps the original CSS scene. Fixed scenery (sofa, bed, fridge…)
   is seeded per room and theme props (bookshelf, tree, desk…) are
   computed from the active theme — neither is stored. Only decor the
   player places is persisted, in save.iso[room] as {k,x,y,r,item};
   old %-positioned decor migrates onto tiles on first load and
   anything that cannot fit goes back to the inventory. */
var isoBooted = false;
const ISO_ROOMS = ["living", "bedroom", "kitchen"];
const GRID_W = 10, GRID_H = 8;
const ISO_KINDS = {
  rug: { w: 3, d: 2, h: 0, flat: true }, sofa: { w: 3, d: 1, h: .7 }, chair: { w: 1, d: 1, h: .62 },
  table: { w: 2, d: 1, h: .45 }, lamp: { w: 1, d: 1, h: 1.25, glow: "lamp" }, plant: { w: 1, d: 1, h: .95 },
  shelf: { w: 2, d: 1, h: 1.9 }, desk: { w: 2, d: 1, h: .95 }, bed: { w: 2, d: 3, h: .55 },
  nightstand: { w: 1, d: 1, h: .5 }, dresser: { w: 2, d: 1, h: 1.0 }, fridge: { w: 1, d: 1, h: 1.7, act: "fridge" },
  stove: { w: 2, d: 1, h: .7, act: "stove", fire: true }, fireplace: { w: 2, d: 1, h: 1.35, fire: true },
  woodstove: { w: 1, d: 1, h: 1.3, fire: true }, tree: { w: 1, d: 1, h: 2.0 }, telescope: { w: 1, d: 1, h: 1.1 },
  beanbag: { w: 1, d: 1, h: .35 }, umbrella: { w: 1, d: 1, h: 1.5 }, art: { w: 1, d: 1, h: .9 }
};
const ISO_DECOR_KIND = { "Potted Palm": "plant", "Cozy Chair": "chair", "Happy Lamp": "lamp", "Beach Poster": "art", "Telescope": "telescope", "Bookshelf": "shelf", "Gaming Desk": "desk", "Christmas Tree": "tree" };
const ISO_SOFA = { galaxy: "#3d3675", cozy: "#5f8a68", gamer: "#2f3f9e", christmas: "#b84a4a", sunset: "#3f8f8a", beach: "#ff8f6b", cabin: "#8a5a34", default: "#7899cf" };
const ISO_RUG = { galaxy: "#2e2a72", cozy: "#a8c3a0", gamer: "#1d1b4d", christmas: "#72a8b8", sunset: "#f2d38a", beach: "#57b8c9", cabin: "#b04038", default: "#72a8b8" };
const ISO_FRIDGE = { galaxy: "#8d86c9", christmas: "#e3b7b7", beach: "#bfe8ef", cabin: "#a8b39a", default: "#dde5ee" };
const ISO_PALETTES = {
  default:   { bg0: "#a8c4cf", bg1: "#dfe9e4", wallL: "#e7cfb9", wallR: "#d9bfa6", floorA: "#d9a980", floorB: "#c58a64" },
  galaxy:    { bg0: "#141430", bg1: "#241f4d", wallL: "#372e63", wallR: "#2c2452", floorA: "#7d5a43", floorB: "#6b4a3a", dark: 1 },
  cozy:      { bg0: "#d9c9a8", bg1: "#f2e7cf", wallL: "#ecd3b4", wallR: "#dfc09c", floorA: "#d9a980", floorB: "#c58a64" },
  gamer:     { bg0: "#0e1030", bg1: "#1d2148", wallL: "#2c2952", wallR: "#232046", floorA: "#8a6748", floorB: "#75543a", dark: 1 },
  christmas: { bg0: "#cfe0ea", bg1: "#f4ead2", wallL: "#eed6ba", wallR: "#e2c19e", floorA: "#d9a980", floorB: "#c58a64" },
  sunset:    { bg0: "#7a3b5e", bg1: "#c96a4a", wallL: "#ee9a6a", wallR: "#dd7f57", floorA: "#d99a68", floorB: "#c5854f" },
  beach:     { bg0: "#7ec8e3", bg1: "#f2dfae", wallL: "#f7e3ac", wallR: "#efd394", floorA: "#e8cf9e", floorB: "#dec084", bright: 1 },
  cabin:     { bg0: "#241a12", bg1: "#4a3524", wallL: "#7a5638", wallR: "#66452a", floorA: "#6f4e30", floorB: "#5f4228", dark: 1 }
};
function isoPal() { return ISO_PALETTES[currentTheme] || ISO_PALETTES.default; }
function isoShade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f)), g = Math.min(255, Math.round(((n >> 8) & 255) * f)), b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}
function isoHandlesRoom() { return typeof isoBooted !== "undefined" && isoBooted && ISO_ROOMS.includes(currentRoomName); }

const isoCv = $("#isoCanvas");
const isoCtx = isoCv ? isoCv.getContext("2d") : null;
let isoW = 0, isoH = 0;
let isoPieces = [];
let isoHover = null, isoSel = null, isoDrag = null, isoDragMoved = false;
let isoSparks = [], isoMotes = [];
let isoFps = 0, isoRaf = 0, isoLastT = 0;
const isoChars = {
  jake: { x: 5.5, y: 6, row: 2, col: 0, path: [], moving: false, name: "Jake" },
  mia: { x: 2.5, y: 5.5, row: 2, col: 0, name: "Mia" },
  leo: { x: 7.5, y: 5.5, row: 2, col: 0, name: "Leo" },
  ash: { x: 4.6, y: 6.3, row: 2, col: 0, name: "Ash" }
};
for (let mi = 0; mi < 10; mi++) isoMotes.push({ x: .4 + Math.random() * 3.4, y: .3 + Math.random() * 2.8, ph: Math.random() * 6.28, sp: .5 + Math.random() });

function isoGeom() {
  const wh = isoH * .34;
  const hw = Math.min(isoW * .46, isoH * .79);
  return { cx: isoW / 2, ty: wh + isoH * .03, hw, hh: hw * GRID_H / (GRID_W * 2), wh };
}
function isoToScreen(tx, ty) {
  const g = isoGeom();
  return { x: g.cx + (tx / GRID_W - ty / GRID_H) * g.hw, y: g.ty + (tx / GRID_W + ty / GRID_H) * g.hh };
}
function isoScreenToTile(px, py) {
  const g = isoGeom();
  const a = (px - g.cx) / g.hw, b = (py - g.ty) / g.hh;
  return { x: (a + b) / 2 * GRID_W, y: (b - a) / 2 * GRID_H };
}
function isoTileW() { return 2 * isoGeom().hw / GRID_W; }

function isoSeedPieces(roomName) {
  if (roomName === "living") return [
    { k: "rug", x: 3, y: 3, r: 0, fixed: 1 }, { k: "sofa", x: 3, y: 1, r: 0, fixed: 1 },
    { k: "table", x: 4, y: 3, r: 0, fixed: 1 }, { k: "plant", x: 8, y: 1, r: 0, fixed: 1 },
    { k: "lamp", x: 1, y: 1, r: 0, fixed: 1 }
  ];
  if (roomName === "bedroom") return [
    { k: "bed", x: 1, y: 1, r: 0, fixed: 1 }, { k: "nightstand", x: 3, y: 1, r: 0, fixed: 1 },
    { k: "dresser", x: 6, y: 0, r: 0, fixed: 1 }, { k: "rug", x: 4, y: 4, r: 0, fixed: 1 }
  ];
  if (roomName === "kitchen") return [
    { k: "fridge", x: 0, y: 1, r: 0, fixed: 1 }, { k: "stove", x: 2, y: 0, r: 0, fixed: 1 },
    { k: "table", x: 6, y: 3, r: 0, fixed: 1 }
  ];
  return [];
}
function isoThemeProps() {
  if (currentRoomName !== "living") return [];
  const P = (k, x, y) => ({ k, x, y, r: 0, fixed: 1 });
  switch (currentTheme) {
    case "cozy": return [P("shelf", 8, 0), P("chair", 7, 2)];
    case "galaxy": return [P("shelf", 8, 0), P("chair", 7, 2), P("telescope", 0, 4)];
    case "gamer": return [P("desk", 7, 0), P("beanbag", 2, 5)];
    case "christmas": return [P("tree", 9, 2), P("fireplace", 0, 0)];
    case "beach": return [P("umbrella", 8, 4)];
    case "cabin": return [P("woodstove", 9, 0), P("chair", 7, 2)];
    default: return [];
  }
}
function isoFp(p) {
  const d = ISO_KINDS[p.k];
  return p.r % 2 ? { w: d.d, d: d.w } : { w: d.w, d: d.d };
}
function isoOverlap(a, b) {
  const fa = isoFp(a), fb = isoFp(b);
  return a.x < b.x + fb.w && a.x + fa.w > b.x && a.y < b.y + fb.d && a.y + fa.d > b.y;
}
function isoFitsIn(list, p, ignore) {
  const fp = isoFp(p);
  if (p.x < 0 || p.y < 0 || p.x + fp.w > GRID_W || p.y + fp.d > GRID_H) return false;
  if (ISO_KINDS[p.k].flat) return true;
  return !list.some((q) => q !== ignore && !ISO_KINDS[q.k].flat && isoOverlap(p, q));
}
function isoRebuild() {
  if (!isoBooted) return;
  const list = isoSeedPieces(currentRoomName).concat(isoThemeProps());
  ((isoSave && isoSave[currentRoomName]) || []).forEach((sp) => {
    const p = { k: sp.k, x: sp.x, y: sp.y, r: sp.r || 0, item: sp.item, stored: 1, src: sp };
    if (ISO_KINDS[p.k] && isoFitsIn(list, p)) list.push(p);
  });
  isoPieces = list;
  if (isoSel) isoSel = isoPieces.find((p) => p.src && p.src === isoSel.src) || null; /* rebuilds mint fresh objects — rebind the selection by its save entry */
}
function isoMigrate() {
  if (isoSave) return;
  isoSave = { living: [], bedroom: [], kitchen: [] };
  let changed = false;
  ISO_ROOMS.forEach((roomName) => {
    const occupied = isoSeedPieces(roomName);
    decor.filter((d) => d.room === roomName).slice().forEach((d) => {
      const kind = ISO_DECOR_KIND[d.item];
      const ix = decor.indexOf(d);
      if (ix >= 0) decor.splice(ix, 1);
      changed = true;
      if (!kind) { inv.push(d.item); return; }
      const fp = isoFp({ k: kind, r: Math.round((d.r || 0) / 90) % 4 });
      const bx = Math.max(0, Math.min(GRID_W - fp.w, Math.floor((d.x / 100) * GRID_W)));
      const by = Math.max(0, Math.min(GRID_H - fp.d, Math.round(((d.y - 38) / 52) * GRID_H)));
      let placed = null;
      const offs = [];
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) offs.push([dx, dy]);
      offs.sort((a, b) => (Math.abs(a[0]) + Math.abs(a[1])) - (Math.abs(b[0]) + Math.abs(b[1])));
      for (const [dx, dy] of offs) {
        const cand = { k: kind, x: bx + dx, y: by + dy, r: Math.round((d.r || 0) / 90) % 4 };
        if (isoFitsIn(occupied, cand)) { placed = cand; break; }
      }
      if (placed) { isoSave[roomName].push({ k: kind, x: placed.x, y: placed.y, r: placed.r, item: d.item }); occupied.push(placed); }
      else inv.push(d.item); /* no tile free — back to inventory, never deleted */
    });
  });
  if (changed) persist();
}
function isoBlocked(tx, ty) {
  return isoPieces.some((p) => {
    if (ISO_KINDS[p.k].flat) return false;
    const fp = isoFp(p);
    return tx >= p.x && tx < p.x + fp.w && ty >= p.y && ty < p.y + fp.d;
  });
}
function isoPath(sx, sy, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= GRID_W || ty >= GRID_H || isoBlocked(tx, ty)) return [];
  const key = (x, y) => y * GRID_W + x;
  const prev = new Map(), seen = new Set([key(sx, sy)]);
  const queue = [[sx, sy]];
  while (queue.length) {
    const [cx, cy] = queue.shift();
    if (cx === tx && cy === ty) {
      const path = [];
      let k = key(tx, ty);
      while (k !== key(sx, sy)) { path.unshift({ x: k % GRID_W, y: Math.floor(k / GRID_W) }); k = prev.get(k); }
      return path;
    }
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      const nx = cx + dx, ny = cy + dy, k = key(nx, ny);
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H || seen.has(k) || isoBlocked(nx, ny)) return;
      seen.add(k); prev.set(k, key(cx, cy)); queue.push([nx, ny]);
    });
  }
  return [];
}
function isoSetJakeTarget(tx, ty) {
  let path = isoPath(Math.floor(isoChars.jake.x), Math.floor(isoChars.jake.y), tx, ty);
  if (!path.length && isoBlocked(tx, ty)) {
    for (let r = 1; r <= 2 && !path.length; r++)
      for (let dx = -r; dx <= r && !path.length; dx++)
        for (let dy = -r; dy <= r && !path.length; dy++)
          path = isoPath(Math.floor(isoChars.jake.x), Math.floor(isoChars.jake.y), tx + dx, ty + dy);
  }
  isoChars.jake.path = path;
}

/* ---------- drawing ---------- */
function isoPoly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function isoDiamond(ctx, tx, ty, w, d, fill) {
  isoPoly(ctx, [isoToScreen(tx, ty), isoToScreen(tx + w, ty), isoToScreen(tx + w, ty + d), isoToScreen(tx, ty + d)], fill);
}
function isoBoxWH(ctx, x, y, w, d, hPx, top, left, right, base) {
  const b = base || 0;
  const c1 = isoToScreen(x, y), c2 = isoToScreen(x + w, y);
  const c3 = isoToScreen(x + w, y + d), c4 = isoToScreen(x, y + d);
  const dn = (pt) => ({ x: pt.x, y: pt.y - b });
  const up = (pt) => ({ x: pt.x, y: pt.y - b - hPx });
  isoPoly(ctx, [up(c4), up(c3), dn(c3), dn(c4)], left);
  isoPoly(ctx, [up(c2), up(c3), dn(c3), dn(c2)], right);
  isoPoly(ctx, [up(c1), up(c2), up(c3), up(c4)], top);
  return { c1: up(c1), c2: up(c2), c3: up(c3), c4: up(c4), b2: dn(c2), b3: dn(c3), b4: dn(c4) };
}
function isoBoxFaces(ctx, p, hPx, top, left, right) {
  const fp = isoFp(p);
  return isoBoxWH(ctx, p.x, p.y, fp.w, fp.d, hPx, top, left, right, 0);
}
function isoGlowAt(ctx, sx, sy, r, color, alpha) {
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
  g.addColorStop(0, color.replace("A", alpha));
  g.addColorStop(1, color.replace("A", "0"));
  ctx.fillStyle = g;
  ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
}
function isoPieceColors(p) {
  const sofa = ISO_SOFA[currentTheme] || ISO_SOFA.default;
  switch (p.k) {
    case "sofa": return { top: isoShade(sofa, 1.18), left: sofa, right: isoShade(sofa, .72) };
    case "bed": return { top: sofa, left: isoShade(sofa, .8), right: isoShade(sofa, .62), frame: "#7a5236" };
    case "chair": return { top: "#a87b9c", left: "#9c6a8a", right: "#7d5470" };
    case "table": return { top: "#d7ad78", left: "#b98a5e", right: "#966f47" };
    case "shelf": case "dresser": case "nightstand": return { top: "#96684a", left: "#7a5236", right: "#5f3d27" };
    case "desk": return { top: "#4a3f5e", left: "#3a3049", right: "#2c2438" };
    case "fridge": { const f = ISO_FRIDGE[currentTheme] || ISO_FRIDGE.default; return { top: isoShade(f, 1.05), left: f, right: isoShade(f, .78), line: "#8fa2b5" }; }
    case "stove": return { top: "#3c3a44", left: "#565664", right: "#43434f" };
    case "fireplace": return { top: "#b06a55", left: "#9c5a4a", right: "#7d4234" };
    case "woodstove": return { top: "#54545f", left: "#43434e", right: "#32323c" };
    case "plant": return { top: "#d98a70", left: "#c97761", right: "#a85a47" };
    case "lamp": return { top: "#f2cc79", left: "#e0b45f", right: "#c49a45" };
    case "art": return { top: "#e8c898", left: "#d1a878", right: "#b28a58" };
    default: return { top: "#b9a28e", left: "#a08b74", right: "#7d6c58" };
  }
}
function isoPaintPiece(ctx, p, t) {
  const kind = ISO_KINDS[p.k];
  const tw = isoTileW(), hPx = kind.h * tw * .58;
  const fp = isoFp(p);
  const ctr = isoToScreen(p.x + fp.w / 2, p.y + fp.d / 2);
  const C = isoPieceColors(p);
  if (p.k === "rug") {
    const col = ISO_RUG[currentTheme] || ISO_RUG.default;
    isoDiamond(ctx, p.x + .12, p.y + .12, fp.w - .24, fp.d - .24, isoShade(col, 1.12));
    isoDiamond(ctx, p.x + .3, p.y + .3, fp.w - .6, fp.d - .6, col);
    return;
  }
  if (p.k === "beanbag") {
    ctx.fillStyle = "#7757c9";
    ctx.beginPath(); ctx.ellipse(ctr.x, ctr.y - 2, tw * .42, tw * .2, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.18)";
    ctx.beginPath(); ctx.ellipse(ctr.x - tw * .1, ctr.y - tw * .12, tw * .18, tw * .08, -.4, 0, 6.29); ctx.fill();
    return;
  }
  if (p.k === "lamp") {
    isoDiamond(ctx, p.x + .3, p.y + .3, .4, .4, "#806650");
    const topS = isoToScreen(p.x + .5, p.y + .5);
    ctx.strokeStyle = "#9a7c62"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(topS.x, topS.y); ctx.lineTo(topS.x, topS.y - hPx); ctx.stroke();
    isoPoly(ctx, [{ x: topS.x - tw * .26, y: topS.y - hPx }, { x: topS.x + tw * .26, y: topS.y - hPx }, { x: topS.x + tw * .17, y: topS.y - hPx - tw * .3 }, { x: topS.x - tw * .17, y: topS.y - hPx - tw * .3 }], "#f2cc79");
    return;
  }
  if (p.k === "plant" || p.k === "tree") {
    isoBoxFaces(ctx, { ...p, k: "plant" }, tw * .22, C.top, C.left, C.right);
    const topS = isoToScreen(p.x + .5, p.y + .5);
    const greens = ["#4f9b70", "#3f8a5c", "#63b57f"];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.28 + .5, rr = tw * (p.k === "tree" ? .3 : .2);
      ctx.fillStyle = greens[i % 3];
      ctx.beginPath();
      ctx.arc(topS.x + Math.cos(a) * rr * .6, topS.y - hPx * .55 + Math.sin(a) * rr * .3 - (i === 0 ? tw * .12 : 0), tw * (p.k === "tree" ? .3 : .19), 0, 6.29);
      ctx.fill();
    }
    if (p.k === "tree") { ctx.fillStyle = "#ffd94e"; ctx.beginPath(); ctx.arc(topS.x, topS.y - hPx * .62 - tw * .34, 3.4, 0, 6.29); ctx.fill(); }
    return;
  }
  if (p.k === "table") {
    /* pedestal + slab, no solid cube */
    isoBoxWH(ctx, p.x + .3, p.y + .18, fp.w - .6, fp.d - .36, hPx * .74, C.right, C.right, C.right, 0);
    isoBoxWH(ctx, p.x, p.y, fp.w, fp.d, hPx * .3, C.top, C.left, C.right, hPx * .74);
    return;
  }
  if (p.k === "telescope") {
    const bs = isoToScreen(p.x + .5, p.y + .5);
    ctx.strokeStyle = "#5a4632"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bs.x, bs.y); ctx.lineTo(bs.x - tw * .2, bs.y - hPx * .5); ctx.moveTo(bs.x, bs.y); ctx.lineTo(bs.x + tw * .2, bs.y - hPx * .5); ctx.moveTo(bs.x, bs.y); ctx.lineTo(bs.x, bs.y - hPx * .45); ctx.stroke();
    ctx.save(); ctx.translate(bs.x, bs.y - hPx * .62); ctx.rotate(-.5);
    ctx.fillStyle = "#3c366e"; ctx.fillRect(-tw * .34, -5, tw * .68, 10);
    ctx.fillStyle = "#d6a94e"; ctx.fillRect(tw * .22, -5, 5, 10); ctx.restore();
    return;
  }
  const F = isoBoxFaces(ctx, p, hPx, C.top, C.left, C.right);
  ctx.lineWidth = 1;
  if (p.k === "sofa" || p.k === "chair") {
    /* thin backrest along the back (north) edge, not a second full cube */
    isoBoxWH(ctx, p.x + .04, p.y, fp.w - .08, .34, hPx * .55, C.top, C.left, C.right, hPx * .55);
    ctx.fillStyle = "rgba(255,255,255,.16)";
    ctx.fillRect(F.c1.x + (F.c2.x - F.c1.x) * .18, F.c1.y - 2, (F.c2.x - F.c1.x) * .2, 5);
  } else if (p.k === "bed") {
    isoPoly(ctx, [F.c1, F.c2, F.c3, F.c4], C.top);
    const pw = isoToScreen(p.x + .18, p.y + .3), pw2 = isoToScreen(p.x + fp.w - .5, p.y + .3);
    ctx.fillStyle = "#fff7ee";
    isoPoly(ctx, [pw, pw2, { x: pw2.x, y: pw2.y + tw * .3 }, { x: pw.x, y: pw.y + tw * .3 }], "#fff7ee");
  } else if (p.k === "shelf") {
    const bookCols = ["#c95d63", "#5f8a68", "#e0a83e", "#5b7fb8", "#9b86be"];
    for (let row = 0; row < 3; row++) {
      const yy = F.c4.y + (F.c3.y - F.c4.y) * .5 + row * hPx * .26 + 3;
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = bookCols[(i + row * 2) % 5];
        ctx.fillRect(F.c4.x + 5 + i * (tw * .17), yy - hPx * .18, tw * .11, hPx * .18);
      }
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(F.c4.x + 3, yy + 1, (F.c3.x - F.c4.x) - 6, 2);
    }
  } else if (p.k === "desk") {
    const m1 = isoToScreen(p.x + .45, p.y + .12), m2 = isoToScreen(p.x + fp.w - .45, p.y + .12);
    ctx.fillStyle = "#14142a";
    isoPoly(ctx, [{ x: m1.x, y: m1.y - hPx - tw * .34 }, { x: m2.x, y: m2.y - hPx - tw * .34 }, { x: m2.x, y: m2.y - hPx }, { x: m1.x, y: m1.y - hPx }], "#14142a");
    ctx.fillStyle = "#5b5bd6";
    isoPoly(ctx, [{ x: m1.x + 3, y: m1.y - hPx - tw * .3 }, { x: m2.x - 3, y: m2.y - hPx - tw * .3 }, { x: m2.x - 3, y: m2.y - hPx - 3 }, { x: m1.x + 3, y: m1.y - hPx - 3 }], "#5b5bd6");
  } else if (p.k === "fridge") {
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(F.c4.x + 2, F.c4.y - hPx * .55); ctx.lineTo(F.c3.x - 2, F.c3.y - hPx * .55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(F.c3.x - tw * .14, F.c3.y - hPx * .5); ctx.lineTo(F.c3.x - tw * .14, F.c3.y - hPx * .18); ctx.stroke();
  } else if (p.k === "stove") {
    ctx.fillStyle = "#23222b";
    [[.3, .3], [.7, .3], [.3, .7], [.7, .7]].forEach(([fx, fy]) => {
      const s = isoToScreen(p.x + fp.w * fx, p.y + fp.d * fy);
      ctx.beginPath(); ctx.ellipse(s.x, s.y - hPx, tw * .13, tw * .065, 0, 0, 6.29); ctx.fill();
    });
    ctx.strokeStyle = "rgba(0,0,0,.4)";
    ctx.beginPath(); ctx.moveTo(F.c4.x + 3, F.c4.y - hPx * .3); ctx.lineTo(F.c3.x - 3, F.c3.y - hPx * .3); ctx.stroke();
  } else if (p.k === "fireplace" || p.k === "woodstove") {
    const fx0 = F.c4.x + (F.c3.x - F.c4.x) * .28, fx1 = F.c4.x + (F.c3.x - F.c4.x) * .72;
    const fyTop = F.c4.y - hPx * .62, fyBot = F.c4.y + (F.c3.y - F.c4.y) * .5;
    ctx.fillStyle = "#241611";
    ctx.fillRect(fx0, fyTop, fx1 - fx0, fyBot - fyTop);
    const fl = .8 + Math.sin(t * 9 + p.x) * .14 + Math.sin(t * 23) * .06;
    ctx.fillStyle = "#ff9a3d";
    ctx.beginPath(); ctx.ellipse((fx0 + fx1) / 2, fyBot - 3, (fx1 - fx0) * .22, 9 * fl, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#ffe27a";
    ctx.beginPath(); ctx.ellipse((fx0 + fx1) / 2, fyBot - 2, (fx1 - fx0) * .11, 5.5 * fl, 0, 0, 6.29); ctx.fill();
    if (p.k === "woodstove") { ctx.fillStyle = "#2c2c34"; ctx.fillRect(ctr.x - 3, F.c1.y - tw * .5, 6, tw * .5); }
  } else if (p.k === "umbrella") {
    const bs = isoToScreen(p.x + .5, p.y + .5);
    ctx.strokeStyle = "#a4713f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bs.x, bs.y); ctx.lineTo(bs.x, bs.y - hPx); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#fff" : "#f28ba8";
      const a0 = 3.14 + (i / 6) * 3.14, a1 = 3.14 + ((i + 1) / 6) * 3.14;
      ctx.beginPath(); ctx.moveTo(bs.x, bs.y - hPx);
      ctx.ellipse(bs.x, bs.y - hPx, tw * .62, tw * .3, 0, a0, a1); ctx.fill();
    }
  } else if (p.k === "art") {
    ctx.fillStyle = "#79aac1";
    isoPoly(ctx, [{ x: F.c4.x + 4, y: F.c4.y - hPx * .82 }, { x: F.c3.x - 4, y: F.c3.y - hPx * .82 }, { x: F.c3.x - 4, y: F.c3.y - hPx * .12 }, { x: F.c4.x + 4, y: F.c4.y - hPx * .12 }], "#79aac1");
    ctx.fillStyle = "#ffe39a";
    ctx.beginPath(); ctx.arc(F.c4.x + (F.c3.x - F.c4.x) * .7, F.c4.y - hPx * .62, 4.5, 0, 6.29); ctx.fill();
  } else if (p.k === "dresser" || p.k === "nightstand") {
    ctx.strokeStyle = "rgba(0,0,0,.28)";
    ctx.beginPath(); ctx.moveTo(F.c4.x + 3, F.c4.y - hPx * .48); ctx.lineTo(F.c3.x - 3, F.c3.y - hPx * .48); ctx.stroke();
  }
  if (isoSel === p) {
    ctx.save(); ctx.strokeStyle = "rgba(119,87,201,.9)"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath();
    [F.c1, F.c2, F.c3, F.c4].forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y));
    ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  if (editMode && kind.act && isoHover) {
    const fp2 = isoFp(p);
    if (Math.floor(isoHover.x) >= p.x && Math.floor(isoHover.x) < p.x + fp2.w && Math.floor(isoHover.y) >= p.y && Math.floor(isoHover.y) < p.y + fp2.d) {
      ctx.save(); ctx.strokeStyle = `rgba(255,214,90,${.55 + .3 * Math.sin(t * 4)})`; ctx.lineWidth = 2.4;
      ctx.beginPath();
      [F.c1, F.c2, F.c3, F.c4].forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y));
      ctx.closePath(); ctx.stroke(); ctx.restore();
    }
  }
}
/* Ash's collar colour (v2.13): the Pet Shop (town) sells collar
   colours; the choice lives in the town save's ash.pet.collar and
   every renderer reads it. This palette mirrors COLLAR_COLORS in
   game.js (separate page — keep the two in step). Cached for a
   second at a time: the iso room redraws every frame, the town
   save is only re-read about once a second. */
const ROOM_COLLARS = {
  red:    { band: "#e5484d", shade: "rgba(120,20,28,.55)" },
  blue:   { band: "#3f7fbf", shade: "rgba(18,48,105,.55)" },
  green:  { band: "#2faf7d", shade: "rgba(12,80,52,.55)" },
  purple: { band: "#8a5cff", shade: "rgba(52,26,120,.55)" },
  gold:   { band: "#f0a613", shade: "rgba(146,97,26,.55)" }
};
let _roomCollar = null, _roomCollarAt = 0;
function roomsCollar() {
  const t = Date.now();
  if (_roomCollar && t - _roomCollarAt < 1000) return _roomCollar;
  _roomCollarAt = t;
  let id = "red";
  try {
    const s = JSON.parse(localStorage.getItem("yoville-save-v1") || "null");
    if (s && s.ash && s.ash.pet && ROOM_COLLARS[s.ash.pet.collar]) id = s.ash.pet.collar;
  } catch {}
  _roomCollar = ROOM_COLLARS[id];
  return _roomCollar;
}
function isoDrawChar(ctx, c, sheet, t, isAsh) {
  const s = isoToScreen(c.x, c.y);
  const tw = isoTileW();
  ctx.fillStyle = "rgba(43,30,20,.25)";
  ctx.beginPath(); ctx.ellipse(s.x + tw * .07, s.y + 2, tw * .3, tw * .11, 0, 0, 6.29); ctx.fill();
  const bob = c.moving ? 0 : Math.sin(t * 2 + c.x) * 1.2;
  if (isAsh) {
    if (roomAshImg && roomAshImg.complete && roomAshImg.naturalWidth) {
      const sz = tw * .92;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(roomAshImg, c.col * 32, c.row * 32, 32, 32, s.x - sz / 2, s.y - sz + 4 + bob, sz, sz);
      /* Ash's red collar (v2.8, re-anchored v2.10.1): the SAME
         measured neck anchors and stroke recipe as the town collar.
         The v2.8 rooms version used the old on-the-cheek anchors and
         stacked a 3.4u dark under-stroke under a 2.2u red one — at
         rooms display size (~4px per sheet px) that piled up into a
         thick red slab lying across his back. Now the band hugs the
         base of the jaw like it does in town. */
      const u = sz / 32, ox = s.x - sz / 2, oy = s.y - sz + 4 + bob;
      let pts = null, tag = null;
      if (c.row === 0 && c.col < 3) pts = [[19, 11.5], [21.5, 18.8]];
      else if (c.row === 0) pts = [[17.5, 13.5], [19.5, 20]];
      else if (c.row === 1 && c.col < 3) pts = [[12.5, 14.5], [19.5, 14.5]];
      else if (c.row === 1) pts = [[14.5, 9.5], [17, 14.5]];
      else if (c.row === 3 && c.col < 3) pts = [[13, 11.5], [10.5, 18.8]];
      else if (c.row === 3) pts = [[14.5, 13.5], [12.5, 20]];
      else if (c.row === 4 && c.col === 2) { pts = [[12.5, 22.5], [19.5, 22.5]]; tag = [16, 25.5]; }
      else if (c.row === 4) { pts = [[12.5, 21], [19.5, 21]]; tag = [16, 24]; }
      else { pts = [[12.5, 20.5], [19.5, 20.5]]; tag = [16, 23.8]; }
      const cd = roomsCollar(); /* v2.13: the colour he's wearing */
      ctx.lineCap = "round";
      ctx.strokeStyle = cd.band; ctx.lineWidth = 2.7 * u;
      ctx.beginPath(); ctx.moveTo(ox + pts[0][0] * u, oy + pts[0][1] * u); ctx.lineTo(ox + pts[1][0] * u, oy + pts[1][1] * u); ctx.stroke();
      ctx.strokeStyle = cd.shade; ctx.lineWidth = 1 * u;
      ctx.beginPath(); ctx.moveTo(ox + pts[0][0] * u, oy + (pts[0][1] + 1.6) * u); ctx.lineTo(ox + pts[1][0] * u, oy + (pts[1][1] + 1.6) * u); ctx.stroke();
      if (tag) {
        ctx.fillStyle = "#ffc247";
        ctx.beginPath(); ctx.arc(ox + tag[0] * u, oy + tag[1] * u, 1.6 * u, 0, 6.29); ctx.fill();
        ctx.strokeStyle = "rgba(146,97,26,.85)"; ctx.lineWidth = .7 * u; ctx.stroke();
      }
    }
  } else if (sheet) {
    const sz = tw * 1.5;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, c.col * 64, c.row * 64, 64, 64, s.x - sz / 2, s.y - sz + 6 + bob, sz, sz);
  } else {
    ctx.fillStyle = "#edb08e";
    ctx.beginPath(); ctx.arc(s.x, s.y - tw * .6, tw * .22, 0, 6.29); ctx.fill();
  }
  /* Name label (v2.10.1): anchored to each sprite's actual head.
     The old fixed offset (s.y - 1.52 tiles) was tuned for nobody:
     people's heads top out at s.y - 1.195 tiles (1.5-tile sprite,
     hair at cell y13/64) and Ash's at s.y - 0.69 tiles (0.92-tile
     sprite, head at cell y8/32) — so every tag floated, and Ash's
     floated highest of all. Now the label's bottom edge sits 4px
     above the wearer's head, per sprite. */
  let labelTop;
  if (isAsh) {
    const headPx = c.row === 1 ? 3 : (c.row === 0 || c.row === 3) ? 8 : 5;
    labelTop = s.y - tw * .92 + 4 + bob + headPx * (tw * .92 / 32) - 17;
  } else {
    labelTop = s.y - tw * 1.195 + 6 + bob - 17;
  }
  ctx.font = "800 9.5px Nunito, sans-serif";
  const wpx = ctx.measureText(c.name).width + 10;
  ctx.fillStyle = "rgba(255,255,255,.92)";
  ctx.beginPath(); ctx.roundRect(s.x - wpx / 2, labelTop, wpx, 13, 6); ctx.fill();
  ctx.fillStyle = "#4a4266"; ctx.textAlign = "center";
  ctx.fillText(c.name, s.x, labelTop + 10);
  if (isAsh && c.spinUntil && performance.now() < c.spinUntil) {
    /* v2.12: hearts rising over a spinning Ash */
    const prog = (performance.now() - c.spinT0) / 880;
    ctx.font = `${Math.round(tw * .34)}px serif`;
    ctx.textAlign = "center";
    ctx.fillText("❤️", s.x - tw * .18, labelTop - 6 - prog * 10);
    ctx.fillText("❤️", s.x + tw * .2, labelTop - 15 - prog * 6);
  }
}
function isoDraw(t) {
  const ctx = isoCtx;
  if (!ctx || !isoW) return;
  const pal = isoPal(), g = isoGeom(), tw = isoTileW();
  const bg = ctx.createLinearGradient(0, 0, 0, isoH);
  bg.addColorStop(0, pal.bg0); bg.addColorStop(1, pal.bg1);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, isoW, isoH);
  /* walls: left (window side, lighter) and right (darker) */
  const N = { x: g.cx, y: g.ty }, Wc = { x: g.cx - g.hw, y: g.ty + g.hh }, Ec = { x: g.cx + g.hw, y: g.ty + g.hh }, S = { x: g.cx, y: g.ty + 2 * g.hh };
  const up = (pt) => ({ x: pt.x, y: pt.y - g.wh });
  isoPoly(ctx, [up(Wc), up(N), N, Wc], pal.wallL);
  isoPoly(ctx, [up(N), up(Ec), Ec, N], pal.wallR);
  /* window on the left wall */
  const lerp = (a, b, f) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  const wTL = lerp(lerp(up(Wc), up(N), .16), lerp(Wc, N, .16), .18);
  const wTR = lerp(lerp(up(Wc), up(N), .52), lerp(Wc, N, .52), .18);
  const wBR = lerp(lerp(up(Wc), up(N), .52), lerp(Wc, N, .52), .78);
  const wBL = lerp(lerp(up(Wc), up(N), .16), lerp(Wc, N, .16), .78);
  const sky = ctx.createLinearGradient(0, wTL.y, 0, wBR.y);
  sky.addColorStop(0, pal.dark ? "#2c3a6e" : "#8fd0f0"); sky.addColorStop(1, pal.dark ? "#4a5a9e" : "#d8f4ff");
  isoPoly(ctx, [wTL, wTR, wBR, wBL], null);
  ctx.fillStyle = sky; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(lerp(wTL, wTR, .5).x, lerp(wTL, wTR, .5).y); ctx.lineTo(lerp(wBL, wBR, .5).x, lerp(wBL, wBR, .5).y);
  ctx.moveTo(lerp(wTL, wBL, .5).x, lerp(wTL, wBL, .5).y); ctx.lineTo(lerp(wTR, wBR, .5).x, lerp(wTR, wBR, .5).y);
  ctx.stroke();
  /* floor tiles */
  for (let ty = 0; ty < GRID_H; ty++) for (let tx = 0; tx < GRID_W; tx++)
    isoDiamond(ctx, tx, ty, 1, 1, (tx + ty) % 2 ? pal.floorA : pal.floorB);
  ctx.strokeStyle = "rgba(90,60,40,.14)"; ctx.lineWidth = 1;
  for (let tx = 0; tx <= GRID_W; tx++) { const a = isoToScreen(tx, 0), b = isoToScreen(tx, GRID_H); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  for (let ty = 0; ty <= GRID_H; ty++) { const a = isoToScreen(0, ty), b = isoToScreen(GRID_W, ty); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  /* wall-floor seam AO + floor light falloff from the window side */
  const seam = ctx.createLinearGradient(0, g.ty, 0, g.ty + tw * 1.1);
  seam.addColorStop(0, "rgba(30,18,10,.28)"); seam.addColorStop(1, "rgba(30,18,10,0)");
  isoPoly(ctx, [N, Ec, S, Wc], null);
  ctx.save(); ctx.clip();
  ctx.fillStyle = seam; ctx.fillRect(0, g.ty - 2, isoW, tw * 1.2);
  const fall = ctx.createLinearGradient(0, 0, isoW, 0);
  fall.addColorStop(0, `rgba(255,244,200,${pal.bright ? .17 : .11})`); fall.addColorStop(.55, "rgba(255,244,200,0)");
  ctx.fillStyle = fall; ctx.fillRect(0, 0, isoW, isoH);
  ctx.restore();
  /* window light shaft + pool */
  const poolPts = [isoToScreen(.4, .4), isoToScreen(3.6, .3), isoToScreen(4.4, 2.4), isoToScreen(1.4, 3.2)];
  ctx.save();
  ctx.globalAlpha = pal.dark ? .5 : .8;
  isoPoly(ctx, [wBL, wBR, poolPts[2], poolPts[3]], "rgba(255,240,190,.10)");
  isoPoly(ctx, poolPts, "rgba(255,242,200,.16)");
  ctx.restore();
  /* glow pools: lamps + fires */
  isoPieces.forEach((p) => {
    const kind = ISO_KINDS[p.k], fp = isoFp(p);
    const ctr = isoToScreen(p.x + fp.w / 2, p.y + fp.d / 2);
    if (kind.glow === "lamp") isoGlowAt(ctx, ctr.x, ctr.y - kind.h * tw * .58, tw * 1.7, "rgba(255,205,110,A)", pal.dark ? .3 : .2);
    if (kind.fire) isoGlowAt(ctx, ctr.x, ctr.y - tw * .3, tw * 1.5, "rgba(255,150,60,A)", (.16 + Math.sin(t * 9 + p.x * 3) * .035) * (pal.dark ? 1.5 : 1));
  });
  /* sorted render list: shadows pass, then items back-to-front */
  const items = [];
  isoPieces.forEach((p) => { const fp = isoFp(p); items.push({ key: (p.x + fp.w - .5) + (p.y + fp.d - .5), p }); });
  Object.values(isoChars).forEach((c) => items.push({ key: c.x + c.y, c }));
  items.sort((a, b) => a.key - b.key || (a.c ? 1 : 0) - (b.c ? 1 : 0));
  items.forEach((it) => {
    if (it.p) {
      if (ISO_KINDS[it.p.k].flat) return;
      const fp = isoFp(it.p), ctr = isoToScreen(it.p.x + fp.w / 2, it.p.y + fp.d / 2);
      ctx.fillStyle = "rgba(40,24,14,.20)";
      ctx.beginPath(); ctx.ellipse(ctr.x + tw * .13, ctr.y + tw * .1, tw * fp.w * .52, tw * fp.d * .3, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = "rgba(40,24,14,.13)";
      isoDiamond(ctx, it.p.x, it.p.y, fp.w, fp.d, "rgba(40,24,14,.13)");
    } else {
      const s = isoToScreen(it.c.x, it.c.y);
      ctx.fillStyle = "rgba(40,24,14,.10)";
      ctx.beginPath(); ctx.ellipse(s.x + tw * .07, s.y + 2, tw * .34, tw * .13, 0, 0, 6.29); ctx.fill();
    }
  });
  items.forEach((it) => {
    if (it.p) isoPaintPiece(ctx, it.p, t);
    else if (it.c === isoChars.jake) isoDrawChar(ctx, it.c, typeof jakeSprite !== "undefined" ? jakeSprite.sheet : null, t, false);
    else if (it.c === isoChars.mia) isoDrawChar(ctx, it.c, roomNpcSheets.mia, t, false);
    else if (it.c === isoChars.leo) isoDrawChar(ctx, it.c, roomNpcSheets.leo, t, false);
    else if (it.c.sheet) isoDrawChar(ctx, it.c, it.c.sheet, t, false); /* party guests carry their own sheet (v2.7) */
    else isoDrawChar(ctx, it.c, null, t, true);
  });
  /* dust motes in the window light */
  ctx.fillStyle = "#fff8e0";
  isoMotes.forEach((m) => {
    const mx = m.x + Math.sin(t * .3 * m.sp + m.ph) * .3, my = m.y + Math.cos(t * .22 * m.sp + m.ph * 2) * .22;
    const s = isoToScreen(mx, my);
    ctx.globalAlpha = .14 + .12 * Math.sin(t * m.sp + m.ph);
    ctx.beginPath(); ctx.arc(s.x, s.y - tw * .3, 1.4, 0, 6.29); ctx.fill();
  });
  ctx.globalAlpha = 1;
  /* edit-mode ghost preview */
  if (editMode && isoHover) {
    const kindName = pendingInv ? ISO_DECOR_KIND[pendingInv] : (isoDrag ? isoDrag.piece.k : null);
    if (kindName) {
      const probe = { k: kindName, r: isoDrag ? isoDrag.piece.r : 0, x: 0, y: 0 };
      const fp = isoFp(probe);
      probe.x = Math.max(0, Math.min(GRID_W - fp.w, Math.round(isoHover.x - fp.w / 2)));
      probe.y = Math.max(0, Math.min(GRID_H - fp.d, Math.round(isoHover.y - fp.d / 2)));
      const ok = isoFitsIn(isoPieces, probe, isoDrag ? isoDrag.piece : null);
      isoDiamond(ctx, probe.x, probe.y, fp.w, fp.d, ok ? "rgba(90,220,130,.4)" : "rgba(240,80,80,.4)");
    }
  }
  /* placement sparkles */
  isoSparks = isoSparks.filter((s) => t - s.t0 < .55);
  isoSparks.forEach((s) => {
    const age = (t - s.t0) / .55, sx = s.x + s.vx * age * 30, sy = s.y + s.vy * age * 30 - age * 14;
    ctx.save(); ctx.globalAlpha = 1 - age; ctx.fillStyle = "#ffd76a";
    ctx.translate(sx, sy); ctx.rotate(age * 2 + s.ph);
    ctx.fillRect(-2.6, -.8, 5.2, 1.6); ctx.fillRect(-.8, -2.6, 1.6, 5.2);
    ctx.restore();
  });
  if (pal.dark) {
    const vg = ctx.createRadialGradient(isoW / 2, isoH / 2, isoH * .36, isoW / 2, isoH / 2, isoH * .85);
    vg.addColorStop(0, "rgba(0,0,16,0)"); vg.addColorStop(1, "rgba(0,0,16,.34)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, isoW, isoH);
  }
}
function isoSparkleAt(tx, ty) {
  const s = isoToScreen(tx, ty), t = performance.now() / 1000;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.28 + Math.random() * .5;
    isoSparks.push({ x: s.x, y: s.y - 8, vx: Math.cos(a) * (0.4 + Math.random() * .5), vy: Math.sin(a) * .4 - .3, t0: t, ph: Math.random() * 3 });
  }
}

/* ---------- update + loop ---------- */
function isoFace(c, vx, vy, ash) {
  const svx = vx - vy, svy = (vx + vy) * .5;
  if (ash) c.row = Math.abs(svx) > Math.abs(svy) ? (svx < 0 ? 3 : 0) : (svy < 0 ? 1 : 2);
  else c.row = Math.abs(svx) > Math.abs(svy) ? (svx < 0 ? 1 : 3) : (svy < 0 ? 0 : 2);
}
function isoUpdate(dt, t) {
  const j = isoChars.jake;
  j.moving = false;
  if (j.path.length) {
    const tgt = j.path[0], cx = tgt.x + .5, cy = tgt.y + .5;
    const dx = cx - j.x, dy = cy - j.y, dist = Math.hypot(dx, dy);
    const step = 4.2 * dt;
    if (dist < step) { j.x = cx; j.y = cy; j.path.shift(); }
    else { j.x += dx / dist * step; j.y += dy / dist * step; }
    if (dist > .01) { isoFace(j, dx, dy, false); j.moving = true; j.col = 1 + Math.floor(t * 9) % 8; }
  }
  if (!j.moving) j.col = 0;
  const a = isoChars.ash;
  const ax = j.x - .7, ay = j.y + .35, adx = ax - a.x, ady = ay - a.y, ad = Math.hypot(adx, ady);
  a.moving = false;
  if (a.spinUntil && performance.now() < a.spinUntil) {
    /* v2.12 happy spin: cycle the four facings in place, like town */
    const spinRows = [2, 0, 1, 3];
    a.row = spinRows[Math.floor((performance.now() - a.spinT0) / 110) % 4];
    a.col = 1;
  } else if (ad > .55) {
    const step = 3.9 * dt;
    a.x += adx / ad * Math.min(step, ad); a.y += ady / ad * Math.min(step, ad);
    isoFace(a, adx, ady, true); a.moving = true; a.col = Math.floor(t * 8) % 3;
  } else a.col = 0;
  /* party guests (v2.7): wander, compliment the decor, leave on time */
  if (roomsParty) {
    if (Date.now() >= roomsParty.endsAt) {
      roomsParty.guests.forEach((k) => { delete isoChars[k]; });
      roomsParty = null;
      chatBubble.textContent = "🎉 The party winds down — thanks for coming!";
      chatBubble.classList.add("show");
      showToast("Party over — thanks for coming! 🎉");
    } else {
      roomsParty.guests.forEach((k) => {
        const g = isoChars[k];
        if (!g) return;
        g.moving = false;
        if (g.path.length) {
          const tgt = g.path[0], cx = tgt.x + .5, cy = tgt.y + .5;
          const dx = cx - g.x, dy = cy - g.y, dist = Math.hypot(dx, dy);
          const step = 3.2 * dt;
          if (dist < step) { g.x = cx; g.y = cy; g.path.shift(); }
          else { g.x += dx / dist * step; g.y += dy / dist * step; }
          if (dist > .01) { isoFace(g, dx, dy, false); g.moving = true; g.col = 1 + Math.floor(t * 9) % 8; }
        }
        if (!g.moving) {
          g.col = 0;
          g.waitT -= dt * 1000;
          if (g.waitT <= 0) {
            g.waitT = 2600 + Math.random() * 3200;
            for (let tries = 0; tries < 8; tries++) {
              const tx2 = Math.floor(Math.random() * GRID_W), ty2 = Math.floor(Math.random() * GRID_H);
              if (!isoBlocked(tx2, ty2)) { const pth = isoPath(Math.floor(g.x), Math.floor(g.y), tx2, ty2); if (pth.length) { g.path = pth; break; } }
            }
          }
        }
        g.chatT -= dt * 1000;
        if (g.chatT <= 0) {
          g.chatT = 9000 + Math.random() * 9000;
          const n = (isoSave[currentRoomName] || []).length;
          const line = n >= 5 ? "This place is AMAZING 🤩" : n >= 2 ? "Love the decorating in here!" : "Cozy in here! 🏠";
          chatBubble.textContent = g.name + ": " + line;
          chatBubble.classList.add("show");
        }
      });
    }
  }
}
function isoLoop(ts) {
  if (!room.classList.contains("iso-on")) { isoRaf = 0; return; }
  isoRaf = requestAnimationFrame(isoLoop);
  const dt = Math.min(50, ts - (isoLastT || ts)); isoLastT = ts;
  if (dt > 0) isoFps = isoFps * .95 + (1000 / Math.max(dt, 1)) * .05;
  isoUpdate(dt / 1000, ts / 1000);
  isoDraw(ts / 1000);
}
function isoResize() {
  if (!isoCv || !isoCv.clientWidth) return;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  isoW = isoCv.clientWidth; isoH = isoCv.clientHeight;
  isoCv.width = Math.round(isoW * dpr); isoCv.height = Math.round(isoH * dpr);
  isoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function isoEnter() {
  isoResize();
  isoRebuild();
  ["jake", "mia", "leo", "ash"].forEach((k) => {
    const c = isoChars[k];
    if (isoBlocked(Math.floor(c.x), Math.floor(c.y))) { c.x = 5.5; c.y = 6; c.path = []; }
  });
  if (!isoRaf) { isoLastT = 0; isoRaf = requestAnimationFrame(isoLoop); }
}
function isoLeave() { if (isoRaf) cancelAnimationFrame(isoRaf); isoRaf = 0; }
function isoEditReset() { isoSel = null; isoDrag = null; }
window.addEventListener("resize", () => { if (room.classList.contains("iso-on")) isoResize(); });

/* ---------- pointer interaction ---------- */
function isoPieceAt(tx, ty) {
  let best = null, bestKey = -1;
  isoPieces.forEach((p) => {
    const fp = isoFp(p);
    if (tx >= p.x && tx < p.x + fp.w && ty >= p.y && ty < p.y + fp.d) {
      const key = (p.x + fp.w - .5) + (p.y + fp.d - .5);
      if (key > bestKey) { bestKey = key; best = p; }
    }
  });
  return best;
}
if (isoCv) {
  isoCv.addEventListener("pointermove", (e) => {
    isoHover = isoScreenToTile(e.offsetX, e.offsetY);
    if (isoDrag && isoHover) {
      const fp = isoFp(isoDrag.piece);
      const nx = Math.max(0, Math.min(GRID_W - fp.w, Math.round(isoHover.x - fp.w / 2)));
      const ny = Math.max(0, Math.min(GRID_H - fp.d, Math.round(isoHover.y - fp.d / 2)));
      if (nx !== isoDrag.piece.x || ny !== isoDrag.piece.y) isoDragMoved = true;
      isoDrag.nx = nx; isoDrag.ny = ny;
    }
  });
  isoCv.addEventListener("pointerdown", (e) => {
    isoHover = isoScreenToTile(e.offsetX, e.offsetY);
    isoDragMoved = false;
    if (editMode && !pendingInv && isoHover) {
      const p = isoPieceAt(Math.floor(isoHover.x), Math.floor(isoHover.y));
      if (p && p.stored) { isoDrag = { piece: p, nx: p.x, ny: p.y }; isoSel = p; }
    }
  });
  isoCv.addEventListener("pointerup", (e) => {
    if (!isoDrag) { isoDragMoved = false; return; }
    const p = isoDrag.piece, drag = isoDrag;
    isoDrag = null;
    if (!isoDragMoved) return; /* a plain click — the click handler selects */
    isoDragMoved = false;
    const drawer = $("#decorDrawer");
    if (drawer && !drawer.hidden) {
      const dr = drawer.getBoundingClientRect();
      if (e.clientX >= dr.left && e.clientX <= dr.right && e.clientY >= dr.top && e.clientY <= dr.bottom) {
        const list = isoSave[currentRoomName];
        const ix = list.indexOf(p.src);
        if (ix >= 0) list.splice(ix, 1);
        inv.push(p.item);
        isoSel = null;
        isoRebuild(); persist(); renderDecorChips();
        showToast(`${p.item} stored back in your inventory 📦`);
        return;
      }
    }
    const cand = { k: p.k, x: drag.nx, y: drag.ny, r: p.r };
    if (isoFitsIn(isoPieces, cand, p)) {
      p.src.x = drag.nx; p.src.y = drag.ny;
      isoSparkleAt(drag.nx + .5, drag.ny + .5);
      isoRebuild(); persist();
    } else showToast("No room there");
  });
  isoCv.addEventListener("click", (e) => {
    if (isoDragMoved) { isoDragMoved = false; return; }
    const tile = isoScreenToTile(e.offsetX, e.offsetY);
    const tx = Math.floor(tile.x), ty = Math.floor(tile.y);
    if (editMode) {
      if (pendingInv) {
        if (ROOM_COSMETICS[pendingInv]) { pendingInv = null; renderDecorChips(); showToast("That's a Closet cosmetic — it can't be placed as decor"); return; } /* v2.10.1 */
        const kind = ISO_DECOR_KIND[pendingInv];
        if (!kind) { showToast("That one stays a yard piece for now"); return; }
        const probe = { k: kind, r: 0, x: 0, y: 0 };
        const fp = isoFp(probe);
        probe.x = Math.max(0, Math.min(GRID_W - fp.w, Math.round(tile.x - fp.w / 2)));
        probe.y = Math.max(0, Math.min(GRID_H - fp.d, Math.round(tile.y - fp.d / 2)));
        if (!isoFitsIn(isoPieces, probe)) { showToast("No room there — try another tile"); return; }
        const ix = inv.indexOf(pendingInv);
        if (ix < 0) return;
        inv.splice(ix, 1);
        if (!isoSave) isoSave = { living: [], bedroom: [], kitchen: [] };
        if (!isoSave[currentRoomName]) isoSave[currentRoomName] = [];
        isoSave[currentRoomName].push({ k: kind, x: probe.x, y: probe.y, r: 0, item: pendingInv });
        pendingInv = null;
        isoRebuild(); persist(); renderDecorChips();
        isoSparkleAt(probe.x + fp.w / 2, probe.y + fp.d / 2);
        showToast("Placed! Drag it to move it, Rotate to turn it");
        return;
      }
      const p = isoPieceAt(tx, ty);
      isoSel = p && p.stored ? p : null;
      return;
    }
    const hit = isoPieceAt(tx, ty);
    if (hit && ISO_KINDS[hit.k].act === "fridge") { fridgeSnack(); return; }
    if (hit && ISO_KINDS[hit.k].act === "stove") { stoveCook(); return; }
    const clickS = { x: e.offsetX, y: e.offsetY };
    const near = (c) => { const s = isoToScreen(c.x, c.y); return Math.hypot(s.x - clickS.x, s.y - 10 - clickS.y) < 34; }; /* tight radius: a tile is only ~77px wide, so 48px clicks kept landing on neighbours */
    if (near(isoChars.mia)) { $("#npc").click(); return; }
    if (near(isoChars.leo)) { $("#npcLeo").click(); return; }
    if (near(isoChars.ash)) { $("#pet").click(); return; }
    if (tx >= 0 && ty >= 0 && tx < GRID_W && ty < GRID_H) isoSetJakeTarget(tx, ty);
  });
}
function isoRotateSelected() {
  if (!isoSel) { showToast("Click a placed piece first"); return; }
  const p = isoSel;
  const cand = { k: p.k, x: p.x, y: p.y, r: (p.r + 1) % 4 };
  if (!isoFitsIn(isoPieces, cand, p)) { showToast("No room to rotate it there"); return; }
  p.src.r = cand.r;
  isoRebuild(); persist();
  isoSparkleAt(p.x + .5, p.y + .5);
}
/* test/debug probe */
window.__bzRooms = {
  fps: () => Math.round(isoFps),
  pieces: () => isoPieces.length,
  stored: () => JSON.parse(JSON.stringify(isoSave || {})),
  jake: () => ({ x: +isoChars.jake.x.toFixed(2), y: +isoChars.jake.y.toFixed(2) }),
  screenOf: (tx, ty) => isoToScreen(tx, ty),
  tileAt: (px, py) => isoScreenToTile(px, py)
};

isoMigrate();
isoBooted = true;
isoRebuild();
if (ISO_ROOMS.includes(currentRoomName)) { room.classList.add("iso-on"); isoEnter(); }

renderDecor();
renderDecorChips();

/* ===== v2.0: LPC pixel sprites in My Rooms (same art as town, v1.9) =====
   Layers composite in town's lpcLayers order into a cached 576x320 sheet
   (rows up/left/down/right, 9 walk frames of 64px). The old CSS figure
   stays visible until every layer for that character loads; only then
   does the host get .sprited. A failed sheet = CSS figure, never nobody. */
const LPC_SKINS = ["#f6d3b3", "#eec2a0", "#d9a172", "#b87b4c", "#8d5a33", "#f2dcc9", "#c98f63"];
const LPC_HAIRS = ["#2b1b13", "#5b3a1e", "#a0602a", "#d9a441", "#e8d6b0", "#b5452b", "#7a4bd6", "#ff6fa5"];
const LPC_HS = { classic: "plain", long: "long", ponytail: "ponytail", bun: "bun", mohawk: "mohawk", bald: "bald" };
/* rooms OUTFITS -> nearest town garment colour (c-index):
   Everyday (white) c7, Sunny Yellow c3, Galaxy Purple c1, Forest Green c2 */
const JAKE_GARMENT = [7, 3, 1, 2];
const lpcSheetCache = {};

function lpcLayerNames(g, skinI, hairI, hs, torso, legs) {
  const names = [];
  if (hs === "ponytail") names.push(`hair_ponybg_h${hairI}.png`);
  names.push(`body_${g}_s${skinI}.png`);
  if (legs) names.push(`${legs}.png`);
  names.push(`shoes_${g}.png`);
  names.push(`${torso}.png`);
  names.push(`head_${g}_s${skinI}.png`);
  if (hs === "ponytail") names.push(`hair_ponyfg_h${hairI}.png`);
  else if (hs !== "bald") names.push(`hair_${hs}_h${hairI}.png`);
  return names;
}
function lpcLoadSheet(names) {
  const key = names.join("|");
  if (!lpcSheetCache[key]) {
    lpcSheetCache[key] = Promise.all(names.map((name) => new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error(name));
      im.src = `assets/lpc/${name}`;
    }))).then((imgs) => {
      const cv = document.createElement("canvas");
      cv.width = 576; cv.height = 320;
      const c2 = cv.getContext("2d");
      imgs.forEach((im) => c2.drawImage(im, 0, 0));
      return cv;
    }).catch(() => null); /* any layer missing -> CSS fallback */
  }
  return lpcSheetCache[key];
}
function lpcDrawFrame(canvas, sheet, row, col) {
  const c2 = canvas.getContext("2d");
  c2.imageSmoothingEnabled = false;
  c2.clearRect(0, 0, canvas.width, canvas.height);
  c2.drawImage(sheet, col * 64, row * 64, 64, 64, 0, 0, 64, 64);
}
function lpcMount(host, canvas, sheet, row) {
  if (!host || !canvas || !sheet) return false;
  lpcDrawFrame(canvas, sheet, row, 0);
  host.classList.add("sprited");
  return true;
}

/* Jake: skin/hair/style from the town save when there is one, shirt from
   the rooms outfit state. */
function jakeLook() {
  let skinI = 0, hairI = 0, hs = "plain";
  try {
    const town = JSON.parse(localStorage.getItem("yoville-save-v1") || "null");
    const p = town && town.player;
    if (p) {
      const si = LPC_SKINS.indexOf(p.skin); if (si >= 0) skinI = si;
      const hi = LPC_HAIRS.indexOf(p.hair); if (hi >= 0) hairI = hi;
      if (LPC_HS[p.hairStyle]) hs = LPC_HS[p.hairStyle];
    }
  } catch {}
  return { skinI, hairI, hs };
}
const jakeSprite = { sheet: null, row: 2, col: 0, timer: null, stopTimer: null };
function jakeSheetFor(outfitIndex) {
  const look = jakeLook();
  const gi = JAKE_GARMENT[outfitIndex] ?? JAKE_GARMENT[0];
  return lpcLoadSheet(lpcLayerNames("m", look.skinI, look.hairI, look.hs,
    `torso_tshirt_m_c${gi}`, "legs_pants_m_p0"));
}
function applyJakeOutfit() {
  jakeSheetFor(outfit).then((sheet) => {
    if (!sheet) return; /* keep previous sprite / CSS figure */
    jakeSprite.sheet = sheet;
    const canvas = $("#spriteJake");
    if (canvas) {
      lpcDrawFrame(canvas, sheet, jakeSprite.row, jakeSprite.col);
      avatar.classList.add("sprited");
    }
  });
}
function jakeWalkTo(targetX) {
  if (!jakeSprite.sheet) return;
  const canvas = $("#spriteJake");
  if (!canvas) return;
  const currentX = parseFloat(avatar.style.getPropertyValue("--x")) || 56;
  const dx = targetX - currentX;
  jakeSprite.row = dx < -1 ? 1 : dx > 1 ? 3 : 2; /* left / right / down */
  clearInterval(jakeSprite.timer);
  clearTimeout(jakeSprite.stopTimer);
  let frame = 1;
  const step = () => {
    jakeSprite.col = frame;
    lpcDrawFrame(canvas, jakeSprite.sheet, jakeSprite.row, frame);
    frame = frame >= 8 ? 1 : frame + 1;
  };
  step();
  jakeSprite.timer = setInterval(step, 80);
  jakeSprite.stopTimer = setTimeout(() => {
    clearInterval(jakeSprite.timer);
    jakeSprite.row = 2; jakeSprite.col = 0;
    if (jakeSprite.sheet) lpcDrawFrame(canvas, jakeSprite.sheet, 2, 0);
  }, 650);
}

/* Mia + Leo: their exact town resident looks. Ash: the town dog sheet,
   right-facing standing frame (rooms Ash is a side profile).
   v2.4: the loaded sheets are also stashed for the iso canvas. */
const roomNpcSheets = { mia: null, leo: null };
let roomAshImg = null;
function initRoomSprites() {
  applyJakeOutfit();
  JAKE_GARMENT.forEach((_, i) => jakeSheetFor(i)); /* preload wardrobe */
  lpcLoadSheet(lpcLayerNames("f", 0, 1, "long", "torso_tshirt_f_c0", "legs_pants_f_p0"))
    .then((sheet) => { roomNpcSheets.mia = sheet; lpcMount($("#npc"), $("#spriteMia"), sheet, 2); });
  lpcLoadSheet(lpcLayerNames("m", 2, 0, "plain", "torso_tshirt_m_c2", "legs_pants_m_p0"))
    .then((sheet) => { roomNpcSheets.leo = sheet; lpcMount($("#npcLeo"), $("#spriteLeo"), sheet, 2); });
  const ashImg = new Image();
  roomAshImg = ashImg;
  ashImg.onload = () => {
    const canvas = $("#spriteAsh"), host = $("#pet");
    if (!canvas || !host) return;
    const c2 = canvas.getContext("2d");
    c2.imageSmoothingEnabled = false;
    c2.clearRect(0, 0, 32, 32);
    c2.drawImage(ashImg, 0, 0, 32, 32, 0, 0, 32, 32); /* row right, standing */
    /* Ash's collar on the Yard sprite too (v2.8, re-anchored
       v2.10.1: the measured row-right neck anchors + town strokes;
       v2.13: in whichever colour he's wearing) */
    const yc = roomsCollar();
    c2.lineCap = "round";
    c2.strokeStyle = yc.band; c2.lineWidth = 2.7;
    c2.beginPath(); c2.moveTo(19, 11.5); c2.lineTo(21.5, 18.8); c2.stroke();
    c2.strokeStyle = yc.shade; c2.lineWidth = 1;
    c2.beginPath(); c2.moveTo(19, 13.1); c2.lineTo(21.5, 20.4); c2.stroke();
    host.classList.add("sprited");
  };
  ashImg.onerror = () => {}; /* CSS Ash stays */
  ashImg.src = "assets/lpc/ash.png";
}
/* ---------- house parties + photo capture (v2.7) ----------
   Party: friends at 30+ hearts in the town save visit the iso rooms
   as LPC sprites, wander, and compliment the decor in the chat
   bubble. Photo: the iso canvas rasterises to a framed PNG; the
   Yard is a DOM scene, so since v2.11.1 main captures the room's
   rect of the real window (bz:captureRect) and the PNG goes
   through the same frame + download finisher. */
let roomsParty = null;
const ROOM_GUESTS = {
  Nora:  { g: "f", skinI: 3, hairI: 0, hs: "plain",    torso: "torso_tshirt_f_c3" },
  Pip:   { g: "f", skinI: 4, hairI: 1, hs: "ponytail", torso: "torso_tshirt_f_c1" },
  Junie: { g: "f", skinI: 5, hairI: 5, hs: "long",     torso: "torso_tshirt_f_c6" },
  Marco: { g: "m", skinI: 6, hairI: 6, hs: "plain",    torso: "torso_tshirt_m_c7" },
  Tess:  { g: "f", skinI: 0, hairI: 7, hs: "bun",      torso: "torso_tshirt_f_c5" },
  Asher: { g: "m", skinI: 1, hairI: 3, hs: "plain",    torso: "torso_tshirt_m_c4" },
  Otis:  { g: "m", skinI: 0, hairI: 1, hs: "plain",    torso: "torso_tshirt_m_c0" },
  Wren:  { g: "f", skinI: 2, hairI: 0, hs: "long",     torso: "torso_tshirt_f_c2" },
  Dax:   { g: "m", skinI: 1, hairI: 3, hs: "mohawk",   torso: "torso_tshirt_m_c4" },
  Lola:  { g: "f", skinI: 3, hairI: 0, hs: "bun",      torso: "torso_tshirt_f_c3" }
};
function townFriends() {
  try {
    const t = JSON.parse(localStorage.getItem("yoville-save-v1") || "null");
    return (t && t.friends) || {};
  } catch { return {}; }
}
async function startRoomsParty() {
  if (roomsParty) { showToast("The party's already going! 🎉"); return; }
  if (!isoHandlesRoom()) { showToast("Head into the Living Room, Bedroom or Kitchen to host 🎉"); return; }
  const fr = townFriends();
  const names = Object.keys(ROOM_GUESTS).filter((nm) => (fr[nm] || 0) >= 30).slice(0, 2);
  if (!names.length) { showToast("No close friends yet — reach 30❤️ with someone in Town first"); return; }
  roomsParty = { endsAt: Date.now() + 180000, guests: [] };
  for (const nm of names) {
    const d = ROOM_GUESTS[nm];
    const sheet = await lpcLoadSheet(lpcLayerNames(d.g, d.skinI, d.hairI, d.hs, d.torso, "legs_pants_" + d.g + "_p0"));
    const key = "guest" + nm;
    isoChars[key] = { x: 4.5 + roomsParty.guests.length * 1.2, y: 7.3, row: 2, col: 0, path: [], moving: false, name: nm, sheet, guest: true, waitT: 1200 + roomsParty.guests.length * 700, chatT: 3500 + roomsParty.guests.length * 2000 };
    roomsParty.guests.push(key);
  }
  chatBubble.textContent = "🎉 " + names.join(" & ") + " came over for a party!";
  chatBubble.classList.add("show");
  showToast("Party started! 🎉 " + names.join(", ") + " came over");
}
$("#partyButton").addEventListener("click", startRoomsParty);
function roomsSavePNG(out) {
  const octx = out.getContext("2d");
  const u = out.width / 900, bw = Math.max(10, Math.round(14 * u));
  octx.strokeStyle = "#ffffff"; octx.lineWidth = bw;
  octx.strokeRect(bw / 2, bw / 2, out.width - bw, out.height - bw);
  octx.font = "900 " + Math.round(20 * u) + "px Nunito, sans-serif";
  octx.textAlign = "right";
  octx.shadowColor = "rgba(0,0,0,.45)"; octx.shadowBlur = 6 * u;
  octx.fillStyle = "#ffffff";
  octx.fillText("🪲 BugzVille — My Rooms", out.width - 22 * u, out.height - 20 * u);
  const a = document.createElement("a");
  a.download = "bugzville-rooms-" + Date.now() + ".png";
  a.href = out.toDataURL("image/png");
  document.body.appendChild(a); a.click(); a.remove();
  showToast("Photo saved 📸");
  return a.href.length;
}
function roomsCapture() {
  if (isoHandlesRoom() && isoCv) {
    const out = document.createElement("canvas");
    out.width = isoCv.width; out.height = isoCv.height;
    out.getContext("2d").drawImage(isoCv, 0, 0);
    return roomsSavePNG(out);
  }
  if (currentRoomName === "yard") return yardCapture();
  showToast("Photos snap in the indoor rooms 📷 — head inside!");
  return false;
}
/* v2.11.1: the Yard is a DOM scene — no canvas to rasterise. Main
   captures the room's rect of the real window (bz:captureRect via
   the preload) and the PNG flows through the same frame + download
   finisher as the iso rooms. Photo mode comes off for the shot so
   its CSS frame/filter don't bake in (the finisher draws the frame,
   exactly like the canvas photos), and the chat bubble hides — it
   never appears in the canvas photos either. */
async function yardCapture() {
  if (!window.yoworldApp || !window.yoworldApp.captureRect) { showToast("Yard photos need the desktop app 📷"); return false; }
  const wasPhoto = room.classList.contains("photo-mode");
  const bubbleShown = chatBubble.classList.contains("show");
  if (wasPhoto) room.classList.remove("photo-mode");
  if (bubbleShown) chatBubble.classList.remove("show");
  /* UI chrome that overlaps the room rect hides for the shot — the
     canvas photos contain scene only, so the Yard photo must too.
     visibility (not display) so the room's rect cannot move. */
  const chrome = [".scene-toolbar", "#toast"].map((s) => $(s)).filter(Boolean);
  const chromeVis = chrome.map((el) => el.style.visibility);
  chrome.forEach((el) => { el.style.visibility = "hidden"; });
  try {
    /* let the hidden chrome actually leave the compositor — the Yard
       has no render loop pushing frames, so rAF alone can resolve
       before the new state is presented; a short settle is reliable */
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => setTimeout(r, 400));
    const b = room.getBoundingClientRect();
    const url = await window.yoworldApp.captureRect({ x: b.left, y: b.top, width: b.width, height: b.height });
    if (!url) { showToast("Photo didn't come out 📷 — try again!"); return false; }
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const out = document.createElement("canvas");
    out.width = img.naturalWidth; out.height = img.naturalHeight;
    out.getContext("2d").drawImage(img, 0, 0);
    return roomsSavePNG(out);
  } catch { showToast("Photo didn't come out 📷 — try again!"); return false; }
  finally {
    chrome.forEach((el, i) => { el.style.visibility = chromeVis[i]; });
    if (wasPhoto) room.classList.add("photo-mode");
    if (bubbleShown) chatBubble.classList.add("show");
  }
}
window.__bzRoomsPhoto = { capture: roomsCapture };
$("#photoSaveButton").addEventListener("click", roomsCapture);

/* version label (v2.8.1): the LIVE app version via the Electron
   preload (app.getVersion() in main), package.json fallback in a
   plain browser — never a hard-coded string. */
(function fillVersionLabels() {
  const apply = (ver) => { if (ver) $$("[data-ver]").forEach((el) => { el.textContent = " · v" + ver; }); };
  if (window.yoworldApp && window.yoworldApp.version) apply(window.yoworldApp.version);
  else fetch("package.json").then((r) => r.json()).then((j) => apply(j.version)).catch(() => {});
})();

/* auto-update notice (v2.9.0): same banner as the town page */
if (window.yoworldApp && window.yoworldApp.onUpdate) {
  window.yoworldApp.onUpdate((u) => {
    if (!u) return;
    if (u.state === "available") showToast("⬆️ Update v" + u.version + " downloading…");
    else if (u.state === "downloaded") {
      const b = $("#updateBanner"), t = $("#updateText");
      if (b && t) { t.textContent = "⬆️ v" + u.version + " is ready — "; b.hidden = false; }
    }
  });
  const ubBtn = $("#updateBtn");
  if (ubBtn) ubBtn.addEventListener("click", () => { if (window.yoworldApp.installUpdate) window.yoworldApp.installUpdate(); });
}

initRoomSprites();
applyTownSky();
