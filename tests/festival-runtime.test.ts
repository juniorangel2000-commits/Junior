import {beforeEach,describe,expect,it,vi} from 'vitest';
import {EventEmitter} from 'node:events';
import type Phaser from 'phaser';
import type {Player} from '../src/player';
import {FESTIVAL_ART,FestivalDecor,festivalTexture,loadFestivalArt} from '../src/festival-decor';
import {NpcOutingVisit} from '../src/npc-outing-visit';
import {createCharacterProfile} from '../src/data/characters';
import {SOCIAL_NPCS} from '../src/data/npc-social';
import {createNewSave} from '../src/systems/save';
import {festivalNow} from '../src/systems/festivals';
import {onOuting,outingDialogue,outingsAt} from '../src/systems/npc-outings';

const panel=vi.hoisted(()=>({open:vi.fn()}));
vi.mock('phaser',()=>({default:{}}));
vi.mock('../src/economy-art',()=>({merchantTexture:vi.fn()}));
vi.mock('../src/village-ui',()=>({VillageInteractionUI:class{isOpen=false;open=panel.open;destroy(){}}}));
vi.mock('../src/village-npc-overlays',()=>({VillageNpcOverlays:class{destroy(){}}}));

class ObjectStub{
 active=true;visible=true;depth=0;frame:string|number=0;animation='';children:ObjectStub[]=[];data=new Map<string,unknown>();
 constructor(public x=0,public y=0,public texture=''){}
 get length(){return this.children.length;}
 setPosition(x:number,y:number){this.x=x;this.y=y;return this;}
 setDepth(depth:number){this.depth=depth;return this;}
 setVisible(visible:boolean){this.visible=visible;return this;}
 setOrigin(){return this;}setScale(){return this;}setDisplaySize(){return this;}
 setData(key:string,value:unknown){this.data.set(key,value);return this;}
 setFrame(frame:string|number){this.frame=frame;return this;}
 play(key:string){this.animation=key;return this;}
 add(child:ObjectStub){this.children.push(child);return this;}
 lineStyle(){return this;}strokePoints(){return this;}
 destroy(){this.active=false;for(const child of this.children)child.destroy();}
}

function fixture(){
 const cache=new Set(SOCIAL_NPCS.map(id=>`village-npc-${id}`)),events=new EventEmitter(),objects:ObjectStub[]=[],queued=new Map<string,string>();
 let loading=false;
 const load=Object.assign(new EventEmitter(),{
  image:vi.fn((key:string,path:string)=>queued.set(key,path)),
  spritesheet:vi.fn((key:string,path:string)=>queued.set(key,path)),
  start:vi.fn(()=>{loading=true;}),isLoading:()=>loading,list:new Set(),
 });
 const add=(x=0,y=0,key='')=>{const object=new ObjectStub(x,y,key);objects.push(object);return object;};
 const animations=new Set<string>(),anims={exists:(key:string)=>animations.has(key),
  create:vi.fn((config:{key:string})=>animations.add(config.key)),generateFrameNumbers:vi.fn((_key:string,{start,end}:{start:number;end:number})=>Array.from({length:end-start+1},(_,i)=>start+i))};
 const scene={load,events,textures:{exists:(key:string)=>cache.has(key),get:()=>({getSourceImage:()=>({width:448})})},
  sys:{isActive:()=>true},anims,add:{image:add,sprite:add,container:add,graphics:()=>add()}} as unknown as Phaser.Scene;
 const finish=()=>{loading=false;load.emit('complete');};
 const ready=()=>{for(const art of FESTIVAL_ART)cache.add(festivalTexture(art));cache.add('festival-beach-fire');};
 return{scene,load,events,cache,objects,queued,anims,finish,ready};
}

function coast(){
 const f=fixture(),state=createNewSave(createCharacterProfile('Festa')),player={x:0,y:0};
 state.activeArea='coast';state.day=42;state.time=14*60+59;
 const visit=new NpcOutingVisit(f.scene,'coast',{state:()=>state,snapshot:()=>structuredClone(state),player:()=>player as Player,pause:vi.fn(),syncInventory:vi.fn()});
 // Phaser fornece o contexto do listener; o EventEmitter do Node não o recebe.
 const tick=()=>{for(const update of f.events.listeners('update'))update.call(visit,0,16);};
 return{...f,state,player,visit,tick};
}

beforeEach(()=>vi.clearAllMocks());

