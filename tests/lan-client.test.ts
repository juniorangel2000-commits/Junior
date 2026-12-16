import {describe,it,expect,vi} from 'vitest';
import {createRequire} from 'node:module';
import {LanClient} from '../src/lan/client';
import type {LanBridge,LanSession} from '../src/lan/contract';
import {createNewSave,validateSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
const {LanState}=createRequire(import.meta.url)('../desktop/lan-state.cjs');
function pair(){
 const save=createNewSave(createCharacterProfile('Casa'));save.crops=[{x:22,y:21,crop:'turnip',growth:1,days:4,day:1,watered:true}];
 const server=new LanState(save),welcome=server.join({code:server.code,save:createNewSave(createCharacterProfile('Amigo'))}),host=server.host,guest=server.authenticate(welcome.token);
 const message=vi.fn();let a=0,b=0;
 const bridge=(player:unknown,next:()=>number)=>({commit:(data:object)=>server.commit(player,{...data,sequence:next()})}) as unknown as LanBridge;
 const first=new LanClient({...server.welcome(host),online:true} as LanSession,bridge(host,()=>a+1),message),second=new LanClient({...welcome,online:true},bridge(guest,()=>b+1),message);
 return{server,first,second,message,committedHost:()=>a++,committedGuest:()=>b++};
}
describe('cliente da partida compartilhada',()=>{
 it('confirma a recompensa de quem colheu e restaura a mochila de quem perdeu a disputa',()=>{
  const f=pair(),first=structuredClone(f.first.session.save),second=structuredClone(f.second.session.save);first.crops=[];second.crops=[];first.inventory.turnip=3;second.inventory.turnip=3;
  expect(f.first.commit(first)).toBe(true);f.committedHost();expect(f.second.commit(second)).toBe(false);
  expect(f.second.pending!.inventory.turnip).toBe(0);expect(f.second.pending!.crops).toEqual([]);expect(validateSave(f.second.pending)).toBe(true);
 });
 it('recebe alterações da fazenda sem copiar dinheiro ou inventário do anfitrião',()=>{
  const f=pair(),save=structuredClone(f.first.session.save);save.inventory.wood=100;save.villageEconomy!.coins=999;save.crops=[];expect(f.first.commit(save)).toBe(true);
  f.second.receive({kind:'world',...f.server.publicState()});
  expect(f.second.pending!.crops).toEqual([]);expect(f.second.pending!.inventory.wood).toBe(0);expect(f.second.pending!.villageEconomy!.coins).toBe(100);expect(f.second.pending!.profile.name).toBe('Amigo');
 });
 it('não restaura uma planta colhida quando a notificação chegou antes de a cena ser redesenhada',()=>{
  const f=pair(),stale=structuredClone(f.second.session.save),harvest=structuredClone(f.first.session.save);harvest.crops=[];harvest.inventory.turnip=3;
  expect(f.first.commit(harvest)).toBe(true);f.second.receive({kind:'world',...f.server.publicState()});
  // A cena do convidado ainda mostra a planta antiga; esta ação só muda sua mochila.
  stale.inventory.wood=7;expect(f.second.commit(stale)).toBe(true);
  expect(f.server.world.crops).toEqual([]);expect(f.second.pending!.crops).toEqual([]);expect(f.second.pending!.inventory.wood).toBe(7);
 });
 it('não reconstrói a cena apenas porque o relógio ou os personagens se moveram',()=>{
  const f=pair();f.second.receive({kind:'presence',players:[],clock:{day:1,time:482}});expect(f.second.pending).toBeUndefined();expect(f.second.clock()).toEqual({day:1,time:482});
 });
 it('interrompe gravações depois que a conexão cai',()=>{
  const f=pair();f.second.receive({kind:'closed',message:'O anfitrião saiu.'});expect(f.second.online).toBe(false);expect(f.second.commit(structuredClone(f.second.session.save))).toBe(false);expect(f.message).toHaveBeenCalledWith('O anfitrião saiu.');
 });
});
