'use strict';
const {spawn}=require('node:child_process');

// O NSIS do electron-builder aceita estes argumentos: atualização sobre a
// instalação atual, modo silencioso e reabertura do aplicativo após concluir.
function applyInstalledUpdate(file, spawnProcess=spawn) {
  return new Promise((resolve,reject)=>{
    const child=spawnProcess(file,['/S','--updated','--force-run'],{
      detached:true,stdio:'ignore',windowsHide:true,shell:false
    });
    child.once('error',reject);
    child.once('spawn',()=>{child.unref();resolve('');});
  });
}
module.exports={applyInstalledUpdate};
