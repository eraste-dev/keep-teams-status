import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // Keep-alive controls
  startKeepAlive: (): Promise<boolean> => ipcRenderer.invoke('start-keep-alive'),
  stopKeepAlive: (): Promise<boolean> => ipcRenderer.invoke('stop-keep-alive'),
  getStatus: (): Promise<boolean> => ipcRenderer.invoke('get-status'),
  setInterval: (interval: number): Promise<boolean> => ipcRenderer.invoke('set-interval', interval),
  getInterval: (): Promise<number> => ipcRenderer.invoke('get-interval'),

  // Platform info
  getPlatform: (): Promise<string> => ipcRenderer.invoke('get-platform'),
  checkXdotool: (): Promise<boolean> => ipcRenderer.invoke('check-xdotool'),

  // Window controls
  minimizeWindow: (): void => ipcRenderer.send('minimize-window'),
  closeWindow: (): void => ipcRenderer.send('close-window'),

  // Events
  onStatusChanged: (callback: (status: boolean) => void): void => {
    ipcRenderer.on('status-changed', (_event, status: boolean) => callback(status));
  },
  onShowWarning: (callback: (message: string) => void): void => {
    ipcRenderer.on('show-warning', (_event, message: string) => callback(message));
  },
  onKeepAliveStarted: (callback: () => void): void => {
    ipcRenderer.on('keep-alive-started', () => callback());
  },
  onKeepAliveStopped: (callback: () => void): void => {
    ipcRenderer.on('keep-alive-stopped', () => callback());
  },
  onTypeText: (callback: () => void): void => {
    ipcRenderer.on('type-text', () => callback());
  },
});
