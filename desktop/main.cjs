const { app, BrowserWindow, Menu, dialog, protocol, net, ipcMain, shell } = require('electron');
const path = require('node:path');
const { installFullscreenShortcut } = require('./fullscreen.cjs');
const { pathToFileURL } = require('node:url');
const { videoResponse } = require('./video-response.cjs');
const {createLanService,installLanIpc}=require('./lan-service.cjs');
const {createUpdater}=require('./updater.cjs');
const {applyInstalledUpdate}=require('./windows-update.cjs');
const {installLauncherIpc}=require('./launcher-service.cjs');

// Origem fixa: o save não muda com a pasta temporária usada pelo .exe portátil.
protocol.registerSchemesAsPrivileged([
  { scheme: 'chuva', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

app.setName('After Rain');
app.setAppUserModelId('br.depoisdachuva.jogo');
// O caminho não depende da pasta do executável nem da versão do jogo.
const qaUserData=!app.isPackaged&&process.env.AFTER_RAIN_QA_USER_DATA;
app.setPath('userData', qaUserData?path.resolve(qaUserData):path.join(app.getPath('appData'), 'Depois da Chuva'));

let mainWindow;
const lan=createLanService({directory:path.join(app.getPath('userData'),'lan'),emit:event=>{if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send('lan:event',event);}});
installLanIpc(ipcMain,()=>mainWindow,lan);
const launcherFile=path.join(__dirname,'launcher','index.html');
const portable=Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
const updater=createUpdater({version:app.getVersion(),directory:path.join(app.getPath('userData'),'updates'),
  enabled:app.isPackaged,portable,fetch:(url,options)=>net.fetch(url,options),
  emit:state=>{if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send('launcher:state',state);},
  openInstaller:file=>portable?shell.openPath(file):applyInstalledUpdate(file),quit:()=>app.quit()});
installLauncherIpc(ipcMain,()=>mainWindow,launcherFile,updater,async()=>{
  const qaUrl=!app.isPackaged&&/^http:\/\/127\.0\.0\.1:\d+\/?$/.test(process.env.AFTER_RAIN_QA_URL||'')?process.env.AFTER_RAIN_QA_URL:undefined;
  await mainWindow.loadURL(qaUrl||'chuva://jogo/index.html');
});

function createWindow() {
  mainWindow = new BrowserWindow({
    title: 'After Rain',
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#263e35',
    icon: path.join(__dirname, 'resources', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      backgroundThrottling: false,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });
  installFullscreenShortcut(mainWindow);
  mainWindow.removeMenu();
  mainWindow.webContents.setWindowOpenHandler(() => ({action:'deny'}));
  mainWindow.webContents.on('will-navigate', event => event.preventDefault());
  mainWindow.webContents.on('will-attach-webview', event => event.preventDefault());
  mainWindow.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = undefined; });
  mainWindow.loadFile(launcherFile).catch(() => {
    dialog.showErrorBox('Não foi possível abrir o jogo', 'Os arquivos do aplicativo não puderam ser carregados. Extraia ou baixe o pacote completo novamente.');
    app.quit();
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.whenReady().then(() => {
    const root = path.resolve(__dirname, '..', 'dist');
    protocol.handle('chuva', async request => {
      try {
        const url = new URL(request.url);
        if (url.hostname !== 'jogo' || request.method !== 'GET') return new Response('Não encontrado.', { status: 404 });
        const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
        const file = path.resolve(root, `.${pathname}`);
        if (!file.startsWith(root + path.sep)) return new Response('Acesso não permitido.', { status: 403 });
        if (/\.(mp4|webm)$/i.test(file)) return await videoResponse(file, request.headers.get('range'));
        // O await mantém falhas de leitura dentro do handler (inclusive assets ausentes).
        return await net.fetch(pathToFileURL(file).toString());
      } catch {
        return new Response('Não foi possível carregar este arquivo.', { status: 400 });
      }
    });
    Menu.setApplicationMenu(null);
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { void lan.leave();if (process.platform !== 'darwin') app.quit(); });
}
