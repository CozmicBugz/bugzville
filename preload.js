// BugzVille runs entirely as a local front-end game.
// The preload stays intentionally empty of privileged APIs:
// contextIsolation is on and the page gets no Node access.
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("yoworldApp", {
  platform: process.platform,
  isElectron: true,
});
