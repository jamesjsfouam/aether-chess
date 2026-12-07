const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAPI', {
  toggleFullscreen: () => ipcRenderer.invoke('desktop:toggleFullscreen'),
  isFullscreen: () => ipcRenderer.invoke('desktop:isFullscreen'),
  quitApp: () => ipcRenderer.invoke('desktop:quitApp'),
  getPlatformInfo: () => ipcRenderer.invoke('desktop:getPlatformInfo'),
  loadSavegame: () => ipcRenderer.invoke('desktop:loadSavegame'),
  writeSavegame: (data) => ipcRenderer.invoke('desktop:writeSavegame', data),
});
