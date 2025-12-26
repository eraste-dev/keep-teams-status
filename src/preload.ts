import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  startKeepAlive: (): Promise<boolean> => ipcRenderer.invoke('start-keep-alive'),
  stopKeepAlive: (): Promise<boolean> => ipcRenderer.invoke('stop-keep-alive'),
  getStatus: (): Promise<boolean> => ipcRenderer.invoke('get-status'),
  setInterval: (interval: number): Promise<boolean> =>
    ipcRenderer.invoke('set-interval', interval),
  getInterval: (): Promise<number> => ipcRenderer.invoke('get-interval'),
  getPlatform: (): Promise<string> => ipcRenderer.invoke('get-platform'),
  checkXdotool: (): Promise<boolean> => ipcRenderer.invoke('check-xdotool'),
  onStatusChanged: (callback: (status: boolean) => void): void => {
    ipcRenderer.on('status-changed', (_event, status: boolean) => {
      callback(status);
    });
  },
  onShowWarning: (callback: (message: string) => void): void => {
    ipcRenderer.on('show-warning', (_event, message: string) => {
      callback(message);
    });
  },
  minimizeWindow: (): void => ipcRenderer.send('minimize-window'),
  closeWindow: (): void => ipcRenderer.send('close-window'),
});
