const { app, BrowserWindow, Menu, ipcMain } = require("electron");
const path = require("path");

/* the renderer reads the live app version through the preload (v2.8.1:
   version labels in the UI come from here, never a hard-coded string) */
ipcMain.on("bz:version", (e) => { e.returnValue = app.getVersion(); });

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
