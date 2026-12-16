import {blockExhausted} from '../systems/food-effects';
import {ForestWaterfowl} from '../forest-waterfowl';
import {blockMountedEntry,CAMP_MOUNTED_MESSAGE} from '../riding-guard';
import {createGroundRuntime,resourceGroundSink} from '../systems/ground-items';
import {createMineMissionRuntime} from '../systems/mine-missions';
import {bentoSceneWriter} from '../systems/bento-commit';
import {communityReady} from '../systems/community-center';
import {equipWorldSword} from '../systems/world-sword';
import {SurvivorResidentsView} from '../survivor-residents-view';
import {FOREST_SWAMP_EXIT,FOREST_SWAMP_RETURN} from '../data/swamp';
import {ropeBack} from '../data/wild-animals';
import {FOREST_CAMP_EXIT,FOREST_CAMP_RETURN,campApproachDistance} from '../data/forest-camp-access';
import {createFishingCast} from '../fishing-cast';
import {setupTreeWind} from '../tree-wind';
import { advanceBackgroundVillage } from '../systems/village-background';
import {preloadPetArt} from "../dungeons/pet-sprites";
import {installWorldCompanion} from "../dungeons/world-pet-controller";
import {naturalPlantGround} from '../systems/tree-avoidance';
import {treeGroundClear} from '../systems/tree-ground';
import {toolCondition,spendDurability,toolWork,notifyReadyOrders} from '../systems/economy';
import {markMinerals} from '../economy-visuals';
import {useConsumable} from '../systems/consumables';
import {fishAtBank} from '../fishing-ui';
import {updateVillageEquipment} from '../village-equipment';
import {treeTiles} from '../systems/tree-avoidance';
import { Daylight } from '../daylight';
import {AnimalPopulation} from '../animals';
import {startAnimalEscort,releaseAnimalEscort,transferAnimalEscort} from '../systems/animals';
import {sampleWaterDepth} from '../swimming/config';
import {ResourceLifecycle} from '../resource-lifecycle';
import {Resources,RESOURCE_DEFINITIONS} from '../systems/resources';
import {Inventory} from '../systems/inventory';
import {craft} from '../systems/crafting';
import {ToolUse,ToolSwing} from '../systems/tool-use';
import { readyGatherCopy, gatherCopyStillReady, type GatherAction } from '../systems/tool-gather';
import {ToolVisual} from '../tool-visual';
import type {ResourceNode} from '../types';
import type {MapEditorScene} from './MapEditorScene';
import {ForestWorld} from '../forest-world';
import {MapExitPassage,SCENE_FADE_MS} from '../systems/map-transition';
import {DEVELOPMENT_TOOLS} from '../development-tools';
import { emptyQuickbar } from '../systems/quickbar';
import { MapEditor } from '../map-editor';
import Phaser from 'phaser';
import { Player,PLAYER_SPEED } from '../player';
import type { SaveData, Tool } from '../types';
import type { GameUI } from '../ui';
import { saveGame } from '../systems/save';
import { advanceClock, GAME_MINUTES_PER_SECOND } from '../systems/clock';
import { Farming } from '../systems/farming';
import { directionFromVector, directionVector, workDirection } from '../character-directions';
import { setupAnimalArt } from '../forest-art';
import { FOREST_ANIMALS, FOREST_ENTRY, ANIMAL_NAMES,forestPathDistance } from '../data/ancient-forest';
import { domesticAnimal } from '../data/domestic-animals';
import { gameAudio } from '../audio';
import { loadCameraZoom, saveCameraZoom, stepCameraZoom } from '../camera-zoom';

export interface ForestStart { save: SaveData; ui: GameUI; onReturn: (save: SaveData, title?: boolean) => void }
type ForestGather = GatherAction<'sickle'> & { nodes: ResourceNode[] };

export class ForestScene extends Phaser.Scene {
 private groundRuntime=createGroundRuntime(()=>this.snapshotState(),saveGame,()=>this.state,()=>this.state.inventory,()=>this.player,()=>'forest',(x,y)=>this.movementBlockedAt(Math.floor(x/32),Math.floor(y/32))||this.world.waterPointAt(x,y),()=>!this.paused&&!this.leaving&&!this.ui.isModalOpen()&&!document.hidden,()=>{this.updateHUD();});
 getGroundItemRuntime(){return this.player?this.groundRuntime:undefined;}
 private mineMissionRuntime=createMineMissionRuntime(()=>this.snapshotState(),saveGame,()=>this.state,()=>this.player);
 getMineMissionRuntime=()=>this.mineMissionRuntime;
 private bentoWorkRuntime={missions:this.mineMissionRuntime,write:bentoSceneWriter(()=>this.snapshotState(),saveGame)};
  private state!: SaveData;
 getFishingState():SaveData { return this.state; }
  private daylight!: Daylight;
  private resources!:Resources;
  private resourceLifecycle?:ResourceLifecycle;
  private toolUse=new ToolUse();
  private gather=new ToolSwing<ForestGather>();
  private get toolBusy(): boolean { return this.toolUse.active || this.gather.active; }

