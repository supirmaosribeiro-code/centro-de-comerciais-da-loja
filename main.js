// Aplicativo de verdade para o PC da loja (Electron).
// Abre a mesma rádio do Centro de Comerciais (index.html) em janela
// própria, em formato horizontal, com todas as abas e funções.
// A pasta voices/ leva o motor e as vozes profissionais offline
// embutidos: comercial novo gera a locução no próprio PC.
// A pasta de músicas fica guardada NO PROGRAMA: ao abrir, a rádio lê
// a pasta sozinha e continua a última playlist de onde parou, sem
// reconectar nada. Fechar/minimizar esconde na bandeja do Windows
// (perto do relógio) e a rádio continua tocando.
const { app, BrowserWindow, Menu, Tray, dialog, ipcMain, nativeImage, protocol, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-background-timer-throttling');

// Uma janela só: abrir de novo mostra a rádio que já está tocando.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

const START_HIDDEN = process.argv.includes('--hidden');

// Tudo que a rádio precisa lembrar fica gravado em ARQUIVOS na pasta
// de dados do programa no Windows (com cópia .bak de segurança):
// caminho da pasta de músicas, banco da rádio (estilos, comerciais,
// grade, configurações) e a última playlist. Fechar e abrir de novo
// NÃO apaga nada: a pasta continua apontada e o banco continua lá.
// Também lê os lugares onde versões anteriores guardavam, para
// recuperar o caminho mesmo se a pasta de dados tiver mudado.
function dataDirs() {
  const dirs = [];
  try { dirs.push(app.getPath('userData')); } catch { /* segue */ }
  try {
    const appData = app.getPath('appData');
    dirs.push(path.join(appData, 'Radio Irmaos Ribeiro'));
    dirs.push(path.join(appData, 'centro-de-comerciais-da-loja'));
  } catch { /* segue */ }
  return [...new Set(dirs)];
}
function writeFileAtomic(file, content) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, content);
    try { if (fs.existsSync(file)) fs.copyFileSync(file, file + '.bak'); } catch { /* sem cópia */ }
    fs.renameSync(tmp, file);
    return true;
  } catch { return false; }
}
function readJsonFile(file) {
  for (const candidate of [file, file + '.bak']) {
    try {
      const raw = JSON.parse(fs.readFileSync(candidate, 'utf8'));
      if (raw && typeof raw === 'object') return raw;
    } catch { /* tenta a cópia */ }
  }
  return null;
}
function readDataFile(name) {
  for (const dir of dataDirs()) {
    const found = readJsonFile(path.join(dir, name));
    if (found) return found;
  }
  return null;
}
function writeDataFile(name, content) {
  // Grava na pasta principal e espelha na pasta fixa do programa:
  // mesmo se uma sumir, a outra guarda o caminho e o banco.
  let ok = false;
  for (const dir of dataDirs().slice(0, 2)) {
    if (writeFileAtomic(path.join(dir, name), content)) ok = true;
  }
  return ok;
}

let prefs = { musicFolder: '', minimizeToTray: true, startWithWindows: false, iconDataUrl: '', trayHintShown: false };
function loadPrefs() {
  let fallback = null;
  for (const dir of dataDirs()) {
    const raw = readJsonFile(path.join(dir, 'radio-app-state.json'));
    if (!raw) continue;
    // Caminho excluído de propósito: respeita, não ressuscita de
    // cópia antiga nem do arquivo do banco.
    if (raw.musicFolderCleared) { prefs = Object.assign({}, prefs, raw); return; }
    if (raw.musicFolder) { prefs = Object.assign({}, prefs, raw); return; }
    if (!fallback) fallback = raw;
  }
  if (fallback) prefs = Object.assign({}, prefs, fallback);
  if (!prefs.musicFolder) {
    // Última rede de segurança: o caminho também vai dentro do arquivo
    // do banco da rádio.
    const database = readDataFile('radio-database.json');
    if (database && database.musicFolder) prefs.musicFolder = database.musicFolder;
  }
}
function savePrefs() {
  writeDataFile('radio-app-state.json', JSON.stringify(prefs, null, 2));
}
loadPrefs();

