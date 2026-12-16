const { app, BrowserWindow, Menu, ipcMain } = require("electron");
const path = require("path");

/* the renderer reads the live app version through the preload (v2.8.1:
   version labels in the UI come from here, never a hard-coded string) */
ipcMain.on("bz:version", (e) => { e.returnValue = app.getVersion(); });

/* photo capture for DOM scenes (v2.11.1): the My Rooms Yard is a CSS
   scene with no canvas to rasterise, so the renderer asks main to
   capture that rect of the real window. The PNG comes back as a data
   URL and the renderer frames + downloads it through the exact same
   path as the canvas photos. Any failure returns null and the game
   carries on. */
ipcMain.handle("bz:captureRect", async (e, rect) => {
  try {
    if (!rect || !(rect.width > 0) || !(rect.height > 0)) return null;
    const img = await e.sender.capturePage({
      x: Math.max(0, Math.round(rect.x)),
      y: Math.max(0, Math.round(rect.y)),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    });
    return img.toDataURL();
  } catch (err) {
    console.log("[photo] capturePage failed:", err && err.message);
    return null;
  }
});

/* ---------------- auto-update (v2.9.0) ----------------
   Packaged builds only: check the GitHub Releases feed shortly after
   launch, download in the background, and let the game offer a
   restart via the banner. Any failure (offline, no newer release,
   feed hiccup) is logged and otherwise silent — the updater must
   never break the game. */
let mainWin = null;
let autoUpdater = null;
if (app.isPackaged) {
  try { autoUpdater = require("electron-updater").autoUpdater; }
  catch (e) { console.log("[update] electron-updater unavailable:", e.message); }
}
let updaterWired = false;
function wireUpdater() {
  if (!autoUpdater || updaterWired) return;
  updaterWired = true;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = false;
  const send = (payload) => { if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send("bz:update", payload); };
  autoUpdater.on("checking-for-update", () => console.log("[update] checking for updates…"));
  autoUpdater.on("update-available", (info) => { console.log("[update] available:", info && info.version); send({ state: "available", version: info && info.version }); });
  autoUpdater.on("update-not-available", () => console.log("[update] up to date"));
  autoUpdater.on("download-progress", (p) => console.log("[update] downloading " + Math.round(p.percent) + "%"));
  autoUpdater.on("update-downloaded", (info) => { console.log("[update] downloaded:", info && info.version); send({ state: "downloaded", version: info && info.version }); });
  autoUpdater.on("error", (err) => console.log("[update] check failed, continuing without it:", err && err.message));
  setTimeout(() => {
    try {
      const r = autoUpdater.checkForUpdates();
      if (r && r.catch) r.catch((e) => console.log("[update] check rejected:", e && e.message));
    } catch (e) { console.log("[update] check threw:", e.message); }
  }, 4000);
}
ipcMain.on("bz:installUpdate", () => {
  if (autoUpdater) { try { autoUpdater.quitAndInstall(); } catch (e) { console.log("[update] quitAndInstall failed:", e.message); } }
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    title: "BugzVille — Make It Your World",
    backgroundColor: "#171738",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile("index.html");
  mainWin = win;
  wireUpdater();
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
