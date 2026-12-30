// OpenTempl desktop. Serves the built editor from a private tavla:// origin so
// designs saved in IndexedDB stay put between launches, and opens .tavla files.
const { app, BrowserWindow, dialog, protocol, net, shell, Menu, session } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');

protocol.registerSchemesAsPrivileged([
  // The scheme keeps its old name on purpose: IndexedDB is keyed by origin, and a new one would hide saved designs.
  { scheme: 'tavla', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

const APP_DIR = path.join(__dirname, 'app');
const DESIGN = /\.(opentempl|tavla|pptx|pdf)$/i;
let win = null;
let loaded = false; // the page is up and listening for files
let pendingFile = null;

// Designs live in one storage folder that only one process can open, so a second launch hands
// its file to the first and leaves.
if (!app.requestSingleInstanceLock()) app.exit(0);
app.on('second-instance', (_e, argv, cwd) => {
  const file = argv.slice(1).find((a) => DESIGN.test(a));
  if (file) openFile(path.resolve(cwd, file));
  else if (!win) createWindow();
  if (win?.isMinimized()) win.restore();
  win?.focus();
});

function createWindow() {
  loaded = false;
  win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#EDEDF0',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 14, y: 17 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  win.loadURL('tavla://app/index.html');
  // Links leave the app for the real browser, and only web and mail links: a design
  // could otherwise point the system at a file or a custom scheme.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (external(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('tavla://app/')) return;
    e.preventDefault();
    if (external(url)) shell.openExternal(url);
  });
  win.webContents.on('will-attach-webview', (e) => e.preventDefault());
  win.webContents.on('did-start-navigation', (e) => {
    if (e.isMainFrame && !e.isSameDocument) loaded = false;
  });
  win.webContents.on('did-finish-load', () => {
    loaded = true;
    if (pendingFile) openFile(pendingFile);
  });
  win.on('closed', () => {
    win = null;
    loaded = false;
  });
}

function external(url) {
  try {
    return ['https:', 'http:', 'mailto:'].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

function openFile(file) {
  // Kept until the page can take it: at launch, or after the window was closed on a Mac.
  if (!win || !loaded) {
    pendingFile = file;
    if (!win && app.isReady()) createWindow();
    return;
  }
  pendingFile = null;
  let bytes;
  try {
    bytes = fs.readFileSync(file);
  } catch {
    dialog.showErrorBox('OpenTempl', `${path.basename(file)} could not be opened.`);
    return;
  }
  win.webContents.send('tavla:open-file', { name: path.basename(file), bytes });
}

app.on('open-file', (e, file) => {
  e.preventDefault();
  openFile(file);
});

app.whenReady().then(() => {
  // The editor needs the clipboard for copy and paste and fullscreen for presenting; nothing else.
  const allowed = new Set(['clipboard-sanitized-write', 'clipboard-read', 'fullscreen']);
  session.defaultSession.setPermissionRequestHandler((_wc, permission, done) => done(allowed.has(permission)));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => allowed.has(permission));
  protocol.handle('tavla', (req) => {
    const { pathname } = new URL(req.url);
    const target = path.normalize(path.join(APP_DIR, decodeURIComponent(pathname)));
    if (!target.startsWith(APP_DIR + path.sep)) return new Response('Not found', { status: 404 });
    const file = fs.existsSync(target) && fs.statSync(target).isFile() ? target : path.join(APP_DIR, 'index.html');
    return net.fetch(pathToFileURL(file).toString());
  });
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
      { role: 'fileMenu' },
      { role: 'editMenu' },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
      { role: 'windowMenu' },
    ]),
  );
  pendingFile ??= process.argv.slice(1).find((a) => DESIGN.test(a)) ?? null;
  if (!win) createWindow();
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});

app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
