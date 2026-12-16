import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {EventEmitter} from 'node:events';
import {createRequire} from 'node:module';
import type Phaser from 'phaser';
import type {GameUI} from '../src/ui';
import type {LanBridge,LanSession} from '../src/lan/contract';
import {LanRuntime} from '../src/lan/runtime';
import {Farming} from '../src/systems/farming';
import {createNewSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
vi.mock('phaser',()=>({default:{Core:{Events:{POST_STEP:'step'}}}}));
vi.mock('../src/art',()=>({createCharacterFrames:vi.fn()}));
const {LanState}=createRequire(import.meta.url)('../desktop/lan-state.cjs');
let runtime:LanRuntime|undefined;
beforeEach(()=>{
 const storage=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(key:string)=>storage.get(key)??null,setItem:(key:string,value:string)=>storage.set(key,value),removeItem:(key:string)=>storage.delete(key),get length(){return storage.size;},key:(n:number)=>[...storage.keys()][n]??null});
 vi.stubGlobal('document',{createElement:()=>({remove:vi.fn()}),body:{append:vi.fn()}});
 vi.spyOn(performance,'now').mockReturnValue(5000);
});
afterEach(async()=>{await runtime?.stop();runtime=undefined;vi.restoreAllMocks();vi.unstubAllGlobals();});
describe('atualizações da fazenda durante atividades individuais',()=>{
 it.each(['Dungeons','Mina','Mineracao'])('não reinicia %s quando o amigo colhe na propriedade',async key=>{
  const save=createNewSave(createCharacterProfile('Meu personagem'));save.crops=[{x:22,y:21,crop:'turnip',growth:1,days:4,day:1,watered:true}];
  const server=new LanState(save),session={...server.welcome(server.host),online:true} as LanSession,events=new EventEmitter(),expedition={phase:'fighting',elapsed:37};
  const scene={sys:{settings:{key}},state:structuredClone(save),player:{x:100,y:100,isRunning:false,sprite:{frame:{name:0}}},paused:false,run:expedition,farming:key==='Dungeons'?undefined:new Farming(save.crops),scene:{restart:vi.fn()}};
  const game={events,scene:{getScenes:()=>[scene],getScene:()=>({continueGame:async()=>{}})}} as unknown as Phaser.Game;
  const bridge={subscribe:()=>()=>{},pose:vi.fn(),leave:async()=>{},commit:vi.fn()} as unknown as LanBridge,ui={onTitle:false,isModalOpen:()=>false,toast:vi.fn()} as unknown as GameUI;
  runtime=new LanRuntime(game,ui,bridge,session,()=>{});await runtime.launch();
  runtime.client.receive({kind:'world',revision:1,world:{...server.world,crops:[]}});
  for(const listener of events.listeners('step'))listener.call(runtime);
  expect(scene.state.crops).toEqual([]);expect(scene.run).toBe(expedition);expect(scene.run.elapsed).toBe(37);expect(scene.scene.restart).not.toHaveBeenCalled();
  if(scene.farming)expect(scene.farming.crops).toEqual([]);
  expect(scene.state.profile.name).toBe('Meu personagem');expect(runtime.client.pending).toBeUndefined();
 });
});
