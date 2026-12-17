import {describe,it,expect} from 'vitest';
import {createRequire} from 'node:module';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createNewSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
const {createLanService}=createRequire(import.meta.url)('../desktop/lan-service.cjs');
const fresh=(name:string)=>createNewSave(createCharacterProfile(name));
describe('persistência e reconexão do cooperativo',()=>{
 it('transmite alterações depois da entrada e retoma o mesmo convidado em outro endereço',async()=>{
  const root=mkdtempSync(path.join(tmpdir(),'afterrain-lan-')),events:unknown[]=[];
  let host=createLanService({directory:path.join(root,'host'),port:0});
  const guest=createLanService({directory:path.join(root,'guest'),emit:(event:unknown)=>events.push(event)});
  try{
   const data=fresh('Casa');data.crops=[{x:22,y:21,crop:'turnip',growth:1,watered:true,days:4,day:1}];
   const opened=await host.start({save:data,source:'slot-original'});const port=opened.addresses[0].split(':').at(-1);
   const joined=await guest.join({address:`127.0.0.1:${port}`,code:opened.code,save:fresh('Amigo')});
   const subscribed=Date.now()+5000;while(Date.now()<subscribed&&!events.length)await new Promise(resolve=>setTimeout(resolve,20));expect(events.length).toBeGreaterThan(0);
   const personal=structuredClone(joined.save);personal.inventory.wood=13;personal.villageEconomy.coins=42;
   expect((await guest.commit({save:personal,changes:[]})).ok).toBe(true);
   const harvested=structuredClone(opened.save);harvested.crops=[];harvested.inventory.turnip=3;
   expect((await host.commit({save:harvested,changes:[{key:'crops',before:data.crops,after:[]}]})).ok).toBe(true);
   const deadline=Date.now()+5000;while(Date.now()<deadline&&guest.status().save.crops.length)await new Promise(resolve=>setTimeout(resolve,20));
   expect(guest.status().save.crops).toEqual([]);expect(guest.status().save.inventory.wood).toBe(13);expect(guest.status().save.villageEconomy.coins).toBe(42);expect(events.length).toBeGreaterThan(0);
   await guest.leave();await host.leave();
   host=createLanService({directory:path.join(root,'host'),port:0});const resumed=await host.start({save:data,source:'slot-original'});
   const resumedPort=resumed.addresses[0].split(':').at(-1),again=await guest.join({address:`127.0.0.1:${resumedPort}`,code:resumed.code,save:fresh('Nome novo')});
   expect(again.playerId).toBe(joined.playerId);expect(again.save.profile.name).toBe('Amigo');expect(again.save.inventory.wood).toBe(13);expect(again.save.villageEconomy.coins).toBe(42);expect(again.save.crops).toEqual([]);
  }finally{await guest.leave();await host.leave();rmSync(root,{recursive:true,force:true});}
 });
});

describe('endereço de rede disponível',()=>{
 it('mantém o IP LAN quando disponível e usa loopback somente quando não é possível enumerar a rede',()=>{
  const {lanAddresses}=createRequire(import.meta.url)('../desktop/lan-service.cjs');
  expect(lanAddresses(1234,()=>({wifi:[{address:'192.168.0.7',family:'IPv4',internal:false}]}))).toEqual(['192.168.0.7:1234']);
  expect(lanAddresses(1234,()=>{throw Error('enumeração indisponível');})).toEqual(['127.0.0.1:1234']);
  expect(lanAddresses(1234,()=>({}))).toEqual(['127.0.0.1:1234']);
 });
});
