'use strict';
const {randomBytes,randomUUID,timingSafeEqual}=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
// Domínios do mundo. Todo campo restante pertence ao jogador, incluindo inventory,
// villageEconomy, perfil, equipamento, amizade, missões e posição nos cenários.
const SHARED_KEYS=Object.freeze([
 'day','time','crops','preparedSoil','restoredFarmSoil','buildings','depletedResources','resourceProgress',
 'groundItems','farmConstruction','machines','animalCare','beekeeping','projects','greenhouse',
 'communityCenter','villageInstallations','villageSurvivors','recruitedAnimals',
 'campfires','home','petShelter','treeGrowth','resourceFields','resourceMilestones','forageHarvest','orchardHarvest',
 'openFields','mapBaseRevision','propertyShoreRevision','homesteadRevision','mapEdits','forestMapEdits',
 'fishingLakeMapEdits','cityForestMapEdits','villageMapEdits','highlandMapEdits','swampMapEdits','ruinsMapEdits',
 'railwayMapEdits','coastMapEdits','orchardMapEdits','survivorCampMapEdits','dungeonMapEdits',
 'merchantScenes','blacksmithScene','blacksmithHome','blacksmithLayoutRevision',
]);
const sharedSet=new Set(SHARED_KEYS),MAX_BYTES=4*1024*1024;
function mergeGroundDrops(before,after,current){
 const empty={version:1,nextId:1,items:[]},base=before??empty,live=current??empty;
 const valid=box=>box?.version===1&&Number.isSafeInteger(box.nextId)&&box.nextId>=1&&Array.isArray(box.items);
 if(![base,after,live].every(valid)||!isDeepStrictEqual(base.items,after.items.slice(0,base.items.length)))return{ok:false};
 const drops=after.items.slice(base.items.length);
 if(!drops.length||after.nextId!==base.nextId+drops.length||live.items.length+drops.length>4096||live.nextId+drops.length>=1e9)return{ok:false};
 if(!drops.every((drop,index)=>drop?.id===base.nextId+index&&!drop.manual&&!drop.tool&&!drop.specimens))return{ok:false};
 return{ok:true,value:{...live,nextId:live.nextId+drops.length,items:[...live.items,...drops.map((drop,index)=>({...drop,id:live.nextId+index}))]}};
}
// Alterações em canteiros/recursos diferentes podem acontecer no mesmo instante.
// O mesmo objeto continua exigindo o estado anterior exato, inclusive na remoção.
function mergeIndependent(key,before,after,current){
 if(key==='groundItems')return mergeGroundDrops(before,after,current);
 const coordinate=['crops','preparedSoil','restoredFarmSoil'].includes(key),resource=key==='resourceProgress',names=key==='depletedResources';
 if(!coordinate&&!resource&&!names)return{ok:false};
 const identify=value=>coordinate&&Number.isSafeInteger(value?.x)&&Number.isSafeInteger(value?.y)?`${value.x}:${value.y}`:resource&&typeof value?.id==='string'?value.id:names&&typeof value==='string'?value:undefined;
 const index=values=>{if(values!==undefined&&!Array.isArray(values))return undefined;const map=new Map();for(const value of values??[]){const id=identify(value);if(id===undefined||map.has(id))return undefined;map.set(id,value);}return map;};
 const base=index(before),next=index(after),live=index(current);if(!base||!next||!live)return{ok:false};
 for(const id of new Set([...base.keys(),...next.keys()])){
  if(isDeepStrictEqual(base.get(id),next.get(id)))continue;
  if(!isDeepStrictEqual(live.get(id),base.get(id)))return{ok:false};
  if(next.has(id))live.set(id,structuredClone(next.get(id)));else live.delete(id);
 }
 return{ok:true,value:[...live.values()]};
}

