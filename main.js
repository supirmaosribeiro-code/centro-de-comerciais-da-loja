// Aplicativo de verdade para o PC da loja (Electron).
// Abre a mesma rádio do Centro de Comerciais (index.html) em janela
// própria, em formato horizontal, com todas as abas e funções.
// A pasta voices/ leva o motor e as vozes profissionais offline
// embutidos: comercial novo gera a locução no próprio PC.
const { app, BrowserWindow, ipcMain, nativeImage, protocol, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Endereço próprio do aplicativo (radio://app/...): serve os arquivos
// da pasta do programa, inclusive o motor de vozes offline (voices/),
// para a rádio carregar tudo sem internet.
protocol.registerSchemesAsPrivileged([
  { scheme: 'radio', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream',
  '.data': 'application/octet-stream',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function serveAppFile(request) {
  let pathname = '/index.html';
  try { pathname = decodeURIComponent(new URL(request.url).pathname); } catch { pathname = '/index.html'; }
  if (pathname === '/' || pathname === '') pathname = '/index.html';
  const filePath = path.normalize(path.join(__dirname, pathname));
  if (filePath !== __dirname && !filePath.startsWith(__dirname + path.sep)) {
    return new Response('Fora do aplicativo', { status: 403 });
  }
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return new Response('Não encontrado', { status: 404 });
    const headers = {
      'content-type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'content-length': String(stat.size),
      'access-control-allow-origin': '*',
    };
    if (request.method === 'HEAD') return new Response(null, { headers });
    return new Response(fs.readFileSync(filePath), { headers });
  } catch {
    return new Response('Não encontrado', { status: 404 });
  }
}

let mainWindow = null;

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    autoHideMenuBar: true,
    backgroundColor: '#101114',
    title: 'Rádio Irmãos Ribeiro — Centro de Comerciais da Loja',
    icon: path.join(__dirname, 'icon-512.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  mainWindow = win;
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
  win.loadURL('radio://app/index.html');
}

// Ícone trocado nas Configurações: a janela e a barra de tarefas
// mudam na hora (o ícone do .exe muda no próximo instalador).
ipcMain.on('radio:set-icon', (_event, dataUrl) => {
  try {
    if (mainWindow && typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
      const image = nativeImage.createFromDataURL(dataUrl);
      if (!image.isEmpty()) mainWindow.setIcon(image);
    }
  } catch { /* ícone é enfeite: nunca derruba a rádio */ }
});

app.whenReady().then(() => {
  protocol.handle('radio', serveAppFile);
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
