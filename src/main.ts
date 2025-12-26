import { app, BrowserWindow } from 'electron';
import * as window from './main/window';
import * as tray from './main/tray';
import * as ipcHandlers from './main/ipc-handlers';
import * as keepAlive from './main/keep-alive';

let mainWindow: BrowserWindow | null = null;

function onQuit(): void {
  keepAlive.stop(mainWindow);
  app.quit();
}

app.whenReady().then(() => {
  mainWindow = window.create();
  tray.create(mainWindow, onQuit);
  ipcHandlers.register(mainWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = window.create();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !keepAlive.isActive()) {
    app.quit();
  }
});

app.on('before-quit', () => {
  keepAlive.stop(mainWindow);
});