function syncLoginItem() {
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(prefs.startWithWindows),
      path: process.execPath,
      args: ['--hidden'],
    });
  } catch { /* fora do Windows não existe */ }
}

// Endereço próprio do aplicativo: radio://app/... serve os arquivos do
// programa (inclusive voices/ e audios/) e radio://music/... serve as
// músicas da pasta guardada, com busca por minuto (Range) para a
// retomada começar exatamente de onde parou. Tudo sem internet.
protocol.registerSchemesAsPrivileged([
  { scheme: 'radio', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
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
  '.wave': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.m4b': 'audio/mp4',
  '.mp4': 'audio/mp4',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
  '.opus': 'audio/opus',
  '.webm': 'audio/webm',
  '.wma': 'audio/x-ms-wma',
  '.wmv': 'video/x-ms-wmv',
  '.aif': 'audio/aiff',
  '.aiff': 'audio/aiff',
  '.aifc': 'audio/aiff',
  '.caf': 'audio/x-caf',
  '.amr': 'audio/amr',
  '.awb': 'audio/amr-wb',
  '.3gp': 'audio/3gpp',
  '.3gpp': 'audio/3gpp',
  '.mid': 'audio/midi',
  '.midi': 'audio/midi',
  '.m4r': 'audio/mp4',
  '.mov': 'video/quicktime',
  '.mka': 'audio/x-matroska',
  '.mkv': 'video/x-matroska',
};

function serveFile(request, filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return new Response('Não encontrado', { status: 404 });
    const headers = {
      'content-type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'accept-ranges': 'bytes',
      'access-control-allow-origin': '*',
    };
    const range = request.headers.get('range');
    const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range) : null;
    if (match && (match[1] !== '' || match[2] !== '')) {
      let start = match[1] === '' ? 0 : Number(match[1]);
      let end = match[2] === '' ? stat.size - 1 : Number(match[2]);
      if (match[1] === '') start = Math.max(0, stat.size - Number(match[2]));
      end = Math.min(end, stat.size - 1);
      if (start > end) {
        return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + stat.size } });
      }
      headers['content-range'] = 'bytes ' + start + '-' + end + '/' + stat.size;
      headers['content-length'] = String(end - start + 1);
      if (request.method === 'HEAD') return new Response(null, { status: 206, headers });
      // Fluxo contínuo do disco: não trava o programa lendo a música
      // inteira de uma vez nem interrompe a reprodução no meio.
      return new Response(
        Readable.toWeb(fs.createReadStream(filePath, { start, end })),
        { status: 206, headers },
      );
    }
    headers['content-length'] = String(stat.size);
    if (request.method === 'HEAD') return new Response(null, { headers });
    return new Response(Readable.toWeb(fs.createReadStream(filePath)), { headers });
  } catch {
    return new Response('Não encontrado', { status: 404 });
  }
}

function serveRadio(request) {
  let url;
  try { url = new URL(request.url); } catch { return new Response('Endereço inválido', { status: 400 }); }
  let pathname = '/index.html';
  try { pathname = decodeURIComponent(url.pathname); } catch { pathname = '/index.html'; }
  if (url.hostname === 'music') {
    if (!prefs.musicFolder) return new Response('Pasta não guardada', { status: 404 });
    const root = path.resolve(prefs.musicFolder);
    const filePath = path.normalize(path.join(root, pathname));
    if (filePath !== root && !filePath.startsWith(root + path.sep)) {
      return new Response('Fora da pasta de músicas', { status: 403 });
    }
    return serveFile(request, filePath);
  }
  if (pathname === '/' || pathname === '') pathname = '/index.html';
  const filePath = path.normalize(path.join(__dirname, pathname));
  if (filePath !== __dirname && !filePath.startsWith(__dirname + path.sep)) {
    return new Response('Fora do aplicativo', { status: 403 });
  }
  return serveFile(request, filePath);
}