  private cancelToolActions(): void {
    this.toolUse.cancel();
    this.gather.cancel();
  }
  private toolVisual?:ToolVisual;
  private player!: Player;
  private farming!: Farming;
  private onReturn!: ForestStart['onReturn'];
  private ui!:GameUI;
  private world!:ForestWorld;
  private get trees(){return this.world.trees;}
  private wildlife?:AnimalPopulation;
  private waterfowl?:ForestWaterfowl;
  private get animals(){return this.wildlife?.animals??[];}
  private paused=false;
  private leaving=false;
  private readonly exitPassage=new MapExitPassage();
  private exitWarningShown=false;
  private campPassage=new MapExitPassage();
  private swampPassage=new MapExitPassage();
  private zoom=1;
  private elapsed=0;
  private hudElapsed=0;
  get mapEditor():MapEditor|undefined{return this.scene.isActive('Editor')?(this.scene.get('Editor') as MapEditorScene).editor:undefined;}
  private get solid(){return this.world.solid;}
  private get edits(){return this.world.edits;}
  private movementBlockedAt=(x:number,y:number):boolean=>x<1||y<1||x>=95||y>=71||!communityReady(this.state)&&x>=33&&x<=37&&y>=5&&y<=6||this.solid.has(`${x},${y}`)||!!this.helpers?.blocked((x+.5)*32,(y+.5)*32);
  private waterContains=(x:number,y:number):boolean=>this.world.waterPointAt(x,y);
  private swimmingPoint=(x:number,y:number):number=>sampleWaterDepth(this.waterContains,x,y);
  private entry(){return this.edits?.points?.entry??FOREST_ENTRY;}
  private exit(){return this.edits?.points?.exit??{x:48,y:69};}
  private helpers?:SurvivorResidentsView;
  constructor(){super('Floresta');}
  preload():void{preloadPetArt(this);}

