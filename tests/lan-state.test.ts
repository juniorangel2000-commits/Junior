import {describe,it,expect} from 'vitest';
import {createRequire} from 'node:module';
import {createNewSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
import type {SaveData} from '../src/types';
const {LanState}=createRequire(import.meta.url)('../desktop/lan-state.cjs');
const fresh=(name:string)=>createNewSave(createCharacterProfile(name));
function setup(){const host=fresh('Anfitrião');host.crops=[{x:22,y:21,crop:'turnip',growth:1,watered:true,day:1,days:4}];const session=new LanState(host);const guest=session.join({code:session.code,save:fresh('Convidado')});return{session,guest,host:session.host};}
const change=(key:string,before:unknown,after:unknown)=>({key,before,after});
describe('autoridade da partida cooperativa LAN',()=>{
 it('compartilha a horta e preserva mochila e dinheiro de cada pessoa',()=>{
  const {session,guest,host}=setup(),player=session.authenticate(guest.token),save=session.snapshot(player) as SaveData;
  expect(save.profile.name).toBe('Convidado');expect(save.crops).toEqual(session.snapshot(host).crops);
  save.inventory.wood=9;save.villageEconomy!.coins=37;
  expect(session.commit(player,{sequence:1,save,changes:[]}).ok).toBe(true);
  expect(session.snapshot(player).inventory.wood).toBe(9);expect(session.snapshot(player).villageEconomy.coins).toBe(37);
  expect(session.snapshot(host).inventory.wood).not.toBe(9);expect(session.snapshot(host).villageEconomy.coins).toBe(100);
 });
 it('confirma uma colheita só e não concede a segunda recompensa concorrente',()=>{
  const {session,guest,host}=setup(),player=session.authenticate(guest.token),first=session.snapshot(host) as SaveData,second=session.snapshot(player) as SaveData;
  const before=structuredClone(first.crops);first.crops=[];second.crops=[];first.inventory.turnip+=3;second.inventory.turnip+=3;
  expect(session.commit(host,{sequence:1,save:first,changes:[change('crops',before,[])]}).ok).toBe(true);
  const rejected=session.commit(player,{sequence:1,save:second,changes:[change('crops',before,[])]});
  expect(rejected.ok).toBe(false);expect(rejected.message).toContain('alterar esse lugar');
  expect(session.snapshot(player).inventory.turnip).toBe(0);expect(session.snapshot(host).inventory.turnip).toBe(3);expect(session.world.crops).toEqual([]);
 });
 it('permite colher canteiros diferentes ao mesmo tempo sem restaurar a colheita do amigo',()=>{
  const {session,guest,host}=setup();session.world.crops.push({...session.world.crops[0],x:23});
  const player=session.authenticate(guest.token),first=session.snapshot(host) as SaveData,second=session.snapshot(player) as SaveData,before=structuredClone(first.crops);
  first.crops=first.crops.filter(c=>c.x!==22);first.inventory.turnip=3;
  second.crops=second.crops.filter(c=>c.x!==23);second.inventory.turnip=3;
  expect(session.commit(host,{sequence:1,save:first,changes:[change('crops',before,first.crops)]}).ok).toBe(true);
  expect(session.commit(player,{sequence:1,save:second,changes:[change('crops',before,second.crops)]}).ok).toBe(true);
  expect(session.world.crops).toEqual([]);expect(session.snapshot(host).inventory.turnip).toBe(3);expect(session.snapshot(player).inventory.turnip).toBe(3);
 });
 it('combina os itens deixados por duas colheitas simultâneas com identificadores distintos',()=>{
  const {session,guest,host}=setup();session.world.crops.push({...session.world.crops[0],x:23});
  const player=session.authenticate(guest.token),base=session.snapshot(host) as SaveData;
  const harvest=(x:number)=>{
   const save=structuredClone(base);save.crops=save.crops.filter(c=>c.x!==x);
   save.groundItems={version:1,nextId:2,items:[{id:1,item:'turnip',amount:1,space:'property',x:x*32,y:21*32,born:480}]};
   return{sequence:1,save,changes:[change('crops',base.crops,save.crops),change('groundItems',base.groundItems,save.groundItems)]};
  };
  expect(session.commit(host,harvest(22)).ok).toBe(true);
  expect(session.commit(player,harvest(23)).ok).toBe(true);
  expect(session.world.crops).toEqual([]);
  expect(session.world.groundItems.items.map((drop:{id:number;x:number})=>[drop.id,drop.x])).toEqual([[1,22*32],[2,23*32]]);
 });
 it('repete a confirmação da mesma mensagem sem aplicar o pagamento duas vezes',()=>{
  const {session,host}=setup(),save=session.snapshot(host) as SaveData;save.villageEconomy!.coins-=50;
  const request={sequence:1,save,changes:[]},first=session.commit(host,request),again=session.commit(host,request);
  expect(first.ok).toBe(true);expect(again).toEqual(first);expect(session.snapshot(host).villageEconomy.coins).toBe(50);
  expect(session.commit(host,{...request,sequence:3}).ok).toBe(false);
 });
 it('não altera mundo, mochila ou revisão quando a gravação falha',()=>{
  const {session,host}=setup(),before=session.snapshot(host) as SaveData,save=structuredClone(before);save.crops=[];save.inventory.turnip=3;
  session.persist=()=>{throw Error('disco cheio');};
  expect(session.commit(host,{sequence:1,save,changes:[change('crops',before.crops,[])]}).ok).toBe(false);
  const after=session.snapshot(host);expect({...after,time:before.time}).toEqual(before);expect(after.time).toBeGreaterThanOrEqual(before.time);expect(session.revision).toBe(0);
 });
 it('retoma o mesmo convidado e mantém seu inventário depois de reiniciar o anfitrião',()=>{
  const {session,guest,host}=setup(),player=session.authenticate(guest.token),save=session.snapshot(player) as SaveData;save.inventory.wood=17;
  session.commit(player,{sequence:1,save,changes:[]});const restored=new LanState(session.snapshot(host),{restored:session.export()});
  expect(()=>restored.join({code:'errado',save:fresh('Intruso')})).toThrow('Código');
  expect(()=>restored.join({code:restored.code,save:fresh('Outra pessoa')})).toThrow('já tem um convidado');
  const welcome=restored.join({code:restored.code,resumeKey:guest.resumeKey});
  expect(welcome.playerId).toBe(guest.playerId);expect(welcome.save.inventory.wood).toBe(17);expect(welcome.save.profile.name).toBe('Convidado');expect(restored.authenticate(guest.token)).toBeUndefined();
 });
 it('recusa relógio do convidado e alterações fora dos domínios compartilhados',()=>{
  const {session,guest}=setup(),player=session.authenticate(guest.token),save=session.snapshot(player) as SaveData;save.day=2;
  expect(session.commit(player,{sequence:1,save,changes:[change('day',1,2)]}).ok).toBe(false);
  expect(session.commit(player,{sequence:1,save,changes:[change('inventory',{},save.inventory)]}).ok).toBe(false);
  expect(session.world.day).toBe(1);
 });
});
