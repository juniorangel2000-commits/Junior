import type {SaveData} from '../types';
import type {LanBridge,LanEvent,LanPlayer,LanSession} from './contract';
import {validateSave} from '../systems/save';
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
function sharedValue(save:SaveData,key:keyof SaveData):unknown{
 if(key!=='openFields'||!save.openFields)return save[key];
 const {animals:_,...shared}=save.openFields;return shared;
}
export const worldValue=(save:SaveData,key:keyof SaveData):unknown=>structuredClone(sharedValue(save,key));
/** A confirmação do anfitrião é a fonte da mochila, dinheiro e mudanças compartilhadas. */
export class LanClient {
 players:LanPlayer[]=[];
 pending?:SaveData;
 private accepted:SaveData;
 private world:Partial<SaveData>={};
 private live:Partial<SaveData>={};
 private rejected=false;
 private comparedPending?:SaveData;
 private changedKeys: (keyof SaveData)[]=[];
 online=true;
 constructor(readonly session:LanSession,private bridge:LanBridge,private message:(text:string)=>void){this.accepted=structuredClone(session.save);this.readWorld(session.save);this.live=structuredClone(this.world);}
 private readWorld(save:SaveData):void{this.world=Object.fromEntries(this.session.sharedKeys.filter(k=>save[k]!==undefined).map(k=>[k,worldValue(save,k)]));}
 private compose():SaveData{
  const save=structuredClone(this.accepted) as unknown as Record<string,unknown>;
  for(const key of this.session.sharedKeys){delete save[key];if(this.live[key]!==undefined)save[key]=structuredClone(this.live[key]);}
  const merged=save as unknown as SaveData;if(this.accepted.openFields?.animals&&merged.openFields)merged.openFields.animals=structuredClone(this.accepted.openFields.animals);return merged;
 }
 receive(event:LanEvent):void{
  if(event.players)this.players=event.players;
  if(event.kind==='world'&&(event.revision??this.session.revision)<this.session.revision)return;
  if(event.restedVigor&&this.accepted.villageProgress)this.accepted.villageProgress.vigor=Math.max(this.accepted.villageProgress.vigor,event.restedVigor);
  if(event.clock){this.live.day=event.clock.day;this.live.time=event.clock.time;}
  if(event.kind==='closed'){this.online=false;this.message(event.message||'A conexão com a partida foi encerrada.');return;}
  if(event.kind!=='world'||!event.world)return;
  const dirty=this.session.sharedKeys.some(key=>key!=='day'&&key!=='time'&&!equal(this.world[key],event.world![key]));
  // A base só avança quando a cena recebe a atualização. Avançá-la aqui faria
  // um cenário ainda antigo reenviar como novas as plantas que o amigo já colheu.
  const clock={day:this.live.day,time:this.live.time};this.live=structuredClone(event.world);
  if(clock.day!==undefined&&clock.time!==undefined&&clock.day*1440+clock.time>(this.live.day??0)*1440+(this.live.time??0)){this.live.day=clock.day;this.live.time=clock.time;}
  this.session.revision=event.revision??this.session.revision;
  if(dirty||this.pending)this.pending=this.compose();
 }
 commit(save:SaveData,sleep?:true):boolean{
  if(!this.online||this.rejected)return false;
  const changes=this.session.sharedKeys.filter(key=>key!=='day'&&key!=='time').filter(key=>sleep&&key==='crops'||!equal(this.world[key],sharedValue(save,key))).map(key=>({key,before:structuredClone(this.world[key]),after:worldValue(save,key)}));
  const reply=this.bridge.commit({save,changes,sleep});
  if(!reply.ok){
   if(!sleep&&reply.save&&validateSave(reply.save)){this.accepted=structuredClone(reply.save);this.live=Object.fromEntries(this.session.sharedKeys.filter(k=>reply.save![k]!==undefined).map(k=>[k,worldValue(reply.save!,k)]));this.rejected=true;this.pending=structuredClone(reply.save);}
   this.message(reply.message||'Não foi possível confirmar a ação no anfitrião.');return false;
  }
  if(!reply.save||!validateSave(reply.save)){this.online=false;this.message('A atualização da partida não pôde ser lida. Reconecte para continuar.');return false;}
  const unseen=this.session.sharedKeys.some(key=>key!=='day'&&key!=='time'&&!equal(sharedValue(save,key),sharedValue(reply.save!,key)));
  this.accepted=structuredClone(reply.save);this.readWorld(unseen?save:reply.save);this.live=Object.fromEntries(this.session.sharedKeys.filter(k=>reply.save![k]!==undefined).map(k=>[k,worldValue(reply.save!,k)]));this.session.revision=reply.revision??this.session.revision;
  if(unseen||this.pending)this.pending=structuredClone(reply.save);
  // Sistemas que confirmam rascunhos passam a usar o estado efetivamente gravado.
  for(const key of Object.keys(save))if(!(key in reply.save))delete (save as unknown as Record<string,unknown>)[key];
  Object.assign(save,structuredClone(reply.save));return true;
 }
 get needsRollback(){return this.rejected;}
 pendingWorldKeys(): readonly (keyof SaveData)[]{
  if(this.comparedPending!==this.pending){
   this.comparedPending=this.pending;
   this.changedKeys=this.session.sharedKeys.filter(key=>key!=='day'&&key!=='time'&&!equal(this.world[key],this.live[key]));
  }
  return this.changedKeys;
 }
 appliedWorld(save:SaveData):void{this.pending=undefined;this.readWorld(save);this.live=structuredClone(this.world);}
 clock(){return{day:this.live.day??this.accepted.day,time:this.live.time??this.accepted.time};}
 reloaded(save:SaveData):void{this.pending=undefined;this.accepted=structuredClone(save);this.readWorld(save);this.live=structuredClone(this.world);this.rejected=false;}
}
