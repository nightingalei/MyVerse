import { app, BrowserWindow, Menu } from "electron";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rendererDistDir = join(__dirname, "../../../dist-renderer");
function installApplicationMenu() {
    if (process.platform === "darwin") {
        const template = [
            {
                label: "MyVerse",
                submenu: [
                    { role: "about" },
                    { type: "separator" },
                    { role: "services" },
                    { type: "separator" },
                    { role: "hide" },
                    { role: "hideOthers" },
                    { role: "unhide" },
                    { type: "separator" },
                    { role: "quit" },
                ],
            },
            {
                label: "File",
                submenu: [
                    { label: "New Map", accelerator: "CmdOrCtrl+N" },
                    { label: "Open", accelerator: "CmdOrCtrl+O" },
                    { type: "separator" },
                    { label: "Save", accelerator: "CmdOrCtrl+S" },
                    { label: "Export" },
                ],
            },
            {
                label: "Edit",
                submenu: [
                    { role: "undo" },
                    { role: "redo" },
                    { type: "separator" },
                    { role: "cut" },
                    { role: "copy" },
                    { role: "paste" },
                    { role: "selectAll" },
                ],
            },
            {
                label: "View",
                submenu: [
                    { role: "reload" },
                    { role: "forceReload" },
                    { role: "toggleDevTools" },
                ],
            },
            {
                label: "Plugins",
                submenu: [{ label: "Manage Plugins" }],
            },
            {
                role: "window",
                submenu: [{ role: "minimize" }, { role: "zoom" }],
            },
        ];
        Menu.setApplicationMenu(Menu.buildFromTemplate(template));
        return;
    }
    Menu.setApplicationMenu(null);
}
function createMainWindow() {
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
    }
    else {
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
//# sourceMappingURL=index.js.map