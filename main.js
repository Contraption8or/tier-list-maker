const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

let win;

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
