const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

let win;

// Zoom level is remembered between launches in <userData>/zoom.json.
const ZOOM_STEP = 0.5, ZOOM_MIN = -3.5, ZOOM_MAX = 4;
const zoomFile = () => path.join(app.getPath('userData'), 'zoom.json');
function loadZoom() {
  try { return Number(JSON.parse(fs.readFileSync(zoomFile(), 'utf8')).level) || 0; } catch { return 0; }
}
function setZoom(level) {
  level = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, level));
  win.webContents.setZoomLevel(level);
  try { fs.writeFileSync(zoomFile(), JSON.stringify({ level })); } catch {}
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 700,
    minHeight: 500,
    backgroundColor: '#1e1e1e',
    title: `Tier List Maker ${app.getVersion()}`,
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'app', 'tierlist.html'));

  // Ctrl + / Ctrl - / Ctrl 0 and Ctrl + mouse wheel zoom (the app has no menu, so wire them here).
  const wc = win.webContents;
  wc.on('did-finish-load', () => wc.setZoomLevel(loadZoom()));
  wc.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) return;
    const k = input.key;
    if (k === '=' || k === '+') { setZoom(wc.getZoomLevel() + ZOOM_STEP); e.preventDefault(); }
    else if (k === '-' || k === '_') { setZoom(wc.getZoomLevel() - ZOOM_STEP); e.preventDefault(); }
    else if (k === '0') { setZoom(0); e.preventDefault(); }
  });
  wc.on('zoom-changed', (_e, dir) => setZoom(wc.getZoomLevel() + (dir === 'in' ? ZOOM_STEP : -ZOOM_STEP)));

  // Keep the page's own <title> from replacing the version in the title bar.
  win.on('page-title-updated', (e) => e.preventDefault());

  // Open any external link in the default browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

function setupUpdates() {
  // Only packaged builds can update; `npm start` skips this.
  if (!app.isPackaged) return;

  // Write update activity to <userData>/updater.log for troubleshooting.
  const logFile = path.join(app.getPath('userData'), 'updater.log');
  const log = (level) => (...args) => {
    try { fs.appendFileSync(logFile, `${new Date().toISOString()} [${level}] ${args.join(' ')}\n`); } catch {}
  };
  autoUpdater.logger = { info: log('info'), warn: log('warn'), error: log('error'), debug: () => {} };

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-downloaded', async (info) => {
    const { response } = await dialog.showMessageBox(win, {
      type: 'info',
      buttons: ['Restart now', 'Later'],
      defaultId: 0,
      cancelId: 1,
      title: 'Update ready',
      message: `Tier List Maker ${info.version} has been downloaded.`,
      detail: 'Restart to install it now, or it will install the next time you close the app.',
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });

  // No network or no release yet: carry on quietly.
  autoUpdater.on('error', (err) => console.warn('Update check failed:', err?.message || err));

  autoUpdater.checkForUpdates().catch(() => {});
}

app.whenReady().then(() => {
  createWindow();
  setupUpdates();
});

app.on('window-all-closed', () => app.quit());