  create(data:ForestStart):void {
  gameAudio.setScene('game');
    setupTreeWind(this);
    this.exitPassage.reset();this.campPassage.reset();this.swampPassage.reset();this.exitWarningShown=false;
    this.ui=data.ui;this.state=structuredClone(data.save);const restoreSwamp=data.save.activeArea==='swamp';const restoreCamp=data.save.activeArea==='survivorCamp'&&communityReady(data.save);this.state.activeArea='forest';this.onReturn=data.onReturn;
    this.paused=false;this.leaving=false;this.elapsed=0;this.hudElapsed=0;this.wildlife?.destroy();this.wildlife=undefined;
    this.zoom=loadCameraZoom();this.farming=new Farming(this.state.crops,this.state.preparedSoil,this.state.farmingProgress,this.state.restoredFarmSoil);setupAnimalArt(this);
    this.world=new ForestWorld(this);
    this.world.depleted=new Set(this.state.depletedResources);this.world.rebuildEnvironment(this.state.forestMapEdits);
    this.resources=new Resources(this.state.resourceProgress);this.cancelToolActions();this.toolVisual=new ToolVisual(this,this.state.profile);
    const p=this.state.forestPosition;
    const valid=p&&!this.movementBlockedAt(Math.floor(p.x/32),Math.floor(p.y/32));
    this.player=new Player(this,this.state.profile,valid?p.x:(this.entry().x+.5)*32,valid?p.y:(this.entry().y+.5)*32,'forest-player');
    this.player.facing=directionVector(valid?p.direction??'up':'up');this.player.update(0,this.movementBlockedAt,undefined,true,this.swimmingPoint);

    this.resetNaturalResources();this.rebuildAnimals();
    this.helpers?.destroy();this.helpers=new SurvivorResidentsView(this,()=>({save:this.state,area:'forest',player:this.player,visible:true,blocked:this.world.isBlocked}),this.ui,()=>this.updateHUD());
    this.daylight=new Daylight(this,3072,2304);this.daylight.update(this.state.time,false,this.state.day);
    this.cameras.main.setBounds(0,0,3072,2304);this.applyCamera();this.cameras.main.fadeIn(SCENE_FADE_MS);
    document.querySelector<HTMLElement>('#ui')!.style.display='';this.ui.setQuickbar(this.state.quickbar??emptyQuickbar());this.ui.showHUD('forest');this.updateHUD();
    this.input.keyboard!.on('keydown',this.key,this);this.input.on('wheel',this.wheel,this);
    this.scale.on('resize',this.applyCamera,this);
    window.addEventListener('pagehide',this.save);window.addEventListener('beforeunload',this.save);window.addEventListener('blur',this.blur);
    document.addEventListener('visibilitychange',this.visibility);
    this.events.once('shutdown',()=>{this.daylight?.destroy();this.wildlife?.destroy();this.wildlife=undefined;this.waterfowl?.destroy();this.waterfowl=undefined;this.input.keyboard?.off('keydown',this.key,this);this.input.off('wheel',this.wheel,this);this.scale.off('resize',this.applyCamera,this);window.removeEventListener('pagehide',this.save);window.removeEventListener('beforeunload',this.save);window.removeEventListener('blur',this.blur);document.removeEventListener('visibilitychange',this.visibility);});
    installWorldCompanion(
      this,
      () => ({
        save: this.state,
        player: this.player,
        area: "forest",
        space: "outdoors",
        blockedPoint: (x, y) =>
          this.movementBlockedAt(Math.floor(x / 32), Math.floor(y / 32)) ||
          this.world.waterPointAt(x, y),
        enabled: true,
        canMove:
          !this.paused &&
          !this.leaving &&
          !this.mapEditor &&
          !this.ui.isModalOpen() &&
          !document.hidden,
      }),
      this.ui,
      () => this.persist(),
    );
    const unlocked=communityReady(this.state);
    for(const o of this.children.list)if(o.getData('camp-footprints'))(o as Phaser.GameObjects.Graphics).setVisible(unlocked);
    if(!unlocked){
      for(const x of [1080,1120,1160,1200])this.add.image(x,215,'asset-new-branches').setOrigin(.5,1).setDisplaySize(54,34).setDepth(215);
      this.add.text(1136,162,'Passagem fechada\nRepare o centro comunitário da vila',{fontSize:'12px',fontFamily:'Georgia',color:'#efe2bd',backgroundColor:'#243b2bd9',padding:{x:8,y:6},align:'center'}).setOrigin(.5).setDepth(230);
    }
    if(restoreSwamp){this.enterSwamp();return;}
    if(restoreCamp){this.enterSurvivorCamp();return;}
    this.save();
  }
  openMapEditor():void {
    if(!DEVELOPMENT_TOOLS)return;
    if(this.state.animalEscort){this.ui.toast('Leve o animal à propriedade ou solte a corda com G antes de editar.');return;}
    if(this.mapEditor||this.leaving)return;
    this.cancelToolActions();this.toolVisual?.hide();this.save();const original=structuredClone(this.state);this.paused=true;this.ui.showMapEditorMode();this.player.setVisible(false);this.input.keyboard?.resetKeys();
    this.scene.setVisible(false);this.scene.pause();this.scene.launch('Editor',{save:original,area:'forest',onClose:(updated:SaveData|undefined,area:'property'|'forest')=>{
      this.scene.resume();this.scene.setVisible(true);this.state=updated??original;this.world.depleted=new Set(this.state.depletedResources);this.world.rebuildEnvironment(this.state.forestMapEdits);this.resetNaturalResources();this.rebuildAnimals();this.farming=new Farming(this.state.crops,this.state.preparedSoil,this.state.farmingProgress,this.state.restoredFarmSoil);this.paused=false;
      if(this.movementBlockedAt(Math.floor(this.player.x/32),Math.floor(this.player.y/32))){this.player.x=(this.entry().x+.5)*32;this.player.y=(this.entry().y+.5)*32;}
      this.player.setVisible(true);this.ui.showHUD('forest');this.applyCamera();this.updateHUD();this.input.keyboard?.resetKeys();
      if(updated){this.save();if(area==='property')this.leave();}
    }});
  }
  private animalBlocked=(x:number,y:number):boolean=>this.movementBlockedAt(x,y)||this.waterContains(x*32+16,y*32+16);
  private allowLeashMovement=(x:number,y:number):boolean=>this.wildlife?.allowsPlayerCenter(x,y,this.player)??true;
  private rebuildAnimals():void {this.waterfowl?.destroy();this.waterfowl=new ForestWaterfowl(this,this.world.waterPointAt,(x,y)=>this.world.solid.has(`${Math.floor(x/32)},${Math.floor(y/32)}`));this.wildlife?.destroy();this.wildlife=new AnimalPopulation(this,this.state,'forest',this.animalBlocked,PLAYER_SPEED,()=>treeTiles(this.world.resources));}
  private releaseRope():void {
    if(!this.state.animalEscort)return;
    // Solto longe de casa: corre de volta pela descida do Pântano (preview.48).
    const home=ropeBack(this.state.animalEscort.id,'forest')==='swamp'&&this.wildlife?.runHome({x:(FOREST_SWAMP_EXIT.x+.5)*32,y:(FOREST_SWAMP_EXIT.y+.5)*32});
    if(releaseAnimalEscort(this.state)){this.ui.toast(home?'Animal solto. Ele corre de volta para o Pântano, e a corda voltou para você.':'Animal solto. A corda voltou para você.');this.updateHUD();this.save();}
    else this.ui.toast('Não foi possível guardar a corda.');
  }
  private resetNaturalResources():void {
    this.resourceLifecycle=new ResourceLifecycle(this.state,'forest',this.world,(x,y)=>!this.world.isBlocked(x,y)&&!this.world.resourceAt(x,y)&&Math.hypot(x-this.player.x/32,y-this.player.y/32)>3&&[this.entry(),this.exit(),...FOREST_ANIMALS].every(p=>Math.hypot(x-p.x,y-p.y)>3)&&this.animals.every(a=>Math.hypot(x-a.x/32,y-a.y/32)>2));
    this.resources=new Resources(this.state.resourceProgress);
  }
  private nearestResource():ResourceNode|undefined {return this.world.resources.filter(n=>Math.hypot(n.x*32+16-this.player.x,n.y*32+16-this.player.y)<68).sort((a,b)=>Math.hypot(a.x*32+16-this.player.x,a.y*32+16-this.player.y)-Math.hypot(b.x*32+16-this.player.x,b.y*32+16-this.player.y))[0];}
  private applyCamera():void {
    if(!this.player||this.mapEditor)return;
    this.cameras.main.setBounds(0,0,3072,2304).setZoom(2*this.zoom).startFollow(this.player,false,1,1);
    this.cameras.main.centerOn(this.player.x,this.player.y);
  }
  setPaused(paused:boolean):void {
    if(paused){this.cancelToolActions();this.toolVisual?.hide();}
    this.paused=paused;this.input.keyboard?.resetKeys();this.ui.updateCameraZoom(this.zoom,!paused&&!this.mapEditor);
    if(paused)this.save();
  }
  selectTool(tool:Tool):void {if(this.player.isSwimming)return;if((tool==='pickaxe'||tool==='hatchet'||tool==='hoe')&&this.state.inventory[tool]<1){this.ui.toast('Fabrique essa ferramenta na propriedade.');return;}this.cancelToolActions();this.toolVisual?.hide();this.state.equippedTool=tool;this.updateHUD();}
  persist():boolean {return this.save();}
  craftRecipe(id:string):void {
    if(!this.ui.isCraftingOpen())return;
    if(id!=='cord'&&!this.state.villageProgress?.recipes.includes(id)){this.ui.toast('Volte à propriedade para fabricar esse item.');return;}
    const inventory=new Inventory(this.state.inventory),result=craft(id,inventory,false,this.state.villageProgress);
    if(result.ok){Object.assign(this.state.inventory,inventory.data);gameAudio.play('craft');this.updateHUD();this.save();}
    this.ui.toast(result.message);this.ui.refreshCrafting(this.state.inventory,false);
  }
  mainMenu():void {this.ui.closeModal();this.leave(true);}
  changeCameraZoom(direction:-1|0|1):void {
    if(this.paused||this.mapEditor||this.leaving)return;
    this.zoom=stepCameraZoom(this.zoom,direction);saveCameraZoom(this.zoom);this.applyCamera();this.ui.updateCameraZoom(this.zoom,true,true);
  }
  async useVillageItem(item:import('../types').ItemId):Promise<void>{
    if(this.paused||this.leaving||this.mapEditor||this.ui.isModalOpen()||document.hidden||this.player.isSwimming||this.toolBusy)return;
    if (item === 'sickle') { this.startGather(); return; }
    this.state.inventory={...this.state.inventory};
    if(item==='sword'){const result=equipWorldSword(this.state,this.state.worldWeapon!=='sword',saveGame);this.ui.toast(result.message);this.updateHUD();return;}this.state.crops=this.farming.crops.map(c=>({...c}));
    const planting=item==='oakSeed'||item==='pineSeed';
    const point={x:Math.floor(this.player.x/32+this.player.facing.x),y:Math.floor(this.player.y/32+this.player.facing.y)};
    const water=(x:number,y:number)=>this.world.waterPointAt(x,y);
    const near=Array.from({length:7},(_,a)=>a-3).some(dx=>Array.from({length:7},(_,a)=>a-3).some(dy=>water(this.player.x+dx*16,this.player.y+dy*16)));
    // O aspersor funciona em qualquer lugar da propriedade (preview.42: sem precisar de água por perto).
    if(item==='fishingRod'||item==='net'){
      if(this.player.isSwimming||!near){this.ui.toast('Fique em terra firme, perto da água, para pescar.');return;}
      this.setPaused(true);const message=await fishAtBank(this.state,item==='net',()=>this.updateHUD(),createFishingCast(this,this.player,(x,y)=>this.swimmingPoint(x,y)>0,(x,y)=>!this.movementBlockedAt(Math.floor(x/32),Math.floor(y/32)),item==='net'));this.setPaused(false);this.ui.toast(message);
    }else{const result=useConsumable(this.state,item,point,(x,y)=>this.world.isBlocked(x,y)||planting&&(!treeGroundClear(x,y,this.world.waterPointAt)||!naturalPlantGround(this.state.forestMapEdits?.terrain[`${x},${y}`])||forestPathDistance(x,y)<2||!!this.world.resourceAt(x,y)||this.world.resources.some(n=>n.kind==='standingTree'&&Math.hypot(n.x-x,n.y-y)<2)));if(result.ok){if(planting)this.resourceLifecycle?.tick(true);this.farming=new Farming(this.state.crops,this.state.preparedSoil,this.state.farmingProgress,this.state.restoredFarmSoil);this.persist();}this.ui.toast(result.message);}
    this.updateHUD();
  }

