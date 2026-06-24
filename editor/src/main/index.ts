import { app, BrowserWindow, Menu } from "electron";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rendererDistDir = join(__dirname, "../../../dist-renderer");

function installApplicationMenu(): void {
  if (process.platform === "darwin") {
    const template = [
      {
        label: "MyVerse",
        submenu: [
          { role: "about" as const },
          { type: "separator" as const },
          { role: "services" as const },
          { type: "separator" as const },
          { role: "hide" as const },
          { role: "hideOthers" as const },
          { role: "unhide" as const },
          { type: "separator" as const },
          { role: "quit" as const },
        ],
      },
      {
        label: "File",
        submenu: [
          { label: "New Map", accelerator: "CmdOrCtrl+N" },
          { label: "Open", accelerator: "CmdOrCtrl+O" },
          { type: "separator" as const },
          { label: "Save", accelerator: "CmdOrCtrl+S" },
          { label: "Export" },
        ],
      },
      {
        label: "Edit",
        submenu: [
          { role: "undo" as const },
          { role: "redo" as const },
          { type: "separator" as const },
          { role: "cut" as const },
          { role: "copy" as const },
          { role: "paste" as const },
          { role: "selectAll" as const },
        ],
      },
      {
        label: "View",
        submenu: [
          { role: "reload" as const },
          { role: "forceReload" as const },
          { role: "toggleDevTools" as const },
        ],
      },
      {
        label: "Plugins",
        submenu: [{ label: "Manage Plugins" }],
      },
      {
        role: "window" as const,
        submenu: [{ role: "minimize" as const }, { role: "zoom" as const }],
      },
    ];

    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
    return;
  }

  Menu.setApplicationMenu(null);
}

function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1080,
    minHeight: 720,
    backgroundColor: "#f3eee5",
    autoHideMenuBar: process.platform !== "darwin",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devServerUrl = process.env["VITE_DEV_SERVER_URL"];

  if (devServerUrl) {
    void window.loadURL(devServerUrl);
    window.webContents.openDevTools({ mode: "detach" });
  } else {
    void window.loadFile(join(rendererDistDir, "index.html"));
  }

  return window;
}

app.whenReady().then(() => {
  installApplicationMenu();
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
