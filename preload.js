// BugzVille runs entirely as a local front-end game.
// The preload stays intentionally empty of privileged APIs:
// contextIsolation is on and the page gets no Node access.
const { contextBridge, ipcRenderer } = require("electron");

let appVersion = null;
try { appVersion = ipcRenderer.sendSync("bz:version"); } catch (e) { /* main too old — renderer falls back */ }

contextBridge.exposeInMainWorld("yoworldApp", {
  platform: process.platform,
  isElectron: true,
  version: appVersion,
  /* auto-update (v2.9.0): main forwards updater events; the game
     shows the banner and calls installUpdate from its button */
  onUpdate: (cb) => { try { ipcRenderer.on("bz:update", (e, payload) => cb(payload)); } catch (e) {} },
  installUpdate: () => { try { ipcRenderer.send("bz:installUpdate"); } catch (e) {} },
  /* photo capture for DOM scenes (v2.11.1): resolves to a PNG data
     URL of the given page rect, or null when capture is unavailable */
  captureRect: (rect) => { try { return ipcRenderer.invoke("bz:captureRect", rect); } catch (e) { return Promise.resolve(null); } },
});
