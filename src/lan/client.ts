import type {SaveData} from '../types';
import type {LanBridge,LanEvent,LanPlayer,LanSession} from './contract';
import {validateSave} from '../systems/save';
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
export const worldValue=(save:SaveData,key:keyof SaveData):unknown=>{const value=structuredClone(save[key]);if(key==='openFields'&&value&&typeof value==='object')delete (value as {animals?:unknown}).animals;return value;};
/** A confirmação do anfitrião é a fonte da mochila, dinheiro e mudanças compartilhadas. */
export class LanClient {
 players:LanPlayer[]=[];
 pending?:SaveData;
 private accepted:SaveData;
 private world:Partial<SaveData>={};
 private live:Partial<SaveData>={};
 private rejected=false;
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
  if(event.clock){this.live.day=event.clock.day;this.live.time=event.clock.time;}
  if(event.kind==='closed'){this.online=false;this.message(event.message||'A conexão com a partida foi encerrada.');return;}
  if(event.kind!=='world'||!event.world)return;
  const dirty=this.session.sharedKeys.some(key=>key!=='day'&&key!=='time'&&!equal(this.world[key],event.world![key]));
  // A base só avança quando a cena recebe a atualização. Avançá-la aqui faria
  // um cenário ainda antigo reenviar como novas as plantas que o amigo já colheu.
  this.live=structuredClone(event.world);this.session.revision=event.revision??this.session.revision;
  if(dirty||this.pending)this.pending=this.compose();
 }
 commit(save:SaveData):boolean{
  if(!this.online||this.rejected)return false;
  if(this.session.role==='guest'&&(save.day!==this.live.day||Math.abs(save.time-(this.live.time??save.time))>60)){
   this.rejected=true;this.pending=this.compose();this.message('Na partida em rede, o anfitrião decide quando passar para o dia seguinte.');return false;
  }
  const changes=this.session.sharedKeys.filter(key=>this.session.role==='host'||(key!=='day'&&key!=='time')).filter(key=>!equal(this.world[key],worldValue(save,key))).map(key=>({key,before:structuredClone(this.world[key]),after:worldValue(save,key)}));
  const reply=this.bridge.commit({save,changes});
  if(!reply.ok){
   if(reply.save&&validateSave(reply.save)){this.accepted=structuredClone(reply.save);this.live=Object.fromEntries(this.session.sharedKeys.filter(k=>reply.save![k]!==undefined).map(k=>[k,worldValue(reply.save!,k)]));this.rejected=true;this.pending=structuredClone(reply.save);}
   this.message(reply.message||'Não foi possível confirmar a ação no anfitrião.');return false;
  }
  if(!reply.save||!validateSave(reply.save)){this.online=false;this.message('A atualização da partida não pôde ser lida. Reconecte para continuar.');return false;}
  const unseen=this.session.sharedKeys.some(key=>key!=='day'&&key!=='time'&&!equal(worldValue(save,key),worldValue(reply.save!,key)));
  this.accepted=structuredClone(reply.save);this.readWorld(unseen?save:reply.save);this.live=Object.fromEntries(this.session.sharedKeys.filter(k=>reply.save![k]!==undefined).map(k=>[k,worldValue(reply.save!,k)]));this.session.revision=reply.revision??this.session.revision;
  if(unseen||this.pending)this.pending=structuredClone(reply.save);
  // Sistemas que confirmam rascunhos passam a usar o estado efetivamente gravado.
  for(const key of Object.keys(save))if(!(key in reply.save))delete (save as unknown as Record<string,unknown>)[key];
  Object.assign(save,structuredClone(reply.save));return true;
 }
 get needsRollback(){return this.rejected;}
 appliedWorld(save:SaveData):void{this.pending=undefined;this.readWorld(save);this.live=structuredClone(this.world);}
 clock(){return{day:this.live.day??this.accepted.day,time:this.live.time??this.accepted.time};}
 reloaded(save:SaveData):void{this.pending=undefined;this.accepted=structuredClone(save);this.readWorld(save);this.live=structuredClone(this.world);this.rejected=false;}
}