const AUDIO_EXT = /\.(mp3|wav|wave|ogg|oga|m4a|m4b|m4r|mp4|mov|aac|flac|opus|webm|mka|mkv|wma|wmv|aif|aiff|aifc|caf|amr|awb|3gp|3gpp|mid|midi)$/i;
// Leitura da pasta com cache curto e sem consultar arquivo por arquivo:
// reler milhares de músicas a cada minuto travava o aplicativo. A
// lista guardada vale por 25 segundos; escolher/trocar/excluir o
// caminho ou guardar música nova limpa o cache na hora.
let folderCache = { root: '', at: 0, result: null };
function listMusicFolder(root, force) {
  const now = Date.now();
  if (!force && folderCache.root === root && folderCache.result
    && now - folderCache.at < 25000) {
    return folderCache.result;
  }
  const files = [];
  const walk = (dir, rel) => {
    if (files.length >= 30000) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name.startsWith('$')) continue;
      if (entry.name === 'System Volume Information' || entry.name === '$RECYCLE.BIN') continue;
      const full = path.join(dir, entry.name);
      const relPath = rel ? rel + '/' + entry.name : entry.name;
      if (entry.isDirectory()) {
        walk(full, relPath);
      } else if (entry.isFile() && AUDIO_EXT.test(entry.name)) {
        files.push({ relativePath: relPath, name: entry.name, size: 0 });
      }
    }
  };
  walk(root, '');
  const result = { path: root, name: path.basename(root), files };
  folderCache = { root, at: now, result };
  return result;
}

function savedFolder() {
  if (!prefs.musicFolder) return null;
  if (!fs.existsSync(prefs.musicFolder)) {
    return { path: prefs.musicFolder, name: path.basename(prefs.musicFolder), files: [], missing: true };
  }
  return listMusicFolder(prefs.musicFolder);
}

let mainWindow = null;
let tray = null;
let quitting = false;

function appIcon(size) {
  try {
    if (prefs.iconDataUrl && prefs.iconDataUrl.startsWith('data:image/')) {
      const custom = nativeImage.createFromDataURL(prefs.iconDataUrl);
      if (!custom.isEmpty()) return size ? custom.resize({ width: size, height: size }) : custom;
    }
  } catch { /* usa o mascote */ }
  const iconPath = path.join(__dirname, 'icon-512.png');
  try {
    const image = nativeImage.createFromPath(iconPath);
    if (!image.isEmpty()) return size ? image.resize({ width: size, height: size }) : image;
  } catch { /* sem ícone */ }
  return iconPath;
}