describe('carregamento e ciclo de vida da arte dos festivais',()=>{
 it('aguarda cada textura mesmo quando a fogueira já está em cache e conclui uma vez',()=>{
  const f=fixture(),done=vi.fn();f.ready();f.cache.delete('festival-stall-seeds');
  loadFestivalArt(f.scene,done);
  expect(f.load.spritesheet).not.toHaveBeenCalled();expect(f.load.image).toHaveBeenCalledOnce();
  f.finish();expect(done).not.toHaveBeenCalled();
  f.cache.add('festival-stall-seeds');f.finish();f.finish();
  expect(done).toHaveBeenCalledOnce();expect(f.load.listenerCount('complete')).toBe(0);expect(f.events.listenerCount('shutdown')).toBe(0);
 });
 it('aproveita o carregador em andamento e cancela a espera ao encerrar a cena',()=>{
  const f=fixture(),done=vi.fn();f.load.start();loadFestivalArt(f.scene,done);
  expect(f.load.start).toHaveBeenCalledOnce();expect(f.queued.size).toBe(FESTIVAL_ART.length+1);
  f.events.emit('shutdown');f.ready();f.finish();
  expect(done).not.toHaveBeenCalled();expect(f.load.listenerCount('complete')).toBe(0);expect(f.events.listenerCount('shutdown')).toBe(0);
 });
 it('não recria a decoração destruída quando as imagens terminam de carregar',()=>{
  const f=fixture(),decor=new FestivalDecor(f.scene);decor.update(14,false);decor.destroy();f.ready();f.finish();
  expect(f.objects).toHaveLength(0);
 });
 it('não duplica barracas ao entrar e sair do interior durante o carregamento',()=>{
  const f=fixture(),decor=new FestivalDecor(f.scene);
  decor.update(14,false);decor.update(14,true);decor.update(14,false);
  f.ready();f.finish();f.finish();
  expect(f.objects.filter(o=>o.active&&o.texture.startsWith('festival-stall-'))).toHaveLength(3);
  decor.destroy();expect(f.objects.every(o=>!o.active)).toBe(true);
 });
});

describe('Festa da Praia na cena',()=>{
 it('carrega só na festa e mostra os quatro quadros e os adereços apenas no horário',()=>{
  const f=coast();f.tick();expect(f.queued.size).toBe(0);expect(f.objects).toHaveLength(0);
  f.state.time=15*60;f.tick();expect(f.queued.size).toBe(FESTIVAL_ART.length+1);
  f.ready();f.finish();f.tick();
  const fire=f.objects.find(o=>o.texture==='festival-beach-fire')!,props=f.objects.filter(o=>['festival-shell-crate','festival-beach-basket'].includes(o.texture));
  expect(fire.animation).toBe('festival-beach-fire-burn');
  expect(f.anims.create).toHaveBeenCalledWith(expect.objectContaining({frames:[0,1,2,3],frameRate:8,repeat:-1}));
  expect(props).toHaveLength(2);expect(props.every(o=>o.visible)).toBe(true);
  const container=f.objects.find(o=>o.children.includes(fire))!;expect(container.visible).toBe(true);
  f.state.time=21*60;f.tick();expect(container.visible).toBe(false);expect(props.every(o=>!o.visible)).toBe(true);
  f.state.time=20*60;f.tick();expect(container.visible).toBe(true);expect(f.objects.filter(o=>o.texture==='festival-beach-fire')).toHaveLength(1);
  f.visit.destroy();expect(f.objects.every(o=>!o.active)).toBe(true);
 });
 it('não cria fogueira e adereços se a cena foi destruída durante o carregamento',()=>{
  const f=coast();f.state.time=15*60;f.tick();f.visit.destroy();f.ready();f.finish();
  expect(f.objects.some(o=>o.texture.startsWith('festival-'))).toBe(false);
 });
 it('reposiciona moradores reutilizados e usa a conversa da saída atual',()=>{
  const f=coast();f.ready();
  let day=1;while(!onOuting('damiao',{day,time:14*60+10}))day++;
  f.state.day=day;f.state.time=14*60+10;f.tick();
  const normal=onOuting('damiao',f.state)!,sprite=f.objects.find(o=>o.texture==='village-npc-damiao')!;
  expect([sprite.x,sprite.y,sprite.depth]).toEqual([normal.spot.x,normal.spot.y,normal.spot.y]);
  f.state.day=42;f.state.time=15*60;f.tick();
  const festival=outingsAt('coast',f.state).find(o=>o.id==='damiao')!;
  expect([sprite.x,sprite.y,sprite.depth]).toEqual([festival.spot.x,festival.spot.y,festival.spot.y]);
  expect(f.objects.filter(o=>o.texture==='village-npc-damiao')).toHaveLength(1);
  f.player.x=sprite.x;f.player.y=sprite.y;expect(f.visit.interact()).toBe(true);
  expect(panel.open).toHaveBeenLastCalledWith(expect.objectContaining({id:'damiao',dialogue:outingDialogue(f.state,festival)}));
  expect(festivalNow(f.state)).toBeDefined();
  f.state.day=day;f.state.time=14*60+10;f.tick();f.player.x=sprite.x;f.player.y=sprite.y;
  expect([sprite.x,sprite.y,sprite.depth]).toEqual([normal.spot.x,normal.spot.y,normal.spot.y]);
  expect(f.visit.interact()).toBe(true);expect(panel.open).toHaveBeenLastCalledWith(expect.objectContaining({dialogue:outingDialogue(f.state,normal)}));
  f.visit.destroy();
 });
});
