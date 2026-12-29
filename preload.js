// Ponte mínima e segura entre a rádio e o aplicativo instalado:
// trocar o ícone da janela, pasta de músicas guardada no programa
// (abre tocando a última playlist, sem reconectar), minimizar
// escondido na bandeja e comandos do menu do ícone.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('radioIcon', {
  setIcon: (dataUrl) => ipcRenderer.send('radio:set-icon', dataUrl),
});

contextBridge.exposeInMainWorld('radioNative', {
  isElectron: true,
  chooseMusicFolder: () => ipcRenderer.invoke('radio:choose-folder'),
  savedMusicFolder: () => ipcRenderer.invoke('radio:saved-folder'),
  folderInfo: () => ipcRenderer.invoke('radio:folder-info'),
  setMusicFolderPath: (typed) => ipcRenderer.invoke('radio:set-folder-path', typed),
  clearMusicFolder: () => ipcRenderer.invoke('radio:clear-folder'),
  loadDatabaseSync: () => ipcRenderer.sendSync('radio:load-database'),
  saveDatabase: (raw) => ipcRenderer.send('radio:save-database', raw),
  saveDatabaseSync: (raw) => ipcRenderer.sendSync('radio:save-database-sync', raw),
  loadKvSync: () => ipcRenderer.sendSync('radio:load-kv'),
  saveKv: (kv) => ipcRenderer.send('radio:save-kv', kv),
  saveKvSync: (kv) => ipcRenderer.sendSync('radio:save-kv-sync', kv),
  saveFilesToFolder: (files, genre) => ipcRenderer.invoke('radio:save-files', files, genre),
  setMinimizeToTray: (enabled) => ipcRenderer.send('radio:set-minimize-to-tray', enabled),
  setStartWithWindows: (enabled) => ipcRenderer.send('radio:set-start-with-windows', enabled),
  onCommand: (cb) => ipcRenderer.on('radio:command', (_event, command) => cb(command)),
});
