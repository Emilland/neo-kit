const fs = require("node:fs");
const path = require("node:path");
const { app, BrowserWindow, ipcMain, shell } = require("electron");
const { Bridge, PORT } = require("./bridge");
const { CATEGORIES, scanLibrary } = require("./library");

const LIBRARY = path.join(__dirname, "..", "library");
const bridge = new Bridge();
let window = null;
let problem = "";
let heartbeat = null;

const send = (channel, data) => window && !window.isDestroyed() && window.webContents.send(channel, data);

// The After Effects panel is ExtendScript, so it reads this small text file instead of a socket.
function writeStatusFile(running) {
  const folder = path.join(app.getPath("appData"), "Neo Kit");
  const lines = [
    `version=${app.getVersion()}`,
    `running=${running ? 1 : 0}`,
    `time=${Date.now()}`,
    `library=${LIBRARY}`,
    ...scanLibrary(LIBRARY).map((c) => `count.${c.id}=${c.items.length}`),
  ];
  try {
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, "status.txt"), lines.join("\n") + "\n", "utf8");
  } catch (error) {
    console.error("status.txt:", error.message);
  }
}

function setProblem(text) {
  problem = text;
  console.error(text);
  send("problem", problem);
}

function createWindow() {
  window = new BrowserWindow({
    width: 1060,
    height: 700,
    minWidth: 720,
    minHeight: 480,
    backgroundColor: "#16171a",
    title: "Neo Kit",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.on("closed", () => (window = null));
  window.loadFile(path.join(__dirname, "renderer", "index.html"));
}

ipcMain.handle("state", () => ({
  version: app.getVersion(),
  library: scanLibrary(LIBRARY),
  premiere: bridge.status(),
  problem,
}));
ipcMain.handle("library", () => scanLibrary(LIBRARY));
ipcMain.handle("open-folder", async (_event, id) => {
  if (!CATEGORIES.some((c) => c.id === id)) throw new Error("Naməlum bölmə");
  const folder = path.join(LIBRARY, id);
  fs.mkdirSync(folder, { recursive: true });
  const error = await shell.openPath(folder);
  if (error) throw new Error(error);
});
ipcMain.handle("premiere-test", async () => {
  try {
    return { ok: true, data: await bridge.request("projectInfo") };
  } catch (error) {
    return { ok: false, error: error.message };
  }
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.whenReady().then(async () => {
    bridge.on("status", (status) => send("premiere", status));
    bridge.on("problem", (error) => setProblem(`Bağlantı xətası: ${error.message}`));
    bridge.on("rejected", (origin) => console.warn("Rədd edilən bağlantı:", origin));
    createWindow();
    writeStatusFile(true);
    heartbeat = setInterval(() => writeStatusFile(true), 10000);
    try {
      await bridge.start();
    } catch (error) {
      setProblem(
        error.code === "EADDRINUSE"
          ? `${PORT} portu başqa proqramda məşğuldur. Panel qoşula bilməyəcək.`
          : `Bağlantı açılmadı: ${error.message}`
      );
    }
  });
  app.on("window-all-closed", () => app.quit());
  app.on("will-quit", () => {
    clearInterval(heartbeat);
    bridge.stop();
    writeStatusFile(false);
  });
}