const clone=value=>value===undefined?undefined:structuredClone(value);
function validData(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==4)return false;
 if(!value.profile||typeof value.profile.name!=='string'||value.profile.name.length>40||!value.inventory||typeof value.inventory!=='object')return false;
 if(!Array.isArray(value.crops)||!Array.isArray(value.buildings)||!Array.isArray(value.resourceProgress))return false;
 if(!Number.isSafeInteger(value.day)||value.day<1||!Number.isFinite(value.time)||value.time<0||value.time>=1440)return false;
 try{const json=JSON.stringify(value);return Buffer.byteLength(json)<=MAX_BYTES&&!/"(?:__proto__|constructor|prototype)"\s*:/.test(json);}catch{return false;}
}
const worldValue=(data,key)=>{const value=clone(data[key]);if(key==='openFields'&&value)delete value.animals;return value;};
const subset=(data,shared)=>{const result=Object.fromEntries(Object.entries(data).filter(([key])=>sharedSet.has(key)===shared).map(([key,value])=>[key,shared?worldValue(data,key):clone(value)]));if(!shared&&data.openFields?.animals)result.openFields={animals:clone(data.openFields.animals)};return result;};
const safeToken=(value,expected)=>typeof value==='string'&&Buffer.byteLength(value)===Buffer.byteLength(expected)&&timingSafeEqual(Buffer.from(value),Buffer.from(expected));
class LanState{
 constructor(save,{persist=()=>{},restored,now=()=>performance.now()}={}){
  if(!validData(save))throw Error('A partida não pode ser hospedada.');
  this.id=randomUUID();this.code=randomBytes(4).toString('hex').toUpperCase();this.revision=0;
  this.world=subset(save,true);this.players=new Map();this.persist=persist;this.now=now;this.lastTick=now();
  if(restored){
   if(restored.version!==1||!validData({...restored.world,...restored.players?.[0]?.personal}))throw Error('A cópia da partida em rede está inválida.');
   this.id=restored.id;this.world=clone(restored.world);this.revision=restored.revision;
   for(const player of restored.players)this.players.set(player.id,{...clone(player),token:'',sequence:0,lastReply:undefined,pose:undefined,connected:false});
  }
  let host=[...this.players.values()].find(p=>p.role==='host');
  if(!host){host=this.makePlayer('host',save);this.players.set(host.id,host);}
  host.token=randomBytes(32).toString('hex');host.connected=true;
  this.host=host;this.flush();
 }
 makePlayer(role,save){return{id:randomUUID(),resumeKey:randomBytes(32).toString('hex'),token:randomBytes(32).toString('hex'),role,personal:subset(save,false),connected:true,sequence:0};}
 tick(){
  const now=this.now(),elapsed=Math.max(0,now-this.lastTick);this.lastTick=Math.max(this.lastTick,now);
  const total=this.world.time+elapsed/1000,days=Math.floor(total/1440);
  if(this.world.day+days>999999){this.world.day=999999;this.world.time=1439.999;}
  else{this.world.day+=days;this.world.time=total%1440;}
 }
 identify(code){if(!safeToken(code,this.code))throw Error('Código de entrada incorreto.');return this.id;}
 authenticate(token){return [...this.players.values()].find(p=>p.token&&safeToken(token,p.token));}
 combinedSave(player){
  const save={...player.personal,...this.world};
  if(player.personal.openFields?.animals&&save.openFields)save.openFields={...save.openFields,animals:player.personal.openFields.animals};
  return save;
 }
 snapshot(player){this.tick();return clone(this.combinedSave(player));}
 welcome(player){return{worldId:this.id,playerId:player.id,resumeKey:player.resumeKey,token:player.token,role:player.role,revision:this.revision,sharedKeys:SHARED_KEYS,save:this.snapshot(player)};}
 join({code,save,resumeKey}){
  if(!safeToken(code,this.code))throw Error('Código de entrada incorreto.');
  let player=resumeKey&&[...this.players.values()].find(p=>p.role==='guest'&&safeToken(resumeKey,p.resumeKey));
  const guest=[...this.players.values()].find(p=>p.role==='guest');
  if(!player&&guest)throw Error('Esta partida já tem um convidado. Use o mesmo computador para retomar seu personagem.');
  if(!player){if(!validData(save))throw Error('Confira o nome e o personagem do convidado.');player=this.makePlayer('guest',save);this.players.set(player.id,player);}
  const previous=clone(player);player.token=randomBytes(32).toString('hex');player.connected=true;player.sequence=0;player.lastReply=undefined;player.pose=undefined;player.lastPoseAt=undefined;
  try{this.flush();}catch(error){if(guest)Object.assign(player,previous);else this.players.delete(player.id);throw error;}
  return this.welcome(player);
 }
 commit(player,{sequence,save,changes,sleep}){
  if(!Number.isSafeInteger(sequence)||sequence<1)return{ok:false,message:'Comando de rede inválido.'};
  if(sequence===player.sequence&&player.lastReply)return clone(player.lastReply);
  if(sequence!==player.sequence+1)return{ok:false,message:'Comando fora de ordem. Reconecte à partida.'};
  const reject=message=>({ok:false,message,revision:this.revision,save:this.snapshot(player)});
  if(!validData(save)||!Array.isArray(changes)||changes.length>SHARED_KEYS.length)return reject('A alteração da partida é inválida.');
  let restingPlayers=[],restedVigor;
  if(sleep===true){
   this.tick();
   restingPlayers=[...this.players.values()].filter(entry=>entry.connected);
   if(restingPlayers.length!==2||restingPlayers.some(entry=>entry.pose?.area!=='Vale:inside'||this.now()-entry.lastPoseAt>1500))return reject('Os dois jogadores precisam estar dentro da casa para dormir.');
   if(this.world.time>=480&&this.world.time<1140)return reject('Ainda é dia. Volte para dormir a partir das 19:00.');
   const day=this.world.day+Number(this.world.time>=1140);
   if(day>999999||save.day!==day||save.time!==480)return reject('O horário do descanso mudou. Tente dormir novamente.');
   const projects=this.world.projects,finished=(id,days)=>Number.isInteger(projects?.[id]?.funded)&&this.world.day>=projects[id].funded+days;
   restedVigor=finished('home-1',2)&&finished('home-2',3)?120:100;
  }
  const keys=new Set(),merged=new Map();
  for(const change of changes){
   if(!change||!sharedSet.has(change.key)||keys.has(change.key))return reject('Domínio de rede inválido.');keys.add(change.key);
   if(change.key==='day'||change.key==='time')return reject('O relógio pertence ao servidor.');
   // Mesmo quando o valor final coincide, um estado anterior diferente indica
   // disputa. Aceitá-lo duplicaria a recompensa de uma segunda colheita.
   if(!isDeepStrictEqual(change.before,this.world[change.key])){const result=sleep===true?{ok:false}:mergeIndependent(change.key,change.before,change.after,this.world[change.key]);if(!result.ok)return reject('Seu amigo acabou de alterar esse lugar. Aguarde a atualização e tente de novo.');merged.set(change.key,result.value);}
   if(!isDeepStrictEqual(change.after,worldValue(save,change.key)))return reject('Alteração não corresponde à partida enviada.');
  }
  const previousWorld=this.world,previousPersonal=player.personal,previousRevision=this.revision;
  this.world={...this.world};for(const change of changes){const value=merged.has(change.key)?merged.get(change.key):change.after;if(value===undefined)delete this.world[change.key];else this.world[change.key]=clone(value);}
  player.personal=subset(save,false);
  if(!validData(this.combinedSave(player))){this.world=previousWorld;player.personal=previousPersonal;return reject('A partida resultante não pôde ser validada.');}
  const partners=restingPlayers.filter(entry=>entry!==player).map(entry=>[entry,entry.personal]);
  if(restedVigor){
   this.world.day=save.day;this.world.time=save.time;
   for(const entry of restingPlayers){
    const progress=entry.personal.villageProgress;
    if(progress)entry.personal={...entry.personal,villageProgress:{...progress,vigor:Math.max(progress.vigor,restedVigor)}};
   }
  }
  if(changes.length||restedVigor)this.revision++;
  try{this.flush();}catch{this.world=previousWorld;player.personal=previousPersonal;for(const [partner,personal] of partners)partner.personal=personal;this.revision=previousRevision;return reject('Não foi possível gravar no computador anfitrião. Nada foi alterado.');}
  player.sequence=sequence;player.lastReply={ok:true,revision:this.revision,save:this.snapshot(player),...(restedVigor?{restedVigor}:{})};
  return clone(player.lastReply);
 }
 setPose(player,pose){
  if(!pose||typeof pose.area!=='string'||pose.area.length>100||!['x','y'].every(k=>Number.isFinite(pose[k])&&Math.abs(pose[k])<1e6)||!Number.isSafeInteger(pose.frame)||pose.frame<0||pose.frame>1000||typeof pose.running!=='boolean')return false;
  player.pose={area:pose.area,x:pose.x,y:pose.y,frame:pose.frame,running:pose.running,profile:clone(player.personal.profile),id:player.id};player.lastPoseAt=this.now();return true;
 }
 publicPresence(){this.tick();return{clock:{day:this.world.day,time:this.world.time},players:[...this.players.values()].filter(p=>p.connected).map(p=>({id:p.id,name:p.personal.profile.name,role:p.role,pose:clone(p.pose)}))};}
 publicState(){const presence=this.publicPresence();return{revision:this.revision,world:clone(this.world),...presence};}
 export(){return{version:1,id:this.id,revision:this.revision,world:clone(this.world),players:[...this.players.values()].map(p=>({id:p.id,role:p.role,resumeKey:p.resumeKey,personal:clone(p.personal)}))};}
 flush(){this.persist(this.export());}
}
module.exports={LanState,SHARED_KEYS,MAX_BYTES,validData};