  captureMap():Promise<string> {
    this.updateHUD();
    const texture=this.make.renderTexture({width:960,height:720},false);texture.camera.setZoom(960/3072).setScroll(0,0).setOrigin(0,0);
    this.children.depthSort();texture.draw(this.children.list.filter(o=>!this.daylight.contains(o)&&o!==this.player.sprite&&'visible' in o&&o.visible));
    return new Promise(resolve=>texture.snapshot(image=>{const url=image instanceof HTMLImageElement?image.src:'';texture.destroy();resolve(url);}));
  }
  private updateHUD():void {
  this.state.crops=this.farming.crops;updateVillageEquipment(this,this.state,this.player);notifyReadyOrders(this.state,m=>this.ui.toast(m));markMinerals(this,this.world.resources);
    const swampNear=this.player.y>(FOREST_SWAMP_RETURN.y-2)*32&&Math.abs(this.player.x-(FOREST_SWAMP_EXIT.x+.5)*32)<80;
    const campNear=campApproachDistance(this.player.x,this.player.y)<50&&this.player.y<240;
    const nearest=this.nearest(),info=nearest&&domesticAnimal(nearest.id),node=this.nearestResource();
    this.ui.updateHUD({itemQuality:this.state.itemQuality,worldWeapon:this.state.worldWeapon,toolConditions:this.state.economy6?.tools,learnedRecipes:this.state.villageProgress?.recipes??[],vigor:this.state.villageProgress?.vigor??100,area:'forest',coins:this.state.villageEconomy?.coins??0,inHome:false,swimming:this.player.isSwimming,name:this.state.profile.name,day:this.state.day,time:this.state.time,
      inventory:this.state.inventory,tool:this.state.equippedTool??'hand',wateringCan:!!this.state.homeSupplies?.wateringCan,wateringCanWater:this.state.wateringCanWater??0,
      playerTile:{x:this.player.x/32,y:this.player.y/32},interactionKey:campNear||swampNear?null:this.nearExit()?null:this.state.animalEscort?'G':'E',prompt:this.helpers?.nearest()?`Conversar com ${this.helpers.nearest()!.name} · pedir ajuda`:swampNear?'Pântano ao sul':campNear?(communityReady(this.state)?'Pegadas seguem para o norte':'Repare o centro comunitário da vila para abrir esta passagem'):this.player.isSwimming?'Nadar · siga até a margem para sair':this.nearExit()?this.state.animalEscort?'Siga pela placa para levar o animal à propriedade':'Siga a seta e ultrapasse a placa para continuar':this.state.animalEscort?'Conduzindo animal · siga até a saída · soltar corda':info?'Prender '+ANIMAL_NAMES[info.kind].toLowerCase()+' com corda':node?`${RESOURCE_DEFINITIONS[node.kind].label} · ${RESOURCE_DEFINITIONS[node.kind].tool==='pickaxe'?'use a picareta':RESOURCE_DEFINITIONS[node.kind].tool==='hatchet'?'use a machadinha':'recolher'}`:'Explorar a floresta',
      location:'Floresta Antiga',harvests:this.state.inventory.turnip,metLia:this.state.metLia,nearWorkbench:false,sheltered:false,shelterReason:'',resourceProgress:'',farmingProgress:this.farming.progress,progress:this.state.progress});
    this.ui.updateCameraZoom(this.zoom,!this.paused&&!this.mapEditor);
  }
  private key(e:KeyboardEvent):void {
    if(e.repeat||this.mapEditor)return;
    const target=e.target;if(e.key!=='Escape'&&target instanceof HTMLElement&&target.matches('input,textarea,select,[contenteditable="true"]'))return;
    const key=e.key.toLowerCase();
    if(DEVELOPMENT_TOOLS&&e.key==='F2'){e.preventDefault();this.openMapEditor();return;}
    if(e.key==='Escape'){e.preventDefault();if(!this.ui.dismissTopToolbar())this.ui.togglePause();return;}
    if(key==='m'){e.preventDefault();this.updateHUD();this.ui.toggleMap();return;}
    if(key==='g'&&!this.paused){e.preventDefault();this.releaseRope();return;}
    if(key==='i'){this.ui.toggleInventory(this.state.inventory);return;}
    if(key==='c'){this.ui.toggleCrafting(this.state.inventory,false);return;}
    if(key==='b'){this.ui.toggleBuilding(this.state.inventory,false);return;}
    if(this.paused)return;
    if(e.key>='1'&&e.key<='9')this.ui.activateSlot(Number(e.key)-1);
    if(e.key==='+'||e.key==='=')this.changeCameraZoom(1);
    else if(e.key==='-'||e.key==='_')this.changeCameraZoom(-1);
    else if(e.key==='Home')this.changeCameraZoom(0);
    else if(key==='e'){e.preventDefault();this.interact();}
  }
  private wheel=(_p:unknown,_objects:unknown,_dx:number,dy:number):void=>{if(!this.paused)this.changeCameraZoom(dy<0?1:-1);};
  private blur=():void=>{if(!this.paused){this.setPaused(true);this.ui.togglePause();}this.save();};
  private visibility=():void=>{if(document.hidden)this.blur();};
  private nearExit():boolean {const p=this.exit();return Math.abs(this.player.x-(p.x+.5)*32)<64&&Math.abs(this.player.y-(p.y+.5)*32)<32;}
  private nearest(){return this.wildlife?.nearest(this.player);}
  private interact():void {
  if(blockExhausted(this.state,this.ui))return;
    if(this.player.isSwimming||this.toolBusy)return;
    if(this.helpers?.interact())return;
    if(this.state.animalEscort){this.ui.toast('Conduza o animal até a propriedade. G solta a corda.');return;}
    if(this.state.equippedTool==='hoe'){this.ui.toast('Prepare sua horta na Propriedade Abandonada.');return;}
    const a=this.nearest();if(!a){
      const node=this.nearestResource();if(!node)return;const tool=this.state.equippedTool;
      if(RESOURCE_DEFINITIONS[node.kind].tool!=='hand'&&tool!==RESOURCE_DEFINITIONS[node.kind].tool){this.ui.toast('Equipe a ferramenta indicada.');return;}
      if(tool==='pickaxe'||tool==='hatchet'){
        if(this.state.inventory[tool]<1)return;
        this.player.facing={x:(node.x*32+16-this.player.x)/Math.max(1,Math.hypot(node.x*32+16-this.player.x,node.y*32+16-this.player.y)),y:(node.y*32+16-this.player.y)/Math.max(1,Math.hypot(node.x*32+16-this.player.x,node.y*32+16-this.player.y))};
        this.toolUse.start({tool,direction:directionFromVector(this.player.facing.x,this.player.facing.y),target:{...node}});
      }else this.hitResource(node,tool);
      return;
    }
    if(!startAnimalEscort(this.state,a.brain.snapshot())){this.ui.toast('Fabrique uma corda vegetal com 3 fibras (C) para conduzir o animal.');return;}
    this.cancelToolActions();this.toolVisual?.hide();gameAudio.play('pickup');
    this.ui.toast('Corda presa! Leve o animal até a propriedade. G para soltar.');this.updateHUD();this.save();
  }
  private fiberDistance(node: ResourceNode): number {
    return Math.hypot(node.x * 32 + 16 - this.player.x, node.y * 32 + 25 - this.player.y);
  }

