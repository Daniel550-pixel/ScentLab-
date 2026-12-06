const { app, BrowserWindow, shell, dialog } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 35671;
let apiProcess;
let mainWindow;
let logFile;

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  try {
    if (logFile) fs.appendFileSync(logFile, line, 'utf8');
  } catch {}
  console.log(line.trimEnd());
}

function startApiServer() {
  const serverPath = app.isPackaged
    ? path.join(process.resourcesPath, 'SCENTLAB', 'server.mjs')
    : path.join(__dirname, '..', 'dist', 'server.mjs');

  log(`Starting local API. packaged=${app.isPackaged}; executable=${process.execPath}; server=${serverPath}`);

  if (!fs.existsSync(serverPath)) {
    throw new Error(`Bundled API server file is missing: ${serverPath}`);
  }

  apiProcess = spawn(process.execPath, [serverPath], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      PORT: String(PORT),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  apiProcess.stdout.on('data', (data) => log(`API stdout: ${data.toString().trimEnd()}`));
  apiProcess.stderr.on('data', (data) => log(`API stderr: ${data.toString().trimEnd()}`));
  apiProcess.on('error', (error) => log(`API spawn error: ${error.stack || error.message}`));
  apiProcess.on('exit', (code, signal) => {
    log(`API process exited: code=${code}; signal=${signal}`);
  });

  log(`API child started with PID ${apiProcess.pid || 'unknown'}`);
}

async function waitForServer() {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (apiProcess && (apiProcess.exitCode !== null || apiProcess.signalCode !== null)) {
      throw new Error(`Local API process exited before becoming healthy (code=${apiProcess.exitCode}; signal=${apiProcess.signalCode}). See ${logFile}`);
    }

    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/api/health`);
      if (response.ok) {
        log('Local API health check passed.');
        return;
      }
      log(`API health check returned HTTP ${response.status}`);
    } catch (error) {
      // The service may need a moment to bind to the loopback port.
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Local API did not become healthy within 20 seconds. See ${logFile}`);
}

async function createWindow() {
  startApiServer();
  await waitForServer();

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: '#080C16',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.on('did-fail-load', (_event, code, description, validatedURL) => {
    log(`Window load failed: code=${code}; description=${description}; url=${validatedURL}`);
  });

  await mainWindow.loadURL(`http://127.0.0.1:${PORT}`);
  log('SCENTLAB window loaded.');
}

app.whenReady().then(async () => {
  logFile = path.join(app.getPath('userData'), 'startup.log');
  log(`SCENTLAB startup. version=${app.getVersion()}; platform=${process.platform}; arch=${process.arch}`);
  try {
    await createWindow();
  } catch (error) {
    log(`FATAL startup error: ${error.stack || error.message || String(error)}`);
    dialog.showErrorBox(
      'SCENTLAB could not start',
      `The local SCENTLAB service failed to start.\n\nDiagnostic log:\n${logFile}\n\nError:\n${error.message || String(error)}`,
    );
    app.quit();
  }
});

process.on('uncaughtException', (error) => {
  log(`Uncaught exception: ${error.stack || error.message}`);
});

process.on('unhandledRejection', (reason) => {
  log(`Unhandled rejection: ${reason && reason.stack ? reason.stack : String(reason)}`);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (apiProcess && !apiProcess.killed) apiProcess.kill();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow().catch((error) => {
    log(`Window recreation failed: ${error.stack || error.message}`);
  });
});
