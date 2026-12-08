const { app, BrowserWindow, ipcMain, net, protocol } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const desktopUrl = 'aether://app/';
const bundleRoot = path.join(__dirname, '..', 'dist');
protocol.registerSchemesAsPrivileged([{
  scheme: 'aether',
  privileges: { standard: true, secure: true, supportFetchAPI: true },
}]);

async function serveBundle(request) {
  const url = new URL(request.url);
  if (url.hostname !== 'app') return new Response(null, { status: 404 });
  try {
    const pathname = decodeURIComponent(url.pathname);
    const file = path.resolve(bundleRoot, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(bundleRoot + path.sep)) return new Response(null, { status: 404 });
    if (request.method === 'HEAD') {
      const info = await fs.promises.stat(file);
      return new Response(null, { status: info.isFile() ? 200 : 404 });
    }
    if (request.method !== 'GET') return new Response(null, { status: 405 });
    return await net.fetch(pathToFileURL(file).href, { headers: request.headers });
  } catch {
    return new Response(null, { status: 404 });
  }
}


// Hardware WebGL2 acceleration flags for 4K PBR textures and native .exr HDRIs
app.commandLine.appendSwitch('enable-gpu-rasterization');

let mainWindow = null;

function getSavePath() {
  return path.join(app.getPath('userData'), 'savegame.json');
}

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'build', 'icon.png');
  mainWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    minWidth: 1280,
    minHeight: 720,
    backgroundColor: '#121417',
    autoHideMenuBar: true,
    show: false,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  const appUrl = !app.isPackaged && devUrl ? devUrl : desktopUrl;
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== new URL(appUrl).origin || !url.startsWith(appUrl)) event.preventDefault();
  });
  void mainWindow.loadURL(appUrl);

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F11' && input.type === 'keyDown') {
      event.preventDefault();
      if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });
}

ipcMain.handle('desktop:toggleFullscreen', () => {
  if (!mainWindow) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return next;
});

ipcMain.handle('desktop:isFullscreen', () => Boolean(mainWindow?.isFullScreen()));

ipcMain.handle('desktop:quitApp', () => {
  app.quit();
});

ipcMain.handle('desktop:getPlatformInfo', () => ({
  platform: process.platform,
  arch: process.arch,
  version: app.getVersion(),
  isPackaged: app.isPackaged,
}));

ipcMain.handle('desktop:loadSavegame', () => {
  try {
    const file = getSavePath();
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
});

ipcMain.handle('desktop:writeSavegame', (_event, payload) => {
  try {
    const file = getSavePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(payload, null, 2), 'utf8');
    return true;
  } catch {
    return false;
  }
});

app.whenReady().then(() => {
  protocol.handle('aether', serveBundle);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
