import {
  app,
  BrowserWindow,
  ipcMain,
  Tray,
  Menu,
  nativeImage,
  powerSaveBlocker,
} from 'electron';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isKeepingAlive = false;
let keepAliveInterval: NodeJS.Timeout | null = null;
let intervalMs = 30000;
let powerSaveBlockerId: number | null = null;
let hasXdotool: boolean | null = null;
let linuxWarningShown = false;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 200,
    height: 280,
    resizable: false,
    frame: false,
    transparent: true,
    icon: path.join(__dirname, '../assets/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '../src/index.html'));

  mainWindow.on('close', (event) => {
    if (isKeepingAlive) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray(): void {
  const iconPath = path.join(__dirname, '../assets/icon.png');
  let icon = nativeImage.createFromPath(iconPath);

  if (icon.isEmpty()) {
    icon = nativeImage.createEmpty();
  }

  tray = new Tray(icon);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Afficher',
      click: () => {
        mainWindow?.show();
      },
    },
    {
      label: 'Démarrer',
      click: () => {
        startKeepAlive();
        mainWindow?.webContents.send('status-changed', true);
      },
    },
    {
      label: 'Arrêter',
      click: () => {
        stopKeepAlive();
        mainWindow?.webContents.send('status-changed', false);
      },
    },
    { type: 'separator' },
    {
      label: 'Quitter',
      click: () => {
        isKeepingAlive = false;
        stopKeepAlive();
        app.quit();
      },
    },
  ]);

  tray.setToolTip('Teams Status Online');
  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    mainWindow?.show();
  });
}

async function checkXdotool(): Promise<boolean> {
  if (hasXdotool !== null) return hasXdotool;

  try {
    await execAsync('which xdotool');
    hasXdotool = true;
  } catch {
    hasXdotool = false;
  }
  return hasXdotool;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function simulateActivityLinux(): Promise<void> {
  const xdotoolAvailable = await checkXdotool();

  if (!xdotoolAvailable) {
    if (!linuxWarningShown) {
      linuxWarningShown = true;
      mainWindow?.webContents.send('show-warning', 'sudo apt install xdotool');
    }
    console.log(`[${new Date().toLocaleTimeString()}] Mode dégradé (pas de xdotool)`);
    return;
  }

  try {
    const { stdout } = await execAsync('xdotool getmouselocation --shell');
    const xMatch = stdout.match(/X=(\d+)/);
    const yMatch = stdout.match(/Y=(\d+)/);

    if (xMatch && yMatch) {
      const x = parseInt(xMatch[1], 10);
      const y = parseInt(yMatch[1], 10);

      // Mouvement visible de 5 pixels
      await execAsync(`xdotool mousemove ${x + 5} ${y}`);
      await sleep(100);
      await execAsync(`xdotool mousemove ${x} ${y}`);
    }

    console.log(`[${new Date().toLocaleTimeString()}] Activité simulée (Linux)`);
  } catch (error) {
    console.error('Erreur xdotool:', error);
  }
}

async function simulateActivityWindows(): Promise<void> {
  try {
    const psScript = `
      Add-Type -AssemblyName System.Windows.Forms
      $pos = [System.Windows.Forms.Cursor]::Position
      [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point(($pos.X + 1), $pos.Y)
      Start-Sleep -Milliseconds 50
      [System.Windows.Forms.Cursor]::Position = $pos
    `;

    await execAsync(`powershell -Command "${psScript.replace(/\n/g, ' ')}"`);

    console.log(`[${new Date().toLocaleTimeString()}] Activité simulée (Windows)`);
  } catch (error) {
    console.error('Erreur PowerShell:', error);
  }
}

async function simulateActivity(): Promise<void> {
  if (process.platform === 'linux') {
    await simulateActivityLinux();
  } else if (process.platform === 'win32') {
    await simulateActivityWindows();
  } else if (process.platform === 'darwin') {
    try {
      await execAsync(`osascript -e 'tell application "System Events" to key code 63'`);
      console.log(`[${new Date().toLocaleTimeString()}] Activité simulée (macOS)`);
    } catch (error) {
      console.error('Erreur macOS:', error);
    }
  }
}

function startKeepAlive(): void {
  if (isKeepingAlive) return;

  isKeepingAlive = true;
  powerSaveBlockerId = powerSaveBlocker.start('prevent-display-sleep');

  simulateActivity();

  keepAliveInterval = setInterval(() => {
    simulateActivity();
  }, intervalMs);

  console.log(`Keep-alive démarré (intervalle: ${intervalMs / 1000}s)`);
}

function stopKeepAlive(): void {
  isKeepingAlive = false;

  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }

  if (powerSaveBlockerId !== null) {
    powerSaveBlocker.stop(powerSaveBlockerId);
    powerSaveBlockerId = null;
  }

  console.log('Keep-alive arrêté');
}

// IPC Handlers - Window controls
ipcMain.on('minimize-window', () => {
  mainWindow?.minimize();
});

ipcMain.on('close-window', () => {
  if (isKeepingAlive) {
    mainWindow?.hide();
  } else {
    app.quit();
  }
});

ipcMain.handle('start-keep-alive', () => {
  startKeepAlive();
  return true;
});

ipcMain.handle('stop-keep-alive', () => {
  stopKeepAlive();
  return true;
});

ipcMain.handle('get-status', () => {
  return isKeepingAlive;
});

ipcMain.handle('set-interval', (_event, newInterval: number) => {
  intervalMs = newInterval * 1000;

  if (isKeepingAlive) {
    stopKeepAlive();
    startKeepAlive();
  }

  return true;
});

ipcMain.handle('get-interval', () => {
  return intervalMs / 1000;
});

ipcMain.handle('get-platform', () => {
  return process.platform;
});

ipcMain.handle('check-xdotool', async () => {
  return await checkXdotool();
});

// App lifecycle
app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !isKeepingAlive) {
    app.quit();
  }
});

app.on('before-quit', () => {
  stopKeepAlive();
});
