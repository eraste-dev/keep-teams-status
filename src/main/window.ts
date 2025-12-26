import { BrowserWindow } from 'electron';
import * as path from 'path';
import * as keepAlive from './keep-alive';

let mainWindow: BrowserWindow | null = null;

export function create(): BrowserWindow {
  mainWindow = new BrowserWindow({
    width: 280,
    height: 400,
    resizable: false,
    frame: false,
    transparent: true,
    icon: path.join(__dirname, '../../assets/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, '../preload.js'),  // dist/preload.js
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '../../src/index.html'));

  mainWindow.on('close', (event) => {
    if (keepAlive.isActive()) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  return mainWindow;
}

export function get(): BrowserWindow | null {
  return mainWindow;
}
