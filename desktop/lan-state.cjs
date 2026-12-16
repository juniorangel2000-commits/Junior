'use strict';
const {randomBytes,randomUUID,timingSafeEqual}=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
// Domínios do mundo. Todo campo restante pertence ao jogador, incluindo inventory,
// villageEconomy, perfil, equipamento, amizade, missões e posição nos cenários.
const SHARED_KEYS=Object.freeze([
 'day','time','crops','preparedSoil','restoredFarmSoil','buildings','depletedResources','resourceProgress',
 'groundItems','farmConstruction','machines','animalCare','beekeeping','projects','greenhouse',
 'communityCenter','survivorCamp','villageInstallations','villageSurvivors','recruitedAnimals',
 'campfires','home','petShelter','treeGrowth','resourceFields','resourceMilestones','forageHarvest','orchardHarvest',
 'openFields','mapBaseRevision','propertyShoreRevision','homesteadRevision','mapEdits','forestMapEdits',
 'fishingLakeMapEdits','cityForestMapEdits','villageMapEdits','highlandMapEdits','swampMapEdits','ruinsMapEdits',
 'railwayMapEdits','coastMapEdits','orchardMapEdits','survivorCampMapEdits','dungeonMapEdits',
 'merchantScenes','blacksmithScene','blacksmithHome','blacksmithLayoutRevision',
]);
const sharedSet=new Set(SHARED_KEYS),MAX_BYTES=4*1024*1024;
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
 constructor(save,{persist=()=>{},restored}={}){
  if(!validData(save))throw Error('A partida não pode ser hospedada.');
  this.id=randomUUID();this.code=randomBytes(4).toString('hex').toUpperCase();this.revision=0;
  this.world=subset(save,true);this.players=new Map();this.persist=persist;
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
 authenticate(token){return [...this.players.values()].find(p=>p.token&&safeToken(token,p.token));}
 snapshot(player){const save={...clone(player.personal),...clone(this.world)};if(player.personal.openFields?.animals&&save.openFields)save.openFields.animals=clone(player.personal.openFields.animals);return save;}
 welcome(player){return{worldId:this.id,playerId:player.id,resumeKey:player.resumeKey,token:player.token,role:player.role,revision:this.revision,sharedKeys:SHARED_KEYS,save:this.snapshot(player)};}
 join({code,save,resumeKey}){
  if(!safeToken(code,this.code))throw Error('Código de entrada incorreto.');
  let player=resumeKey&&[...this.players.values()].find(p=>p.role==='guest'&&safeToken(resumeKey,p.resumeKey));
  const guest=[...this.players.values()].find(p=>p.role==='guest');
  if(!player&&guest)throw Error('Esta partida já tem um convidado. Use o mesmo computador para retomar seu personagem.');
  if(!player){if(!validData(save))throw Error('Confira o nome e o personagem do convidado.');player=this.makePlayer('guest',save);this.players.set(player.id,player);}
  const previous=clone(player);player.token=randomBytes(32).toString('hex');player.connected=true;player.sequence=0;player.lastReply=undefined;
  try{this.flush();}catch(error){if(guest)Object.assign(player,previous);else this.players.delete(player.id);throw error;}
  return this.welcome(player);
 }
 commit(player,{sequence,save,changes}){
  if(!Number.isSafeInteger(sequence)||sequence<1)return{ok:false,message:'Comando de rede inválido.'};
  if(sequence===player.sequence&&player.lastReply)return clone(player.lastReply);
  if(sequence!==player.sequence+1)return{ok:false,message:'Comando fora de ordem. Reconecte à partida.'};
  const reject=message=>({ok:false,message,revision:this.revision,save:this.snapshot(player)});
  if(!validData(save)||!Array.isArray(changes)||changes.length>SHARED_KEYS.length)return reject('A alteração da partida é inválida.');
  const keys=new Set();
  for(const change of changes){
   if(!change||!sharedSet.has(change.key)||keys.has(change.key))return reject('Domínio de rede inválido.');keys.add(change.key);
   if(player.role!=='host'&&(change.key==='day'||change.key==='time'))return reject('O anfitrião controla o relógio e a passagem dos dias.');
   // Mesmo quando o valor final coincide, um estado anterior diferente indica
   // disputa. Aceitá-lo duplicaria a recompensa de uma segunda colheita.
   if(!['day','time'].includes(change.key)&&!isDeepStrictEqual(change.before,this.world[change.key]))return reject('Seu amigo acabou de alterar esse lugar. Aguarde a atualização e tente de novo.');
   if(!isDeepStrictEqual(change.after,worldValue(save,change.key)))return reject('Alteração não corresponde à partida enviada.');
  }
  const previousWorld=this.world,previousPersonal=player.personal,previousRevision=this.revision;
  this.world=clone(this.world);for(const change of changes){if(change.after===undefined)delete this.world[change.key];else this.world[change.key]=clone(change.after);}
  player.personal=subset(save,false);
  if(!validData(this.snapshot(player))){this.world=previousWorld;player.personal=previousPersonal;return reject('A partida resultante não pôde ser validada.');}
  if(changes.length)this.revision++;
  try{this.flush();}catch{this.world=previousWorld;player.personal=previousPersonal;this.revision=previousRevision;return reject('Não foi possível gravar no computador anfitrião. Nada foi alterado.');}
  player.sequence=sequence;player.lastReply={ok:true,revision:this.revision,save:this.snapshot(player)};
  return clone(player.lastReply);
 }
 setPose(player,pose){
  if(!pose||typeof pose.area!=='string'||pose.area.length>100||!['x','y'].every(k=>Number.isFinite(pose[k])&&Math.abs(pose[k])<1e6)||!Number.isSafeInteger(pose.frame)||pose.frame<0||pose.frame>1000||typeof pose.running!=='boolean')return false;
  if(player.role==='host'&&Number.isSafeInteger(pose.day)&&pose.day>=1&&pose.day<=999999&&Number.isFinite(pose.time)&&pose.time>=0&&pose.time<1440&&pose.day*1440+pose.time>=this.world.day*1440+this.world.time){this.world.day=pose.day;this.world.time=pose.time;}
  player.pose={area:pose.area,x:pose.x,y:pose.y,frame:pose.frame,running:pose.running,profile:clone(player.personal.profile),id:player.id};return true;
 }
 publicState(){return{revision:this.revision,world:clone(this.world),clock:{day:this.world.day,time:this.world.time},players:[...this.players.values()].filter(p=>p.connected).map(p=>({id:p.id,name:p.personal.profile.name,role:p.role,pose:clone(p.pose)}))};}
 export(){return{version:1,id:this.id,revision:this.revision,world:clone(this.world),players:[...this.players.values()].map(p=>({id:p.id,role:p.role,resumeKey:p.resumeKey,personal:clone(p.personal)}))};}
 flush(){this.persist(this.export());}
}
module.exports={LanState,SHARED_KEYS,MAX_BYTES,validData};
