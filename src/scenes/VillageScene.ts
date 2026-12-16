import {blockExhausted} from '../systems/food-effects';
import {NEW_RESIDENTS,residentDoor,type NewResident} from '../data/new-residents';
import {atTrainStop,drawTrainSign,offerTrain,trainRunning} from '../train-travel';
import {projectDone} from '../systems/projects';
import {VillageHens} from '../village-hens';
import {RopeTransit} from '../rope-transit';
import {transferEscortTo} from '../systems/animals';
import {NpcPassageCollision} from '../systems/npc-collision';
import {showRequestBoard,boardHasReady,BOARD_POINT,BOARD_SERVICE_IDS} from '../request-board';
import {blockMountedEntry} from '../riding-guard';
import {createGroundRuntime} from '../systems/ground-items';
import {createSocialRuntime,openSocialConversation,respondSocial} from '../systems/npc-social';
import {completeStoryPart,storyStatus} from '../systems/npc-stories';
import {answerConversation,collectPendingRewards,giftChoices,giveGift} from '../systems/npc-gifts';
import {showMineMissionJournal} from '../mine-mission-journal';
import {createMineMissionRuntime} from '../systems/mine-missions';
import {showBentoExpedition} from '../bento-expedition-menu';
import {bentoSceneWriter} from '../systems/bento-commit';
import {nearBentoDepot} from '../systems/bento-fixtures';
import {preloadBentoWorkArt} from '../bento-work-art';
import {BentoTravelView} from '../bento-travel-view';
import {advanceBentoTravel} from '../systems/bento-travel';
import {bentoAvailability} from '../systems/bento-schedule';
import {communityReady,communityStage,repairCommunity} from '../systems/community-center';
import {showCommunityRepair} from '../community-center-menu';
import {COMMUNITY_ENTRANCE,COMMUNITY_ROOM_ENTRY,COMMUNITY_ROOM_EXIT,communityRoomBlocked} from '../data/community-room';
import {drawCommunityRoom} from '../community-room-view';
import {equipWorldSword} from '../systems/world-sword';
import {advanceSurvivorCamp} from '../systems/survivor-camp';
import {SurvivorResidentsView} from '../survivor-residents-view';
import {villagePierAllowsStep,villagePierDeckContains} from '../data/village-pier';
import {advanceFisherTravel} from '../systems/fisher-travel';
import {createFishingCast} from '../fishing-cast';
import {damiaoAtLake} from '../data/fisher-schedule';
import {visitingProperty} from '../systems/property-visits';
import {onOuting,outingMessage} from '../systems/npc-outings';
import {sampleWaterDepth} from '../swimming';
import {setupTreeWind} from '../tree-wind';
import {preloadVillagePeople} from '../economy-art';
import {preloadSmithLayout} from '../smith-layout-art';
import { noteNpcStep, prepareVillageRoutines, villageRoutineNavigation } from '../systems/village-background';
import {hasLanResident,lanResidentPose} from '../lan/npc-motion';
import {preloadPetArt} from "../dungeons/pet-sprites";
import {installWorldCompanion} from "../dungeons/world-pet-controller";
import {VILLAGE_ORCHARD_EXIT,VILLAGE_ORCHARD_RETURN} from '../data/orchard-gate';
import {AREA_NAMES} from '../data/area-names';
import {VILLAGE_NORTH_GATE,VILLAGE_NORTH_ARRIVAL} from '../data/city-forest';
import {villageIdleDirection} from '../data/village-ambient';
import {ICARO_WALK_FRAMES,ICARO_DISPLAY,ICARO_ORIGIN_Y} from '../icaro-sprites';
import {HELENA_WALK_FRAMES,HELENA_DISPLAY,HELENA_ORIGIN_Y} from '../helena-sprites';
import {DAMIAO_WALK_FRAMES,DAMIAO_DISPLAY,DAMIAO_ORIGIN_Y} from '../damiao-sprites';
import {CELINA_WALK_FRAMES,CELINA_DISPLAY,CELINA_ORIGIN_Y} from '../celina-sprites';
import {NILO_WALK_FRAMES,NILO_DISPLAY,NILO_ORIGIN_Y} from '../nilo-sprites';
import {createSmithLayout,resolveSmithLayout,smithFits,smithBlocked,smithNavigation,smithSpawn,smithDoor,validSmithLayout,smithConnected,type SmithLayout} from '../systems/smith-layout';
import {drawSmithLayout,type SmithView} from '../smith-layout-art';
import {mountSmithEditor} from '../smith-layout-editor';
import {BENTO_WALK_FRAMES,BENTO_DISPLAY,bentoTexture} from '../bento-sprites';
import {AUGUSTO_WALK_FRAMES,AUGUSTO_DISPLAY,AUGUSTO_ORIGIN_Y,augustoSourceKey} from '../augusto-sprites';
import {ROSA_WALK_FRAMES,ROSA_DISPLAY,ROSA_ORIGIN_Y,rosaSourceKey} from '../rosa-sprites';
import {TOBIAS_WALK_FRAMES,TOBIAS_DISPLAY,TOBIAS_ORIGIN_Y} from '../tobias-sprites';
import {AMELIA_WALK_FRAMES,AMELIA_DISPLAY,AMELIA_ORIGIN_Y} from '../amelia-sprites';
import {BentoRoutine} from '../systems/bento-routine';
import {VillageNpcOverlays} from '../village-npc-overlays';
import {MerchantDailyRoutine,dailyMerchant,merchantMayEnter,type RoutineId,type RoutineArea,type RoutineEnvironment} from '../systems/merchant-routine';
import {MerchantConversations} from '../systems/merchant-conversations';
import {BLACKSMITH_DOOR,BLACKSMITH_OUTSIDE} from '../data/blacksmith-interior';
import {notifyReadyOrders} from '../systems/economy';
import {markMinerals} from '../economy-visuals';
import {openBlacksmithPanel} from '../blacksmith-panel';
import {useConsumable} from '../systems/consumables';
import {fishAtBank} from '../fishing-ui';
import {updateVillageEquipment} from '../village-equipment';
import Phaser from 'phaser';
import {listVillageServices,performVillageService} from '../systems/village-services';
import {VillageWorld} from '../village-world';
import {VILLAGE_NAME,VILLAGE_NPCS,villagePixelPoint,type VillageNPC} from '../data/village';
import {createVillageEconomy,meetVillager,isMerchantOpen} from '../data/village-commerce';
import {trade} from '../systems/commerce';
import {VillageInteractionUI} from '../village-ui';
import {Inventory} from '../systems/inventory';
import {saveGame} from '../systems/save';
import {Farming} from '../systems/farming';
import {craft} from '../systems/crafting';
import {advanceClock,GAME_MINUTES_PER_SECOND} from '../systems/clock';
import {MapExitPassage,DoorwayPassage,SCENE_FADE_MS} from '../systems/map-transition';
import {Player} from '../player';
import {merchantTexture} from '../economy-art';
import {characterFrame,directionFromVector,directionVector} from '../character-directions';
import {CHARACTER_WIDTH,CHARACTER_HEIGHT} from '../character-sprites';
import {Daylight} from '../daylight';
import {gameAudio} from '../audio';
import {loadCameraZoom,saveCameraZoom,stepCameraZoom} from '../camera-zoom';
import {emptyQuickbar} from '../systems/quickbar';
import type {SaveData,Tool} from '../types';
import type {GameUI} from '../ui';
import {MerchantGuide,merchantDoor,merchantOutside,merchantCanTrade,type ResidentId,type ShopResident} from '../systems/merchant-visit';
import {merchantRoomBlocked,merchantRoomFits,resolveMerchantLayout,validMerchantLayout,merchantRoomConnected,MERCHANT_ROOM_ASSETS,MERCHANT_ROOM_ENTRY,MERCHANT_ROOM_EXIT,MERCHANT_ROOM_SIZE,merchantRoomNavigation} from '../data/merchant-rooms';
import {drawMerchantInterior} from '../merchant-interior';
import {freeArrival,actorsOverlap} from '../systems/actor-arrival';
import {DEVELOPMENT_TOOLS} from '../development-tools';
import type {MapArea} from '../data/default-maps';

import {FestivalDecor} from '../festival-decor';
import {festivalNow,festivalOn,festivalContestDone,enterFestivalContest} from '../systems/festivals';
export interface VillageStart {resumeCityForest?:'cityForest'|'ruins'|'railway';resumeOrchard?:boolean;save:SaveData;ui:GameUI;onReturn:(save:SaveData,title?:boolean)=>void}
type Villager={data:VillageNPC;sprite:Phaser.GameObjects.Sprite;frames:number};

/** Town state travels through the same save as the farm, without replacing its
 * outdoor position, crops, resource fields or animal population. */
