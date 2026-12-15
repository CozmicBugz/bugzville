const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const room = $("#room");
const avatar = $("#avatar");
const coinCount = $("#coinCount");
const toast = $("#toast");
const chatBubble = $("#chatBubble");
const shopDrawer = $("#shopDrawer");
const backdrop = $("#backdrop");
let coins = 1240;
let editMode = false;
let questCount = 3;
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
  if (editMode || event.target.closest(".furniture") || event.target.closest(".npc") || event.target.closest(".avatar")) return;
  const rect = room.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  if (y > 34 && y < 88) {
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
    else if (item.dataset.panel === "wardrobe") showToast("Wardrobe preview coming soon");
    else if (item.dataset.panel === "friends") showToast("Your friends are online!");
  });
});

$("#closeShop").addEventListener("click", closeShop);
backdrop.addEventListener("click", closeShop);

$("#editButton").addEventListener("click", () => {
  editMode = !editMode;
  room.classList.toggle("edit-mode", editMode);
  $("#editButton").innerHTML = editMode
    ? '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg> Done'
    : '<svg viewBox="0 0 24 24"><path d="M4 20h4l11-11-4-4L4 16v4Zm9-13 4 4" /></svg> Edit Room';
  showToast(editMode ? "Tap furniture to collect" : "Room saved");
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

$$(".shop-item").forEach((item) => {
  item.addEventListener("click", () => {
    const cost = Number(item.dataset.cost);
    if (coins < cost) {
      showToast("You need more coins");
      return;
    }
    coins -= cost;
    coinCount.textContent = formatCoins(coins);
    questCount = Math.min(5, questCount + 1);
    $("#questText").textContent = `${questCount}/5`;
    $("#questProgress").style.width = `${questCount * 20}%`;
    showToast(`${item.dataset.item} added to your room`);
    closeShop();
  });
});

$("#cameraButton").addEventListener("click", () => {
  room.classList.toggle("photo-mode");
  showToast(room.classList.contains("photo-mode") ? "Photo mode on" : "Photo mode off");
});

$("#profileButton").addEventListener("click", () => showToast("Jake · Level 12"));
