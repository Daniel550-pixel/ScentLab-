const { app, BrowserWindow, shell } = require('electron');
const { spawn } = require('node:child_process');
const path = require('node:path');

const PORT = 35671;
let apiProcess;
let mainWindow;

function startApiServer() {
  const serverPath = app.isPackaged
    ? path.join(process.resourcesPath, 'SCENTLAB', 'server.mjs')
    : path.join(__dirname, '..', 'dist', 'server.mjs');
  apiProcess = spawn(process.execPath, [serverPath], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(PORT) },
    stdio: 'ignore',
    windowsHide: true,
  });
  apiProcess.on('error', (error) => console.error('SCENTLAB API process failed:', error));
}

async function waitForServer() {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch('http://127.0.0.1:' + PORT + '/api/health');
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('SCENTLAB local service did not start in time.');
}

async function createWindow() {
  startApiServer();
  await waitForServer();
  mainWindow = new BrowserWindow({
    width: 1440, height: 960, minWidth: 980, minHeight: 680,
    backgroundColor: '#080C16', show: false, autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  await mainWindow.loadURL('http://127.0.0.1:' + PORT);
}

app.whenReady().then(createWindow).catch((error) => { console.error(error); app.quit(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => { if (apiProcess && !apiProcess.killed) apiProcess.kill(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