export class VillageScene extends Phaser.Scene {
 private festivalDecor?:FestivalDecor;
 private socialRuntime=createSocialRuntime(()=>this.snapshotState(),saveGame,()=>this.state,inv=>{this.syncInventory(inv);this.updateHUD();});
 private readonly passageCollision=new NpcPassageCollision();
 private npcBlocksPoint=(x:number,y:number):boolean=>this.villagers.some(n=>n.sprite.visible&&this.passageCollision.blocks(n.data.id,n.sprite,this.player,x,y,this.time.now,this.inCommunity?'community':this.inBlacksmith?'smith':this.merchantRoom??'village'));
 private groundRuntime=createGroundRuntime(()=>this.snapshotState(),saveGame,()=>this.state,()=>this.inventory.data,()=>this.player,()=>this.inCommunity?'community':this.inBlacksmith?'blacksmith':this.merchantRoom?'shop:'+this.merchantRoom:'village',(x,y)=>this.blockedPoint(x,y)||this.swimmingPoint(x,y)>0,()=>!this.paused&&!this.leaving&&!this.ui.isModalOpen()&&!document.hidden,()=>{this.updateHUD();});
 getGroundItemRuntime(){return this.player?this.groundRuntime:undefined;}
 private mineMissionRuntime=createMineMissionRuntime(()=>this.snapshotState(),saveGame,()=>this.state,()=>this.player,()=>this.inventory.data);
 getMineMissionRuntime=()=>this.mineMissionRuntime;
 private bentoWorkRuntime={missions:this.mineMissionRuntime,write:bentoSceneWriter(()=>this.snapshotState(),saveGame)};
 private helpers?:SurvivorResidentsView;
 private state!:SaveData;
 getFishingState():SaveData { this.state.inventory={...this.inventory.data};return this.state; }
 syncInventory(inventory:SaveData['inventory']):void{for(const k of Object.keys(this.inventory.data))delete (this.inventory.data as unknown as Record<string,unknown>)[k];Object.assign(this.inventory.data,structuredClone(inventory));}
 private ui!:GameUI;
 private world!:VillageWorld;
 private player!:Player;
 private daylight!:Daylight;
 private inventory!:Inventory;
 private farming!:Farming;
 private shop?:VillageInteractionUI;
 private villagers:Villager[]=[];
 private onReturn!:VillageStart['onReturn'];
 private paused=false;
 private leaving=false;
 private zoom=1;
 private bentoRoutine=new BentoRoutine();
 private smithLayout=createSmithLayout();
 private editingRoom=false;
 private inBlacksmith=false;
 private inCommunity=false;
 private communityView?:{destroy():void};
 private communityLabel?:Phaser.GameObjects.Text;
 private readonly communityPassage=new DoorwayPassage();
 private roomView?:SmithView;
 private merchantRoom?:ResidentId;
 private merchantView?:SmithView;
 private merchantLayouts=new Map<ResidentId,SmithLayout>();
 private residents=new Map<ResidentId,ShopResident>();
 private guide?:MerchantGuide;
 private routines=new Map<RoutineId,MerchantDailyRoutine>();
 private npcOverlays?:VillageNpcOverlays;
 private speech?:{id:RoutineId;text:string};
 private conversations=new MerchantConversations(()=>this.socialRuntime);
 private readonly merchantPassage=new DoorwayPassage();
 private get inShop():boolean{return this.inCommunity||this.inBlacksmith||!!this.merchantRoom;}
 private get roomOwner():ResidentId|undefined{return this.inBlacksmith?'bento':this.merchantRoom;}
 private changingRoom=false;
 private readonly homePassage=new DoorwayPassage();
 private elapsed=0;
 private hudElapsed=0;
 private readonly exitPassage=new MapExitPassage();
 private readonly orchardPassage=new MapExitPassage();
 private readonly northPassage=new MapExitPassage();
 private rope?:RopeTransit;
 private hens?:VillageHens;
 private bentoTravelView?:BentoTravelView;
 constructor(){super('Vila');}
 init(data:VillageStart):void{this.ui=data.ui;}
 preload():void{
  // A tela de carregamento da viagem é a de toda troca de cenário (src/travel-loading.ts).
  preloadPetArt(this);preloadVillagePeople(this);preloadBentoWorkArt(this);preloadSmithLayout(this);
 }

