import {blockExhausted} from '../systems/food-effects';
import {MachineView,preloadMachineArt} from '../machine-view';
import {Daylight} from '../daylight';
import {INTERIOR_TILE} from '../data/farm-interiors';
import {machinePointBlocked,machineDistance,nearMachine,machineHint,useMachineItem,interactMachine,type MachineRuntime,type MachineSpace} from '../systems/machines';
import Phaser from 'phaser';
import type {SaveData,Tool,ItemId} from '../types';
import type {GameUI} from '../ui';
import {Player} from '../player';
import {ToolVisual} from '../tool-visual';
import {gameAudio} from '../audio';
import {saveGame} from '../systems/save';
import {Farming} from '../systems/farming';
import {advanceClock,GAME_MINUTES_PER_SECOND} from '../systems/clock';
import {advanceBackgroundVillage} from '../systems/village-background';
import {craftInField,consumeInField} from '../systems/field-inventory';
import {emptyQuickbar} from '../systems/quickbar';
import {DoorwayPassage,SCENE_FADE_MS} from '../systems/map-transition';
import {directionVector} from '../character-directions';
import {loadCameraZoom,saveCameraZoom,stepCameraZoom,mapCameraZoom} from '../camera-zoom';
import {createMineMissionRuntime} from '../systems/mine-missions';
import {bentoSceneWriter} from '../systems/bento-commit';
import {AnimalBrain} from '../systems/animals';
import {animalSprite,setupAnimalArt} from '../forest-art';
import {updateAnimalSprite} from '../animal-sprites';
import {domesticAnimal} from '../data/domestic-animals';
import {ANIMAL_NAMES} from '../data/ancient-forest';
import {FARM_BUILDINGS} from '../data/farm-buildings';
import {FARM_INTERIORS,interiorBlocked,interiorSafe,interiorSpawn,interiorExit,interiorSize,type FarmInteriorLayout} from '../data/farm-interiors';
import {animalsInside,farmDoorExit} from '../systems/farm-interior';
import type {FarmSite} from '../systems/farm-construction';
import {drawFarmInterior,preloadFarmInteriorArt,type InteriorView} from '../farm-interior-art';
import {processAnimalProduction,productionSummary,fillTrough,collectEgg,collectManure,canMilk,milkCow,milkReady,woolReady,canShear,shearSheep,petAnimal,pettedToday,bondStatus,SHEARING_SECONDS,MILKING_SECONDS,TROUGH_CAPACITY} from '../systems/animal-production';
interface InteriorStart{save:SaveData;ui:GameUI;siteId:number;onReturn:(save:SaveData,title?:boolean)=>void}
interface InteriorAnimal{id:string;brain:AnimalBrain;sprite:Phaser.GameObjects.Sprite;shadow:Phaser.GameObjects.Ellipse;badge?:Phaser.GameObjects.Image}
/** Interior do galinheiro ou do curral. A Propriedade fica dormindo enquanto você está aqui;
 * o save guarda você do lado de fora da porta, então recarregar o jogo te deixa na entrada. */