function showWindow() {
  if (!mainWindow) { createWindow(); return; }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function hideToTray() {
  if (!mainWindow) return;
  mainWindow.hide();
  if (tray && !prefs.trayHintShown) {
    prefs.trayHintShown = true;
    savePrefs();
    try {
      tray.displayBalloon({
        title: 'Rádio Irmãos Ribeiro',
        content: 'A rádio continua tocando escondida aqui, perto do relógio. Clique no ícone para abrir.',
        icon: appIcon(32),
      });
    } catch { /* balão é só aviso */ }
  }
}

function sendCommand(command) {
  if (mainWindow && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send('radio:command', command);
  }
}

function createTray() {
  if (tray) return;
  tray = new Tray(appIcon(32));
  tray.setToolTip('Rádio Irmãos Ribeiro — tocando (clique para abrir)');
  const menu = Menu.buildFromTemplate([
    { label: 'Abrir a rádio', click: showWindow },
    { label: 'Tocar / Pausar', click: () => sendCommand('toggle-play') },
    { label: 'Próxima música', click: () => sendCommand('next') },
    { type: 'separator' },
    {
      label: 'Sair de verdade (para a rádio)',
      click: () => { quitting = true; app.quit(); },
    },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', () => {
    if (mainWindow && mainWindow.isVisible() && !mainWindow.isMinimized()) hideToTray();
    else showWindow();
  });
  tray.on('double-click', showWindow);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    show: !START_HIDDEN,
    autoHideMenuBar: true,
    backgroundColor: '#101114',
    title: 'Rádio Irmãos Ribeiro — Centro de Comerciais da Loja',
    icon: appIcon(0),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  mainWindow = win;
  // Minimizar/fechar esconde na bandeja e a rádio segue tocando
  // (Configurações > Automação > Minimizar escondido).
  win.on('minimize', (event) => {
    if (prefs.minimizeToTray && !quitting) {
      event.preventDefault();
      hideToTray();
    }
  });
  win.on('close', (event) => {
    if (prefs.minimizeToTray && !quitting) {
      event.preventDefault();
      hideToTray();
    }
  });
  win.on('closed', () => { if (mainWindow === win) mainWindow = null; });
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

app.on('second-instance', showWindow);
app.on('before-quit', () => { quitting = true; });

// Pasta de músicas guardada no programa.
ipcMain.handle('radio:choose-folder', async () => {
  const options = {
    title: 'Escolha a pasta raiz das músicas (a que dentro tem os estilos)',
    properties: ['openDirectory'],
  };
  const result = mainWindow
    ? await dialog.showOpenDialog(mainWindow, options)
    : await dialog.showOpenDialog(options);
  if (result.canceled || !result.filePaths[0]) return null;
  prefs.musicFolder = result.filePaths[0];
  prefs.musicFolderCleared = false;
  savePrefs();
  folderCache = { root: '', at: 0, result: null };
  return listMusicFolder(prefs.musicFolder, true);
});
ipcMain.handle('radio:saved-folder', () => savedFolder());
// Caminho gravado, para mostrar na tela sem ler a pasta inteira.
ipcMain.handle('radio:folder-info', () => {
  if (!prefs.musicFolder) return null;
  return {
    path: prefs.musicFolder,
    name: path.basename(prefs.musicFolder),
    exists: fs.existsSync(prefs.musicFolder),
  };
});
// Gravar caminho digitado/colado (ex.: D:\\Musicas da loja).
ipcMain.handle('radio:set-folder-path', (_event, typed) => {
  const clean = String(typed || '').trim().replace(/^"+|"+$/g, '');
  if (!clean) throw new Error('Cole o caminho da pasta raiz das músicas, por exemplo D:\\Musicas.');
  const resolved = path.resolve(clean);
  let stat = null;
  try { stat = fs.statSync(resolved); } catch { stat = null; }
  if (!stat || !stat.isDirectory()) {
    throw new Error('Não encontrei a pasta "' + resolved + '" neste PC. Confira o caminho e tente de novo.');
  }
  prefs.musicFolder = resolved;
  prefs.musicFolderCleared = false;
  savePrefs();
  folderCache = { root: '', at: 0, result: null };
  return listMusicFolder(resolved, true);
});
// Excluir o caminho guardado (as músicas da pasta não são apagadas;
// só a rádio deixa de apontar para ela ao abrir).
ipcMain.handle('radio:clear-folder', () => {
  prefs.musicFolder = '';
  prefs.musicFolderCleared = true;
  savePrefs();
  // Tira o caminho também da cópia dentro do arquivo do banco, para
  // ele não voltar ao reabrir (o banco em si fica intacto).
  const database = readDataFile('radio-database.json');
  if (database && database.musicFolder) {
    database.musicFolder = '';
    writeDataFile('radio-database.json', JSON.stringify(database));
  }
  folderCache = { root: '', at: 0, result: null };
  return true;
});
// Banco da rádio em arquivo do programa: fechar não apaga mais.
function saveDatabaseFile(raw) {
  if (typeof raw !== 'string' || !raw) return false;
  return writeDataFile('radio-database.json', JSON.stringify({
    savedAt: new Date().toISOString(),
    musicFolder: prefs.musicFolder || '',
    state: raw,
  }));
}
ipcMain.on('radio:load-database', (event) => {
  const database = readDataFile('radio-database.json');
  if (database && database.musicFolder && !prefs.musicFolder) {
    prefs.musicFolder = database.musicFolder;
    savePrefs();
  }
  event.returnValue = database && typeof database.state === 'string' ? database.state : null;
});
ipcMain.on('radio:save-database', (_event, raw) => { saveDatabaseFile(raw); });
ipcMain.on('radio:save-database-sync', (event, raw) => {
  event.returnValue = saveDatabaseFile(raw);
});
// Guardados da tela (última playlist, estilos marcados, caminho):
// arquivo do programa também, não só armazenamento do navegador.
function saveKvFile(kv) {
  if (!kv || typeof kv !== 'object') return false;
  return writeDataFile('radio-kv.json', JSON.stringify(kv));
}
ipcMain.on('radio:load-kv', (event) => {
  event.returnValue = readDataFile('radio-kv.json');
});
ipcMain.on('radio:save-kv', (_event, kv) => { saveKvFile(kv); });
ipcMain.on('radio:save-kv-sync', (event, kv) => {
  event.returnValue = saveKvFile(kv);
});
ipcMain.handle('radio:save-files', (_event, files, genre) => {
  if (!prefs.musicFolder || !Array.isArray(files)) {
    throw new Error('Primeiro aponte a pasta raiz das músicas (botão em Estilos ou na Biblioteca).');
  }
  const cleanGenre = String(genre || 'Outras músicas').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim() || 'Outras músicas';
  const dir = path.join(prefs.musicFolder, cleanGenre);
  fs.mkdirSync(dir, { recursive: true });
  let saved = 0;
  for (const file of files) {
    if (!file || typeof file.name !== 'string' || typeof file.dataBase64 !== 'string') continue;
    const safeName = path.basename(file.name);
    if (!AUDIO_EXT.test(safeName)) continue;
    let target = path.join(dir, safeName);
    const dot = safeName.lastIndexOf('.');
    for (let attempt = 2; fs.existsSync(target) && attempt < 50; attempt += 1) {
      const renamed = dot > 0
        ? safeName.slice(0, dot) + ' (' + attempt + ')' + safeName.slice(dot)
        : safeName + ' (' + attempt + ')';
      target = path.join(dir, renamed);
    }
    fs.writeFileSync(target, Buffer.from(file.dataBase64, 'base64'));
    saved += 1;
  }
  if (saved > 0) folderCache = { root: '', at: 0, result: null };
  return saved;
});
ipcMain.on('radio:set-minimize-to-tray', (_event, enabled) => {
  prefs.minimizeToTray = Boolean(enabled);
  savePrefs();
});
ipcMain.on('radio:set-start-with-windows', (_event, enabled) => {
  prefs.startWithWindows = Boolean(enabled);
  savePrefs();
  syncLoginItem();
});

// Ícone trocado nas Configurações: janela, barra de tarefas e bandeja
// mudam na hora (o ícone do .exe muda no próximo instalador).
ipcMain.on('radio:set-icon', (_event, dataUrl) => {
  try {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return;
    if (dataUrl.length < 1500000) {
      prefs.iconDataUrl = dataUrl;
      savePrefs();
    }
    const image = nativeImage.createFromDataURL(dataUrl);
    if (image.isEmpty()) return;
    if (mainWindow) mainWindow.setIcon(image);
    if (tray) tray.setImage(image.resize({ width: 32, height: 32 }));
  } catch { /* ícone é enfeite: nunca derruba a rádio */ }
});

app.whenReady().then(() => {
  protocol.handle('radio', serveRadio);
  // Microfone ao vivo e pasta de músicas liberados dentro do aplicativo.
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === 'media' || permission === 'audioCapture' || permission === 'fileSystem');
  });
  syncLoginItem();
  createTray();
  createWindow();
});
app.on('window-all-closed', () => {
  // Com a bandeja, fechar a janela não encerra a rádio.
  if (!prefs.minimizeToTray) app.quit();
});
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
  else showWindow();
});
