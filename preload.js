// Ponte mínima e segura entre a rádio e o aplicativo instalado:
// só deixa trocar o ícone da janela (Configurações > Automação).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('radioIcon', {
  setIcon: (dataUrl) => ipcRenderer.send('radio:set-icon', dataUrl),
});
