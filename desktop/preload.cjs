'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('afterRainLauncher',{
 status:()=>ipcRenderer.invoke('launcher:status'),check:()=>ipcRenderer.invoke('launcher:check'),
 download:()=>ipcRenderer.invoke('launcher:download'),install:()=>ipcRenderer.invoke('launcher:install'),
 play:()=>ipcRenderer.invoke('launcher:play'),
 subscribe:callback=>{const listener=(_event,value)=>callback(value);ipcRenderer.on('launcher:state',listener);return()=>ipcRenderer.removeListener('launcher:state',listener);},
});
contextBridge.exposeInMainWorld('afterRainLan',{
 host:data=>ipcRenderer.invoke('lan:host',data),join:data=>ipcRenderer.invoke('lan:join',data),leave:()=>ipcRenderer.invoke('lan:leave'),status:()=>ipcRenderer.invoke('lan:status'),
 commit:data=>ipcRenderer.sendSync('lan:commit',data),pose:data=>ipcRenderer.send('lan:pose',data),npcs:data=>ipcRenderer.send('lan:npcs',data),
 subscribe:callback=>{const listener=(_event,value)=>callback(value);ipcRenderer.on('lan:event',listener);return()=>ipcRenderer.removeListener('lan:event',listener);},
});