 create(data:VillageStart):void {
  gameAudio.setScene('game');
  setupTreeWind(this);
  this.state=structuredClone(data.save);this.inCommunity=false;this.communityView=undefined;this.communityPassage.reset();this.state.activeArea='village';delete this.state.homePosition;
  this.state.villageEconomy??=createVillageEconomy();this.ui=data.ui;this.onReturn=data.onReturn;
  this.smithLayout=resolveSmithLayout(this.state.blacksmithScene);this.editingRoom=false;
  this.bentoRoutine=new BentoRoutine(this.state.blacksmithScene?this.state.bentoRoutine:undefined,smithNavigation(this.smithLayout));this.inBlacksmith=false;this.changingRoom=false;this.homePassage.reset();
  this.merchantRoom=undefined;this.merchantView=undefined;this.guide=undefined;this.merchantPassage.reset();this.residents=new Map((this.state.shopResidents??[]).map(p=>[p.id,structuredClone(p)]));
  this.merchantLayouts=new Map(VILLAGE_NPCS.filter(n=>n.id!=='bento').map(n=>[n.id,resolveMerchantLayout(n.id,this.state.merchantScenes?.[n.id])]));
  this.paused=false;this.leaving=false;this.elapsed=0;this.hudElapsed=0;this.exitPassage.reset();this.northPassage.reset();this.orchardPassage.reset();
  this.zoom=loadCameraZoom();this.inventory=new Inventory(this.state.inventory);
  this.farming=new Farming(this.state.crops,this.state.preparedSoil,this.state.farmingProgress,this.state.restoredFarmSoil);
  this.world=new VillageWorld(this,this.state.villageMapEdits);this.world.millRunning=projectDone(this.state,'vale-moinho');this.createVillagers();prepareVillageRoutines(this.state);this.createDailyRoutines();
  const saved=this.state.villagePosition,entry=villagePixelPoint(this.world.entry());
  const valid=saved&&![[-7,-5],[7,-5],[-7,3],[7,3]].some(([dx,dy])=>this.movementBlockedPoint(saved.x+dx,saved.y+dy));
  this.player=new Player(this,this.state.profile,valid?saved.x:entry.x,valid?saved.y:entry.y,'village-player');
  this.player.facing=directionVector(valid?saved.direction??'right':'right');this.player.update(0,this.movementBlocked,this.movementBlockedPoint,false,this.swimmingPoint);
  // Animal na corda a caminho da propriedade (do Pomar, das Ruínas ou da Estação, preview.48).
  this.rope=new RopeTransit(this,()=>this.state,'village',this.movementBlocked,a=>a==='orchard'?{x:(VILLAGE_ORCHARD_EXIT.x+.5)*32,y:(VILLAGE_ORCHARD_EXIT.y+.5)*32}:a==='cityForest'?{x:(VILLAGE_NORTH_GATE.x+.5)*32,y:(VILLAGE_NORTH_GATE.y+.5)*32}:undefined);
  this.events.once('shutdown',()=>{this.rope?.destroy();this.rope=undefined;this.hens?.destroy();this.hens=undefined;});
  this.hens=new VillageHens(this,(x,y)=>this.world.isSolidPoint(x,y));
  if(trainRunning(this.state)){const sign=drawTrainSign(this,'village');this.events.once('shutdown',()=>sign.destroy());}
  this.drawResidentSigns();
  this.helpers?.destroy();this.helpers=new SurvivorResidentsView(this,()=>{this.state.inventory={...this.inventory.data};return{save:this.state,area:'village',player:this.player,visible:!this.inShop||this.inCommunity,interior:this.inCommunity,blocked:(x,y)=>this.world.isBlocked(x,y)};},this.ui,()=>{Object.assign(this.inventory.data,this.state.inventory);this.updateHUD();});
  this.daylight=new Daylight(this,3072,2304);this.daylight.update(this.state.time,false,this.state.day);this.world.updateLighting(this.state.time);
  if(this.state.communityInterior&&communityReady(this.state))this.setCommunityRoom(true,this.state.communityInterior);
  else if(this.state.blacksmithInterior)this.setBlacksmithRoom(true,this.state.blacksmithScene?this.state.blacksmithInterior:undefined);
  else if(this.state.merchantInterior)this.setMerchantRoom(this.state.merchantInterior.owner,this.state.merchantInterior);
  this.bentoTravelView=new BentoTravelView(this,()=>this.state,()=>this.player,()=>this.inBlacksmith?'shop':this.inShop?undefined:'village',this.ui,this.villagers.find(n=>n.data.id==='bento')!.sprite,this.bentoWorkRuntime);this.events.once('shutdown',()=>this.bentoTravelView?.destroy());
  this.communityLabel=this.add.text(COMMUNITY_ENTRANCE.x,COMMUNITY_ENTRANCE.y+8,'',{fontFamily:'Georgia',fontSize:'12px',color:'#f4e6be',backgroundColor:'#24372edb',padding:{x:7,y:5}}).setOrigin(.5,0).setDepth(600);
  this.applyCamera();this.cameras.main.fadeIn(SCENE_FADE_MS);
  this.shop=new VillageInteractionUI({
   onSocialOpen:id=>{const c=openSocialConversation(this.socialRuntime,id),r=collectPendingRewards(this.socialRuntime,id);return r.length?{...c,reward:r.join(' ')}:c;},onSocialResponse:(id,tone)=>respondSocial(this.socialRuntime,id,tone),
   onAnswer:(id,conversation,tone)=>answerConversation(this.socialRuntime,id,conversation,tone),getStory:id=>storyStatus(this.snapshotState(),id),onStory:id=>completeStoryPart(this.socialRuntime,id),getGiftChoices:id=>giftChoices(this.snapshotState(),id),onGift:(id,item)=>giveGift(this.socialRuntime,id,item),
   getDialogueAction:id=>{const fest=festivalNow(this.state);return fest&&fest.place==='village'&&fest.host===id&&!festivalContestDone(this.state,fest)?{label:`Participar: ${fest.contest.name}`,complete:()=>enterFestivalContest(this.socialRuntime,fest)}:undefined;},
   canTrade:id=>this.canTrade(id),isInside:id=>merchantCanTrade(id,this.roomOwner),getAvailability:id=>id==='bento'?{...this.routines.get('bento')!.availability(this.state),message:bentoAvailability(this.state).message}:dailyMerchant(id)?this.routines.get(id)?.availability(this.state):undefined,onGuide:id=>this.beginGuide(id),
   getPortrait:id=>this.npcPortrait(id),
   onMineRequests:()=>{this.shop?.close();showMineMissionJournal(this.ui,this.mineMissionRuntime);},
   onBentoExpedition:()=>{this.shop?.close();showBentoExpedition(this.ui,()=>this.state,()=>this.player,this.bentoWorkRuntime,this.textures.getBase64(bentoTexture(this),0));},
   onBlacksmith:()=>{if(!bentoAvailability(this.state).open){this.ui.toast(bentoAvailability(this.state).message);return;}this.shop?.close();this.setPaused(true);openBlacksmithPanel(()=>({...this.state,inventory:{...this.inventory.data}}),change=>{const before=structuredClone(this.state);this.state.inventory={...this.inventory.data};const r=change(this.state);if(r.ok){Object.assign(this.inventory.data,this.state.inventory);if(!this.persist()){this.state=before;Object.assign(this.inventory.data,before.inventory);return{ok:false,message:'Falha ao salvar. A operação foi revertida.'};}this.updateHUD();}return r;},()=>this.setPaused(false));},
   // Os pedidos ficam no quadro do centro comunitário, não na janela de cada morador.
   getServices:npc=>listVillageServices(npc,this.state).filter(o=>!BOARD_SERVICE_IDS.includes(o.id)),
   onService:id=>this.runService(id),
   getInventory:()=>this.inventory.data,getEconomy:()=>this.state.villageEconomy!,getDay:()=>this.state.day,
   onTrade:(merchant,side,item,quantity)=>{
    const owner=VILLAGE_NPCS.find(n=>n.merchantId===merchant);if(!owner||!this.canTrade(owner.id))return{ok:false,reason:'invalid-economy',message:owner&&dailyMerchant(owner.id)?this.routines.get(owner.id)?.availability(this.state).message??'Compre e venda dentro do comércio desse morador.':'Compre e venda dentro do comércio desse morador.'};
    const before=structuredClone(this.state);const stockBefore={...this.inventory.data};
    const result=trade(merchant,side,item,quantity,this.inventory,this.state.villageEconomy!,this.state.day,this.state);
    if(result.ok){Object.assign(this.state.inventory,this.inventory.data);if(!this.persist()){this.state=before;Object.assign(this.inventory.data,stockBefore);return{ok:false,reason:'invalid-economy',message:'Falha ao salvar. A operação foi revertida.'};}this.updateHUD();gameAudio.play('craft');}
    return result;
   },
   onClose:()=>{this.paused=false;this.input.keyboard?.resetKeys();this.updateHUD();},
  });
  document.querySelector<HTMLElement>('#ui')!.style.display='';this.ui.setQuickbar(this.state.quickbar??emptyQuickbar());
  this.ui.showHUD('village');this.updateHUD();
  this.npcOverlays=new VillageNpcOverlays(this,()=>({actors:this.villagers.map(n=>({id:n.data.id,name:n.data.name,role:n.data.role,sprite:n.sprite})),blocked:this.paused||this.leaving||this.changingRoom||!!this.shop?.isOpen||this.ui.isModalOpen(),speech:this.speech}));
  this.input.keyboard!.on('keydown',this.key,this);this.input.on('wheel',this.wheel,this);
  this.input.on('pointerdown',this.pointer,this);this.scale.on('resize',this.applyCamera,this);
  window.addEventListener('pagehide',this.save);window.addEventListener('beforeunload',this.save);
  window.addEventListener('blur',this.blur);document.addEventListener('visibilitychange',this.visibility);
  this.festivalDecor=new FestivalDecor(this);
  const fest=festivalOn(this.state.day);
  if(fest)this.time.delayedCall(900,()=>this.ui.toast(`${fest.intro} ${fest.place==='village'?`Fale com ${VILLAGE_NPCS.find(n=>n.id===fest.host)?.name} para o ${fest.contest.name.toLowerCase()}.`:''}`));
  this.events.once('shutdown',()=>{this.festivalDecor?.destroy();this.festivalDecor=undefined;
   this.leaving=true;this.npcOverlays?.destroy();this.npcOverlays=undefined;this.shop?.destroy();this.shop=undefined;this.roomView?.destroy();this.roomView=undefined;this.merchantView?.destroy();this.merchantView=undefined;this.daylight?.destroy();this.world?.destroy();
   this.input.keyboard?.off('keydown',this.key,this);this.input.off('wheel',this.wheel,this);this.input.off('pointerdown',this.pointer,this);
   this.scale.off('resize',this.applyCamera,this);window.removeEventListener('pagehide',this.save);window.removeEventListener('beforeunload',this.save);
   window.removeEventListener('blur',this.blur);document.removeEventListener('visibilitychange',this.visibility);
  });

  installWorldCompanion(
    this,
    () => ({
      save: this.state,
      player: this.player,
      area: "village",
      space: this.inCommunity
        ? "community"
        : this.inBlacksmith
        ? "blacksmith"
        : this.merchantRoom
          ? "shop:" + this.merchantRoom
          : "outdoors",
      blockedPoint: (x, y) =>
        this.blockedPoint(x, y) ||
        (!this.inShop && this.world.waterPointAt(x, y)),
      enabled: true,
      canMove:
        !this.paused &&
        !this.leaving &&
        !this.changingRoom &&
        !this.shop?.isOpen &&
        !this.ui.isModalOpen() &&
        !document.hidden,
    }),
    this.ui,
    () => this.persist(),
  );
  if(data.resumeOrchard)this.enterOrchard(true);else if(data.resumeCityForest)this.enterCityForest(data.resumeCityForest);else this.persist();
 }
 private canTrade(id:ResidentId):boolean {
  return merchantCanTrade(id,this.roomOwner)&&(!dailyMerchant(id)||this.routines.get(id)?.isServing(this.state)===true);
 }
 private createDailyRoutines():void {
  this.conversations.reset(this.routines);
  this.routines=new Map();this.speech=undefined;
  for(const id of ['augusto','bento','rosa','tobias','amelia','nilo','celina','damiao','helena','icaro'] as const){
   const npc=this.villagers.find(n=>n.data.id===id)!;
   const shop=id==='bento'?this.bentoRoutine.state.area==='blacksmith-home':this.residents.get(id)!.shop;
   const nav=villageRoutineNavigation(this.state,id);
   const direction=id==='bento'?this.bentoRoutine.state.direction:this.residents.get(id)!.direction;
   const routine=new MerchantDailyRoutine(id,{x:npc.sprite.x,y:npc.sprite.y,direction,shop},nav,this.state.villageRoutines?.[id],npc.frames||6,owner=>this.routines.get(owner)?.homeNavigation??(owner==='bento'?smithNavigation(this.smithLayout):merchantRoomNavigation(owner,this.merchantLayouts.get(owner))));
   const s=routine.state,blocked=s.area==='shop'?(x:number,y:number)=>!routine.navigation.validPosition!(x,y):this.world.isBlockedPoint;
   const free=freeArrival(s,blocked,[]);if(free)Object.assign(s,free);
   this.routines.set(id,routine);this.syncRoutine(id,0);
  }
 }
 private spaceActors(id:RoutineId,area:RoutineArea,room:RoutineId):{x:number;y:number}[]{
  const actors=[...this.routines].filter(([other,r])=>other!==id&&!(other==='bento'&&this.state.bentoTravel?.trip)&&!(other==='damiao'&&damiaoAtLake(this.state))&&!visitingProperty(other,this.state)&&!onOuting(other,this.state)&&r.state.area===area&&(area==='village'||r.roomOwner===room)).map(([,r])=>({x:r.state.x,y:r.state.y}));
  const trip=this.state.bentoTravel?.trip;if(id!=='bento'&&trip&&(area==='village'?trip.area==='village':trip.area==='shop'&&room==='bento'))actors.push({x:trip.x,y:trip.y});
  if(this.player&&(area==='shop'?this.roomOwner===room:!this.inShop))actors.push({x:this.player.x,y:this.player.y});return actors;
 }
 private routineEnvironment(id:RoutineId):RoutineEnvironment {
  const current=this.routines.get(id)!.roomOwner,cache=new Map<string,{x:number;y:number}[]>();
  const actors=(area:RoutineArea,room=current)=>{const key=area+room;let result=cache.get(key);if(!result){result=this.spaceActors(id,area,room);cache.set(key,result);}return result;};
  const navigation=(room=current)=>this.routines.get(room)!.homeNavigation;
  const scenery=(area:RoutineArea,x:number,y:number,room=current)=>area==='shop'?!navigation(room).validPosition!(x,y):[[-7,-5],[7,-5],[-7,3],[7,3]].some(([dx,dy])=>this.world.isBlockedPoint(x+dx,y+dy));
  const outsideBlocked=(x:number,y:number)=>this.world.isBlocked(x,y)||actors('village').some(a=>Math.floor(a.x/32)===x&&Math.floor(a.y/32)===y);
  return {
   blocked:(area,x,y,room=current)=>area==='village'?outsideBlocked(x,y):navigation(room).isBlocked(x,y)||actors('shop',room).some(a=>actorsOverlap({x:(x+.5)*8,y:(y+.5)*8},a)),
   cellBlocked:(area,x,y)=>area==='village'?outsideBlocked(x,y):!!navigation().cellBlocked?.(x,y)||navigation().isBlocked(x,y)||actors('shop').some(a=>a.x>x*8-20&&a.x<(x+1)*8+20&&a.y>y*8-12&&a.y<(y+1)*8+12),
   fits:(area,x,y,room=current)=>!scenery(area,x,y,room)&&!actors(area,room).some(a=>actorsOverlap({x,y},a)),
   arrival:(area,p,room=current)=>freeArrival(p,(x,y)=>scenery(area,x,y,room),actors(area,room)),
  };
 }
 private syncRoutine(id:RoutineId,phase:number):void {
  if(id==='bento'&&this.state.bentoTravel?.trip)return;
  const s=this.routines.get(id)!.state,npc=this.villagers.find(n=>n.data.id===id)!;
  if(id==='bento'&&npc.sprite.texture.key!==bentoTexture(this))npc.sprite.setTexture(bentoTexture(this)).setOrigin(.5,1).setDisplaySize(BENTO_DISPLAY,CHARACTER_HEIGHT);
  if(id==='bento'){const home=s.area==='shop'&&this.routines.get(id)!.roomOwner==='bento';Object.assign(this.bentoRoutine.state,{x:s.x,y:s.y,direction:s.direction,area:home?'blacksmith-home':'village',stop:home?4:0,wait:0,doorway:false});}
  else Object.assign(this.residents.get(id)!,{x:s.x,y:s.y,direction:s.direction,shop:s.area==='shop'});
  npc.sprite.setPosition(s.x,s.y).setDepth(s.y).setFrame(characterFrame(s.direction,npc.frames?phase:0,npc.frames));
 }
 private readonly idleSeconds=new Map<RoutineId,number>();
 private syncRemoteRoutine(id:RoutineId,routine:MerchantDailyRoutine):boolean{
  if(this.guide?.owner===id||id==='bento'&&this.state.bentoTravel?.trip)return false;
  const pose=lanResidentPose(id);
  if(!pose)return false;
  const {x,y,direction,area,roomOwner,serviceUntil,moving,distance}=pose;
  Object.assign(routine.state,{x,y,direction,area,serviceUntil});
  if(roomOwner)routine.state.roomOwner=roomOwner;else delete routine.state.roomOwner;
  const frames=this.villagers.find(n=>n.data.id===id)!.frames;
  this.syncRoutine(id,moving&&frames>0?1+Math.floor(distance/5.3)%frames:0);
  return true;
 }
 stepLanResidents(seconds:number):void{
  this.updateDailyRoutines(seconds,false);
  this.refreshResidentVisibility();
 }
 private refreshResidentVisibility():void {
  for(const npc of this.villagers)npc.sprite.setVisible(this.sameRoom(npc)&&(!npc.data.merchantId||isMerchantOpen(npc.data.merchantId,this.state.day)));
 }
 private updateDailyRoutines(seconds:number,localActivities=true):void {
  noteNpcStep(this.state);
  this.state.villageRoutines=Object.fromEntries([...this.routines].map(([id,r])=>[id,r.state]));
  advanceFisherTravel(this.state,seconds);
  if(localActivities)advanceBentoTravel(this.state,seconds,this.player,this.guide?.owner==='bento',this.bentoWorkRuntime);
  for(const[id,r]of this.routines)r.setExternal(id==='bento'&&!!this.state.bentoTravel?.trip);
  if(localActivities)this.speech=this.conversations.update(seconds,this.state,this.routines,this.roomOwner as RoutineId|undefined,this.guide?.owner as RoutineId|undefined);
  for(const [id,routine] of this.routines){
   if(this.syncRemoteRoutine(id,routine))continue;
   if(this.guide?.owner===id){this.idleSeconds.set(id,0);continue;}
   const step=routine.step(seconds,this.state,this.routineEnvironment(id));this.syncRoutine(id,step.phase);if(id==='bento'&&this.state.bentoTravel?.trip)continue;
   const still=step.moving?0:(this.idleSeconds.get(id)??0)+seconds;this.idleSeconds.set(id,still);
   const npc=this.villagers.find(n=>n.data.id===id)!;
   const blocked=step.moving||this.conversations.participants.includes(id)||!!this.speech||Math.hypot(npc.sprite.x-this.player.x,npc.sprite.y-this.player.y)<100;
   const direction=villageIdleDirection(step.direction,still,VILLAGE_NPCS.findIndex(n=>n.id===id),blocked);
   if(direction!==step.direction)npc.sprite.setFrame(characterFrame(direction,0,npc.frames));
  }
  const pair=this.conversations.participants;
  if(localActivities&&pair.length===2&&!pair.some(hasLanResident)){
   for(const [index,id] of pair.entries()){
    const own=this.routines.get(id)!.state,peer=this.routines.get(pair[1-index])!.state;
    own.direction=directionFromVector(peer.x-own.x,peer.y-own.y);this.syncRoutine(id,0);
    if(this.conversations.glance(id)){const npc=this.villagers.find(n=>n.data.id===id)!;const glance=own.direction.includes('up')?'up':own.direction.includes('down')?'down':own.direction==='left'?'up-left':'up-right';npc.sprite.setFrame(characterFrame(glance,0,npc.frames));}
   }
  }
 }
 private createVillagers():void {
  this.villagers=VILLAGE_NPCS.map(npc=>{
   const frames=npc.id==='bento'?BENTO_WALK_FRAMES:npc.id==='augusto'?AUGUSTO_WALK_FRAMES:npc.id==='rosa'?ROSA_WALK_FRAMES:npc.id==='tobias'?TOBIAS_WALK_FRAMES:npc.id==='amelia'?AMELIA_WALK_FRAMES:npc.id==='nilo'?NILO_WALK_FRAMES:npc.id==='celina'?CELINA_WALK_FRAMES:npc.id==='helena'?HELENA_WALK_FRAMES:npc.id==='icaro'?ICARO_WALK_FRAMES:npc.id==='damiao'?DAMIAO_WALK_FRAMES:0,key=merchantTexture(this,npc.id),p=villagePixelPoint(npc);
   const sprite=this.add.sprite(p.x,p.y,key,characterFrame(npc.direction,0,frames)).setOrigin(.5,npc.id==='augusto'?AUGUSTO_ORIGIN_Y:npc.id==='rosa'?ROSA_ORIGIN_Y:npc.id==='tobias'?TOBIAS_ORIGIN_Y:npc.id==='amelia'?AMELIA_ORIGIN_Y:npc.id==='nilo'?NILO_ORIGIN_Y:npc.id==='celina'?CELINA_ORIGIN_Y:npc.id==='helena'?HELENA_ORIGIN_Y:npc.id==='icaro'?ICARO_ORIGIN_Y:npc.id==='damiao'?DAMIAO_ORIGIN_Y:1).setDisplaySize(npc.id==='bento'?BENTO_DISPLAY:npc.id==='augusto'?AUGUSTO_DISPLAY:npc.id==='rosa'?ROSA_DISPLAY:npc.id==='tobias'?TOBIAS_DISPLAY:npc.id==='amelia'?AMELIA_DISPLAY:npc.id==='nilo'?NILO_DISPLAY:npc.id==='celina'?CELINA_DISPLAY:npc.id==='helena'?HELENA_DISPLAY:npc.id==='icaro'?ICARO_DISPLAY:npc.id==='damiao'?DAMIAO_DISPLAY:CHARACTER_WIDTH,npc.id==='augusto'?AUGUSTO_DISPLAY:npc.id==='rosa'?ROSA_DISPLAY:npc.id==='tobias'?TOBIAS_DISPLAY:npc.id==='amelia'?AMELIA_DISPLAY:npc.id==='nilo'?NILO_DISPLAY:npc.id==='celina'?CELINA_DISPLAY:npc.id==='helena'?HELENA_DISPLAY:npc.id==='icaro'?ICARO_DISPLAY:npc.id==='damiao'?DAMIAO_DISPLAY:CHARACTER_HEIGHT).setDepth(p.y);
   if(npc.id==='bento'){const b=this.bentoRoutine.state;if(b.area==='village'){const free=freeArrival(b,this.world.isBlockedPoint,[]);if(free)Object.assign(b,free);}sprite.setPosition(b.x,b.y).setDepth(b.y).setFrame(characterFrame(b.direction,0,frames)).setVisible(b.area==='village');}
   else{const resident=this.residents.get(npc.id)??{id:npc.id,...p,direction:npc.direction,shop:false};if(!resident.shop){const free=freeArrival(resident,this.world.isBlockedPoint,[]);if(free)Object.assign(resident,free);}this.residents.set(npc.id,resident);sprite.setPosition(resident.x,resident.y).setDepth(resident.y).setFrame(characterFrame(resident.direction,0,frames)).setVisible(!resident.shop);}
   return {data:npc,sprite,frames};
  });
 }
 private blockedPoint=(x:number,y:number):boolean=>!!this.helpers?.blocked(x,y)||this.closedDoorAt(x,y)||(this.inCommunity?communityRoomBlocked(x,y):this.inBlacksmith?smithBlocked(this.smithLayout,x,y):this.merchantRoom?merchantRoomBlocked(this.merchantRoom,x,y,this.merchantLayouts.get(this.merchantRoom)):this.world.isBlockedPoint(x,y))||this.npcBlocksPoint(x,y);
 private movementBlockedPoint=(x:number,y:number):boolean=>this.inShop?this.blockedPoint(x,y):!!this.helpers?.blocked(x,y)||this.closedDoorAt(x,y)||this.world.isSolidPoint(x,y)||this.npcBlocksPoint(x,y);
 private movementBlocked=(x:number,y:number):boolean=>this.movementBlockedPoint((x+.5)*32,(y+.5)*32);
 private allowPierStep=(x:number,y:number)=>this.inShop||villagePierAllowsStep(this.player,{x,y},this.world.waterPointAt);
 private swimmingPoint=(x:number,y:number):number=>this.inShop||villagePierDeckContains(x,y)?0:sampleWaterDepth(this.world.waterPointAt,x,y);
 private runService=(id:string):{ok:boolean;message:string}=>{const previous=structuredClone(this.state);const previousStock={...this.inventory.data};this.state.inventory={...this.inventory.data};this.state.crops=this.farming.crops.map(c=>({...c}));const result=performVillageService(this.state,id);if(result.ok){Object.assign(this.inventory.data,this.state.inventory);this.farming=new Farming(this.state.crops,this.state.preparedSoil,this.state.farmingProgress,this.state.restoredFarmSoil);const x=this.player.x,y=this.player.y;this.player.sprite.destroy();this.player=new Player(this,this.state.profile,x,y,'village-player');this.applyCamera();if(!this.persist()){this.state=previous;Object.assign(this.inventory.data,previousStock);return{ok:false,message:'Falha ao salvar. A operação foi revertida.'};}this.updateHUD();}return result;};
 private npcPortrait=(id:string):string=>{
  const tex=this.textures,first=(()=>{try{return id==='bento'?this.textures.getBase64(bentoTexture(this),characterFrame('down',0,BENTO_WALK_FRAMES)):id==='augusto'?this.textures.getBase64(augustoSourceKey('down')):id==='rosa'?this.textures.getBase64(rosaSourceKey('down')):id==='tobias'?this.textures.getBase64('village-npc-tobias',characterFrame('down',0,TOBIAS_WALK_FRAMES)):this.textures.getBase64(`village-npc-${id}`,0);}catch{return '';}})();
  if(first)return first;
  // Retrato de reserva: o primeiro quadro que existir do morador (a Rosa carrega quadros soltos).
  for(const key of [rosaSourceKey('down',1),`village-npc-${id}`])if(key.includes(id)&&tex.exists(key)){const b=tex.getBase64(key,key.startsWith('village-npc')?0:undefined);if(b)return b;}
  return '';
 }
 private boardMark?:Phaser.GameObjects.Text;private boardCheck=0;
 private nearBoard():boolean{return !this.inShop&&Math.hypot(this.player.x-BOARD_POINT.x,this.player.y-BOARD_POINT.y)<48;}
 private openBoard():void{
  this.state.inventory={...this.inventory.data};
  showRequestBoard(this.ui,{get:()=>({...this.state,inventory:{...this.inventory.data}}),perform:id=>{const r=this.runService(id);this.boardCheck=0;return r;},portrait:id=>this.npcPortrait(id),
   openMine:()=>showMineMissionJournal(this.ui,this.mineMissionRuntime)});
 }
 /** "!" sobre o quadro quando há pedido para entregar agora (conferido a cada segundo). */
 private updateBoardMark():void{
  if(this.time.now<this.boardCheck)return;this.boardCheck=this.time.now+1000;
  if(!this.boardMark||!this.boardMark.active){this.boardMark=this.add.text(BOARD_POINT.x,BOARD_POINT.y-124,'!',{fontFamily:'Georgia,serif',fontSize:'22px',fontStyle:'bold',color:'#ffe08a',stroke:'#5a3a1a',strokeThickness:5}).setOrigin(.5).setDepth(BOARD_POINT.y+400);
   this.tweens.add({targets:this.boardMark,y:BOARD_POINT.y-132,duration:600,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});}
  this.state.inventory={...this.inventory.data};this.boardMark.setVisible(!this.inShop&&boardHasReady(this.state));
 }
 private nearCommunity():boolean{return !this.inShop&&this.player.y>=COMMUNITY_ENTRANCE.y-20&&Math.hypot(this.player.x-COMMUNITY_ENTRANCE.x,this.player.y-COMMUNITY_ENTRANCE.y)<76;}
 private openCommunity():void {
  if(communityReady(this.state)){this.changeCommunityRoom(true);return;}
  showCommunityRepair(this.ui,()=>({...this.state,inventory:{...this.inventory.data}}),action=>{
   this.persist();this.state.inventory={...this.inventory.data};
   const result=repairCommunity(this.state,action,saveGame);
   if(result.ok){Object.assign(this.inventory.data,this.state.inventory);this.updateHUD();gameAudio.play('craft');}
   return result;
  },()=>this.changeCommunityRoom(true));
 }
 private setCommunityRoom(inside:boolean,position?:SaveData['communityInterior']):void {
  this.inCommunity=inside;this.communityPassage.reset();this.world.setVisible(!inside);
  this.communityView?.destroy();this.communityView=inside?drawCommunityRoom(this):undefined;
  const p=position??(inside?COMMUNITY_ROOM_ENTRY:COMMUNITY_ENTRANCE);
  this.player.x=p.x;this.player.y=p.y;this.player.facing=directionVector(position?.direction??(inside?'up':'down'));
  for(const npc of this.villagers)npc.sprite.setVisible(this.sameRoom(npc));
  this.input.keyboard?.resetKeys();this.player.update(0,this.movementBlocked,this.movementBlockedPoint,false,this.swimmingPoint);this.applyCamera();
 }
 private changeCommunityRoom(inside:boolean):void {
  if(inside&&this.ropeBlocks()){this.communityPassage.reset();return;}
  if(inside&&blockMountedEntry(this.player,this.ui)){this.communityPassage.reset();return;}
  if(this.changingRoom||this.leaving||inside&&!communityReady(this.state))return;
  if(!this.persist()){this.ui.toast('Não foi possível salvar. Tente novamente.');return;}
  this.changingRoom=true;this.cameras.main.fadeOut(SCENE_FADE_MS);
  this.time.delayedCall(SCENE_FADE_MS,()=>{if(this.leaving)return;this.setCommunityRoom(inside);this.changingRoom=false;this.cameras.main.fadeIn(SCENE_FADE_MS);gameAudio.play('door');this.updateHUD();this.persist();});
 }
 private nearest():Villager|undefined {
  return this.villagers.filter(n=>n.sprite.visible&&Math.hypot(n.sprite.x-this.player.x,n.sprite.y-this.player.y)<78)
   .sort((a,b)=>Math.hypot(a.sprite.x-this.player.x,a.sprite.y-this.player.y)-Math.hypot(b.sprite.x-this.player.x,b.sprite.y-this.player.y))[0];
 }
 private beginGuide(id:ResidentId):void {
  if(this.inShop||this.leaving)return;const npc=this.villagers.find(n=>n.data.id===id);if(!npc?.sprite.visible)return;
  const routine=dailyMerchant(id)?this.routines.get(id):undefined;if(routine&&!routine.availability(this.state).canGuide){this.ui.toast(routine.availability(this.state).message);return;}
  const blocked=(x:number,y:number)=>this.world.isBlocked(x,y)||this.villagers.some(n=>n!==npc&&n.sprite.visible&&Math.floor(n.sprite.x/32)===x&&Math.floor(n.sprite.y/32)===y);
  if(!MerchantGuide.canStart(id,npc.sprite,blocked)){this.ui.toast('O caminho até a loja está bloqueado. Libere a passagem e tente novamente.');return;}
  if(id==='bento'||this.guide?.owner==='bento')this.bentoRoutine.setRoom(smithNavigation(this.smithLayout));
  routine?.guided(this.state,npc.sprite,false);this.guide=new MerchantGuide(id,npc.frames||6);this.setPaused(false);this.ui.toast(`${npc.data.name}: venha comigo até ${npc.data.role.toLowerCase()}. Vou esperar se você ficar para trás.`);
 }
 private completeGuide(id:ResidentId):void {
  if(this.guide?.owner!==id||!this.guide.waiting)return;const npc=this.villagers.find(n=>n.data.id===id)!;
  const routine=dailyMerchant(id)?this.routines.get(id):undefined,nav=routine?.homeNavigation;
  const point=nav?this.routineEnvironment(id as RoutineId).arrival('shop',nav.entry??{x:288,y:335}):null;if(!point||Math.hypot(point.x-(nav!.entry?.x??288),point.y-(nav!.entry?.y??335))>24)return;
  if(id==='bento'){Object.assign(this.bentoRoutine.state,{...point,area:'blacksmith-home',stop:0,wait:0,direction:'down',doorway:false});this.bentoRoutine.setRoom(nav!);}
  else Object.assign(this.residents.get(id)!,point,{shop:true,direction:'down'});
  npc.sprite.setPosition(point.x,point.y).setDepth(point.y);routine?.guided(this.state,point,true);if(dailyMerchant(id))this.syncRoutine(id,0);
  npc.sprite.setFrame(characterFrame('down',0,npc.frames));this.guide=undefined;
 }
 private setMerchantRoom(id?:ResidentId,position?:{x:number;y:number;direction?:import('../character-directions').CharacterDirection}):void {
  const previous=this.merchantRoom;this.merchantRoom=id;this.inBlacksmith=false;this.merchantPassage.reset();this.homePassage.reset();this.world.setVisible(!id);
  this.merchantView?.destroy();this.merchantView=id?drawMerchantInterior(this,id,this.merchantLayouts.get(id)):undefined;
  const p=position??(id?MERCHANT_ROOM_ENTRY:merchantOutside(previous!));this.player.x=p.x;this.player.y=p.y;this.player.facing=directionVector(position?.direction??(id?'up':'down'));
  for(const npc of this.villagers){npc.sprite.setVisible(this.sameRoom(npc));}
  const free=freeArrival(this.player,(x,y)=>id?merchantRoomBlocked(id,x,y,this.merchantLayouts.get(id)):this.world.isBlockedPoint(x,y),this.villagers.filter(n=>n.sprite.visible).map(n=>n.sprite));if(free){this.player.x=free.x;this.player.y=free.y;}
  this.input.keyboard?.resetKeys();this.player.update(0,this.movementBlocked,this.movementBlockedPoint,false,this.swimmingPoint);this.daylight.update(this.state.time,!!id,this.state.day);this.applyCamera();
 }
 private changeMerchantRoom(id?:ResidentId):void {
  if(id&&this.ropeBlocks()){this.merchantPassage.reset();return;}
  if(id&&blockMountedEntry(this.player,this.ui)){this.merchantPassage.reset();return;}
  if(id&&!merchantMayEnter(id,this.state)){this.ui.toast('Comércio fechado · abre às 08:00.');this.merchantPassage.reset();return;}
  if(this.changingRoom)return;this.persist();this.changingRoom=true;this.cameras.main.fadeOut(SCENE_FADE_MS);
  this.time.delayedCall(SCENE_FADE_MS,()=>{if(this.leaving)return;if(id)this.completeGuide(id);this.guide=undefined;this.setMerchantRoom(id);this.changingRoom=false;this.cameras.main.fadeIn(SCENE_FADE_MS);gameAudio.play('door');this.updateHUD();this.persist();});
 }
 private interact():void {
  if(blockExhausted(this.state,this.ui))return;
  const resident=this.residentNear();if(resident&&!this.ui.isModalOpen()){this.openResident(resident);return;}
  if(!this.inShop&&atTrainStop(this.state,'village',this.player)&&!this.ui.isModalOpen()){offerTrain(this,this.ui,()=>this.state,'village',()=>this.snapshotState());return;}
  if(this.bentoTravelView?.talk())return;
  if(this.paused||this.leaving||this.changingRoom||this.ui.isModalOpen()||this.shop?.isOpen)return;
  if(this.nearBoard()){this.openBoard();return;}
  if(this.nearCommunity()){this.openCommunity();return;}
  if(this.helpers?.interact())return;
  const npc=this.nearest();if(!npc){if(this.inBlacksmith&&nearBentoDepot(this.state,this.player))this.ui.toast('Depósito particular do Bento · materiais de trabalho da ferraria.');return;}
  npc.sprite.setFrame(characterFrame(directionFromVector(this.player.x-npc.sprite.x,this.player.y-npc.sprite.y),0,npc.frames));
  meetVillager(this.state.villageEconomy!,npc.data.id);this.setPaused(true);this.shop!.open(npc.data);this.persist();
 }
 private pointer=(pointer:Phaser.Input.Pointer):void=>{
  if(blockExhausted(this.state,this.ui))return;
  if(pointer.button!==0||this.paused||this.ui.isModalOpen())return;
  if(this.nearBoard()&&Math.hypot(pointer.worldX-BOARD_POINT.x,pointer.worldY-(BOARD_POINT.y-40))<60){this.openBoard();return;}
  if(this.nearCommunity()&&Math.hypot(pointer.worldX-COMMUNITY_ENTRANCE.x,pointer.worldY-COMMUNITY_ENTRANCE.y)<100){this.openCommunity();return;}
  if(this.helpers?.nearest()){this.interact();return;}
  if(this.villagers.some(n=>Math.hypot(n.sprite.x-pointer.worldX,n.sprite.y-28-pointer.worldY)<44))this.interact();
 };
 setPaused(paused:boolean):void {this.paused=paused;this.input.keyboard?.resetKeys();if(paused)this.persist();this.ui.updateCameraZoom(this.zoom,!paused);}
 selectTool(tool:Tool):void {
  if(tool!=='hand'){this.ui.toast('Na vila, aproxime-se dos moradores e use E para conversar.');return;}
  this.state.equippedTool='hand';this.updateHUD();
 }
 craftRecipe(id:string):void {
  if(!this.ui.isCraftingOpen())return;
  if(id!=='cord'&&!this.state.villageProgress?.recipes.includes(id)){this.ui.toast('Use sua bancada na propriedade para fabricar esse item.');return;}
  const result=craft(id,this.inventory,false,this.state.villageProgress);this.ui.toast(result.message);
  if(result.ok){this.persist();this.updateHUD();}this.ui.refreshCrafting(this.inventory.data,false);
 }
 openMapEditor():void {
  if(!DEVELOPMENT_TOOLS||this.changingRoom||this.leaving)return;
  if(this.inShop){this.openHomeMenu();return;}
  this.shop?.close();this.persist();const original=structuredClone(this.state);this.setPaused(true);this.ui.showMapEditorMode();this.scene.setVisible(false);this.scene.pause();
  this.scene.launch('Editor',{save:original,area:'village',onClose:(updated:SaveData|undefined,_area:MapArea)=>{this.scene.resume();this.scene.setVisible(true);this.scene.restart({save:updated??original,ui:this.ui,onReturn:this.onReturn});}});
 }
 /** Every merchant room uses the same development editor and layout validation. */
 private get editableMerchant():boolean{return !!this.merchantRoom;}
 openHomeMenu():void {
  if(blockExhausted(this.state,this.ui))return;
  if(this.inBlacksmith){this.openSmithEditor();return;}
  const id=this.merchantRoom;if(!DEVELOPMENT_TOOLS||!id||!this.editableMerchant||this.changingRoom||this.leaving||this.shop?.isOpen)return;
  if(this.editingRoom){this.ui.closeModal();return;}if(this.ui.isModalOpen())this.ui.closeModal();this.editingRoom=true;this.applyCamera();
  const labels=id==='icaro'?{title:'Editar oficina do Ícaro',fileName:'After-Rain-Oficina-Editada.json'}:id==='helena'?{title:'Editar pousada da Helena',fileName:'After-Rain-Pousada-Editada.json'}:id==='damiao'?{title:'Editar cabana do Wener',fileName:'After-Rain-Cabana-Pesca-Editada.json'}:id==='celina'?{title:'Editar ateliê da Celina',fileName:'After-Rain-Atelie-Editado.json'}:id==='nilo'?{title:'Editar antiquário do Nilo',fileName:'After-Rain-Antiquario-Editado.json'}:id==='amelia'?{title:'Editar herbalista da Amélia',fileName:'After-Rain-Herbalista-Editada.json'}:{title:id==='tobias'?'Editar carpintaria do Tobias':`Editar interior de ${VILLAGE_NPCS.find(n=>n.id===id)!.name}`,fileName:`After-Rain-${id}-Interior-Editado.json`};
  this.ui.showSceneEditor(host=>{const dispose=mountSmithEditor(host,()=>this.merchantLayouts.get(id)!,()=>this.merchantView,data=>this.editMerchantLayout(id,data),()=>this.ui.closeModal(),{...labels,assets:MERCHANT_ROOM_ASSETS});return()=>{dispose();this.editingRoom=false;this.applyCamera();};});
 }
 private openSmithEditor():void {
  if(!DEVELOPMENT_TOOLS||!this.inBlacksmith||this.changingRoom||this.leaving||this.shop?.isOpen)return;
  if(this.editingRoom){this.ui.closeModal();return;}this.ui.closeModal();this.editingRoom=true;this.applyCamera();
  this.ui.showSceneEditor(host=>{
   const redraw=()=>{this.roomView?.destroy();this.roomView=drawSmithLayout(this,this.smithLayout);};
   const dispose=mountSmithEditor(host,()=>this.smithLayout,()=>this.roomView,candidate=>{
    if(!validSmithLayout(candidate)||!smithConnected(candidate)){redraw();return 'Mantenha a entrada e o atendimento livres.';}
    if(!smithFits(candidate,this.player.x,this.player.y)||this.villagers.some(n=>n.sprite.visible&&!smithFits(candidate,n.sprite.x,n.sprite.y))){redraw();return 'Mova o personagem ou o morador antes de ocupar esse espaço.';}
    const before=this.smithLayout,beforeSave=structuredClone(this.state);this.smithLayout=structuredClone(candidate);
    if(!this.persist()){this.smithLayout=before;this.state=beforeSave;redraw();return 'Não foi possível salvar a edição.';}
    this.bentoRoutine.setRoom(smithNavigation(this.smithLayout));this.routines.get('bento')?.setRoom(smithNavigation(this.smithLayout));
    redraw();return null;
   },()=>this.ui.closeModal());
   return()=>{dispose();this.editingRoom=false;this.applyCamera();};
  });
 }
 private editMerchantLayout(id:ResidentId,data:SmithLayout):string|null {
  if(this.merchantRoom!==id||!this.editableMerchant)return 'A edição deste comércio foi finalizada.';
  const redraw=()=>{this.merchantView?.destroy();this.merchantView=drawMerchantInterior(this,id,this.merchantLayouts.get(id));};
  if(!validMerchantLayout(data)||!merchantRoomConnected(id,data)){redraw();return 'Mantenha a entrada e o atendimento livres.';}
  if(!merchantRoomFits(id,this.player.x,this.player.y,data)||this.villagers.some(n=>n.sprite.visible&&!merchantRoomFits(id,n.sprite.x,n.sprite.y,data))){redraw();return 'Mova o personagem ou o morador antes de ocupar esse espaço.';}
  const before=this.merchantLayouts.get(id)!,save=structuredClone(this.state);this.merchantLayouts.set(id,structuredClone(data));if(dailyMerchant(id))this.routines.get(id)?.setRoom(merchantRoomNavigation(id,data));
  if(!this.persist()){this.merchantLayouts.set(id,before);this.state=save;if(dailyMerchant(id))this.routines.get(id)?.setRoom(merchantRoomNavigation(id,before));redraw();return 'Falha ao salvar. A edição foi revertida.';}redraw();return null;
 }
 mainMenu():void {this.shop?.close();this.ui.closeModal();this.leave(true);}
 private applyCamera():void {
  if(!this.player)return;
  const w=this.inShop?576:3072,h=this.merchantRoom||this.inCommunity?MERCHANT_ROOM_SIZE.height:this.inBlacksmith?352:2304;
  const viewport=this.editingRoom?Math.max(400,this.scale.width-340):this.scale.width;this.cameras.main.setViewport(0,0,viewport,this.scale.height);
  const base=this.inShop?Math.min(viewport/(w+64),this.scale.height/(h+64)):2;
  const camera=this.cameras.main;camera.setBackgroundColor(this.inShop?'#26302c':'#526b3e').setZoom(base*this.zoom);
  if(this.inShop){camera.removeBounds().stopFollow();this.centerInteriorCamera();}
  else camera.setBounds(0,0,w,h).startFollow(this.player,false,1,1).centerOn(this.player.x,this.player.y);
 }
 private centerInteriorCamera():void {
  const c=this.cameras.main,w=576,h=this.merchantRoom||this.inCommunity?384:352;
  const halfW=c.width/c.zoom/2,halfH=c.height/c.zoom/2;
  c.centerOn(halfW*2>=w?w/2:Phaser.Math.Clamp(this.player.x,halfW,w-halfW),halfH*2>=h?h/2:Phaser.Math.Clamp(this.player.y,halfH,h-halfH));
 }
 private sameRoom(npc:Villager):boolean {
  const trip=this.state.bentoTravel?.trip;if(npc.data.id==='bento'&&trip)return trip.area==='village'?!this.inShop:trip.area==='shop'&&this.inBlacksmith;
  if(npc.data.id==='damiao'&&damiaoAtLake(this.state)||visitingProperty(npc.data.id,this.state)||onOuting(npc.data.id,this.state))return false;
  const routine=this.routines.get(npc.data.id);return !!routine&&(routine.state.area==='village'?!this.inShop:this.roomOwner===routine.roomOwner);
 }
 private closedDoorAt(x:number,y:number):boolean {
  if(this.inShop)return false;
  return VILLAGE_NPCS.some(n=>{if(merchantMayEnter(n.id,this.state)||n.id==='bento'&&this.guide?.owner==='bento'&&!this.state.bentoTravel?.trip)return false;const d=merchantDoor(n.id);return Math.abs(x-d.x)<d.halfWidth&&y>=d.y-3&&y<=d.y+8;});
 }
 private closedDoorMessage():string|undefined {
  if(this.inShop)return;
  const npc=VILLAGE_NPCS.find(n=>!merchantMayEnter(n.id,this.state)&&Math.hypot(this.player.x-merchantDoor(n.id).x,this.player.y-merchantDoor(n.id).y)<70);
  const away=npc&&onOuting(npc.id,this.state);if(away)return'Fechado · '+npc!.role+' · '+outingMessage(away);
  if(npc)return npc.id==='bento'?bentoAvailability(this.state).message:'Fechado · '+npc.role+' · abre às 08:00';
 }
 private setBlacksmithRoom(inside:boolean,position?:SaveData['blacksmithInterior']):void {
  this.inBlacksmith=inside;this.homePassage.reset();this.world.setVisible(!inside);
  this.roomView?.destroy();this.roomView=inside?drawSmithLayout(this,this.smithLayout):undefined;
  for(const npc of this.villagers){npc.sprite.setVisible(this.sameRoom(npc));}
  const p=position??(inside?smithSpawn(this.smithLayout):BLACKSMITH_OUTSIDE);
  this.player.x=p.x;this.player.y=p.y;this.player.facing=directionVector(position?.direction??(inside?'up':'down'));
  // A resident standing in the doorway must never strand the arriving player.
  const free=freeArrival(this.player,(x,y)=>inside?smithBlocked(this.smithLayout,x,y):this.world.isBlockedPoint(x,y),this.villagers.filter(n=>n.sprite.visible).map(n=>n.sprite));if(free){this.player.x=free.x;this.player.y=free.y;}
  this.input.keyboard?.resetKeys();this.player.update(0,this.movementBlocked,this.movementBlockedPoint,false,this.swimmingPoint);
  this.daylight.update(this.state.time,inside,this.state.day);this.applyCamera();
 }
 private changeBlacksmithRoom():void {
  if(!this.inBlacksmith&&this.ropeBlocks()){this.homePassage.reset();return;}
  if(!this.inBlacksmith&&blockMountedEntry(this.player,this.ui)){this.homePassage.reset();return;}
  if(!this.inBlacksmith&&!merchantMayEnter('bento',this.state)&&!(this.guide?.owner==='bento'&&!this.state.bentoTravel?.trip)){this.ui.toast(bentoAvailability(this.state).message);this.homePassage.reset();return;}
  if(this.changingRoom)return;this.persist();this.changingRoom=true;
  this.cameras.main.fadeOut(SCENE_FADE_MS);
  this.time.delayedCall(SCENE_FADE_MS,()=>{
   if(this.leaving)return;if(!this.inBlacksmith)this.completeGuide('bento');this.guide=undefined;this.setBlacksmithRoom(!this.inBlacksmith);this.changingRoom=false;
   this.cameras.main.fadeIn(SCENE_FADE_MS);gameAudio.play('door');this.updateHUD();this.persist();
  });
 }
 changeCameraZoom(direction:-1|0|1):void {
  if(this.paused||this.leaving)return;this.zoom=stepCameraZoom(this.zoom,direction);saveCameraZoom(this.zoom);this.applyCamera();this.ui.updateCameraZoom(this.zoom,true,true);
 }
  async useVillageItem(item:import('../types').ItemId):Promise<void>{
    if(this.inShop){this.ui.toast('Use os equipamentos de exploração fora do comércio.');return;}
    this.state.inventory={...this.inventory.data};
    if(item==='sword'){const result=equipWorldSword(this.state,this.state.worldWeapon!=='sword',saveGame);this.ui.toast(result.message);this.updateHUD();return;}this.state.crops=this.farming.crops.map(c=>({...c}));
    const point={x:Math.floor(this.player.x/32+this.player.facing.x),y:Math.floor(this.player.y/32+this.player.facing.y)};
    const water=(x:number,y:number)=>this.world.waterPointAt(x,y);
    const near=Array.from({length:7},(_,a)=>a-3).some(dx=>Array.from({length:7},(_,a)=>a-3).some(dy=>water(this.player.x+dx*16,this.player.y+dy*16)));
    // O aspersor funciona em qualquer lugar da propriedade (preview.42: sem precisar de água por perto).
    if(item==='fishingRod'||item==='net'){
      if(this.player.isSwimming||!near){this.ui.toast('Fique em terra firme, perto da água, para pescar.');return;}
      this.setPaused(true);const message=await fishAtBank(this.state,item==='net',()=>{Object.assign(this.inventory.data,this.state.inventory);this.updateHUD();},createFishingCast(this,this.player,(x,y)=>this.swimmingPoint(x,y)>0,(x,y)=>!this.movementBlockedPoint(x,y),item==='net'));this.setPaused(false);this.ui.toast(message);
    }else{const result=useConsumable(this.state,item,point,(x,y)=>this.world.isBlocked(x,y));if(result.ok){Object.assign(this.inventory.data,this.state.inventory);this.farming=new Farming(this.state.crops,this.state.preparedSoil,this.state.farmingProgress,this.state.restoredFarmSoil);this.persist();}this.ui.toast(result.message);}
    this.updateHUD();
  }

