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
let currentRoomName = "living";
let pendingInv = null;
let selDecor = null;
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
    localStorage.setItem("yoworld-save", JSON.stringify({ coins, quest: questCount, visited: [...visitedThemes], rewarded: questRewarded, outfit, xp, bonusDate, lastCook, inv, decor }));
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
  if (editMode) {
    /* v1.6: with an inventory item in hand, a room click places it */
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
  else { pendingInv = null; selDecor = null; renderDecor(); showToast("Room saved"); }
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
  inv.forEach((name) => { counts[name] = (counts[name] || 0) + 1; });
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
const fridgeEl = $(".fridge");
if (fridgeEl) fridgeEl.addEventListener("click", () => {
  if (editMode) return;
  const snack = SNACKS[Math.floor(Math.random() * SNACKS.length)];
  gainXP(2);
  showToast(`You grabbed ${snack}`);
  chatBubble.textContent = SNACK_LINES[Math.floor(Math.random() * SNACK_LINES.length)];
  chatBubble.classList.add("show");
  clearTimeout(chatBubble.timer);
  chatBubble.timer = setTimeout(() => chatBubble.classList.remove("show"), 2600);
});
const stoveEl = $(".stove");
if (stoveEl) stoveEl.addEventListener("click", () => {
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
});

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

function setRoom(name) {
  currentRoomName = name;
  renderDecor();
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
  showToast(room.classList.contains("photo-mode") ? "Photo mode on" : "Photo mode off");
});

$("#profileButton").addEventListener("click", () => showToast(`Jake · Level ${level()} · ${xp} XP`));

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
   right-facing standing frame (rooms Ash is a side profile). */
function initRoomSprites() {
  applyJakeOutfit();
  JAKE_GARMENT.forEach((_, i) => jakeSheetFor(i)); /* preload wardrobe */
  lpcLoadSheet(lpcLayerNames("f", 0, 1, "long", "torso_tshirt_f_c0", "legs_pants_f_p0"))
    .then((sheet) => lpcMount($("#npc"), $("#spriteMia"), sheet, 2));
  lpcLoadSheet(lpcLayerNames("m", 2, 0, "plain", "torso_tshirt_m_c2", "legs_pants_m_p0"))
    .then((sheet) => lpcMount($("#npcLeo"), $("#spriteLeo"), sheet, 2));
  const ashImg = new Image();
  ashImg.onload = () => {
    const canvas = $("#spriteAsh"), host = $("#pet");
    if (!canvas || !host) return;
    const c2 = canvas.getContext("2d");
    c2.imageSmoothingEnabled = false;
    c2.clearRect(0, 0, 32, 32);
    c2.drawImage(ashImg, 0, 0, 32, 32, 0, 0, 32, 32); /* row right, standing */
    host.classList.add("sprited");
  };
  ashImg.onerror = () => {}; /* CSS Ash stays */
  ashImg.src = "assets/lpc/ash.png";
}
initRoomSprites();