  private startGather(): void {
    if (this.player.mounted) { this.ui.toast('Desça do cavalo para usar a foice.'); return; }
    const copy = readyGatherCopy(this.state, 'sickle');
    if (!copy) { this.ui.toast('A foice precisa ser fabricada ou reparada.'); return; }
    const nodes = this.world.resources
      .filter(node => node.kind === 'fiber' && this.fiberDistance(node) < 75 && !this.world.waterAt(node.x, node.y))
      .sort((a, b) => this.fiberDistance(a) - this.fiberDistance(b))
      .slice(0, toolWork(this.state, 'sickle'));
    if (!nodes.length) { this.ui.toast('Aproxime-se de uma planta coletável.'); return; }
    const direction = workDirection(nodes[0].x * 32 + 16 - this.player.x, nodes[0].y * 32 + 25 - this.player.y);
    this.player.facing = directionVector(direction);
    this.gather.start({ tool: 'sickle', nodes, direction, ...copy });
    this.updateToolVisual();
  }

  private applyGatherImpact(action: ForestGather): void {
    if (this.player.isSwimming || this.player.mounted || !gatherCopyStillReady(this.state, action)) return;
    const inventory = new Inventory(this.state.inventory);
    let done = false;
    for (const target of action.nodes) {
      const node = this.world.resourceAt(target.x, target.y);
      if (node?.id !== target.id || node.kind !== 'fiber' || this.world.waterAt(node.x, node.y) || this.fiberDistance(node) >= 75) continue;
      const result = this.resources.hit(node, 'hand', inventory, this.state, undefined, resourceGroundSink(this.state, 'forest', node));
      if (!result.depleted) continue;
      this.world.removeResource(node.id);
      if (!this.resourceLifecycle?.collected(node)) {
        this.state.depletedResources.push(node.id);
        this.world.depleted.add(node.id);
      }
      done = true;
    }
    if (done) {
      Object.assign(this.state.inventory, inventory.data);
      spendDurability(this.state, action.tool);
      this.state.resourceProgress = this.resources.progress;
      gameAudio.play('plant');
      this.save();
    }
    this.ui.toast(done ? 'Vegetação recolhida.' : 'Aproxime-se de uma planta coletável.');
    this.updateHUD();
  }

