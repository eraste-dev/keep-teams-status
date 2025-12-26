import { BrowserWindow, powerSaveBlocker } from 'electron';
import { simulateActivity } from './activity-simulator';

let isKeepingAlive = false;
let keepAliveInterval: NodeJS.Timeout | null = null;
let intervalMs = 30000;
let powerSaveBlockerId: number | null = null;

export function isActive(): boolean {
  return isKeepingAlive;
}

export function getIntervalSeconds(): number {
  return intervalMs / 1000;
}

export function setIntervalSeconds(seconds: number): void {
  intervalMs = seconds * 1000;

  if (isKeepingAlive) {
    stop();
    start(null);
  }
}

export function start(mainWindow: BrowserWindow | null): void {
  if (isKeepingAlive) return;

  isKeepingAlive = true;
  powerSaveBlockerId = powerSaveBlocker.start('prevent-display-sleep');

  // Notifier le renderer pour afficher l'éditeur
  mainWindow?.webContents.send('keep-alive-started');

  // Simuler l'activité immédiatement
  simulateActivity(mainWindow);

  // Puis répéter selon l'intervalle
  keepAliveInterval = setInterval(() => {
    simulateActivity(mainWindow);
    // Demander au renderer de taper du texte
    mainWindow?.webContents.send('type-text');
  }, intervalMs);

  console.log(`Keep-alive démarré (intervalle: ${intervalMs / 1000}s)`);
}

export function stop(mainWindow?: BrowserWindow | null): void {
  isKeepingAlive = false;

  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }

  if (powerSaveBlockerId !== null) {
    powerSaveBlocker.stop(powerSaveBlockerId);
    powerSaveBlockerId = null;
  }

  // Notifier le renderer pour cacher l'éditeur
  mainWindow?.webContents.send('keep-alive-stopped');

  console.log('Keep-alive arrêté');
}
