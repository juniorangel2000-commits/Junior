'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{createHash}=require('node:crypto');
const {createLanServer,lanAddress,post,subscribe}=require('./lan-server.cjs');
function atomicJson(file,data){fs.mkdirSync(path.dirname(file),{recursive:true});const next=file+'.tmp';fs.writeFileSync(next,JSON.stringify(data));fs.renameSync(next,file);}
// A enumeração das interfaces pode estar indisponível em ambientes restritos.
// A sessão local continua possível; nunca anunciamos um IP de rede inventado.
function lanAddresses(port,enumerate=os.networkInterfaces){
 let addresses=[];
 try{addresses=Object.values(enumerate()).flat().filter(n=>n&&n.family==='IPv4'&&!n.internal).map(n=>`${n.address}:${port}`);}catch{}
 return addresses.length?addresses:[`127.0.0.1:${port}`];
}
function createLanService({directory,emit=()=>{},port=28765}){
 let host,connection,unsubscribe,sendGuestPose,online=false,sequence=0;
 const resumeFile=path.join(directory,'guest-keys.json');
 const read=file=>{try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch(error){if(error.code==='ENOENT')return undefined;throw Error('Não foi possível ler a partida em rede. A cópia existente foi preservada.');}};
 const view=()=>{if(!connection)return undefined;const {token,resumeKey,...safe}=connection;return {...safe,online};};
 const received=event=>{
  if(event.kind==='world'&&connection){
   connection.revision=event.revision;connection.save={...connection.save,...event.world};
   const progress=connection.save.villageProgress;
   if(event.restedVigor&&progress)connection.save.villageProgress={...progress,vigor:Math.max(progress.vigor,event.restedVigor)};
  }
  if(event.kind==='closed'){online=false;}
  emit(event);
 };
 async function leave(){
  online=false;unsubscribe?.();unsubscribe=undefined;sendGuestPose=undefined;
  const previous=connection;connection=undefined;
  if(host){const previousHost=host;host=undefined;await previousHost.close();}
  else if(previous)await post(previous.origin,'/leave',{},previous.token).catch(()=>{});
 }
 async function start({save,source}){
  await leave();if(typeof source!=='string'||source.length>200)throw Error('Selecione uma partida para hospedar.');
  const file=path.join(directory,'world-'+createHash('sha256').update(source).digest('hex')+'.json'),restored=read(file);
  host=await createLanServer(save,{port,restored,persist:data=>atomicJson(file,data),onEvent:received});
  connection={...host.state.welcome(host.state.host),source,code:host.state.code,addresses:lanAddresses(host.port)};
  sequence=0;online=true;return view();
 }
 async function join({address,code,save}){
  await leave();const origin=lanAddress(address),keys=read(resumeFile)||{};
  const invitation=await post(origin,'/identify',{code});
  const welcome=await post(origin,'/join',{code,save,resumeKey:keys[invitation.worldId]??keys[origin]});
  keys[invitation.worldId]=welcome.resumeKey;atomicJson(resumeFile,keys);
  connection={...welcome,origin};sequence=0;online=true;
  const joined=connection;
  let queuedPose,sendingPose=false;
  sendGuestPose=async data=>{
   queuedPose=data;
   if(sendingPose)return;
   sendingPose=true;
   try{
    while(queuedPose&&online&&connection===joined){
     const latest=queuedPose;queuedPose=undefined;
     await post(origin,'/pose',latest,joined.token).catch(()=>{});
    }
   }finally{sendingPose=false;}
  };
  unsubscribe=subscribe(origin,connection.token,received,error=>{if(online){online=false;emit({kind:'closed',message:error.message});}});
  return view();
 }
 async function commit(data){
  if(!connection||!online)return{ok:false,message:'A partida está desconectada. Entre novamente para continuar.'};
  try{
   const request={...data,sequence:sequence+1},result=host?host.commit(request):await post(connection.origin,'/commit',request,connection.token);
   if(result.ok){sequence++;connection.save=result.save;connection.revision=result.revision;}
   return result;
  }catch(error){online=false;emit({kind:'closed',message:error.message});return{ok:false,message:error.message};}
 }
 function pose(data){if(!connection||!online)return;if(host)host.pose(data);else void sendGuestPose?.(data);}
 function npcs(data){if(online)host?.npcs(data);}
 return{start,join,commit,pose,npcs,leave,status:view};
}
function installLanIpc(ipcMain,getWindow,service){
 const allowed=event=>event.sender===getWindow()?.webContents;
 for(const [channel,method]of Object.entries({host:'start',join:'join',leave:'leave',status:'status'}))ipcMain.handle('lan:'+channel,async(event,data)=>{
  if(!allowed(event))return{ok:false,message:'Janela desconhecida.'};
  try{return{ok:true,session:await service[method](data)};}catch(error){return{ok:false,message:error.message};}
 });
 ipcMain.on('lan:commit',(event,data)=>{if(!allowed(event)){event.returnValue={ok:false,message:'Janela desconhecida.'};return;}void service.commit(data).then(result=>{event.returnValue=result;},()=>{event.returnValue={ok:false,message:'Falha na conexão.'};});});
 ipcMain.on('lan:pose',(event,data)=>{if(allowed(event))void service.pose(data);});
 ipcMain.on('lan:npcs',(event,data)=>{if(allowed(event))service.npcs(data);});
}
module.exports={createLanService,installLanIpc,atomicJson,lanAddresses};
