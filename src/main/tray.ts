import { Tray, Menu, nativeImage, BrowserWindow } from 'electron';
import * as path from 'path';
import * as keepAlive from './keep-alive';

let tray: Tray | null = null;

export function create(mainWindow: BrowserWindow | null, onQuit: () => void): Tray {
  const iconPath = path.join(__dirname, '../../assets/icon.png');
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
        keepAlive.start(mainWindow);
        mainWindow?.webContents.send('status-changed', true);
      },
    },
    {
      label: 'Arrêter',
      click: () => {
        keepAlive.stop(mainWindow);
        mainWindow?.webContents.send('status-changed', false);
      },
    },
    { type: 'separator' },
    {
      label: 'Quitter',
      click: onQuit,
    },
  ]);

  tray.setToolTip('Teams Status Online');
  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    mainWindow?.show();
  });

  return tray;
}

export function destroy(): void {
  if (tray) {
    tray.destroy();
    tray = null;
  }
}
