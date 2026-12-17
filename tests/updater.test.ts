import {describe,it,expect,vi} from 'vitest';
import {createRequire} from 'node:module';
import {mkdtemp,readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const {createUpdater,selectRelease,compareVersions}=createRequire(import.meta.url)('../desktop/updater.cjs');
const content=Buffer.from('instalador simulado'),sha=createHash('sha256').update(content).digest('hex');
function release(version='0.10.0-preview.54') {
 const tag_name='v'+version,name=`After-Rain-${version}-Setup-Windows-x64.exe`,url=`https://github.com/juniorangel2000-commits/Junior/releases/download/${tag_name}/`;
 return {tag_name,draft:false,prerelease:version.includes('-'),body:'Novidades da versão 🌧️',assets:[{name,size:content.length,browser_download_url:url+name},{name:'SHA256SUMS.txt',size:100,browser_download_url:url+'SHA256SUMS.txt'}]};
}
async function fixture(options:Record<string,unknown>={}) {
 const directory=await mkdtemp(path.join(tmpdir(),'afterrain-updater-')),published=release(),openInstaller=vi.fn(async()=>''),quit=vi.fn();
 const request=vi.fn(async(url:string)=>new Response(url.includes('api.github.com')?JSON.stringify([published]):url.endsWith('.txt')?`${sha}  ${published.assets[0].name}\n`:content));
 const service=createUpdater({version:'0.10.0-preview.53',platform:'win32',directory,fetch:request,openInstaller,quit,...options});
 return {service,directory,published,openInstaller,quit,request,cleanup:()=>rm(directory,{recursive:true,force:true})};
}
describe('launcher e atualização Windows',()=>{
 it('ordena previews numericamente e nunca oferece downgrade',()=>{
  expect(compareVersions('0.10.0-preview.54','0.10.0-preview.9')).toBeGreaterThan(0);
  expect(compareVersions('0.10.0','0.10.0-preview.54')).toBeGreaterThan(0);
  expect(selectRelease([release('0.9.8'),release('0.10.0-preview.9'),release()], '0.10.0-preview.53').version).toBe('0.10.0-preview.54');
  expect(selectRelease([release()], '0.10.0-preview.54')).toBeNull();
  expect(selectRelease([release('0.11.0-preview.1')],'0.10.0')).toBeNull();
 });
 it('ignora rascunhos e downloads sem instalador e integridade da origem fixa',()=>{
  const draft=release();draft.draft=true;
  const external=release();external.assets[0].browser_download_url='https://example.org/malware.exe';
  const incomplete=release();incomplete.assets.pop();
  expect(selectRelease([draft,external,incomplete], '0.10.0-preview.53')).toBeNull();
 });
 it('consulta, baixa, verifica e somente instala após a escolha explícita',async()=>{
  const f=await fixture();try{
   expect((await f.service.install()).phase).toBe('idle');expect(f.openInstaller).not.toHaveBeenCalled();
   expect((await f.service.check()).phase).toBe('available');
   await writeFile(path.join(f.directory,'After-Rain-0.9.8-Setup-Windows-x64.exe'),'cache antigo');
   await writeFile(path.join(f.directory,'preservar.txt'),'outro arquivo');
   expect((await f.service.download()).phase).toBe('ready');
   expect(await readdir(f.directory)).toEqual([f.published.assets[0].name,'preservar.txt']);
   expect(await readFile(path.join(f.directory,f.published.assets[0].name))).toEqual(content);
   expect(f.openInstaller).not.toHaveBeenCalled();expect(f.quit).not.toHaveBeenCalled();
   await f.service.install();expect(f.openInstaller).toHaveBeenCalledOnce();expect(f.quit).toHaveBeenCalledOnce();
  }finally{await f.cleanup();}
 });
 it('recusa bytes corrompidos e remove o download incompleto',async()=>{
  const f=await fixture({fetch:async(url:string)=>new Response(url.includes('api.github.com')?JSON.stringify([release()]):url.endsWith('.txt')?`${'0'.repeat(64)}  ${release().assets[0].name}`:content)});
  try{await f.service.check();expect((await f.service.download()).phase).toBe('error');expect(await readdir(f.directory)).toEqual([]);await f.service.install();expect(f.openInstaller).not.toHaveBeenCalled();}finally{await f.cleanup();}
 });
 it('recusa instalador truncado e permite procurar novamente',async()=>{
  const f=await fixture();try{
   f.request.mockImplementation(async(url:string)=>new Response(url.includes('api.github.com')?JSON.stringify([f.published]):url.endsWith('.txt')?`${sha}  ${f.published.assets[0].name}`:content.subarray(0,3)));
   await f.service.check();expect((await f.service.download()).phase).toBe('error');expect(await readdir(f.directory)).toEqual([]);
   expect((await f.service.check()).phase).toBe('available');
  }finally{await f.cleanup();}
 });
 it('confere novamente o arquivo antes de executar e nunca fecha após falha',async()=>{
  const f=await fixture();try{
   await f.service.check();await f.service.download();await writeFile(path.join(f.directory,f.published.assets[0].name),'alterado');
   expect((await f.service.install()).phase).toBe('error');expect(f.openInstaller).not.toHaveBeenCalled();expect(f.quit).not.toHaveBeenCalled();
  }finally{await f.cleanup();}
 });
 it('mantém o aplicativo aberto se o Windows não abrir o instalador',async()=>{
  const f=await fixture({openInstaller:async()=>'Falha do Windows'});try{
   await f.service.check();await f.service.download();expect((await f.service.install()).phase).toBe('error');expect(f.quit).not.toHaveBeenCalled();
  }finally{await f.cleanup();}
 });
 it('trata ausência de internet e limite da API sem lançar erro ao launcher',async()=>{
  const f=await fixture({fetch:async()=>new Response('',{status:403})});try{
   expect((await f.service.check()).phase).toBe('error');expect(f.quit).not.toHaveBeenCalled();
   expect((await f.service.install()).phase).toBe('error');expect(f.openInstaller).not.toHaveBeenCalled();
  }finally{await f.cleanup();}
 });
 it('não permite operações concorrentes nem download antes da consulta',async()=>{
  const f=await fixture();try{
   expect((await f.service.download()).phase).toBe('idle');await f.service.check();
   const pending=f.service.download();expect((await f.service.check()).phase).toBe('downloading');expect((await f.service.download()).phase).toBe('downloading');
   expect((await pending).phase).toBe('ready');
  }finally{await f.cleanup();}
 });
 it('reconhece modo portátil e não atualiza desenvolvimento ou outros sistemas',async()=>{
  const f=await fixture({portable:true,enabled:false});try{
   expect(f.service.status().portable).toBe(true);expect((await f.service.check()).phase).toBe('unavailable');expect(f.request).not.toHaveBeenCalled();
  }finally{await f.cleanup();}
 });
});

describe('permissões do launcher',()=>{
 it('aceita somente o frame principal do launcher e bloqueia instalação durante o jogo',async()=>{
  const {installLauncherIpc}=createRequire(import.meta.url)('../desktop/launcher-service.cjs');
  const handlers=new Map<string,(event:unknown)=>Promise<unknown>>();
  const ipc={handle:(channel:string,handler:(event:unknown)=>Promise<unknown>)=>handlers.set(channel,handler)};
  const file=path.join(tmpdir(),'launcher','index.html');
  const frame={url:pathToFileURL(file).href},sender={mainFrame:frame};
  const service={status:()=>({phase:'idle'}),check:vi.fn(),download:vi.fn(),install:vi.fn()},play=vi.fn(async()=>{});
  installLauncherIpc(ipc,()=>({webContents:sender,isDestroyed:()=>false}),file,service,play);
  const event={sender,senderFrame:frame};
  expect(()=>handlers.get('launcher:install')!({...event,senderFrame:{url:frame.url}})).toThrow();
  expect(()=>handlers.get('launcher:install')!({...event,sender:{}})).toThrow();
  await handlers.get('launcher:play')!(event);expect(play).toHaveBeenCalledOnce();
  expect(()=>handlers.get('launcher:install')!(event)).toThrow();expect(service.install).not.toHaveBeenCalled();
 });
 it('bloqueia jogar durante o download e aceita nova tentativa se a abertura falhar',async()=>{
  const {installLauncherIpc}=createRequire(import.meta.url)('../desktop/launcher-service.cjs');
  const handlers=new Map<string,(event:unknown)=>Promise<unknown>>();let phase='downloading';
  const file=path.join(tmpdir(),'launcher','index.html');
  const frame={url:pathToFileURL(file).href},sender={mainFrame:frame},event={sender,senderFrame:frame};
  const play=vi.fn(async()=>{throw Error('Falha de abertura');});
  installLauncherIpc({handle:(channel:string,handler:(event:unknown)=>Promise<unknown>)=>handlers.set(channel,handler)},()=>({webContents:sender,isDestroyed:()=>false}),file,{status:()=>({phase})},play);
  await expect(handlers.get('launcher:play')!(event)).rejects.toThrow('Aguarde');expect(play).not.toHaveBeenCalled();
  phase='idle';await expect(handlers.get('launcher:play')!(event)).rejects.toThrow('Falha de abertura');
  await expect(handlers.get('launcher:play')!(event)).rejects.toThrow('Falha de abertura');expect(play).toHaveBeenCalledTimes(2);
 });
});

describe('aplicação silenciosa da edição instalada',()=>{
 it('inicia NSIS sem shell, preserva o modo atualização e pede reabertura',async()=>{
  const {applyInstalledUpdate}=createRequire(import.meta.url)('../desktop/windows-update.cjs');
  const {EventEmitter}=await import('node:events');
  const process=new EventEmitter() as import('node:events').EventEmitter & {unref:()=>void};
  process.unref=vi.fn();
  const spawn=vi.fn(()=>process);
  const pending=applyInstalledUpdate('C:\\After Rain\\setup.exe',spawn);
  expect(spawn).toHaveBeenCalledWith('C:\\After Rain\\setup.exe',['/S','--updated','--force-run'],{detached:true,stdio:'ignore',windowsHide:true,shell:false});
  expect(process.unref).not.toHaveBeenCalled();
  process.emit('spawn');expect(await pending).toBe('');expect(process.unref).toHaveBeenCalledOnce();
 });
 it('propaga erro de criação do processo sem fechar o launcher',async()=>{
  const {applyInstalledUpdate}=createRequire(import.meta.url)('../desktop/windows-update.cjs');
  const {EventEmitter}=await import('node:events');
  const child=new EventEmitter();
  const pending=applyInstalledUpdate('setup.exe',()=>child);
  child.emit('error',new Error('Windows bloqueou'));
  await expect(pending).rejects.toThrow('Windows bloqueou');
 });
});

describe('botão Atualizar e reabrir do launcher',()=>{
 async function ui(phase:'ready'|'error'){
  const {runInNewContext}=await import('node:vm');
  const source=await readFile(new URL('../desktop/launcher/launcher.js',import.meta.url),'utf8');
  const elements=new Map<string,{hidden?:boolean;disabled?:boolean;textContent?:string;addEventListener:(event:string,fn:()=>void)=>void}>();
  const clicks=new Map<string,()=>void>();
  const state=(phase:string)=>({version:'0.10.0-preview.57',portable:false,phase,message:phase});
  const launcher={status:vi.fn(async()=>state('idle')),check:vi.fn(async()=>state('available')),download:vi.fn(async()=>state(phase)),install:vi.fn(async()=>state('installing')),subscribe:vi.fn(),play:vi.fn()};
  const document={getElementById:(id:string)=>{
   if(!elements.has(id))elements.set(id,{addEventListener:(_event,fn)=>clicks.set(id,fn)});
   return elements.get(id);
  }};
  runInNewContext(source,{window:{afterRainLauncher:launcher},document});
  await new Promise(resolve=>setTimeout(resolve,0));
  return {launcher,elements,clicks};
 }
 it('não baixa ao iniciar e após um clique aplica apenas um download verificado',async()=>{
  const {launcher,elements,clicks}=await ui('ready');
  expect(launcher.download).not.toHaveBeenCalled();expect(launcher.install).not.toHaveBeenCalled();
  expect(elements.get('launcher-download')?.textContent).toBe('Atualizar e reabrir');
  clicks.get('launcher-download')?.();clicks.get('launcher-download')?.();
  await new Promise(resolve=>setTimeout(resolve,0));
  expect(launcher.download).toHaveBeenCalledOnce();expect(launcher.install).toHaveBeenCalledOnce();
 });
 it('não instala se a verificação falha e permite jogar',async()=>{
  const {launcher,elements,clicks}=await ui('error');
  clicks.get('launcher-download')?.();
  await new Promise(resolve=>setTimeout(resolve,0));
  expect(launcher.install).not.toHaveBeenCalled();expect(elements.get('launcher-play')?.disabled).toBe(false);
 });
});
