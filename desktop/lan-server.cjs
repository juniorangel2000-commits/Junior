'use strict';
const http=require('node:http');
const {LanState,MAX_BYTES}=require('./lan-state.cjs');
const residents=['augusto','bento','rosa','tobias','amelia','nilo','celina','damiao','helena','icaro'];
const directions=['up','down','left','right','up-left','up-right','down-left','down-right'];
function npcPose(pose){
 if(!pose||!directions.includes(pose.direction)||typeof pose.moving!=='boolean')return;
 const {x,y,distance,area,direction,moving}=pose;
 if(![x,y,distance].every(value=>Number.isFinite(value)&&value>=0)||x>3072||y>2304)return;
 return{x,y,distance,area,direction,moving};
}
function npcFrame(data){
 const fisher=npcPose(data?.fisher);
 if(!fisher||!['village','cityForest','fishingLake'].includes(fisher.area)||!data.residents||typeof data.residents!=='object')return;
 const frame={fisher,residents:{}};
 for(const id of residents){
  const source=data.residents[id];
  if(source===undefined)continue;
  const pose=npcPose(source),{roomOwner,serviceUntil}=source??{};
  if(!pose||!['village','shop'].includes(pose.area)||roomOwner!==undefined&&!residents.includes(roomOwner)||!Number.isFinite(serviceUntil)||serviceUntil<0)return;
  frame.residents[id]={...pose,roomOwner,serviceUntil};
 }
 return frame;
}
function readJson(request){return new Promise((resolve,reject)=>{let size=0,body='';request.setEncoding('utf8');request.on('data',chunk=>{size+=Buffer.byteLength(chunk);if(size>MAX_BYTES){reject(Error('Mensagem de rede muito grande.'));request.destroy();}else body+=chunk;});request.on('end',()=>{try{resolve(JSON.parse(body));}catch{reject(Error('Mensagem de rede inválida.'));}});request.on('error',reject);});}
async function createLanServer(save,{port=28765,host='0.0.0.0',persist,restored,onEvent=()=>{}}={}){
 const state=new LanState(save,{persist,restored}),streams=new Map();let closed=false,npcs;
 const send=event=>{
  onEvent(event);const line=`data: ${JSON.stringify(event)}\n\n`;
  for(const response of streams.values()){if(response.writableLength>MAX_BYTES){response.destroy();continue;}response.write(line);}
 };
 const worldEvent=()=>({kind:'world',...state.publicState(),...(npcs?{npcs}:{})});
 const broadcast=(kind,restedVigor)=>send({...(kind==='world'?worldEvent():{kind,...state.publicPresence()}),...(restedVigor?{restedVigor}:{})});
 const commit=(player,request,reply)=>{
  const revision=state.revision,result=state.commit(player,request);
  reply?.(200,result);
  if(result.ok&&state.revision!==revision)broadcast('world',result.restedVigor);
  return result;
 };
 const server=http.createServer(async(request,response)=>{
  const reply=(status,value)=>{if(!response.destroyed&&!response.headersSent){response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});response.end(JSON.stringify(value));}};
  try{
   if(request.headers.origin)return reply(403,{ok:false,message:'Abra a partida pelo aplicativo After Rain.'});
   if(request.method==='POST'&&request.url==='/identify'){const data=await readJson(request);return reply(200,{ok:true,worldId:state.identify(data.code)});}
   if(request.method==='POST'&&request.url==='/join'){
    const data=await readJson(request),welcome=state.join(data);reply(200,{ok:true,...welcome});broadcast('presence');return;
   }
   const auth=request.headers.authorization,player=typeof auth==='string'&&auth.startsWith('Bearer ')?state.authenticate(auth.slice(7)):undefined;
   if(!player)return reply(401,{ok:false,message:'Entre na partida com o código do anfitrião.'});
   if(request.method==='GET'&&request.url==='/events'){
    streams.get(player.id)?.destroy();streams.set(player.id,response);player.connected=true;
    response.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'});response.write(`data: ${JSON.stringify(worldEvent())}\n\n`);
    response.on('close',()=>{if(streams.get(player.id)===response){streams.delete(player.id);player.connected=false;player.pose=undefined;if(!closed)broadcast('presence');}});return;
   }
   if(request.method==='POST'&&request.url==='/commit'){
    commit(player,await readJson(request),reply);return;
   }
   if(request.method==='POST'&&request.url==='/pose'){
    const ok=state.setPose(player,await readJson(request));reply(ok?200:400,{ok});if(ok)broadcast('presence');return;
   }
   if(request.method==='POST'&&request.url==='/leave'){
    player.connected=false;player.pose=undefined;streams.get(player.id)?.destroy();streams.delete(player.id);reply(200,{ok:true});broadcast('presence');return;
   }
   reply(404,{ok:false,message:'Operação de rede desconhecida.'});
  }catch(error){reply(400,{ok:false,message:error.message});}
 });
 server.requestTimeout=10000;server.headersTimeout=10000;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,host,()=>{server.off('error',reject);resolve();});});
 const heartbeat=setInterval(()=>broadcast('presence'),1000);heartbeat.unref();
 const checkpoint=setInterval(()=>{try{state.tick();state.flush();}catch(error){onEvent({kind:'warning',message:'Não foi possível salvar o relógio da sala: '+error.message});}},15000);checkpoint.unref();
 return{state,port:server.address().port,
  commit:request=>commit(state.host,request),
  pose:pose=>{if(state.setPose(state.host,pose))broadcast('presence');},
  npcs:data=>{const frame=npcFrame(data);if(frame){npcs=frame;send({kind:'npcs',npcs});}},
  close:async()=>{closed=true;clearInterval(heartbeat);clearInterval(checkpoint);try{state.tick();state.flush();}catch(error){onEvent({kind:'warning',message:'Não foi possível salvar o relógio da sala: '+error.message});}onEvent({kind:'closed',message:'A partida em rede foi encerrada.'});for(const response of streams.values())response.end(`data: ${JSON.stringify({kind:'closed',message:'O anfitrião encerrou a partida.'})}\n\n`);streams.clear();await new Promise(resolve=>server.close(resolve));server.closeAllConnections();},
 };
}
function lanAddress(value){
 if(typeof value!=='string')throw Error('Informe o endereço mostrado pelo anfitrião.');
 const match=/^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{1,5}))?$/.exec(value.trim());
 if(!match)throw Error('Use o endereço local mostrado pelo anfitrião, por exemplo 192.168.1.20:28765.');
 const parts=match[1].split('.').map(Number),port=Number(match[2]||28765);
 const privateIp=parts[0]===10||parts[0]===127||(parts[0]===192&&parts[1]===168)||(parts[0]===172&&parts[1]>=16&&parts[1]<=31)||(parts[0]===169&&parts[1]===254);
 if(parts.some(n=>n>255)||!privateIp||port<1024||port>65535)throw Error('Use um endereço da sua rede local e uma porta entre 1024 e 65535.');
 return `http://${match[1]}:${port}`;
}
function post(origin,route,data,token,timeout=5000){return new Promise((resolve,reject)=>{
 const body=JSON.stringify(data),request=http.request(origin+route,{method:'POST',headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body),...(token?{Authorization:`Bearer ${token}`}:{})}},response=>{
  let raw='',size=0;response.setEncoding('utf8');response.on('data',chunk=>{size+=Buffer.byteLength(chunk);if(size>MAX_BYTES){request.destroy(Error('Resposta de rede muito grande.'));return;}raw+=chunk;});response.on('end',()=>{try{const result=JSON.parse(raw);if(response.statusCode!==200)reject(Error(result.message||'Não foi possível conectar.'));else resolve(result);}catch(error){reject(error);}});response.on('error',reject);
 });request.setTimeout(timeout,()=>request.destroy(Error('O anfitrião não respondeu. Confira a conexão.')));request.on('error',reject);request.end(body);
});}
function subscribe(origin,token,onEvent,onError){
 let stopped=false,buffer='';const request=http.get(origin+'/events',{headers:{Authorization:`Bearer ${token}`}},response=>{
  if(response.statusCode!==200){response.resume();if(!stopped)onError(Error('A sessão de rede expirou. Entre novamente.'));return;}
  response.setEncoding('utf8');response.on('data',chunk=>{
   buffer+=chunk;if(Buffer.byteLength(buffer)>MAX_BYTES){request.destroy(Error('Atualização de rede inválida.'));return;}
   let end;while((end=buffer.indexOf('\n\n'))>=0){const packet=buffer.slice(0,end);buffer=buffer.slice(end+2);if(packet.startsWith('data: ')){try{onEvent(JSON.parse(packet.slice(6)));}catch{request.destroy(Error('Atualização de rede inválida.'));return;}}}
  });response.on('end',()=>{if(!stopped)onError(Error('A conexão com o anfitrião foi encerrada.'));});response.on('error',error=>{if(!stopped)onError(error);});
 });request.on('error',error=>{if(!stopped)onError(error);});return()=>{stopped=true;request.destroy();};
}
module.exports={createLanServer,lanAddress,post,subscribe};
