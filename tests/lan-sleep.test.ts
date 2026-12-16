import {describe,expect,it,vi} from 'vitest';
import {createRequire} from 'node:module';
import {createNewSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
import {sleepUntilMorning} from '../src/systems/clock';
import {LanClient} from '../src/lan/client';
import type {LanBridge} from '../src/lan/contract';
const {LanState}=createRequire(import.meta.url)('../desktop/lan-state.cjs');

function setup(){
 let now=0;
 const host=createNewSave(createCharacterProfile('Casa'));host.time=1200;host.villageProgress!.vigor=7;
 const guest=createNewSave(createCharacterProfile('Amigo'));guest.villageProgress!.vigor=3;
 const persist=vi.fn();
 const room=new LanState(host,{persist,now:()=>now});
 const joined=room.join({code:room.code,save:guest}),friend=room.authenticate(joined.token);
 const inside={area:'Vale:inside',x:110,y:80,frame:0,running:false};
 const draft=()=>{const save=room.snapshot(friend),morning=sleepUntilMorning(save);return {...save,day:morning.day,time:morning.time};};
 const request=()=>room.commit(friend,{sequence:1,save:draft(),changes:[],sleep:true});
 return {room,friend,inside,persist,request,advance:(ms:number)=>{now+=ms;}};
}

describe('dormir em rede',()=>{
 it('exige os dois na casa e uma presença recente; o convidado pode iniciar',()=>{
  const f=setup();
  f.room.setPose(f.friend,f.inside);
  f.room.setPose(f.room.host,{...f.inside,area:'Vale:outside'});
  expect(f.request().ok).toBe(false);
  f.room.setPose(f.room.host,f.inside);
  f.advance(1600);
  expect(f.request().ok).toBe(false);
  f.room.setPose(f.friend,f.inside);f.room.setPose(f.room.host,f.inside);
  const result=f.request();
  expect(result).toMatchObject({ok:true,restedVigor:100,save:{day:2,time:480,villageProgress:{vigor:100}}});
  expect(f.room.snapshot(f.room.host).villageProgress.vigor).toBe(100);
  f.advance(2000);
  expect(f.room.publicPresence().clock).toEqual({day:2,time:482});
  expect(f.request().revision).toBe(result.revision);
 });
 it('restaura o tempo e o vigor dos dois se a gravação falhar',()=>{
  const f=setup();
  f.room.setPose(f.friend,f.inside);f.room.setPose(f.room.host,f.inside);
  f.persist.mockImplementation(()=>{throw Error('disco indisponível');});
  expect(f.request().ok).toBe(false);
  expect(f.room.publicPresence().clock).toEqual({day:1,time:1200});
  expect(f.room.snapshot(f.room.host).villageProgress.vigor).toBe(7);
  expect(f.room.snapshot(f.friend).villageProgress.vigor).toBe(3);
 });
 it('acolhe o vigor restaurado também no estado pessoal do outro jogador',()=>{
  const f=setup(),session={...f.room.welcome(f.room.host),online:true};
  const client=new LanClient(session,{} as LanBridge,vi.fn());
  f.room.setPose(f.friend,f.inside);f.room.setPose(f.room.host,f.inside);
  const result=f.request();
  client.receive({kind:'world',...f.room.publicState(),restedVigor:result.restedVigor});
  expect(client.clock()).toEqual({day:2,time:480});
  expect(f.room.snapshot(f.room.host).villageProgress.vigor).toBe(100);
 });
});
