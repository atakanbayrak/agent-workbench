// Agent Workbench — Electron main process.
//
// The UI and API are the Next.js app. In development Electron only opens a window on the running
// `next dev` server (AW_DEV_URL, set by electron/dev.cjs). Otherwise it starts the built Next.js
// server inside this process on 127.0.0.1 with a random port and loads it.

const { app, BrowserWindow, shell } = require("electron");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const DEV_URL = process.env.AW_DEV_URL;

app.setName("Agent Workbench");

// One window per machine: a second launch focuses the existing one.
if (!app.requestSingleInstanceLock()) app.quit();

let mainWindow = null;

/** Starts the production Next.js server (requires `next build`). Resolves to its base URL. */
async function startNextServer() {
  const next = require("next");
  const nextApp = next({ dev: false, dir: ROOT });
  await nextApp.prepare();
  const handle = nextApp.getRequestHandler();
  const server = http.createServer((req, res) => handle(req, res));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  // "localhost" (not 127.0.0.1) so the app's localhost-only request guards match the Host header.
  return `http://localhost:${server.address().port}`;
}

function createWindow(baseUrl) {
  const origin = new URL(baseUrl).origin;
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: "#1e1f22",
    title: "Agent Workbench",
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());

  // Links to other sites (Claude Console, docs, PRs) open in the system browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin !== origin) {
      event.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });

  mainWindow.loadURL(baseUrl);
  mainWindow.on("closed", () => (mainWindow = null));
}

app.on("second-instance", () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(async () => {
  try {
    const baseUrl = DEV_URL || (await startNextServer());
    createWindow(baseUrl);
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow(baseUrl);
    });
  } catch (error) {
    const { dialog } = require("electron");
    dialog.showErrorBox("Agent Workbench başlatılamadı", String(error && error.stack ? error.stack : error));
    app.quit();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