export class FarmInteriorScene extends Phaser.Scene{
 private state!:SaveData;private ui!:GameUI;private player!:Player;private farming!:Farming;private toolVisual!:ToolVisual;private view?:InteriorView;
 private machineView?:MachineView;
 private daylight?:Daylight;
 private machineSpace=():MachineSpace=>`farm:${this.siteId}`;
 private machineRuntime:MachineRuntime={
  read:()=>this.state,snapshot:()=>this.snapshotState(),write:saveGame,apply:d=>{this.state.machines=d.machines;this.state.inventory=d.inventory;if(d.itemQuality)this.state.itemQuality=d.itemQuality;else delete this.state.itemQuality;this.updateHUD();},
  player:()=>this.player,space:()=>this.machineSpace(),bounds:()=>interiorSize(this.layout),blocked:(x,y)=>interiorBlocked(this.layout,x,y),
  placement:(x,y)=>{if(y>=this.layout.height-2)return 'Deixe a porta e o corredor de entrada livres.';if(this.layout.fixtures.some(f=>x*32<f.x+f.w+16&&(x+1)*32>f.x-16&&y*32<f.y+f.h+16&&(y+1)*32>f.y-16))return 'Deixe livre o acesso ao cocho, ninhos e baias.';return [[2,2],[30,2],[2,30],[30,30],[16,16]].some(([dx,dy])=>interiorBlocked(this.layout,x*32+dx,y*32+dy))?'Há uma parede ou objeto neste espaço.':'';},
  actors:()=>this.animals.map(a=>a.brain),enabled:()=>!this.paused&&!this.leaving&&!this.careAction&&!this.ui.isModalOpen()&&!document.hidden,
 };
 private machineTarget(){const m=nearMachine(this.machineRuntime);if(!m)return;const f=this.fixtureNear(),a=this.careAnimalNear(),p=this.player,d=machineDistance(m,p);
  if(a&&Math.hypot(a.brain.x-p.x,a.brain.y-p.y)<d)return;
  if(f&&(f.kind==='trough'||f.kind==='nest')&&Math.hypot(Math.max(f.x-p.x,0,p.x-f.x-f.w),Math.max(f.y-p.y,0,p.y-f.y-f.h))<d)return;return m;
 }
 private siteId=0;private layout!:FarmInteriorLayout;private onReturn!:InteriorStart['onReturn'];private paused=false;private leaving=false;private zoom=1;private elapsed=0;private passage=new DoorwayPassage();
 private animals:InteriorAnimal[]=[];private animalsShown=false;
 /** Ordenha em andamento: o jogador fica parado com o balde até terminar. */
 private careAction?:{animal:InteriorAnimal;left:number;kind:'milk'|'shear';tool:Phaser.GameObjects.Image};
 private missionRuntime=createMineMissionRuntime(()=>this.snapshotState(),saveGame,()=>this.state,()=>this.player);
 private bentoRuntime={missions:this.missionRuntime,write:bentoSceneWriter(()=>this.snapshotState(),saveGame)};
 constructor(){super('Interior');}
 preload():void{preloadFarmInteriorArt(this);preloadMachineArt(this);}
 getGroundItemRuntime(){return undefined;}
 getMineMissionRuntime=()=>this.missionRuntime;
 getFishingState=()=>this.state;
 private get site():FarmSite|undefined{return this.state.farmConstruction?.sites.find(s=>s.id===this.siteId);}
 private get name(){const s=this.site;return s?FARM_BUILDINGS[s.kind].name:'Construção';}
 create(data:InteriorStart):void{
  this.state=structuredClone(data.save);this.ui=data.ui;this.onReturn=data.onReturn;this.siteId=data.siteId;this.paused=this.leaving=false;this.elapsed=0;this.careAction=undefined;this.passage.reset();this.animals=[];this.animalsShown=false;gameAudio.setScene('game');
  const site=this.site,layout=site&&FARM_INTERIORS[site.kind];
  if(!site||!layout){this.time.delayedCall(0,()=>{this.scene.stop();this.onReturn(this.state);});return;}
  this.layout=layout;processAnimalProduction(this.state);this.view=drawFarmInterior(this,site.kind);this.refreshFixtures();setupAnimalArt(this);this.machineView=new MachineView(this,()=>this.state,()=>this.machineSpace());
  this.farming=new Farming(this.state.crops,this.state.preparedSoil,this.state.farmingProgress,this.state.restoredFarmSoil);
  const p=interiorSpawn(layout);this.player=new Player(this,this.state.profile,p.x,p.y,'interior-player');this.player.facing=directionVector('up');this.player.update(0,this.blockedTile,this.blocked,false);
  this.toolVisual=new ToolVisual(this,this.state.profile);this.zoom=loadCameraZoom();const size=interiorSize(layout);this.cameras.main.setBounds(0,0,size.width,size.height).setBackgroundColor('#2b1f15');this.applyCamera();this.cameras.main.fadeIn(SCENE_FADE_MS);
  this.lanterns(size.width);this.daylight=new Daylight(this,size.width,size.height);this.daylight.update(this.state.time,'shelter',this.state.day);
  this.ui.showHUD();document.querySelector<HTMLElement>('#ui')!.style.display='';this.ui.setQuickbar(this.state.quickbar??emptyQuickbar());this.syncAnimals();this.updateHUD();
  this.input.keyboard!.on('keydown',this.key,this);this.input.on('wheel',this.wheel,this);this.scale.on('resize',this.applyCamera,this);
  window.addEventListener('pagehide',this.save);window.addEventListener('beforeunload',this.save);window.addEventListener('blur',this.blur);document.addEventListener('visibilitychange',this.visibility);
  this.events.once('shutdown',()=>{this.daylight?.destroy();this.daylight=undefined;this.machineView?.destroy();this.machineView=undefined;this.clearAnimals();this.view?.destroy();this.view=undefined;this.toolVisual?.hide();this.input.keyboard?.off('keydown',this.key,this);this.input.off('wheel',this.wheel,this);this.scale.off('resize',this.applyCamera,this);window.removeEventListener('pagehide',this.save);window.removeEventListener('beforeunload',this.save);window.removeEventListener('blur',this.blur);document.removeEventListener('visibilitychange',this.visibility);});
  this.persist();
 }
 private blocked=(x:number,y:number)=>interiorBlocked(this.layout,x,y)||machinePointBlocked(this.state,this.machineSpace(),x,y);
 private blockedTile=(x:number,y:number)=>interiorBlocked(this.layout,x*32+16,y*32+16);
 private clearAnimals():void{this.stopAnimalCare();for(const a of this.animals){a.sprite.destroy();a.shadow.destroy();a.badge?.destroy();}this.animals=[];}
 private refreshFixtures():void{const s=this.site;if(s)this.view?.refresh({eggs:s.eggs??[],duckEggs:s.duckEggs??[],manure:s.manure??[],trough:s.trough??0});}
 /** Produto pronto: gota de leite ou mecha de lã acima do animal. */
 private refreshBadges():void{for(const a of this.animals){const ready=milkReady(this.state,a.id)||woolReady(this.state,a.id),texture=domesticAnimal(a.id)?.kind==='sheep'?'interior-wool-ready':'interior-milk-ready';if(ready&&!a.badge)a.badge=this.add.image(a.brain.x,a.brain.y-44,texture).setOrigin(.5,1);if(!ready&&a.badge){a.badge.destroy();a.badge=undefined;}if(a.badge)a.badge.setDisplaySize(10,13);}}
 /** Os animais aparecem aqui dentro à noite ou quando foram recolhidos; de dia, ficam no cercado. */
 private syncAnimals():void{
  const site=this.site;if(!site)return;const inside=animalsInside(site,this.state);if(inside===this.animalsShown)return;
  this.animalsShown=inside;this.clearAnimals();if(!inside)return;
  const stalls=this.layout.fixtures.filter(f=>f.kind==='stall'&&!f.solid);
  site.animals.forEach((id,i)=>{const def=domesticAnimal(id);if(!def)return;
   const stall=stalls[i],start=stall?{x:stall.x+stall.w/2,y:stall.y+stall.h/2+6}:{x:(2+(i%5))*32+16,y:(3+Math.floor(i/5))*32+16};
   const p=interiorSafe(this.layout,start)?start:interiorSpawn(this.layout);
   const brain=new AnimalBrain(id,def.kind,p.x,p.y,false,this.blockedTile,84,()=>0,this.blocked);
   const sprite=animalSprite(this,def.kind,brain.x,brain.y),shadow=this.add.ellipse(brain.x,brain.y,def.kind==='cow'?42:def.kind==='chicken'?17:30,def.kind==='cow'?12:def.kind==='chicken'?5:9,0x29271d,.16);
   this.animals.push({id,brain,sprite,shadow});
  });
  this.refreshBadges();
 }
 private fixtureNear(){const p=this.player;return this.layout.fixtures.filter(f=>!f.id.startsWith('stall-divider')&&(f.kind!=='manure'||!!this.site?.manure?.includes(Number(f.id.slice(7))-1))).map(f=>({f,d:Math.hypot(Math.max(f.x-p.x,0,p.x-(f.x+f.w)),Math.max(f.y-p.y,0,p.y-(f.y+f.h)))})).filter(x=>x.d<26).sort((a,b)=>a.d-b.d)[0]?.f;}
 private fixturePrompt(kind:string,label:string,id=''):string{
  const site=this.site;
  if(kind==='trough'&&site){const cap=TROUGH_CAPACITY[site.kind]??0,n=site.trough??0;return site.kind==='pigsty'?`${label} · ${n}/${cap} sobras${n<cap?' · E coloca legumes, frutas ou grãos da mochila':''}`:`${label} · ${n}/${cap} palhas${n<cap?' · E coloca a palha da mochila':''}`;}
  if(kind==='mud')return`${label} · os porcos adoram se refrescar aqui`;
  if(kind==='manure')return`${label} · E recolhe para a composteira`;
  if(kind==='water')return`${label} · água fresca para os animais`;
  if(kind==='nest'){const n=Number(id.slice(5))-1;return site?.duckEggs?.includes(n)?`${label} · E recolhe o ovo de pato`:site?.eggs?.includes(n)?`${label} · E recolhe o ovo`:`${label} · vazio; galinhas e patos alimentados botam pela manhã`;}
  return site?.kind==='aprisco'?`${label} · aproxime-se da ovelha com a tesoura ou da cabra com o balde`:`${label} · leve a vaca até aqui e use o balde para ordenhar`;
 }
 /** Animal mais próximo para ordenha ou tosquia. */
 private careAnimalNear():InteriorAnimal|undefined{
  const p=this.player,closest=this.animals.map(a=>({a,d:Math.hypot(a.brain.x-p.x,a.brain.y-p.y)})).filter(x=>x.d<44).sort((a,b)=>a.d-b.d)[0];
  if(!closest)return;const f=this.fixtureNear();
  // Um animal perto do cocho não pode roubar a interação de abastecer.
  if(f&&(f.kind==='trough'||f.kind==='nest')&&Math.hypot(Math.max(f.x-p.x,0,p.x-f.x-f.w),Math.max(f.y-p.y,0,p.y-f.y-f.h))<=closest.d)return;
  return closest.a;
 }
 /** Ordenha ou tosquia quando o animal está pronto; senão, o carinho do dia. */
 private careCheck(a:InteriorAnimal){const k=a.brain.kind;return k==='sheep'?canShear(this.state,a.id):k==='cow'||k==='goat'?canMilk(this.state,a.id):undefined;}
 private careAnimalPrompt(a:InteriorAnimal):string{const name=farmAnimalLabel(a.id),c=this.careCheck(a);if(c?.ok)return`${name} · E ${a.brain.kind==='sheep'?'tosquia com a tesoura':'ordenha com o balde'}`;
  return pettedToday(this.state,a.id)?`${name} · ${bondStatus(this.state,a.id)}${c?' · '+c.message:''}`:`${name} · E carinho · ${bondStatus(this.state,a.id)}`;}
 private updateHUD():void{if(!this.player)return;const f=this.fixtureNear(),machine=this.careAction?undefined:this.machineTarget(),site=this.site,count=site?.animals.length??0;
  const sum=site?productionSummary(this.state,site):undefined,cow=this.careAction?undefined:this.careAnimalNear();
  const status=sum&&count?` · cocho ${sum.trough}/${sum.capacity} · ${sum.fed}/${count} ${sum.fed===1?'alimentado':'alimentados'} hoje${site!.kind==='pigsty'?` · ${sum.manure} de esterco no chão`:site!.kind==='coop'?` · ${sum.eggs} ${sum.eggs===1?'ovo':'ovos'} nos ninhos`:` · ${sum.milk} para ordenhar${site!.kind==='aprisco'?` · ${sum.wool} para tosquiar`:''}`}`:'';
  const hint=!count?`${this.name} vazio · conduza seus animais até a entrada pelo cercado`:this.animalsShown?`${count} ${count===1?'animal':'animais'} aqui dentro${status}`:`De dia os animais ficam no cercado · use "Recolher os animais" no painel${status}`;
  this.ui.updateHUD({itemQuality:this.state.itemQuality,area:'property',worldWeapon:this.state.worldWeapon,toolConditions:this.state.economy6?.tools,learnedRecipes:this.state.villageProgress?.recipes??[],name:this.state.profile.name,day:this.state.day,time:this.state.time,inventory:this.state.inventory,tool:'hand',inHome:true,swimming:false,coins:this.state.villageEconomy?.coins??0,vigor:this.state.villageProgress?.vigor??100,wateringCan:!!this.state.homeSupplies?.wateringCan,wateringCanWater:this.state.wateringCanWater??0,playerTile:{x:this.player.x/32,y:this.player.y/32},interactionKey:this.careAction?null:machine||cow||f?'E':null,prompt:this.careAction?(this.careAction.kind==='shear'?'Tosquiando…':'Ordenhando…'):machine?machineHint(this.state,machine):cow?this.careAnimalPrompt(cow):f?this.fixturePrompt(f.kind,f.label,f.id):hint,location:this.name,harvests:this.state.inventory.turnip,metLia:this.state.metLia,nearWorkbench:false,sheltered:true,shelterReason:this.name,resourceProgress:'',farmingProgress:this.farming.progress,progress:this.state.progress});this.ui.updateCameraZoom(this.shownZoom,!this.paused);}
 private interact():void{
  if(blockExhausted(this.state,this.ui))return;
if(this.paused||this.leaving||this.careAction||this.ui.isModalOpen())return;
  if(this.machineTarget()){const result=interactMachine(this.machineRuntime,this.ui.getActiveItem())!;this.ui.toast(result.message);return;}
  const cow=this.careAnimalNear();if(cow){this.startAnimalCare(cow);return;}
  const f=this.fixtureNear();if(!f)return;
  if(f.kind==='trough'){const r=fillTrough(this.state,this.siteId,saveGame);this.ui.toast(r.message);if(r.ok){gameAudio.play('plant');this.refreshFixtures();}return;}
  if(f.kind==='manure'){const r=collectManure(this.state,this.siteId,Number(f.id.slice(7))-1,saveGame);this.ui.toast(r.message);if(r.ok){gameAudio.play('pickup');this.refreshFixtures();}return;}
  if(f.kind==='mud'){this.ui.toast(this.fixturePrompt(f.kind,f.label,f.id));return;}
  if(f.kind==='nest'){const r=collectEgg(this.state,this.siteId,Number(f.id.slice(5))-1,saveGame);this.ui.toast(r.message);if(r.ok){gameAudio.play('pickup');this.refreshFixtures();}return;}
  this.ui.toast(this.fixturePrompt(f.kind,f.label,f.id));
 }
 private startAnimalCare(cow:InteriorAnimal):void{
  const shear=cow.brain.kind==='sheep',c=this.careCheck(cow);
  if(!c?.ok){if(!pettedToday(this.state,cow.id)){const r=petAnimal(this.state,this.siteId,cow.id,saveGame);this.ui.toast(r.message);if(r.ok){gameAudio.play('pickup');this.heart(cow);}return;}this.ui.toast(c?.message??`${farmAnimalLabel(cow.id)} · ${bondStatus(this.state,cow.id)}`);return;}
  const side=this.player.x<cow.brain.x?-1:1,tool=this.add.image(cow.brain.x+side*14,cow.brain.y+6,shear?'interior-shears':'interior-milk-pail').setOrigin(.5,1).setDepth(cow.brain.y+1);tool.setScale(14/tool.height);
  this.careAction={animal:cow,left:shear?SHEARING_SECONDS:MILKING_SECONDS,kind:shear?'shear':'milk',tool};gameAudio.play(shear?'craft':'water');
 }
 /** Coração que sobe sobre o animal depois do carinho. */
 private heart(a:InteriorAnimal):void{const t=this.add.text(a.brain.x,a.brain.y-28,'♥',{fontFamily:'serif',fontSize:'14px',color:'#e2566b',stroke:'#4a2418',strokeThickness:3}).setOrigin(.5).setDepth(9999);this.tweens.add({targets:t,y:t.y-18,alpha:0,duration:900,onComplete:()=>t.destroy()});}
 /** Lampiões presos na parede do fundo: à noite acendem e iluminam o abrigo (luz nova). */
 private lanterns(width:number):void{const count=width>=12*INTERIOR_TILE?2:1;
  for(let i=0;i<count;i++){const x=Math.round(width*(i+1)/(count+1)),y=Math.round(INTERIOR_TILE*.7),g=this.add.graphics().setDepth(y+20);
   // Lampião de ferro com vidro âmbar, preso num gancho na parede (pixel art simples).
   g.fillStyle(0x2b1d12).fillRect(x-1,y-8,2,4).fillRect(x-4,y-4,8,2).fillRect(x-5,y-2,10,12).fillRect(x-3,y+10,6,2);
   g.fillStyle(0xf2b45a).fillRect(x-3,y,6,8);g.fillStyle(0xffe3a0).fillRect(x-1,y+2,2,4);
   g.fillStyle(0x4a3424).fillRect(x-5,y-2,1,12).fillRect(x+4,y-2,1,12);
   this.add.zone(x,y+5,1,1).setData('fixture-light',{radius:120,always:true,strength:.95});}
 }
 private stopAnimalCare():void{this.careAction?.tool.destroy();this.careAction=undefined;}
 private updateAnimalCare(dt:number):void{const m=this.careAction;if(!m)return;if(Math.hypot(this.player.x-m.animal.brain.x,this.player.y-m.animal.brain.y)>48){this.stopAnimalCare();this.ui.toast('Aproxime-se do animal para continuar.');return;}m.left-=dt;if(m.kind==='shear')m.tool.setRotation(Math.sin(m.left*24)*.2);m.tool.y=m.animal.brain.y+6+Math.round(Math.sin(m.left*18));if(m.left>0)return;
  this.stopAnimalCare();const r=m.kind==='shear'?shearSheep(this.state,this.siteId,m.animal.id,saveGame):milkCow(this.state,this.siteId,m.animal.id,saveGame);this.ui.toast(r.message);if(r.ok)gameAudio.play('pickup');this.refreshBadges();}
 private key(e:KeyboardEvent):void{if(e.repeat||this.leaving)return;if(e.target instanceof HTMLElement&&e.target.matches('input,textarea,select,[contenteditable="true"]'))return;const k=e.key.toLowerCase();if(k==='escape'){e.preventDefault();this.ui.togglePause();return;}if(k==='i'){this.ui.toggleInventory(this.state.inventory);return;}if(k==='c'){this.ui.toggleCrafting(this.state.inventory,false);return;}if(this.paused||this.ui.isModalOpen())return;if(k==='e')this.interact();if(e.key>='1'&&e.key<='9')this.ui.activateSlot(Number(e.key)-1);if(['+','=','-','_','Home'].includes(e.key))this.changeCameraZoom(e.key==='Home'?0:e.key==='-'||e.key==='_'?-1:1);}
 private wheel=(_p:Phaser.Input.Pointer,_objects:unknown,_dx:number,dy:number)=>{if(!this.paused&&!this.ui.isModalOpen()&&Math.abs(dy)>5)this.changeCameraZoom(dy>0?-1:1);};
 private get shownZoom(){const s=interiorSize(this.layout);return mapCameraZoom(this.zoom,this.scale.width,this.scale.height,s.width,s.height);}
 private applyCamera=()=>{if(!this.layout||!this.player)return;this.cameras.main.setZoom(2*this.shownZoom).startFollow(this.player,true,.12,.12).setRoundPixels(true);this.ui?.updateCameraZoom(this.shownZoom,!this.paused);};
 changeCameraZoom(d:-1|0|1):void{if(this.paused)return;this.zoom=stepCameraZoom(this.shownZoom,d);saveCameraZoom(this.zoom);this.applyCamera();}
 setPaused(v:boolean):void{this.paused=v;this.input.keyboard?.resetKeys();if(v)this.persist();}
 selectTool(tool:Tool):void{if(tool!=='hand')this.ui.toast('Ferramentas ficam para fora. Aqui dentro, cuide dos animais.');}
 craftRecipe(id:string):void{const r=craftInField(this.state,id,saveGame);this.ui.toast(r.message);this.updateHUD();this.ui.refreshCrafting(this.state.inventory,false);}
 async useVillageItem(item:ItemId):Promise<void>{const machineResult=useMachineItem(this.machineRuntime,item);if(machineResult){this.ui.toast(machineResult.message);return;}const r=consumeInField(this.state,item,saveGame);this.ui.toast(r.message);this.updateHUD();}
 openMapEditor():void{this.ui.toast('O editor de mapa fica disponível na propriedade.');}
 async captureMap():Promise<string>{const s=interiorSize(this.layout),rt=this.make.renderTexture({width:s.width,height:s.height},false);this.children.depthSort();rt.draw(this.children.list.filter(o=>'visible'in o&&o.visible));return new Promise(resolve=>rt.snapshot(img=>{const url=img instanceof HTMLImageElement?img.src:'';rt.destroy();resolve(url);}));}
 persist():boolean{return this.save();}
 /** Fora da cena, o jogador conta como estando na porta, do lado de fora. */
 private snapshotState():SaveData{const site=this.site;this.state.activeArea='property';delete this.state.homePosition;if(site){const out=farmDoorExit(site);this.state.player={x:out.x,y:out.y,direction:out.direction};}this.state.quickbar=this.ui.getQuickbar();this.state.crops=this.farming.crops.map(c=>({...c}));return this.state;}
 private save=():boolean=>!!this.player&&!this.leaving&&saveGame(this.snapshotState());
 private blur=()=>{this.input.keyboard?.resetKeys();};
 private visibility=()=>{if(document.hidden){this.blur();this.persist();}};
 mainMenu():void{this.ui.closeModal();this.leave(true);}
 private leave(title=false):void{if(this.leaving)return;const next=structuredClone(this.snapshotState());if(!saveGame(next)){this.ui.toast('Não foi possível salvar. A saída foi cancelada.');return;}this.leaving=true;this.cameras.main.fadeOut(SCENE_FADE_MS);this.time.delayedCall(SCENE_FADE_MS,()=>{this.scene.stop();this.onReturn(next,title);});}
 update(_time:number,ms:number):void{
  this.machineView?.update(_time);if(this.state)this.daylight?.update(this.state.time,'shelter',this.state.day);
  if(!this.player||this.leaving||!this.layout)return;if(this.paused||this.ui.isModalOpen()||document.hidden)return;
  const dt=Math.min(.1,ms/1000),before={x:this.player.x,y:this.player.y};this.player.applyVigor(this.state);
  if(this.careAction)this.updateAnimalCare(dt);else this.player.update(dt,this.blockedTile,this.blocked,true);this.player.sprite.setDepth(this.player.y);
  if(this.passage.update(before,this.player,interiorExit(this.layout))){this.leave();return;}
  this.farming.update(dt,this.state.day);Object.assign(this.state,advanceClock(this.state,dt*GAME_MINUTES_PER_SECOND));this.state.crops=this.farming.crops;advanceBackgroundVillage(this.state,dt,this.player,this.bentoRuntime);
  if(processAnimalProduction(this.state)){this.refreshFixtures();this.refreshBadges();}
  this.syncAnimals();const brains=this.animals.map(a=>a.brain);
  for(const a of this.animals){if(this.careAction?.animal!==a)a.brain.update(dt,this.player,brains);a.badge?.setPosition(a.brain.x,a.brain.y-40+Math.round(Math.sin(this.elapsed*4)*2)).setDepth(a.brain.y+60);a.shadow.setPosition(a.brain.x,a.brain.y).setDepth(a.brain.y-.2);if(!updateAnimalSprite(a.sprite,a.brain,dt))a.sprite.setPosition(a.brain.x,a.brain.y).setDepth(a.brain.y).setFlipX(a.brain.direction.includes('left'));}
  this.updateHUD();this.elapsed+=dt;if(this.elapsed>=5){this.elapsed=0;this.persist();}
 }
}
export const farmAnimalLabel=(id:string)=>{const d=domesticAnimal(id);return d?ANIMAL_NAMES[d.kind]:'Animal';};
