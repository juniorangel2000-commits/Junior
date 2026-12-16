import Phaser from 'phaser';
import type {SaveData,CharacterProfile} from '../types';
import type {GameUI} from '../ui';
import type {LanBridge,LanSession,LanPose} from './contract';
import {LanClient} from './client';
import {Farming} from '../systems/farming';
import {setLanPersistence} from './persistence';
import {createCharacterFrames} from '../art';
import {CHARACTER_WIDTH,CHARACTER_HEIGHT} from '../character-sprites';
import {saveGame,validateSave} from '../systems/save';
import {createSavedGame,activateSavedGame,listSavedGames} from '../systems/save-library';
import {activeSaveKey} from '../systems/save-slot-keys';

interface LiveScene extends Phaser.Scene {
 farming?:Farming;state?:SaveData;player?:{x:number;y:number;isRunning:boolean;sprite:Phaser.GameObjects.Sprite};
 snapshotState?:()=>SaveData;getFishingState?:()=>SaveData;loadState?:(save:SaveData)=>void;
 paused?:boolean;running?:boolean;leaving?:boolean;fishing?:boolean;changingRoom?:boolean;
 inHome?:boolean;inShop?:boolean;inCommunity?:boolean;inBlacksmith?:boolean;merchantRoom?:string;
 siteId?:string;toolBusy?:boolean;craftJob?:unknown;gather?:{active:boolean};swing?:{active:boolean};
 updateHUD?:()=>void;mainMenu?:()=>void;persist?:()=>boolean;setPaused?:(value:boolean)=>void;
}
const locationKeys:readonly (keyof SaveData)[]=['player','activeArea','homePosition','forestPosition','villagePosition','fishingLakePosition','cityForestPosition','highlandPosition','openFieldsPosition','swampPosition','ruinsPosition','railwayPosition','coastPosition','orchardPosition','survivorCampPosition','ruinsCellarPosition','railwayHallPosition','blacksmithInterior','merchantInterior','communityInterior','mineInterior','miningInterior','underground','dungeonRun','equippedTool','quickbar'];
const privateActivity=(scene:LiveScene)=>['Dungeons','Mina','Mineracao'].includes(scene.sys.settings.key);
const space=(scene:LiveScene,playerId:string)=>privateActivity(scene)?`${scene.sys.settings.key}:private:${playerId}`:`${scene.sys.settings.key}:${scene.merchantRoom??(scene.inCommunity?'community':scene.inBlacksmith?'smith':scene.inHome?'inside':scene.siteId??'outside')}`;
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
  this.status=document.createElement('button');this.status.className='lan-session-status';this.status.textContent=session.role==='host'?`Hospedando · ${session.addresses?.[0]??'rede local'} · código ${session.code}`:'Em rede · dados da sala';
  this.status.title='Ver os dados da sala ou sair da partida';this.status.onclick=()=>this.showInfo();document.body.append(this.status);
 }
 private status:HTMLButtonElement;
 private info?:HTMLDialogElement;
 private showInfo():void{
  if(this.info?.isConnected)return;
  const scene=this.active(),wasPaused=scene?.paused;scene?.setPaused?.(true);
  const dialog=document.createElement('dialog');this.info=dialog;dialog.className='lan-menu';
  const heading=document.createElement('h2');heading.textContent=this.client.online?'Sua partida em rede':'Conexão encerrada';dialog.append(heading);
  const details=document.createElement('p');details.textContent=this.client.online?'Mochilas e dinheiro individuais. A fazenda é compartilhada e fica salva no computador anfitrião. Histórias e expedições são individuais.':'Entre novamente com o endereço e o código do anfitrião para retomar seu personagem.';dialog.append(details);
  const session=this.client.session;
  if(session.role==='host'){
   const note=document.createElement('p');note.textContent='Passe um endereço e o código abaixo para seu amigo. Se houver mais de um endereço, use o da conexão Wi-Fi.';dialog.append(note);
   for(const address of session.addresses??[]){const label=document.createElement('label');label.textContent='Endereço';const input=document.createElement('input');input.readOnly=true;input.value=address;input.onclick=()=>input.select();label.append(input);dialog.append(label);}
   const label=document.createElement('label');label.textContent='Código de entrada';const input=document.createElement('input');input.readOnly=true;input.value=session.code??'';input.onclick=()=>input.select();label.append(input);dialog.append(label);
  }
  const players=document.createElement('p');players.textContent='Na sala: '+(this.client.players.map(p=>p.name).join(', ')||session.save.profile.name);dialog.append(players);
  const back=document.createElement('button');back.textContent='Voltar ao jogo';back.onclick=()=>dialog.close();dialog.append(back);
  const leave=document.createElement('button');leave.textContent=session.role==='host'?'Encerrar a partida em rede':'Sair da fazenda';leave.style.marginLeft='12px';leave.onclick=()=>{scene?.persist?.();dialog.close();void this.stop().then(()=>{scene?.mainMenu?.();this.ended();});};dialog.append(leave);
  dialog.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dialog.close();}};
  dialog.onclose=()=>{dialog.remove();this.info=undefined;if(this.client.online&&!wasPaused)scene?.setPaused?.(false);};document.body.append(dialog);dialog.showModal();
 }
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
  localStorage.setItem('after-rain-lan-kind:'+activeSaveKey(),this.client.session.role);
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
  scene.state.day=clock.day;scene.state.time=clock.time;
  if(now-this.lastPose>100){
   this.lastPose=now;
   const pose:LanPose={area:space(scene,this.client.session.playerId),x:scene.player.x,y:scene.player.y,frame:Number(scene.player.sprite.frame.name)||0,running:scene.player.isRunning,day:scene.state.day,time:scene.state.time};this.bridge.pose(pose);
  }
  this.drawRemotes(scene);
  if(!this.client.pending||this.restoring||now-this.lastRefresh<1500||scene.paused||scene.leaving||scene.fishing||scene.changingRoom||scene.toolBusy||scene.gather?.active||scene.swing?.active||scene.craftJob||this.ui.isModalOpen())return;
  // Uma colheita na fazenda não reinicia a expedição individual do amigo.
  // Nestes cenários a horta só existe no estado de fundo, sem objetos para redesenhar.
  if(privateActivity(scene)&&!this.client.needsRollback){
   const pending=this.client.pending;
   for(const key of this.client.session.sharedKeys){delete (scene.state as unknown as Record<string,unknown>)[key];if(pending[key]!==undefined)(scene.state as unknown as Record<string,unknown>)[key]=structuredClone(pending[key]);}
   if(scene.farming)scene.farming=new Farming(scene.state.crops,scene.state.preparedSoil,scene.farming.progress,scene.state.restoredFarmSoil);
   this.client.appliedWorld(scene.state);return;
  }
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
   if(player.id===this.client.session.playerId||!player.pose?.profile||player.pose.area!==space(scene,this.client.session.playerId))continue;
   const pose=player.pose;visible.add(player.id);let remote=this.remotes.get(player.id);
   if(remote?.scene!==scene){remote?.sprite.destroy();remote?.label.destroy();remote=undefined;}
   const textureKey=`lan-player-${player.id}-${pose.running?'run':'walk'}`;
   const texture=scene.textures.exists(textureKey)?textureKey:createCharacterFrames(scene,pose.profile!,textureKey,pose.running?'run':'walk');
   if(!remote){remote={scene,profile:pose.profile!,sprite:scene.add.sprite(pose.x,pose.y,texture).setData('lan-player',player.id).setOrigin(.5,1).setDisplaySize(CHARACTER_WIDTH,CHARACTER_HEIGHT),label:scene.add.text(pose.x,pose.y-CHARACTER_HEIGHT-6,player.name,{fontFamily:'Georgia',fontSize:'12px',color:'#fff4d4',backgroundColor:'#2b3a2cbb',padding:{x:5,y:2}}).setOrigin(.5,1)};this.remotes.set(player.id,remote);}
   if(remote.sprite.texture.key!==texture)remote.sprite.setTexture(texture);
   remote.sprite.setFrame(scene.textures.get(texture).has(String(pose.frame))?pose.frame:0).setPosition(pose.x,pose.y);
   if(remote.sprite.depth!==pose.y)remote.sprite.setDepth(pose.y);
   remote.label.setPosition(pose.x,pose.y-CHARACTER_HEIGHT-6);if(remote.label.depth!==pose.y+1)remote.label.setDepth(pose.y+1);
  }
  for(const[id,remote]of this.remotes)if(!visible.has(id)){remote.sprite.destroy();remote.label.destroy();this.remotes.delete(id);}
 }
 private clearRemotes():void{for(const remote of this.remotes.values()){remote.sprite.destroy();remote.label.destroy();}this.remotes.clear();}
 async stop():Promise<void>{if(this.stopped)return;this.stopped=true;setLanPersistence(undefined);this.unsubscribe();this.game.events.off(Phaser.Core.Events.POST_STEP,this.tick,this);this.clearRemotes();this.info?.close();this.status.remove();await this.bridge.leave();}
}
