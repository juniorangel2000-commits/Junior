'use strict';
const {pathToFileURL}=require('node:url');
function installLauncherIpc(ipcMain,getWindow,file,updater,play) {
  const url=pathToFileURL(file).href;
  const playing=new WeakSet();
  const allowed=event=>{
    const window=getWindow();
    return window&&!window.isDestroyed()&&!playing.has(event.sender)&&event.sender===window.webContents
      &&event.senderFrame===window.webContents.mainFrame&&event.senderFrame.url===url;
  };
  for(const method of ['status','check','download','install']) {
    ipcMain.handle('launcher:'+method,event=>{
      if(!allowed(event))throw new Error('Abra o launcher para atualizar o jogo.');
      return updater[method]();
    });
  }
  ipcMain.handle('launcher:play',async event=>{
    if(!allowed(event))throw new Error('Janela desconhecida.');
    if(['downloading','installing'].includes(updater.status().phase))throw new Error('Aguarde a atualização.');
    playing.add(event.sender);
    try { await play(); } catch(error) { playing.delete(event.sender); throw error; }
  });
}
module.exports={installLauncherIpc};
