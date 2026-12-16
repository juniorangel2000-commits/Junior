import {describe,it,expect} from 'vitest';
import {createRequire} from 'node:module';
import {createNewSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
const {LanState}=createRequire(import.meta.url)('../desktop/lan-state.cjs');
describe('relógio do servidor cooperativo',()=>{
 it('continua sem posições ou ações, atravessa meia-noite e preserva o tempo na reabertura',()=>{
  let now=0;const save=createNewSave(createCharacterProfile('Casa'));save.day=3;save.time=1439;
  const room=new LanState(save,{now:()=>now});now=2500;expect(room.publicState().clock).toEqual({day:4,time:1.5});
  now=5000;const stored=room.export();room.tick();const saved=room.export();expect(saved.world.time).toBe(4);
  const resumed=new LanState(save,{restored:saved,now:()=>now});now=6000;expect(resumed.publicState().clock).toEqual({day:4,time:5});expect(stored.world.time).toBe(1.5);
 });
 it('não deixa posições nem alterações antigas atrasarem ou acelerarem o relógio',()=>{
  let now=0;const room=new LanState(createNewSave(createCharacterProfile('Casa')),{now:()=>now});const host=room.host,old=room.snapshot(host);
  now=5000;room.setPose(host,{area:'Vale',x:10,y:10,frame:0,running:false,day:1,time:1000});expect(room.publicState().clock.time).toBe(485);
  expect(room.commit(host,{sequence:1,save:old,changes:[]}).ok).toBe(true);expect(room.publicState().clock.time).toBe(485);
  old.time=1000;expect(room.commit(host,{sequence:2,save:old,changes:[{key:'time',before:485,after:1000}]}).ok).toBe(false);
 });
});

it('transmite o relógio ao convidado sem receber movimentos do anfitrião',async()=>{
 const {createLanServer,post,subscribe}=createRequire(import.meta.url)('../desktop/lan-server.cjs');
 const server=await createLanServer(createNewSave(createCharacterProfile('Casa')),{port:0,host:'127.0.0.1'}),origin=`http://127.0.0.1:${server.port}`;
 let stop=()=>{};
 try{
  const guest=await post(origin,'/join',{code:server.state.code,save:createNewSave(createCharacterProfile('Amigo'))});
  const clocks:number[]=[];stop=subscribe(origin,guest.token,(event:{clock?:{time:number}})=>{if(event.clock)clocks.push(event.clock.time);},()=>{});
  await new Promise(resolve=>setTimeout(resolve,2300));
  expect(clocks.length).toBeGreaterThanOrEqual(2);expect(clocks.at(-1)!).toBeGreaterThan(clocks[0]);
 }finally{stop();await server.close();}
});