 captureMap():Promise<string> {
  this.updateHUD();const rt=this.make.renderTexture(this.inShop?{width:1152,height:this.merchantRoom||this.inCommunity?768:704}:{width:960,height:720},false);rt.camera.setZoom(this.inShop?2:960/3072).setScroll(0,0).setOrigin(0,0);
  this.children.depthSort();rt.draw(this.children.list.filter(o=>o!==this.player.sprite&&!this.daylight.contains(o)&&'visible'in o&&o.visible));
  return new Promise(resolve=>rt.snapshot(image=>{const url=image instanceof HTMLImageElement?image.src:'';rt.destroy();resolve(url);}));
 }
 private updateHUD():void {
  this.state.crops=this.farming.crops;updateVillageEquipment(this,this.state,this.player,this.inShop);notifyReadyOrders(this.state,m=>this.ui.toast(m));markMinerals(this,this.world.resources);
  const npc=this.nearest(),nearExit=!this.inShop&&Math.abs(this.player.x-64)<70&&Math.abs(this.player.y-1680)<32,nearOrchard=!this.inShop&&this.player.x>(VILLAGE_ORCHARD_RETURN.x-3)*32&&Math.abs(this.player.y-(VILLAGE_ORCHARD_EXIT.y+.5)*32)<72,location=this.inCommunity?'Centro comunitário':this.inBlacksmith?'Ferraria de Bento':this.merchantRoom?`${VILLAGE_NPCS.find(n=>n.id===this.merchantRoom)!.role} · ${VILLAGE_NPCS.find(n=>n.id===this.merchantRoom)!.name}`:VILLAGE_NAME;
  this.updateBoardMark();
  this.communityLabel?.setText(communityReady(this.state)?'Centro comunitário':`Centro comunitário · reforma ${communityStage(this.state)}/3`).setVisible(!this.inShop&&Math.hypot(this.player.x-COMMUNITY_ENTRANCE.x,this.player.y-COMMUNITY_ENTRANCE.y)<260);
  this.ui.updateHUD({itemQuality:this.state.itemQuality,worldWeapon:this.state.worldWeapon,toolConditions:this.state.economy6?.tools,learnedRecipes:this.state.villageProgress?.recipes??[],vigor:this.state.villageProgress?.vigor??100,area:'village',mapTitle:this.inCommunity?'Centro comunitário':undefined,coins:this.state.villageEconomy!.coins,inHome:this.inShop,mapEditorAvailable:!this.inCommunity,interiorEditor:this.inShop&&!this.inCommunity,swimming:this.player.isSwimming,name:this.state.profile.name,
   day:this.state.day,time:this.state.time,inventory:this.inventory.data,tool:'hand',wateringCan:!!this.state.homeSupplies?.wateringCan,wateringCanWater:this.state.wateringCanWater??0,
   playerTile:{x:this.player.x/32,y:this.player.y/32},interiorMapSize:this.inShop?{width:18,height:this.merchantRoom||this.inCommunity?12:11}:undefined,interactionKey:npc||this.helpers?.nearest()||this.nearCommunity()||this.nearBoard()?'E':null,prompt:this.nearBoard()?'Quadro de pedidos · pedidos dos moradores':this.nearCommunity()?(communityReady(this.state)?'Entrar no centro comunitário':'Reparar o centro comunitário · preparar um lar para sobreviventes'):(this.helpers?.nearest()?`Conversar com ${this.helpers.nearest()!.name} · pedir ajuda`:undefined)??this.closedDoorMessage()??(npc?`Conversar com ${npc.data.name}${this.canTrade(npc.data.id)?' · comprar e vender':' · conversa e serviços'}`:this.guide?`Siga ${VILLAGE_NPCS.find(n=>n.id===this.guide!.owner)!.name} até a loja`:this.inShop?'Caminhe pela porta ao sul para sair':nearExit?'Siga a seta para voltar à propriedade':nearOrchard?`${AREA_NAMES.orchard} ao leste`:'Explore a praça e converse com os moradores'),
   location,harvests:this.inventory.data.turnip,metLia:this.state.metLia,nearWorkbench:false,sheltered:this.inShop,shelterReason:this.inShop?location:'',resourceProgress:'',farmingProgress:this.farming.progress,progress:this.state.progress,...this.bentoTravelView?.hud,...(this.inBlacksmith&&!npc&&nearBentoDepot(this.state,this.player)?{prompt:'Depósito particular do Bento',interactionKey:'E'}:{}),...(this.residentNear()?{prompt:`${this.residentNear()!.sign} · conversar e comprar`,interactionKey:'E' as const}:{}),...(!this.inShop&&atTrainStop(this.state,'village',this.player)?{prompt:'Ponto do trem do Vale',interactionKey:'E' as const}:{}),...this.rope?.prompt()});
  this.ui.updateCameraZoom(this.zoom,!this.paused&&!this.shop?.isOpen);
 }
 persist():boolean {return!!this.player&&!this.leaving&&saveGame(this.snapshotState());}
 private snapshotState():SaveData {
  this.state.quickbar=this.ui.getQuickbar();this.state.inventory={...this.inventory.data};
  const position={x:this.player.x,y:this.player.y,direction:directionFromVector(this.player.facing.x,this.player.facing.y)};
  if(this.inCommunity){this.state.communityInterior=position;delete this.state.blacksmithInterior;delete this.state.merchantInterior;}
  else if(this.inBlacksmith){this.state.blacksmithInterior=position;delete this.state.merchantInterior;}
  else if(this.merchantRoom){this.state.merchantInterior={owner:this.merchantRoom,...position};delete this.state.blacksmithInterior;}
  else{this.state.villagePosition=position;delete this.state.blacksmithInterior;delete this.state.merchantInterior;}
  if(!this.inCommunity)delete this.state.communityInterior;
  this.state.shopResidents=[...this.residents.values()].map(p=>({...p}));
  this.state.merchantScenes=Object.fromEntries([...this.merchantLayouts].map(([id,data])=>[id,structuredClone(data)]));
  this.state.bentoRoutine=structuredClone(this.bentoRoutine.state);
  this.state.villageRoutines=Object.fromEntries([...this.routines].map(([id,r])=>[id,structuredClone(r.state)]));
  this.state.blacksmithScene=structuredClone(this.smithLayout);
  this.state.blacksmithLayoutRevision=3;
  this.rope?.store();
  this.state.crops=this.farming.crops.map(c=>({...c}));return this.state;
 }
 private save=():void=>{this.persist();};
 private blur=():void=>{if(!this.paused&&!this.leaving){this.setPaused(true);this.ui.togglePause();}this.persist();};
 private visibility=():void=>{if(document.hidden)this.blur();};
 private key(e:KeyboardEvent):void {
  if(e.repeat||this.leaving||this.shop?.isOpen)return;
  if(e.key!=='Escape'&&e.target instanceof HTMLElement&&e.target.matches('input,textarea,select,[contenteditable="true"]'))return;
  const key=e.key.toLowerCase();
  if(DEVELOPMENT_TOOLS&&e.key==='F2'){e.preventDefault();this.openMapEditor();return;}
  if(key==='escape'){e.preventDefault();if(this.editingRoom){this.ui.closeModal();return;}if(!this.ui.dismissTopToolbar())this.ui.togglePause();return;}
  if(key==='h'&&this.inShop){e.preventDefault();this.openHomeMenu();return;}
  if(key==='m'){e.preventDefault();this.updateHUD();this.ui.toggleMap();return;}
  if(key==='i'){this.ui.toggleInventory(this.inventory.data);return;}
  if(key==='c'){this.ui.toggleCrafting(this.inventory.data,false);return;}
  if(key==='b'){this.ui.toast('Construa na sua propriedade. As lojas da vila vendem materiais.');return;}
  if(this.paused)return;
  if(key==='g'&&this.rope?.escorting){e.preventDefault();const m=this.rope.release();if(m)this.ui.toast(m);this.persist();this.updateHUD();return;}
  if(key==='e'){e.preventDefault();this.interact();}
  else if(e.key==='+'||e.key==='=')this.changeCameraZoom(1);
  else if(e.key==='-'||e.key==='_')this.changeCameraZoom(-1);
  else if(e.key==='Home')this.changeCameraZoom(0);
  else if(e.key>='1'&&e.key<='9')this.ui.activateSlot(Number(e.key)-1);
 }
 private wheel=(_p:unknown,_objects:unknown,_dx:number,dy:number):void=>{if(!this.paused&&!this.shop?.isOpen)this.changeCameraZoom(dy<0?1:-1);};
 /** Morador novo (casinha reformada) com a porta perto do jogador. */
 private residentNear(){if(this.inShop)return;return NEW_RESIDENTS.find(r=>projectDone(this.state,r.project)&&Math.hypot(this.player.x-residentDoor(r).x,this.player.y-residentDoor(r).y)<52);}
 private openResident(r:NewResident):void{
  this.state.inventory={...this.inventory.data};
  this.ui.showServiceList(r.role.toUpperCase(),r.sign,r.greeting,()=>listVillageServices(r.id,{...this.state,inventory:{...this.inventory.data}}),id=>{const res=this.runService(id);this.updateHUD();return res;});
 }
 /** Placas provisórias das casinhas reformadas. */
 private drawResidentSigns():void{for(const r of NEW_RESIDENTS){if(!projectDone(this.state,r.project))continue;const p=residentDoor(r),g=this.add.graphics().setDepth(p.y-2);
  g.fillStyle(0x4a3220).fillRect(p.x+34,p.y-34,4,30);g.fillStyle(0x7a5232).fillRect(p.x+14,p.y-44,44,16);g.fillStyle(0xe8d6a8).fillRect(p.x+17,p.y-41,38,10);
  const label=this.add.text(p.x+36,p.y-36,r.id==='lucia'?'PADARIA':'VETERINÁRIO',{fontFamily:'Georgia, serif',fontSize:'6px',color:'#3a2a1a'}).setOrigin(.5).setDepth(p.y-1).setResolution(3);
  this.events.once('shutdown',()=>{g.destroy();label.destroy();});}}
 /** Com um animal na corda, só a saída para a propriedade fica aberta. */
 private ropeBlocks():boolean{if(!this.rope?.escorting)return false;this.ui.toast('Leve o animal pela estrada a oeste até a propriedade. G solta a corda.');return true;}
 private enterCityForest(resume?:VillageStart['resumeCityForest']):void{
  if(this.leaving||this.inShop||!resume&&this.ropeBlocks())return;
  // Ponte nova (obra do Vale): dá para ir direto às Ruínas.
  if(!resume&&projectDone(this.state,'vale-ponte')&&!this.ui.isModalOpen()){this.ui.chooseOption('A PONTE NOVA','Para onde?','A ponte nova leva direto às Ruínas, sem atravessar a Floresta da Cidade.',[{label:'Floresta da Cidade',run:()=>this.goNorth()},{label:'Ruínas, pela ponte',run:()=>{delete this.state.ruinsPosition;if(this.persist())this.goNorth('ruins');}}]);return;}
  this.goNorth(resume);
 }
 private goNorth(resume?:VillageStart['resumeCityForest']):void{
  if(this.leaving||this.inShop)return;
  if(!resume&&!this.persist())return;
  this.leaving=true;const updated=structuredClone(this.state),ui=this.ui,onReturn=this.onReturn;
  if(resume)updated.activeArea=resume;
  this.input.keyboard?.resetKeys();this.cameras.main.fadeOut(SCENE_FADE_MS);
  this.time.delayedCall(SCENE_FADE_MS,()=>this.scene.start('AcessoCidade',{save:updated,ui,onReturn:(save:SaveData,title=false)=>{
   if(title||save.activeArea==='property')onReturn(save,title);else this.scene.start('Vila',{save,ui,onReturn});
  }}));
 }
 private enterOrchard(resume=false):void {
  if(this.leaving||this.inShop||!resume&&this.ropeBlocks())return;
  const save=structuredClone(this.snapshotState()),ui=this.ui,onReturn=this.onReturn;
  save.activeArea='orchard';
  if(!resume)delete save.orchardPosition;
  if(!saveGame(save)){this.ui.toast('Não foi possível salvar. A passagem foi cancelada.');return;}
  this.leaving=true;
  this.input.keyboard?.resetKeys();this.cameras.main.fadeOut(SCENE_FADE_MS);
  this.time.delayedCall(SCENE_FADE_MS,()=>this.scene.start('Pomar',{save,ui,onReturn:(updated:SaveData,title=false)=>{
   if(title)onReturn(updated,true);
   else this.scene.start('Vila',{save:updated,ui,onReturn} satisfies VillageStart);
  }}));
 }
 private leave(title=false):void {
  if(this.leaving)return;
  if(!title&&this.rope?.escorting&&!this.rope.canLeave(this.player)){this.ui.toast('Espere o animal chegar perto antes de atravessar.');return;}
  this.persist();this.leaving=true;
  if(!title&&this.state.animalEscort)transferEscortTo(this.state,'property',{x:92.5*32,y:52.5*32});
  if(!title){this.state.activeArea='property';this.state.player={...this.state.player,x:93.5*32,y:52.5*32,direction:'left'};delete this.state.villagePosition;delete this.state.blacksmithInterior;delete this.state.merchantInterior;}
  saveGame(this.state);this.cameras.main.fadeOut(SCENE_FADE_MS);
  this.time.delayedCall(SCENE_FADE_MS,()=>{const state=structuredClone(this.state);this.scene.stop();this.onReturn(state,title);});
 }
 update(time:number,ms:number):void {
  if(!this.player)return;this.festivalDecor?.update(this.state.day,this.inShop);this.daylight.update(this.state.time,this.inShop,this.state.day);this.world.update(time,this.inShop?undefined:this.player);this.world.updateLighting(this.state.time);
  if(this.paused||this.leaving||this.changingRoom||this.shop?.isOpen||this.ui.isModalOpen()||document.hidden){
   let synced=false;
   if(!this.leaving)for(const [id,routine] of this.routines)if(this.syncRemoteRoutine(id,routine))synced=true;
   if(synced)this.refreshResidentVisibility();
   return;
  }
  const delta=Math.min(ms/1000,.1),previous={x:this.player.x,y:this.player.y};this.player.applyVigor(this.state);this.player.keepDry=!!this.rope?.escorting;this.player.update(delta,this.movementBlocked,this.movementBlockedPoint,true,this.swimmingPoint,this.allowPierStep);if(!this.inShop)this.rope?.update(delta,this.player);this.world.millRunning=projectDone(this.state,'vale-moinho');this.hens?.update(delta,this.player,this.state.time,this.inShop);
  if(this.inShop)this.centerInteriorCamera();
  if(this.inCommunity&&this.communityPassage.update(previous,this.player,COMMUNITY_ROOM_EXIT)){this.changeCommunityRoom(false);return;}
  if(!this.inCommunity&&!this.merchantRoom&&this.homePassage.update(previous,this.player,this.inBlacksmith?smithDoor(this.smithLayout):BLACKSMITH_DOOR)){this.changeBlacksmithRoom();return;}
  if(this.merchantRoom){if(this.merchantPassage.update(previous,this.player,MERCHANT_ROOM_EXIT)){this.changeMerchantRoom();return;}}
  else if(!this.inShop){const near=VILLAGE_NPCS.find(n=>n.id!=='bento'&&Math.hypot(this.player.x-merchantDoor(n.id).x,this.player.y-merchantDoor(n.id).y)<80);if(near){if(this.merchantPassage.update(previous,this.player,merchantDoor(near.id))){this.changeMerchantRoom(near.id);return;}}else this.merchantPassage.reset();}
  if(!this.inShop&&!this.player.isSwimming&&this.orchardPassage.update(previous,this.player,VILLAGE_ORCHARD_EXIT,VILLAGE_ORCHARD_RETURN)){this.enterOrchard();return;}
  if(!this.inShop&&this.northPassage.update(previous,this.player,VILLAGE_NORTH_GATE,VILLAGE_NORTH_ARRIVAL)){this.enterCityForest();return;}
  if(!this.inShop&&this.exitPassage.update(previous,this.player,this.world.exit(),this.world.entry())){this.leave();return;}
  this.farming.update(delta,this.state.day);Object.assign(this.state,advanceClock(this.state,delta*GAME_MINUTES_PER_SECOND));
  for(const tree of this.world.trees)tree.setAlpha(this.player.y<tree.y&&Math.abs(this.player.x-tree.x)<tree.displayWidth*.4&&this.player.y>tree.y-tree.displayHeight*.85?.42:1);
  this.state.crops=this.farming.crops;advanceSurvivorCamp(this.state,delta);
  this.updateDailyRoutines(delta);
  if(this.guide&&!this.inShop){const guide=this.guide,npc=this.villagers.find(n=>n.data.id===guide.owner)!;
   const blocked=(x:number,y:number)=>this.world.isBlocked(x,y)||this.villagers.some(n=>n!==npc&&n.sprite.visible&&Math.floor(n.sprite.x/32)===x&&Math.floor(n.sprite.y/32)===y);
   const step=guide.step(delta,npc.sprite,this.player,blocked);let x=step.x,y=step.y;
   if(actorsOverlap(step,this.player)){x=npc.sprite.x;y=npc.sprite.y;step.phase=0;}

   npc.sprite.setPosition(x,y).setDepth(y).setFrame(characterFrame(step.waiting?directionFromVector(this.player.x-x,this.player.y-y):step.direction,npc.frames?step.phase:0,npc.frames));
   if(guide.owner==='bento')Object.assign(this.bentoRoutine.state,{x,y,direction:step.direction});else Object.assign(this.residents.get(guide.owner)!,{x,y,direction:step.direction});
   if(dailyMerchant(guide.owner))Object.assign(this.routines.get(guide.owner)!.state,{x,y,direction:step.direction});
  }
  this.refreshResidentVisibility();

  this.bentoTravelView?.update();
  this.hudElapsed+=delta;if(this.hudElapsed>.1){this.updateHUD();this.hudElapsed=0;}
  this.elapsed+=delta;if(this.elapsed>5){this.persist();this.elapsed=0;}
 }
}
