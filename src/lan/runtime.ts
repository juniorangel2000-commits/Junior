import Phaser from 'phaser';
import type {SaveData,CharacterProfile} from '../types';
import type {GameUI} from '../ui';
import type {LanBridge,LanSession,LanPose} from './contract';
import {LanClient} from './client';
import {setLanPersistence} from './persistence';
import {createCharacterFrames} from '../art';
import {CHARACTER_WIDTH,CHARACTER_HEIGHT} from '../character-sprites';
import {saveGame,validateSave} from '../systems/save';
import {createSavedGame,activateSavedGame,listSavedGames} from '../systems/save-library';
import {activeSaveKey} from '../systems/save-slot-keys';

interface LiveScene extends Phaser.Scene {
 state?:SaveData;player?:{x:number;y:number;isRunning:boolean;sprite:Phaser.GameObjects.Sprite};
 snapshotState?:()=>SaveData;getFishingState?:()=>SaveData;loadState?:(save:SaveData)=>void;
 paused?:boolean;running?:boolean;leaving?:boolean;fishing?:boolean;changingRoom?:boolean;
 inHome?:boolean;inShop?:boolean;inCommunity?:boolean;inBlacksmith?:boolean;merchantRoom?:string;
 siteId?:string;toolBusy?:boolean;craftJob?:unknown;gather?:{active:boolean};swing?:{active:boolean};
 updateHUD?:()=>void;mainMenu?:()=>void;persist?:()=>boolean;
}
const locationKeys:readonly (keyof SaveData)[]=['player','activeArea','homePosition','forestPosition','villagePosition','fishingLakePosition','cityForestPosition','highlandPosition','openFieldsPosition','swampPosition','ruinsPosition','railwayPosition','coastPosition','orchardPosition','survivorCampPosition','ruinsCellarPosition','railwayHallPosition','blacksmithInterior','merchantInterior','communityInterior','mineInterior','miningInterior','underground','dungeonRun','equippedTool','quickbar'];
const space=(scene:LiveScene)=>`${scene.sys.settings.key}:${scene.merchantRoom??(scene.inCommunity?'community':scene.inBlacksmith?'smith':scene.inHome?'inside':scene.siteId??'outside')}`;
interface Remote {scene:LiveScene;sprite:Phaser.GameObjects.Sprite;label:Phaser.GameObjects.Text;profile:CharacterProfile}
export class LanRuntime {
 readonly client:LanClient;
 private unsubscribe:()=>void;
 private remotes=new Map<string,Remote>();
 private lastPose=0;private lastRefresh=0;private restoring=false;private opening=true;private stopped=false;
 constructor(private game:Phaser.Game,private ui:GameUI,private bridge:LanBridge,session:LanSession,private ended:()=>void){
  this.client=new LanClient(session,bridge,message=>ui.toast(message));
  this.unsubscribe=bridge.subscribe(event=>{this.client.receive(event);if(event.kind==='closed'){const scene=this.active();if(scene){scene.paused=true;scene.input.keyboard?.resetKeys();}this.status.textContent='Conexão encerrada · voltar ao menu';}});
  setLanPersistence(save=>this.client.commit(save));
  game.events.on(Phaser.Core.Events.POST_STEP,this.tick,this);
  this.status=document.createElement('button');this.status.className='lan-session-status';this.status.textContent=session.role==='host'?`Hospedando · ${session.addresses?.[0]??'rede local'} · código ${session.code}`:'Conectado à fazenda · sair';
  this.status.onclick=()=>{const scene=this.active();scene?.persist?.();void this.stop().then(()=>{scene?.mainMenu?.();this.ended();});};document.body.append(this.status);
 }
 private status:HTMLButtonElement;
 private active():LiveScene|undefined{return this.game.scene.getScenes(true).find(scene=>scene.sys.settings.key!=='Editor'&&!!(scene as LiveScene).player) as LiveScene|undefined;}
 private cache(save:SaveData):void{setLanPersistence(undefined);try{saveGame(save);}finally{if(!this.stopped)setLanPersistence(data=>this.client.commit(data));}}
 async launch():Promise<void>{
  const save=this.client.session.save;
  if(!validateSave(save))throw Error('A partida em rede é inválida.');
  // Uma entrada em rede nunca substitui uma partida solo ou seus backups.
  const key='after-rain-lan-slot:'+this.client.session.worldId+':'+this.client.session.playerId;
  let existing:string|null=null;try{existing=localStorage.getItem(key);}catch{/* opcional */}
  const slot=existing&&listSavedGames().games.find(s=>s.id===existing&&s.name.startsWith('Em rede · '));
  if(slot){const activated=activateSavedGame(slot.id);if(!activated.ok)throw Error(activated.message);this.cache(save);}
  else{const created=createSavedGame(save,`Em rede · ${save.profile.name}`);if(!created.ok)throw Error(created.message);try{localStorage.setItem(key,created.id!);}catch{/* opcional */}}
  if(this.client.session.source)try{localStorage.setItem('after-rain-lan-source:'+activeSaveKey(),this.client.session.source);}catch{/* opcional */}
  const valley=this.game.scene.getScene('Vale') as unknown as {continueGame:()=>Promise<void>};
  await valley.continueGame();this.opening=false;
 }
 private tick():void{
  if(this.stopped||this.opening)return;
  if(this.ui.onTitle){void this.stop().then(this.ended);return;}
  const scene=this.active();if(!scene?.state||!scene.player)return;
  if(!this.client.online){scene.paused=true;scene.input.keyboard?.resetKeys();return;}
  const now=performance.now(),clock=this.client.clock();
  if(this.client.session.role==='guest'){scene.state.day=clock.day;scene.state.time=clock.time;}
  if(now-this.lastPose>100){
   this.lastPose=now;
   const pose:LanPose={area:space(scene),x:scene.player.x,y:scene.player.y,frame:Number(scene.player.sprite.frame.name)||0,running:scene.player.isRunning,day:scene.state.day,time:scene.state.time};this.bridge.pose(pose);
  }
  this.drawRemotes(scene);
  if(!this.client.pending||this.restoring||now-this.lastRefresh<1500||scene.paused||scene.leaving||scene.fishing||scene.changingRoom||scene.toolBusy||scene.gather?.active||scene.swing?.active||scene.craftJob||this.ui.isModalOpen())return;
  this.lastRefresh=now;this.restoring=true;
  try{
   const current=scene.snapshotState?.()??scene.getFishingState?.()??scene.state,save=structuredClone(this.client.pending);
   for(const key of locationKeys){delete (save as unknown as Record<string,unknown>)[key];if(current[key]!==undefined)(save as unknown as Record<string,unknown>)[key]=structuredClone(current[key]);}
   if(!validateSave(save))throw Error('A atualização do mundo não pôde ser aplicada.');
   this.client.reloaded(save);this.cache(save);this.clearRemotes();
   if(scene.sys.settings.key==='Vale'&&scene.loadState){scene.loadState(save);scene.running=true;scene.paused=false;scene.updateHUD?.();}
   else scene.scene.restart({...scene.sys.settings.data,save});
  }catch(error){this.client.online=false;this.ui.toast(error instanceof Error?error.message:'Reconecte à partida para continuar.');}
  finally{this.restoring=false;}
 }
 private drawRemotes(scene:LiveScene):void{
  const visible=new Set<string>();
  for(const player of this.client.players){
   if(player.id===this.client.session.playerId||!player.pose?.profile||player.pose.area!==space(scene))continue;
   const pose=player.pose;visible.add(player.id);let remote=this.remotes.get(player.id);
   if(remote?.scene!==scene){remote?.sprite.destroy();remote?.label.destroy();remote=undefined;}
   const texture=createCharacterFrames(scene,pose.profile!,`lan-player-${player.id}-${pose.running?'run':'walk'}`,pose.running?'run':'walk');
   if(!remote){remote={scene,profile:pose.profile!,sprite:scene.add.sprite(pose.x,pose.y,texture).setData('lan-player',player.id).setOrigin(.5,1).setDisplaySize(CHARACTER_WIDTH,CHARACTER_HEIGHT),label:scene.add.text(pose.x,pose.y-CHARACTER_HEIGHT-6,player.name,{fontFamily:'Georgia',fontSize:'12px',color:'#fff4d4',backgroundColor:'#2b3a2cbb',padding:{x:5,y:2}}).setOrigin(.5,1)};this.remotes.set(player.id,remote);}
   remote.sprite.setTexture(texture).setFrame(scene.textures.get(texture).has(String(pose.frame))?pose.frame:0).setPosition(pose.x,pose.y).setDepth(pose.y);
   remote.label.setPosition(pose.x,pose.y-CHARACTER_HEIGHT-6).setDepth(pose.y+1);
  }
  for(const[id,remote]of this.remotes)if(!visible.has(id)){remote.sprite.destroy();remote.label.destroy();this.remotes.delete(id);}
 }
 private clearRemotes():void{for(const remote of this.remotes.values()){remote.sprite.destroy();remote.label.destroy();}this.remotes.clear();}
 async stop():Promise<void>{if(this.stopped)return;this.stopped=true;setLanPersistence(undefined);this.unsubscribe();this.game.events.off(Phaser.Core.Events.POST_STEP,this.tick,this);this.clearRemotes();this.status.remove();await this.bridge.leave();}
}