  private updateToolVisual(): void {
    const gather = this.gather.current;
    const active = this.toolUse.current;
    if (gather) this.toolVisual?.show(gather.tool, gather.direction, this.player.x, this.player.y, this.gather, gather.tier, this.player.sprite);
    else if (active && (active.tool === 'pickaxe' || active.tool === 'hatchet')) {
      this.toolVisual?.show(active.tool, active.direction, this.player.x, this.player.y, this.toolUse, toolCondition(this.state, active.tool).tier, this.player.sprite);
    } else this.toolVisual?.hide();
  }

  private hitResource(node:ResourceNode,tool:Tool):void {
    const inventory=new Inventory(this.state.inventory),result=this.resources.hit(node,tool,inventory,this.state,undefined,resourceGroundSink(this.state,'forest',node));
    if(result.ok){Object.assign(this.state.inventory,inventory.data);this.state.resourceProgress=this.resources.progress;if(result.depleted){this.world.removeResource(node.id);if(!this.resourceLifecycle?.collected(node)){this.state.depletedResources.push(node.id);this.world.depleted.add(node.id);}this.state.progress.collected ||=this.state.inventory.wood>0&&this.state.inventory.stone>0&&this.state.inventory.fiber>0;}
      gameAudio.play(tool==='pickaxe'?'stone':tool==='hatchet'?'wood':'pickup');}
    this.ui.toast(result.message);this.updateHUD();this.save();
  }
 private save=():boolean=>!!this.player&&!this.leaving&&!this.mapEditor&&saveGame(this.snapshotState());
  private snapshotState():SaveData{

    this.wildlife?.store();
    this.state.quickbar=this.ui.getQuickbar();
    this.state.forestPosition={x:this.player.x,y:this.player.y,direction:directionFromVector(this.player.facing.x,this.player.facing.y)};
    this.state.crops=this.farming.crops.map(c=>({...c}));return this.state;
  }
  private enterSwamp():void {
    if(this.leaving)return;
    this.swampPassage.reset();
    if(blockMountedEntry(this.player,this.ui))return;
    if(this.state.animalEscort){this.ui.toast('Solte a corda antes de entrar no Pântano.');return;}
    const next=structuredClone(this.snapshotState());
    next.activeArea='swamp';
    if(!saveGame(next)){this.ui.toast('Não foi possível salvar. A passagem foi cancelada.');return;}
    this.leaving=true;this.cancelToolActions();this.toolVisual?.hide();
    const ui=this.ui,onReturn=this.onReturn;
    this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{
      this.scene.start('Pantano',{save:next,ui,onReturn:(updated:SaveData,title=false)=>{
        if(title)onReturn(updated,true);
        else this.scene.start('Floresta',{save:updated,ui,onReturn});
      }});
    });
  }
  enterSurvivorCamp():void {
    if(blockMountedEntry(this.player,this.ui,performance.now(),CAMP_MOUNTED_MESSAGE)){this.campPassage.reset();return;}
    if(!communityReady(this.state)){this.ui.toast('Repare o centro comunitário da vila para abrir o acesso ao acampamento.');this.campPassage.reset();return;}
    if(this.leaving||this.state.animalEscort){if(this.state.animalEscort)this.ui.toast('Solte a corda ou leve o animal à propriedade antes de entrar no acampamento.');return;}
    this.save();this.leaving=true;this.cancelToolActions();this.toolVisual?.hide();const originalReturn=this.onReturn,ui=this.ui;
    this.state.activeArea='survivorCamp';saveGame(this.state);this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{const state=structuredClone(this.state);this.scene.stop();this.scene.start('Acampamento',{save:state,ui,onReturn:(updated:SaveData,title=false)=>{
      if(title){originalReturn(updated,true);return;}
      this.scene.start('Floresta',{save:updated,ui,onReturn:originalReturn});
    }});});
  }
  private leave(title=false):void {
    if(this.leaving)return;this.cancelToolActions();this.toolVisual?.hide();this.save();this.leaving=true;
    if(!title){this.state.activeArea='property';this.state.forestPosition=undefined;const entry=this.state.mapEdits?.points?.entry??{x:2,y:52};transferAnimalEscort(this.state,{x:(entry.x+.5)*32,y:(entry.y+.5)*32});}
    saveGame(this.state);this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{const save=structuredClone(this.state);this.scene.stop();this.onReturn(save,title);});
  }
  update(_time:number,ms:number):void {
    this.daylight?.update(this.state.time,false,this.state.day);
    if(!this.player||this.paused||this.leaving||this.mapEditor||this.ui.isModalOpen()||document.hidden){
      if(this.gather.active){this.gather.cancel();this.toolVisual?.hide();}
      return;
    }
    const previous={x:this.player.x,y:this.player.y};
    const delta=Math.min(ms/1000,.1);this.player.applyVigor(this.state);this.player.update(delta,this.movementBlockedAt,undefined,!this.toolBusy,this.swimmingPoint,this.allowLeashMovement);this.wildlife?.update(delta,this.player);this.waterfowl?.update(delta,this.player);this.farming.update(delta,this.state.day);if(this.player.isSwimming){this.state.equippedTool='hand';this.cancelToolActions();this.toolVisual?.hide();}
    if(!this.player.isSwimming&&this.exitPassage.update(previous,this.player,this.exit(),this.entry())){
      if(this.wildlife?.canLeave(this.player)??true){this.leave();return;}
      if(!this.exitWarningShown){this.ui.toast('Traga o animal para perto da saída.');this.exitWarningShown=true;}
    }else this.exitWarningShown=false;
    if(!this.player.isSwimming&&this.campPassage.update(previous,this.player,FOREST_CAMP_EXIT,FOREST_CAMP_RETURN)){this.enterSurvivorCamp();return;}
    if(!this.player.isSwimming&&this.swampPassage.update(previous,this.player,FOREST_SWAMP_EXIT,FOREST_SWAMP_RETURN)){this.enterSwamp();return;}
    const strike=this.toolUse.advance(delta);if(strike){const node=this.world.resourceAt(strike.target.x,strike.target.y);if(node?.id===strike.target.id&&!this.player.isSwimming)this.hitResource(node,strike.tool);}
    const gathered = this.gather.advance(delta);
    if (gathered) this.applyGatherImpact(gathered);
    this.updateToolVisual();
    Object.assign(this.state,advanceClock(this.state,delta*GAME_MINUTES_PER_SECOND));
    this.state.crops=this.farming.crops;advanceBackgroundVillage(this.state, delta,undefined,this.bentoWorkRuntime);
    this.trees.forEach(t=>t.setAlpha(this.player.y<t.y&&Math.abs(this.player.x-t.x)<t.displayWidth*.4&&this.player.y>t.y-t.displayHeight*.85?.42:1));
    this.resourceLifecycle?.tick();
    this.hudElapsed+=delta;if(this.hudElapsed>=.1){this.updateHUD();this.hudElapsed=0;}
    this.elapsed+=delta;
    if(this.elapsed>=5){this.save();this.elapsed=0;}
  }
}
