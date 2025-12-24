import { app, BrowserWindow, ipcMain } from "electron";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = !app.isPackaged;

function createWindow() {
  const win = new BrowserWindow({
    width: 1240,
    height: 780,
    backgroundColor: "#040052",
    title: "",
    icon: null,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL("http://localhost:5173");
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  win.once("ready-to-show", () => win.show());
}

app.whenReady().then(() => {
  createWindow();

  ipcMain.handle("path.userData", () => app.getPath("userData"));

  ipcMain.handle("fs.readFile", async (e, p) => {
    try {
      if (!fs.existsSync(p)) return null;
      return fs.readFileSync(p, "utf8");
    } catch {
      return null;
    }
  });

  ipcMain.handle("fs.writeFile", async (e, p, data) => {
    try {
      fs.writeFileSync(
        p,
        typeof data === "string" ? data : JSON.stringify(data),
        "utf8"
      );
      return true;
    } catch (err) {
      console.error("❌ خطا در نوشتن فایل:", err);
      return false;
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
