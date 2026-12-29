// Aplicativo de verdade para o PC da loja (Electron).
// Abre a mesma rádio do Centro de Comerciais (index.html) em janela
// própria, em formato horizontal, com todas as abas e funções.
const { app, BrowserWindow, session, shell } = require('electron');
const path = require('path');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    autoHideMenuBar: true,
    backgroundColor: '#101114',
    title: 'Rádio Irmãos Ribeiro — Centro de Comerciais da Loja',
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  // Aba Spotify: abre em janela própria do aplicativo (login fica
  // guardado na sessão), em vez de jogar para o navegador.
  win.webContents.setWindowOpenHandler(({ url }) => {
    let host = '';
    try { host = new URL(url).hostname; } catch { host = ''; }
    if (host === 'spotify.com' || host.endsWith('.spotify.com')) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1240, height: 860, autoHideMenuBar: true,
          title: 'Spotify — Rádio Irmãos Ribeiro',
          webPreferences: { contextIsolation: true, nodeIntegration: false },
        },
      };
    }
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  // Microfone ao vivo da rádio liberado dentro do aplicativo.
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === 'media' || permission === 'audioCapture');
  });
  createWindow();
});
app.on('window-all-closed', () => app.quit());
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
