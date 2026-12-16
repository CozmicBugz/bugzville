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
});
