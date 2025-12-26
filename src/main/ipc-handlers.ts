import { ipcMain, BrowserWindow, app } from 'electron';
import * as keepAlive from './keep-alive';
import { checkXdotool } from './activity-simulator';

export function register(mainWindow: BrowserWindow | null): void {
  // Window controls
  ipcMain.on('minimize-window', () => {
    mainWindow?.minimize();
  });

  ipcMain.on('close-window', () => {
    if (keepAlive.isActive()) {
      mainWindow?.hide();
    } else {
      app.quit();
    }
  });

  // Keep-alive controls
  ipcMain.handle('start-keep-alive', () => {
    keepAlive.start(mainWindow);
    return true;
  });

  ipcMain.handle('stop-keep-alive', () => {
    keepAlive.stop(mainWindow);
    return true;
  });

  ipcMain.handle('get-status', () => {
    return keepAlive.isActive();
  });

  ipcMain.handle('set-interval', (_event, newInterval: number) => {
    keepAlive.setIntervalSeconds(newInterval);
    return true;
  });

  ipcMain.handle('get-interval', () => {
    return keepAlive.getIntervalSeconds();
  });

  // Platform info
  ipcMain.handle('get-platform', () => {
    return process.platform;
  });

  ipcMain.handle('check-xdotool', async () => {
    return await checkXdotool();
  });
}
