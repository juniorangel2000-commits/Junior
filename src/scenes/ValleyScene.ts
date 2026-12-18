import {isLanActive} from '../lan/persistence';
import {markMissionEvent} from '../systems/mission-checks';
import { findGreenhouseSpot, GREENHOUSE_FOOTPRINT, GREENHOUSE_FACADE, greenhouseDoorway, greenhouseLevel } from '../systems/greenhouse';
import {weatherForDay} from '../weather-model';
import {MachineView} from '../machine-view';
import {blockMountedEntry} from '../riding-guard';
import {mountProblem} from '../systems/horse-riding';
import {HORSE_ID} from '../systems/horse-taming';
import {DOMESTIC_ANIMALS} from '../data/domestic-animals';
import {animalTexture,animalFrame,animatedAnimal} from '../data/animal-art';
import {gainQuality} from '../systems/item-quality';
import {workbenchUpgrade,upgradeProblem} from '../systems/economy';
import type {CraftingRecipe} from '../data/recipes';
import {destroySceneChildren} from '../scene-children';
import {machinePointBlocked,machineReserved,nearMachine,machineHint,useMachineItem,interactMachine,type MachineRuntime,nearEmptyOven,loadOven,collectMachine} from '../systems/machines';
import {cropDefinition,cropFromSeed,cropStage} from '../data/crops';
import {nearFarmDoor} from '../systems/farm-interior';
import {FIELDS_ENTRY,PROPERTY_FIELDS_EXIT,propertyFieldsApproach} from '../data/open-fields';
import {createGroundRuntime,resourceGroundSink} from '../systems/ground-items';
import {FARM_BUILDINGS,isFarmTool,isLegacyHouseTool,type FarmKind} from '../data/farm-buildings';
import {createFarmRuntime,farmReserved,farmBlocked,farmPointBlocked,farmFootprint,farmPlacementReason,placeFarmBase,nearFarmSite} from '../systems/farm-construction';
import {FarmConstructionView} from '../farm-construction-view';
import {showFarmConstruction} from '../farm-construction-panel';
import {roadDistanceAt} from '../data/terrain-shape';
import {freeArrival} from '../systems/actor-arrival';
import {acknowledgeMineRescue,rescuePending,rescueDialogue} from '../systems/mine-rescue-state';
import {MineRescueView,preloadMineRescue} from '../mine-rescue-view';
import {BentoTravelView,preloadBentoTravel} from '../bento-travel-view';
import {registerBentoPropertyNavigation} from '../systems/bento-navigation';
import {createMineMissionRuntime} from '../systems/mine-missions';
import {bentoSceneWriter} from '../systems/bento-commit';
import {equipWorldSword} from '../systems/world-sword';
import {SurvivorResidentsView} from '../survivor-residents-view';
import {createFishingCast} from '../fishing-cast';
import {villageAccessUnlocked,invitationGateBlocked,VILLAGE_LOCK_MESSAGE} from '../systems/village-introduction';
import {drawCraftedBench} from '../woodwork-art';
import {prepareSceneAssets} from '../scene-asset-preparation';
import {getAmbientBirds} from '../ambient-birds';
import {createSavedGame} from '../systems/save-library';
import {initializePetShelter, shelterReserved, shelterUpgrade, deliverShelterMaterial} from '../systems/pet-shelter';
import {drawPetShelter, preloadPetShelter} from '../pet-shelter-art';
import { advanceBackgroundVillage } from '../systems/village-background';
import {preloadPetArt} from "../dungeons/pet-sprites";
import { hasNewGameOpening } from '../new-game-opening';
import {installWorldCompanion} from "../dungeons/world-pet-controller";
import {naturalPlantGround} from '../systems/tree-avoidance';
import {notifyReadyOrders} from '../systems/economy';
import {markMinerals} from '../economy-visuals';
import {toolCondition,spendDurability,toolWork,WATER_VIGOR_COST} from '../systems/economy';
import {syncToolInstances} from '../systems/tool-instances';
import {openBlacksmithPanel} from '../blacksmith-panel';
import {useConsumable} from '../systems/consumables';
import {fishAtBank} from '../fishing-ui';
import {updateVillageEquipment} from '../village-equipment';
import { gateLayout, gatePlacementLabel } from '../data/gates';
import { drawConnectedFence, drawGate } from '../fence-art';
import { fenceStage } from '../data/fences';
import {treeTiles} from '../systems/tree-avoidance';
import { Daylight } from '../daylight';
import {bridgeAllowsStep,bridgeAtPoint} from '../data/bridges';
import {AnimalPopulation} from '../animals';
import {startAnimalEscort,releaseAnimalEscort} from '../systems/animals';
import {sampleWaterDepth} from '../swimming/config';
import {ResourceLifecycle} from '../resource-lifecycle';
import type {MapEditorScene} from './MapEditorScene';
import {DoorwayPassage,MapExitPassage,SCENE_FADE_MS} from '../systems/map-transition';
import {DEVELOPMENT_TOOLS} from '../development-tools';
import { PROPERTY_FOREST_GATE } from '../data/ancient-forest';
import {PROPERTY_LAKE_EXIT,PROPERTY_LAKE_ENTRY,LAKE_PROPERTY_ENTRY} from '../data/fishing-lake';
import {PROPERTY_VILLAGE_ENTRY,PROPERTY_VILLAGE_EXIT} from '../data/property-village-gate';
import {PropertyVisit} from '../property-visit';
import {PropertySurvivorsView} from '../property-survivors-view';
import {VILLAGE_NPCS} from '../data/village';
import { setupAnimalArt } from '../forest-art';
import { WATER_CAPACITY } from '../data/watering-can';
import {WELL_BASE,nearPropertyWell,targetsPropertyWell,wellSiteTile} from '../data/property-well';
import {initializeHomestead,homesteadResourceReserved} from '../data/property-homestead';
import { gameAudio } from '../audio';
import Phaser from 'phaser';
import { Player,PLAYER_SPEED } from '../player';
import { createArt } from '../art';
import {markMobileLoading,clearMobileLoading,interruptedMobileLoading} from '../mobile-memory';
import { directionFromVector, directionVector, workDirection } from '../character-directions';
import { preloadVisualAssets } from '../visual-assets';
import { isPathTile, isBridgeTile, locationAt, getRegionAt } from '../data/regions';
import { createWorld, TILE, WORLD_WIDTH, WORLD_HEIGHT } from '../world';
import type { WorldView, ResourceNode } from '../world';
import { Inventory, ITEM_NAMES } from '../systems/inventory';
import { Farming, soilGroundReason, cropStatus, type SoilGround } from '../systems/farming';
import {cropSpriteLayout} from '../crop-layout';
import { drawPreparedSoil } from '../farming-art';
import { wideBench } from '../systems/building';
import { Building, BUILD_COSTS, BUILD_NAMES, BUILD_REQUIREMENTS, buildingFootprint, buildingLayer } from '../systems/building';
import { BLUEPRINT_COST, BLUEPRINT_LABEL, BLUEPRINT_SHELTER } from '../data/blueprints';
import { RECIPES } from '../data/recipes';
import { craft, canCraft } from '../systems/crafting';
import { Resources, RESOURCE_DEFINITIONS } from '../systems/resources';
import { detectShelter } from '../systems/shelter';
import type { ShelterInfo } from '../systems/shelter';
import { HOME_SUPPLIES, collectHomeSupply } from '../systems/home-supplies';
import { emptyQuickbar } from '../systems/quickbar';
import { createNewSave, hasSave, loadSave, saveGame, inspectSave, preserveInvalidSave } from '../systems/save';
import type { BuildingData, CharacterProfile, SaveData, Tool, TilePoint } from '../types';
import type { GameUI } from '../ui';
import type { TitleBackgroundMode } from '../title-screen';
import { titleCameraPose } from '../title-camera';
import { Home, HOME_ENTRANCE_WORLD, HOME_OUTDOOR_SPAWN, HOME_OUTDOOR_DOORWAY, homeExit, homeSpawn, homeInteriorDoorway } from '../systems/home';
import { playerHomeSize, hasBedroom } from '../systems/home-level';
import { projectsFinishedBetween } from '../systems/projects';
import { createHomeArt, drawHome } from '../home-art';
import { GAME_MINUTES_PER_SECOND, advanceClock, sleepUntilMorning } from '../systems/clock';
import { processAnimalProduction } from '../systems/animal-production';
import { cookDish } from '../systems/kitchen';
import { AdminAccess, grantAdminItem } from '../systems/admin';
import { AdminMenu } from '../admin-menu';
import type { HomeEditAction } from '../home-ui';
import {drawHouseWindowGlow} from '../house-sprites';
import { baseCameraZoom, homeFitsCamera, loadCameraZoom, saveCameraZoom, stepCameraZoom } from '../camera-zoom';
import { MapEditor } from '../map-editor';
import { ToolUse, ToolSwing, TOOL_USE_DURATION, type ToolStrike } from '../systems/tool-use';
import { readyGatherCopy, gatherCopyStillReady, type GatherAction } from '../systems/tool-gather';
import { ToolVisual } from '../tool-visual';
import { isAnimatedTool } from '../data/tool-art';

import {restoreVigor,spendVigor,BEDROOM_VIGOR,exhausted,blockExhausted} from '../systems/food-effects';
const DEFAULT_PROFILE: CharacterProfile = { name: 'Viajante', skin: '#d9a276', hairStyle: 'preso', hairColor: '#754323', outfit: '#638a9d' };

/** Arte das bancadas de 2 blocos e a largura na tela (2 blocos + uma sobra de 6 px). */
const WIDE_BENCH_ART={workbench:'asset-workbench-wide',constructionBench:'asset-construction-bench'} as const;
const WIDE_BENCH_WIDTH=70;
type PropertyGather =
  | (GatherAction<'shovel'> & { target: TilePoint })
  | (GatherAction<'sickle'> & { nodes: ResourceNode[] });

export class ValleyScene extends Phaser.Scene {
 private farmView?:FarmConstructionView;
 private farmRuntime=createFarmRuntime(()=>this.snapshotState(),saveGame,()=>this.state,()=>this.inventory.data,()=>this.player,(x,y)=>this.farmPlacementTileReason(x,y),()=>{this.farmView?.refresh();this.updateHUD();});
 private machineView?:MachineView;
 private machineRuntime:MachineRuntime={
  read:()=>this.state,snapshot:()=>this.snapshotState(),write:saveGame,
  apply:d=>{this.state.machines=d.machines;this.state.inventory=d.inventory;if(d.itemQuality)this.state.itemQuality=d.itemQuality;else delete this.state.itemQuality;Object.assign(this.inventory.data,d.inventory);this.updateHUD();},
  player:()=>this.player,space:()=>this.inHome?undefined:'property',bounds:()=>({width:WORLD_WIDTH*TILE,height:WORLD_HEIGHT*TILE}),
  blocked:(x,y)=>this.world.isSolidPoint(x,y)||farmPointBlocked(this.state,x,y)||this.building.isBlocked(Math.floor(x/TILE),Math.floor(y/TILE)),
  placement:(x,y)=>this.farmPlacementTileReason(x,y),actors:()=>[...(this.animals?.animals.filter(a=>a.sprite.visible)??[]),...(this.state.bentoTravel?.trip?.area==='property'?[this.state.bentoTravel.trip]:[])],
  enabled:()=>this.canPlay()&&!this.inHome&&!this.player.isSwimming&&!this.toolBusy,
 };
 private groundRuntime=createGroundRuntime(()=>this.snapshotState(),saveGame,()=>this.state,()=>this.inventory.data,()=>this.player,()=>this.inHome?'home':'property',(x,y)=>this.blockedPoint(x,y)||this.swimmingPoint(x,y)>0,()=>this.canPlay(),()=>{this.tool=this.state.equippedTool;this.updateToolVisual();this.updateHUD();});
 getGroundItemRuntime(){return this.player?this.groundRuntime:undefined;}
 private mineMissionRuntime=createMineMissionRuntime(()=>this.snapshotState(),saveGame,()=>this.state,()=>this.player,()=>this.inventory.data);
 getMineMissionRuntime=()=>this.mineMissionRuntime;
 private bentoWorkRuntime={missions:this.mineMissionRuntime,write:bentoSceneWriter(()=>this.snapshotState(),saveGame)};
  private bentoView?:BentoTravelView;
  private unregisterBentoNavigation?:()=>void;
  private rescueView?:MineRescueView;
  private rescueStarting=false;
  private rescueToken=0;
  ui!: GameUI;
  private world!: WorldView;
  private player!: Player;
  private inventory!: Inventory;
  private farming!: Farming;
  private building!: Building;
  private resources!: Resources;
  private state!: SaveData;
 getFishingState():SaveData { this.state.inventory={...this.inventory.data};if(this.farming)this.state.farmingProgress={...this.farming.progress};return this.state; }
 /** Fogueira: a mochila foi alterada no estado; copia de volta para a mochila da cena. */
 syncInventory(inventory:SaveData['inventory']):void{for(const k of Object.keys(this.inventory.data))delete (this.inventory.data as unknown as Record<string,unknown>)[k];Object.assign(this.inventory.data,structuredClone(inventory));this.updateHUD();}
  private running = false;
  private paused = true;
  private visit?:PropertyVisit;
  private survivors?:PropertySurvivorsView;
  private tool: Tool = 'hand';
  private toolUse = new ToolUse();
  private gather = new ToolSwing<PropertyGather>();
  private get toolBusy(): boolean { return this.toolUse.active || this.gather.active; }

  private cancelToolActions(): void {
    this.toolUse.cancel();
    this.gather.cancel();
  }
  private toolVisual?: ToolVisual;
  private cropSprites: Phaser.GameObjects.Sprite[] = [];
  private buildingSprites: Phaser.GameObjects.Sprite[] = [];
  private cropSignature = '';
  private soilSprites: Phaser.GameObjects.Image[] = [];
  private soilSignature = '';
  private buildingSignature = '';
  private cropSoil!: Phaser.GameObjects.Graphics;
  private selection!: Phaser.GameObjects.Graphics;
  private daylight!: Daylight;
  private lastAim: TilePoint | null = null;
  private aimUntil = 0;
  private saveTimer = 0;
  private hudTimer = 0;
  private saveWarningShown = false;
  private rotation: 0 | 1 | 2 | 3 = 0;
  private gateFlip = false;
  private roofSprites: Phaser.GameObjects.Image[] = [];
  private damageMarks!: Phaser.GameObjects.Graphics;
  private shelter: ShelterInfo = { sheltered: false, tiles: [], reason: 'Construa piso, paredes, porta e cobertura para formar seu abrigo.' };
  private craftJob: { id: string; name: string; elapsed: number; duration: number } | null = null;
  private nextInteractionAt = 0;
  private restoreSoilHeld = false;
  private currentRegion = '';
  private titleBackgroundMode: TitleBackgroundMode = 'off';
  private titleElapsed = 0;
  private openingToken = 0;
  private titleLights?: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;
  private supplySprites: Phaser.GameObjects.Image[] = [];
  private home = new Home();
  /** Tamanho atual da casa (cresce com as obras do Tobias). */
  private get homeSize(){return this.home.size;}
  private inHome = false;
  private outdoorPosition: SaveData['player'] = { ...HOME_ENTRANCE_WORLD };
  private outdoorVisibility = new Map<Phaser.GameObjects.GameObject, boolean>();
  private homeView?: ReturnType<typeof drawHome>;
  private adminAccess = new AdminAccess();
  private adminMenu?: AdminMenu;
  private cameraZoomFactor = loadCameraZoom();
  private wheelZoomDistance = 0;
  private lastWheelZoomAt = 0;
  get mapEditor():MapEditor|undefined{return this.scene.isActive('Editor')?(this.scene.get('Editor') as MapEditorScene).editor:undefined;}
  private editingMap = false;
  private forestActive = false;
  private villageActive = false;
  private readonly villagePassage=new MapExitPassage();
  private readonly lakePassage=new MapExitPassage();
  private readonly exitPassage=new MapExitPassage();
  private readonly fieldsPassage=new DoorwayPassage();
  private readonly homePassage=new DoorwayPassage();
  private readonly greenhousePassage=new DoorwayPassage();
  private greenhouseView?:Phaser.GameObjects.Image;
  private homeTransitionActive=false;
  private homeTransitionToken=0;
  private homeDoorWarningShown=false;
  private exitWarningShown=false;
  private resourceLifecycle?:ResourceLifecycle;
  private animals?:AnimalPopulation;

  constructor() { super('Vale'); }

  private petShelterView?: {refresh():void};
  private prepareWorld(): Promise<void> {
    return prepareSceneAssets(this,()=>{
      markMobileLoading('recursos');
      this.load.on('progress',this.loadingProgress,this);
      preloadPetShelter(this);preloadVisualAssets(this);preloadPetArt(this);preloadBentoTravel(this);preloadMineRescue(this);
    },()=>{markMobileLoading('sprites');createArt(this);createHomeArt(this);}).finally(()=>this.load.off('progress',this.loadingProgress,this));
  }
  private loadingProgress(value:number):void{this.ui.setWorldLoadingProgress(value);}


  private helpers?:SurvivorResidentsView;
  create(): void {
    this.state=createNewSave(DEFAULT_PROFILE);
    this.adminMenu = new AdminMenu(document.querySelector<HTMLElement>('#ui')!, this.adminAccess, {
      onPause: paused => {
        if (paused && this.running && this.ui.isModalOpen()) this.ui.closeModal();
        this.setPaused(paused || this.ui.isModalOpen());
      },
      onGrant: (item, amount) => {
        if (!this.running) return { ok: false, message: 'Abra uma partida antes de usar o menu.' };
        const result = grantAdminItem(this.adminAccess, this.inventory, item, amount);
        if (result.ok) { this.updateHUD(); this.persist(); }
        return result;
      },
    });
    this.ui.showTitle(hasSave());
    const interrupted=interruptedMobileLoading();
    if(interrupted){clearMobileLoading();this.ui.toast('O navegador interrompeu a etapa de '+interrupted+'. Sua partida foi preservada; tente Continuar.');}
    window.addEventListener('keydown', this.handleKey);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pagehide', this.handlePageHide);
    window.addEventListener('beforeunload', this.handlePageHide);
    document.addEventListener('visibilitychange', this.handleVisibility);
    window.addEventListener('blur', this.handleBlur);
    this.game.canvas.addEventListener('contextmenu', this.handleContextMenu);
    this.game.canvas.addEventListener('wheel', this.handleCameraWheel, { passive: false });
    this.scale.on('resize', this.handleCameraResize, this);
    this.input.on('pointermove',(pointer:Phaser.Input.Pointer)=>{if(this.running&&!this.paused&&isFarmTool(this.tool)){this.lastAim={x:Math.floor(pointer.worldX/TILE),y:Math.floor(pointer.worldY/TILE)};this.aimUntil=this.time.now+30000;}});
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.canPlay() || pointer.button !== 0) return;
      const tile = { x: Math.floor(pointer.worldX / TILE), y: Math.floor(pointer.worldY / TILE) };
      this.lastAim = tile;
      this.aimUntil = this.time.now + 3000;
      this.restoreSoilHeld = (pointer.event as MouseEvent).shiftKey;
      this.interact(tile, this.restoreSoilHeld);
    });
    this.events.once('shutdown', () => {
      this.daylight?.destroy();
      window.removeEventListener('keydown', this.handleKey);
      window.removeEventListener('keyup', this.handleKeyUp);
      window.removeEventListener('pagehide', this.handlePageHide);
      window.removeEventListener('beforeunload', this.handlePageHide);
      document.removeEventListener('visibilitychange', this.handleVisibility);
      window.removeEventListener('blur', this.handleBlur);
      this.game.canvas.removeEventListener('contextmenu', this.handleContextMenu);
      this.game.canvas.removeEventListener('wheel', this.handleCameraWheel);
      this.scale.off('resize', this.handleCameraResize, this);
      this.adminMenu?.destroy();
      this.mapEditor?.destroy();
    });
  }

  private installCompanions():void {
    installWorldCompanion(
      this,
      () => ({
        save: this.state,
        player: this.player,
        area: "property",
        space: this.inHome ? "home" : "outdoors",
        blockedPoint: (x, y) =>
          this.movementBlockedPoint(x, y) || this.swimmingPoint(x, y) > 0,
        enabled: this.running && !this.forestActive && !this.villageActive,
        canMove: this.canPlay(),
      }),
      this.ui,
      () => this.persist(),
    );
  }

  startNew(profile: CharacterProfile): void {
    this.adminMenu?.close();
    const draft = createNewSave(profile), created = createSavedGame(draft);
    if(!created.ok){this.ui.toast(created.message);return;}
    const token = ++this.openingToken;
    const begin = (): void => {
      markMobileLoading('mapa');
      this.loadState(draft); this.running = true; this.paused = true; this.persist();
    };
    const finish = (): void => {
      if (token !== this.openingToken) return;
      gameAudio.setScene('game'); this.running = true; this.paused = false;
      this.input.keyboard?.resetKeys(); this.ui.showHUD();clearMobileLoading();
      this.ui.toast('Recolha galhos, pedras e fibras perto da casa. Abra a fabricação com C.');
      this.persist(); this.updateHUD();
    };
    const prepare=async()=>{
      await this.prepareWorld();
      if(token!==this.openingToken)throw Error('Opening cancelled');
      begin();
    };
    if (!hasNewGameOpening(profile)) {
      this.ui.showWorldLoading('Preparando sua história…',{character:profile.characterId,area:'property',time:8*60});
      void prepare().then(finish).catch((error:unknown)=>{
        clearMobileLoading();console.error("Falha ao preparar a partida",error);
        if(token===this.openingToken){this.ui.showTitle(hasSave());this.ui.toast('Não foi possível preparar a partida. Tente novamente.');}
      });
      return;
    }
    this.running = false; this.paused = true;
    let ready!: () => void, failed!: (reason: unknown) => void;
    const preparation = new Promise<void>((resolve, reject) => { ready = resolve; failed = reject; });
    this.ui.showNewGameOpening(preparation, () => {
      // Paint/start the movie before rebuilding the world behind it.
      requestAnimationFrame(() => setTimeout(() => {
        if (token !== this.openingToken) { failed(Error('Opening cancelled')); return; }
        void prepare().then(ready,failed);
      }, 0));
    }, finish);
  }

  /** Depois de uma viagem de trem: a partida já foi salva no destino; retoma por lá. */
  resumeAfterTravel(): void {
    this.scene.wake();this.villageActive=false;this.forestActive=false;this.paused=false;
    document.querySelector<HTMLElement>('#ui')!.style.display='';
    void this.continueGame().then(()=>this.ui.toast('Fim da linha! O trem chegou.'));
  }
  async continueGame(): Promise<void> {
    const token=++this.openingToken;
    const stored=inspectSave(),saved=stored.data;
    if(!saved){this.ui.toast('Não foi possível ler a partida. Os dados existentes foram mantidos.');return;}
    if(stored.status==='recovered'){
      if(!window.confirm('A partida principal não pôde ser lida. Recuperar uma cópia de segurança? O progresso pode ser anterior ao último salvamento.'))return;
      if(!preserveInvalidSave()){this.ui.toast('Não foi possível preservar o original. A recuperação foi cancelada.');return;}
    }
    this.ui.showWorldLoading('Carregando sua partida…',{character:saved.profile.characterId,area:saved.mineInterior?'highland':saved.activeArea??'property',time:saved.time});
    try{await this.prepareWorld();}catch{
      if(token===this.openingToken){this.ui.showTitle(hasSave());this.ui.toast('Não foi possível carregar os recursos. Sua partida foi preservada.');}
      return;
    }
    if(token!==this.openingToken)return;
    gameAudio.setScene('game');
    this.adminMenu?.close();
    markMobileLoading('mapa');
    this.loadState(saved);
    this.running = true;
    this.paused = false;
    this.ui.showHUD();clearMobileLoading();
    if(saved.activeArea==='openFields'||saved.activeArea==='coast'){this.enterFields(saved);return;}
    if(saved.activeArea==='fishingLake'||saved.activeArea==='highland'){this.enterLake(saved);return;}
    if (saved.activeArea === 'forest'||saved.activeArea==='survivorCamp'||saved.activeArea==='swamp') { this.enterForest(saved); return; }
    if(saved.activeArea==='orchard'){this.enterVillage(saved);return;}
    if (saved.activeArea === 'village'||saved.activeArea==='cityForest'||saved.activeArea==='ruins'||saved.activeArea==='railway') { this.enterVillage(saved); return; }
    this.ui.toast(`Que bom ter você de volta, ${saved.profile.name}.`);
    this.updateHUD();
  }

  setPaused(value: boolean): void {
    if(value&&this.homeTransitionActive){this.homeTransitionActive=false;this.homeTransitionToken++;this.cameras.main.fadeIn(SCENE_FADE_MS);}
    if (value) { this.restoreSoilHeld = false; this.cancelToolActions(); this.toolVisual?.hide(); }
    this.paused = value;
    this.ui.updateCameraZoom(this.cameraZoomFactor, !value && this.running);
    this.input.keyboard?.resetKeys();
    if (value && this.running) this.persist();
  }

  openAdminMenu(): void {
    if (!this.running) return;
    if (this.ui.isModalOpen()) this.ui.closeModal();
    this.adminMenu?.toggle();
  }

  async openMapEditor(): Promise<void> {
    if(!DEVELOPMENT_TOOLS)return;
    if(this.inHome){this.openHomeMenu();return;}
    if(!this.world){
      this.ui.showWorldLoading('Preparando o editor…');
      try{await this.prepareWorld();this.loadState(this.state);}catch{this.ui.showTitle(hasSave());this.ui.toast('Não foi possível preparar o editor.');return;}
    }
    if(this.state?.animalEscort){this.ui.toast('Leve o animal à propriedade ou solte a corda com G antes de editar.');return;}
    if(this.editingMap)return;
    const wasRunning=this.running,original=this.snapshotState(),base=wasRunning?original:loadSave()??createNewSave(DEFAULT_PROFILE);
    this.editingMap=true;this.paused=true;this.adminMenu?.close();this.cancelCrafting();this.cancelToolActions();this.ui.showMapEditorMode();this.input.keyboard?.resetKeys();
    this.scene.setVisible(false);this.scene.pause();this.scene.launch('Editor',{save:base,area:'property',onClose:(updated:SaveData|undefined,area:'property'|'forest'|'village')=>{
      this.scene.resume();this.scene.setVisible(true);this.editingMap=false;this.loadState(updated??original);this.running=updated?true:wasRunning;this.paused=!this.running;
      if(this.running){this.ui.showHUD();this.updateHUD();if(updated){this.persist();if(area==='forest')this.enterForest(updated);else if(area==='village')this.enterVillage(updated);}}
      else this.ui.showTitle(hasSave());
    }});
  }

  openHomeMenu(): void {
    if (!this.running || this.adminMenu?.isOpen || rescuePending(this.state)||this.rescueStarting) return;
    if (blockExhausted(this.state,this.ui)) return;
    if (!this.inHome) { this.ui.toast('Entre na casa da propriedade para personalizar o interior.'); return; }
    if (this.ui.isModalOpen()) this.ui.closeModal();
    this.ui.showHomeCustomization(structuredClone(this.home.data), (action: HomeEditAction) => {
      if (!this.inHome || !this.running) return { ok: false, message: 'Entre em casa primeiro.', home: structuredClone(this.home.data) };
      const before = structuredClone(this.home.data);
      let result = this.home.apply(action, { x: Math.floor(this.player.x / TILE), y: Math.floor(this.player.y / TILE) });
      const bento=this.state.bentoTravel?.trip;
      if(result.ok&&bento?.area==='home'&&[[-7,-5],[7,-5],[-7,3],[7,3]].some(([x,y])=>this.home.isBlocked(Math.floor((bento.x+x)/32),Math.floor((bento.y+y)/32)))){this.home=new Home(before,true,this.homeSize);result={ok:false,message:'Deixe livre o espaço onde Bento está.'};}
      if (result.ok && this.feetTiles().some(tile => this.home.isBlocked(tile.x, tile.y))) {
        this.home = new Home(before, true, this.homeSize);
        result = { ok: false, message: 'Deixe livre o espaço onde você está. Mova o personagem primeiro.' };
      }
      if (result.ok) {
        this.refreshHomeView();
        this.updateHUD();
        this.persist();
      }
      return { ...result, home: structuredClone(this.home.data) };
    },{size:this.homeSize});
  }

  private playerPosition(): SaveData['player'] {
    return { x: this.player.x, y: this.player.y, direction: directionFromVector(this.player.facing.x, this.player.facing.y) };
  }

  private forestGate(){return this.state.mapEdits?.points?.exit??PROPERTY_FOREST_GATE;}
  private enterForest(saved?: SaveData): void {
    if(!saved&&this.state.animalEscort){this.ui.toast('Conclua a condução ou solte a corda com G antes de sair.');return;}
    if(this.forestActive||this.villageActive)return;
    this.world.well?.cancel();
    this.cancelCrafting();this.cancelToolActions();this.toolVisual?.hide();
    const data=saved??this.snapshotState();if(data.activeArea!=='survivorCamp'&&data.activeArea!=='swamp')data.activeArea='forest';delete data.homePosition;
    this.forestActive=true;this.paused=true;this.input.keyboard?.resetKeys();
    const root=document.querySelector<HTMLElement>('#ui')!;root.style.display='none';
    this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{
      this.scene.sleep();
      this.scene.launch('Floresta',{save:data,ui:this.ui,onReturn:(updated:SaveData,title=false)=>{
        if(!title){const p=updated.mapEdits?.points?.entry??PROPERTY_FOREST_GATE;updated.player={...updated.player,x:(p.x+.5)*TILE,y:(p.y+.5)*TILE};}
        this.scene.wake();this.forestActive=false;this.loadState(updated);this.running=true;this.paused=false;
        root.style.display='';this.ui.showHUD();this.updateHUD();this.cameras.main.fadeIn(SCENE_FADE_MS);
        if(title){this.running=false;this.paused=true;this.ui.showTitle(hasSave());}
        else {this.ui.toast('Propriedade Abandonada');this.persist();}
      }});
    });
  }

  /** Entra no interior do galinheiro ou do curral (cena 'Interior'); na volta, recarrega o estado. */
  /** Estufa pronta e ainda sem lugar: escolhe um espaço livre perto da casa e avisa. */
  private ensureGreenhouse():void{
    if(this.state.greenhouse||greenhouseLevel(this.state)<1)return;
    // Fora da horta inicial, longe da porta de casa e só onde o jogador anda de verdade.
    const free=(x:number,y:number)=>x>1&&y>1&&x<94&&y<70&&!(x>=19&&x<=31&&y>=18&&y<=26)&&Math.hypot(x-24.5,y-16.5)>6&&!this.blocked(x,y)&&!this.movementBlocked(x,y)&&!this.movementBlockedPoint((x+.5)*TILE,(y+.5)*TILE)&&!this.farming.isPrepared(x,y)&&!this.farming.cropAt(x,y)&&!farmReserved(this.state,x,y)&&!machineReserved(this.state,'property',x,y)&&!this.world.isSwimmingPoint((x+.5)*TILE,(y+.5)*TILE);
    const spot=findGreenhouseSpot(free,GREENHOUSE_FOOTPRINT);
    if(!spot){this.ui.toast('A estufa está pronta, mas não há espaço livre na propriedade. Libere uma área de 13 × 7 perto da casa.');return;}
    this.state.greenhouse={x:spot.x,y:spot.y,crops:[]};this.persist();this.drawGreenhouse();
    this.ui.toast('A estufa foi montada perto da casa. Entre pela porta da frente.');
  }
  /** Fachada provisória: a estufa da Rosa, com a mesma geometria de colisão. */
  private drawGreenhouse():void{
    const g=this.state.greenhouse,f=GREENHOUSE_FACADE;
    if(!g){this.greenhouseView?.destroy();this.greenhouseView=undefined;return;}
    const place=()=>{if(!this.state.greenhouse)return;this.greenhouseView?.destroy();
      this.greenhouseView=this.add.image((g.x+.5)*TILE,g.y*TILE+25,f.texture).setOrigin(f.door.x/f.width,f.door.y/f.height).setScale(f.scale).setDepth(g.y*TILE+25).setVisible(!this.inHome).setData('shadow-foot',1);};
    if(this.textures.exists(f.texture)){place();return;}
    this.load.image(f.texture,f.file);this.load.once('complete',()=>{if(this.scene.isActive())place();});if(!this.load.isLoading())this.load.start();
  }
  private enterGreenhouse():void{
    if(blockMountedEntry(this.player,this.ui))return;
    if(this.forestActive||this.villageActive||this.inHome)return;
    if(this.state.animalEscort){this.ui.toast('Solte a corda antes de entrar.');return;}
    this.world.well?.cancel();this.cancelCrafting();this.cancelToolActions();this.toolVisual?.hide();
    const data=this.snapshotState();if(!saveGame(data)){this.ui.toast('Não foi possível salvar. A entrada foi cancelada.');return;}
    this.villageActive=true;this.paused=true;this.input.keyboard?.resetKeys();this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{this.scene.sleep();this.scene.launch('Estufa',{save:data,ui:this.ui,onReturn:(updated:SaveData,title=false)=>{
      this.scene.wake();this.villageActive=false;this.loadState(updated);this.running=!title;this.paused=title;this.greenhousePassage.reset();
      document.querySelector<HTMLElement>('#ui')!.style.display='';
      if(title)this.ui.showTitle(hasSave());else{this.ui.showHUD();this.updateHUD();this.persist();}this.cameras.main.fadeIn(SCENE_FADE_MS);
    }});});
  }
  private enterFarmInterior(siteId:number):void {
    if(blockMountedEntry(this.player,this.ui))return;
    if(this.forestActive||this.villageActive||this.state.animalEscort||this.inHome){if(this.state.animalEscort)this.ui.toast('Solte a corda antes de entrar.');return;}
    this.world.well?.cancel();this.cancelCrafting();this.cancelToolActions();this.toolVisual?.hide();
    const data=this.snapshotState();if(!saveGame(data)){this.ui.toast('Não foi possível salvar. A entrada foi cancelada.');return;}
    this.villageActive=true;this.paused=true;this.input.keyboard?.resetKeys();this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{this.scene.sleep();this.scene.launch('Interior',{save:data,ui:this.ui,siteId,onReturn:(updated:SaveData,title=false)=>{
      this.scene.wake();this.villageActive=false;this.loadState(updated);this.running=!title;this.paused=title;
      document.querySelector<HTMLElement>('#ui')!.style.display='';
      if(title)this.ui.showTitle(hasSave());else{this.ui.showHUD();this.updateHUD();this.persist();}this.cameras.main.fadeIn(SCENE_FADE_MS);
    }});});
  }
  private enterFields(saved?:SaveData):void {
    // Ao carregar um save com a corda nos Campos ou na Costa, segue para lá; saindo da propriedade com um animal, não.
    if(this.forestActive||this.villageActive||!saved&&this.state.animalEscort)return;
    this.world.well?.cancel();this.cancelCrafting();this.cancelToolActions();this.toolVisual?.hide();
    // Na Costa, os Campos abrem e descem direto para lá (OpenFieldsScene.enterCoast).
    const data=saved??this.snapshotState();data.activeArea=saved?.activeArea==='coast'?'coast':'openFields';delete data.homePosition;
    if(!saved)data.openFieldsPosition={...FIELDS_ENTRY};
    if(!saveGame(data)){this.ui.toast('Não foi possível salvar. A passagem foi cancelada.');return;}
    this.villageActive=true;this.paused=true;this.input.keyboard?.resetKeys();
    this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{this.scene.sleep();this.scene.launch('Campos',{save:data,ui:this.ui,onReturn:(updated:SaveData,title=false)=>{
      this.scene.wake();this.villageActive=false;this.loadState(updated);this.running=!title;this.paused=title;
      document.querySelector<HTMLElement>('#ui')!.style.display='';
      if(title)this.ui.showTitle(hasSave());else{this.ui.showHUD();this.updateHUD();this.persist();}this.cameras.main.fadeIn(SCENE_FADE_MS);
    }});});
  }

  private enterLake(saved?:SaveData):void {
    if(this.forestActive||this.villageActive||this.state.animalEscort)return;
    this.world.well?.cancel();this.cancelCrafting();this.cancelToolActions();this.toolVisual?.hide();
    const data=saved??this.snapshotState();
    if(!saved)data.fishingLakePosition={x:(LAKE_PROPERTY_ENTRY.x+.5)*32,y:(LAKE_PROPERTY_ENTRY.y+.5)*32,direction:'up'};
    if(data.activeArea!=='highland')data.activeArea='fishingLake';delete data.homePosition;
    if(!saveGame(data)){this.ui.toast('Não foi possível salvar. A passagem foi cancelada.');return;}
    this.villageActive=true;this.paused=true;this.input.keyboard?.resetKeys();
    const root=document.querySelector<HTMLElement>('#ui')!;
    const onReturn=(updated:SaveData,title=false):void=>{
      if(!title&&updated.activeArea==='village'){this.scene.launch('Vila',{save:updated,ui:this.ui,onReturn});return;}
      this.scene.wake();this.villageActive=false;this.loadState(updated);this.running=!title;this.paused=title;root.style.display='';
      if(title)this.ui.showTitle(hasSave());else{this.ui.showHUD();this.updateHUD();this.persist();}this.cameras.main.fadeIn(SCENE_FADE_MS);
    };
    this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{this.scene.sleep();this.scene.launch('Lago',{save:data,ui:this.ui,onReturn});});
  }

  private enterVillage(saved?:SaveData):void {
    if(saved?.activeArea!=='orchard'&&saved?.activeArea!=='cityForest'&&saved?.activeArea!=='ruins'&&saved?.activeArea!=='railway'&&!villageAccessUnlocked(saved??this.state)){this.ui.toast(VILLAGE_LOCK_MESSAGE);return;}
    if(this.forestActive||this.villageActive)return;
    if(!saved&&this.state.animalEscort){this.ui.toast('Deixe o animal na propriedade ou solte a corda com G antes de visitar a vila.');return;}
    this.world.well?.cancel();this.cancelCrafting();this.cancelToolActions();this.toolVisual?.hide();
    const data=saved??this.snapshotState(),resumeCityForest=data.activeArea==='cityForest'||data.activeArea==='ruins'||data.activeArea==='railway'?data.activeArea:undefined,resumeOrchard=data.activeArea==='orchard';if(!resumeOrchard)data.activeArea='village';delete data.homePosition;
    this.villageActive=true;this.paused=true;this.input.keyboard?.resetKeys();
    const root=document.querySelector<HTMLElement>('#ui')!;root.style.display='none';
    this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{
      this.scene.sleep();this.scene.launch('Vila',{save:data,ui:this.ui,resumeCityForest,resumeOrchard,onReturn:(updated:SaveData,title=false)=>{
        if(!title&&updated.activeArea!=='property')updated.player={...updated.player,x:(PROPERTY_VILLAGE_ENTRY.x+.5)*TILE,y:(PROPERTY_VILLAGE_ENTRY.y+.5)*TILE,direction:'left'};
        this.scene.wake();this.villageActive=false;this.loadState(updated);this.running=true;this.paused=false;
        root.style.display='';this.ui.showHUD();this.updateHUD();this.cameras.main.fadeIn(SCENE_FADE_MS);
        if(title){this.running=false;this.paused=true;this.ui.showTitle(hasSave());}
        else {this.ui.toast('Propriedade Abandonada');this.persist();}
      }});
    });
  }

  private nearHouseEntrance(): boolean {
    return !this.inHome && this.player.y >= 16 * TILE + 5
      && Phaser.Math.Distance.Between(this.player.x, this.player.y, HOME_ENTRANCE_WORLD.x, HOME_ENTRANCE_WORLD.y) <= 58;
  }

  private nearHomeExit(): boolean {
    return this.inHome && this.player.y >= 8 * TILE && this.player.x >= 4.5 * TILE && this.player.x <= 7.5 * TILE
      && this.tileDistance(homeExit(this.homeSize)) <= 60;
  }

  private changeHomeScene(enter:boolean):void {
    if(this.homeTransitionActive||!this.canPlay())return;
    if(enter&&blockMountedEntry(this.player,this.ui)){this.homePassage.reset();return;}
    this.homeTransitionActive=true;
    const token=++this.homeTransitionToken;
    this.input.keyboard?.resetKeys();
    this.cancelToolActions();this.toolVisual?.hide();
    this.cameras.main.fadeOut(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS,()=>{
      if(token!==this.homeTransitionToken||!this.homeTransitionActive)return;
      if(enter)this.enterHome();else this.leaveHome();
      this.homeTransitionActive=false;
      this.cameras.main.fadeIn(SCENE_FADE_MS);
    });
  }

  private enterHome(position?: SaveData['player'], notify = true): void {
    if(this.state.animalEscort){this.ui.toast('Conclua a condução do animal antes de entrar em casa.');return;}
    this.world.well?.cancel();
    if (this.inHome) return;
    this.homePassage.reset();this.homeDoorWarningShown=false;
    this.cancelToolActions(); this.toolVisual?.hide();
    this.outdoorPosition = this.playerPosition();
    // Preserve each object's visibility: title lighting and hidden roofs must not reappear on leaving.
    this.outdoorVisibility.clear();
    for (const object of this.children.list) {
      if (object === this.player.sprite || this.daylight?.contains(object)) continue;
      if ('visible' in object && 'setVisible' in object) {
        this.outdoorVisibility.set(object, Boolean(object.visible));
        (object as Phaser.GameObjects.Image).setVisible(false);
      }
    }
    this.inHome = true;
    this.refreshHomeView();
    this.player.x = position?.x ?? homeSpawn(this.homeSize).x;
    this.player.y = position?.y ?? homeSpawn(this.homeSize).y;
    this.player.facing = directionVector(position?.direction ?? 'up');
    this.input.keyboard?.resetKeys();
    this.player.update(0, this.movementBlocked, this.movementBlockedPoint,true,this.swimmingPoint);
    this.updateZoom();
    this.lastAim = null;
    this.selection.clear();
    this.nextInteractionAt = this.time.now + 350;
    this.updateShelter(); this.updateNight();
    if (notify) {
      gameAudio.play('door');
      this.ui.toast('Seu refúgio. H personaliza os móveis; E usa os objetos. Caminhe pela porta para sair.');
      this.updateHUD(); this.persist();
    }
  }

  private refreshHomeView(): void {
    this.homeView?.destroy();
    this.homeView = drawHome(this, this.home.data, undefined, this.homeSize);
    this.supplySprites.forEach(sprite => sprite.destroy());
    this.supplySprites = HOME_SUPPLIES.filter(s => !this.state.homeSupplies?.[s.id]).map(s =>
      this.add.image((s.x + .5) * TILE, (s.y + .5) * TILE, s.texture).setDisplaySize(25, 25).setDepth(10000));
  }

  private leaveHome(notify = true): void {
    if (!this.inHome) return;
    this.homeView?.destroy(); this.homeView = undefined;
    this.supplySprites.forEach(sprite => sprite.destroy()); this.supplySprites = [];
    for (const [object, visible] of this.outdoorVisibility) {
      if (object.scene) (object as Phaser.GameObjects.Image).setVisible(visible);
    }
    this.outdoorVisibility.clear();
    this.inHome = false;
    this.homePassage.reset();this.homeDoorWarningShown=false;
    // Refresh the NPC's room before querying collisions: his indoor sprite may
    // still be visible until the next frame after the player changes rooms.
    this.bentoView?.update();
    const trip=this.state.bentoTravel?.trip;
    const arrival=freeArrival(HOME_OUTDOOR_SPAWN,(x,y)=>this.world.isSolidPoint(x,y)||this.building.isBlocked(Math.floor(x/TILE),Math.floor(y/TILE)),trip?.area==='property'?[trip]:[]);
    this.player.x = arrival?.x ?? HOME_OUTDOOR_SPAWN.x;
    this.player.y = arrival?.y ?? HOME_OUTDOOR_SPAWN.y;
    this.player.facing = { x: 0, y: 1 };
    this.player.update(0, this.movementBlocked, this.movementBlockedPoint,true,this.swimmingPoint);
    this.recoverPlayerPosition();
    this.input.keyboard?.resetKeys();
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH * TILE, WORLD_HEIGHT * TILE);
    this.cameras.main.setBackgroundColor('#6b8053');
    this.updateZoom();
    this.cameras.main.startFollow(this.player, false, .12, .12).centerOn(this.player.x, this.player.y);
    this.lastAim = null;
    this.nextInteractionAt = this.time.now + 350;
    this.syncSprites(); this.updateShelter(); this.updateNight();
    if (notify) { gameAudio.play('door'); this.updateHUD(); this.persist(); }
  }

  private interactHome(tile?: TilePoint): void {
    if (tile && this.tileDistance(tile) > 78) { this.ui.toast('Chegue um pouco mais perto.'); return; }
    const playerTile = { x: Math.floor(this.player.x / TILE), y: Math.floor(this.player.y / TILE) };
    const bed = this.home.bedNear(playerTile, 1.1);
    const usingBed = bed && (!tile || this.home.at(tile.x, tile.y)?.id === bed.id);
    if (!usingBed && blockExhausted(this.state,this.ui)) return;
    const supply = exhausted(this.state) ? undefined : HOME_SUPPLIES.find(s => !this.state.homeSupplies?.[s.id] && this.tileDistance(s) <= 48 && (!tile || (tile.x === s.x && tile.y === s.y)));
    if (supply) {
      if (collectHomeSupply(this.state, this.inventory, supply.id)) {
        gameAudio.play('pickup');
        this.refreshHomeView(); this.updateHUD(); this.persist();
        this.ui.toast(supply.id === 'wateringCan' ? 'Regador vazio recolhido. Equipe-o e pressione E no poço ou junto ao rio/lago para encher.' : 'Você recolheu 7 sementes de nabo.');
      } else this.ui.toast('Não há espaço para as sementes.');
      return;
    }
    const stove = this.home.furnitureNear('woodStove', playerTile, 1.1);
    if (stove && !this.home.bedNear(playerTile, 1.1) && (!tile || this.home.at(tile.x, tile.y)?.id === stove.id)) {
      this.ui.showCookbook(() => this.snapshotState(), id => {
        const draft = this.snapshotState(), result = cookDish(draft, id, saveGame);
        if (result.ok) { Object.assign(this.inventory.data, draft.inventory); this.state.inventory = this.inventory.data; gameAudio.play('craft'); this.updateHUD(); }
        return result;
      });
      return;
    }
    if (usingBed) {
      const preview = sleepUntilMorning(this.state);
      if (!preview.ok) { this.ui.toast(preview.message); return; }
      this.ui.showSleep(() => {
        // Recheck access and time after the confirmation; sleeping never runs from a stale menu.
        if (!this.running || !this.inHome || !this.home.bedNear({ x: Math.floor(this.player.x / TILE), y: Math.floor(this.player.y / TILE) }, 1.1)) return;
        const result = sleepUntilMorning(this.state);
        if (!result.ok) { this.ui.toast(result.message); return; }
        if (isLanActive()) {
          const draft=this.snapshotState(),farming=new Farming(draft.crops,draft.preparedSoil,draft.farmingProgress,draft.restoredFarmSoil);
          draft.day=result.day;draft.time=result.time;
          farming.update(result.elapsedMinutes/GAME_MINUTES_PER_SECOND,draft.day);
          draft.crops=farming.crops;draft.farmingProgress=farming.progress;
          if(!saveGame(draft,true))return;
          this.state.day=draft.day;this.state.time=draft.time;this.state.villageProgress=draft.villageProgress;
          this.farming=new Farming(draft.crops,draft.preparedSoil,draft.farmingProgress,draft.restoredFarmSoil);
          this.nextInteractionAt=this.time.now+400;this.updateNight();this.updateHUD();
          return;
        }
        this.state.day = result.day;
        this.state.time = result.time;
        restoreVigor(this.state, hasBedroom(this.state) ? BEDROOM_VIGOR : 100);
        this.farming.update(result.elapsedMinutes / GAME_MINUTES_PER_SECOND, this.state.day);
        this.nextInteractionAt = this.time.now + 400;
        this.updateNight(); this.updateHUD(); this.persist();
        this.ui.toast(result.message + (weatherForDay(this.state.day) === 'rain' ? ' Está chovendo: a chuva já regou a horta.' : ''));
      }, isLanActive());
      return;
    }
    this.ui.toast('Use H para personalizar os móveis da casa.');
  }

  setTitleBackground(mode: TitleBackgroundMode): void {
    if (mode !== 'off') this.projectDay = undefined;
    if (mode !== 'off') { this.cancelToolActions(); this.toolVisual?.hide(); }
    if (mode !== 'off') gameAudio.setScene('title');
    const wasOff = this.titleBackgroundMode === 'off';
    this.titleBackgroundMode = mode;
    this.cameras.main.zoomEffect.reset();
    document.body.classList.toggle('rainy-title-active', mode !== 'off');
    this.daylight?.setVisible(mode === 'off');
    this.titleLights?.setVisible(mode !== 'off');

    if (mode === 'off') {
      if(this.player)this.updateZoom();
      if (this.player && !this.inHome) {
        this.cameras.main.startFollow(this.player, false, .12, .12);
        this.cameras.main.centerOn(this.player.x, this.player.y);
      }
      return;
    }
    if (wasOff) this.titleElapsed = 0;
    this.cameras.main.stopFollow();
    this.updateTitleBackground(0);
  }

  private updateTitleBackground(delta: number): void {
    if (this.titleBackgroundMode === 'animated' && !document.hidden) this.titleElapsed = (this.titleElapsed + delta) % 36;
    const pose = titleCameraPose(this.scale.width, this.scale.height, this.titleElapsed);
    this.cameras.main.setZoom(pose.zoom).centerOn(pose.x, pose.y);
  }

  selectTool(tool: Tool): void {
    if(isLegacyHouseTool(tool)){this.ui.toast('Use B para escolher a base de um galinheiro, curral ou silo.');return;}
    if(this.player?.isSwimming)return;
    if (tool === 'water' && !this.state.homeSupplies?.wateringCan) { this.ui.toast('Recolha o regador dentro da casa.'); return; }
    if ((tool === 'hatchet' || tool === 'pickaxe' || tool === 'hoe') && !this.inventory.has(tool)) {
      this.ui.toast('Fabrique essa ferramenta primeiro. Abra a fabricação com C.');
      return;
    }
    if (this.tool !== tool) this.cancelToolActions();
    this.tool = tool;
    if(tool==='roof')this.rotation=(this.rotation%2) as 0|1;
    this.updateToolVisual();
    if (this.state) { this.state.equippedTool = tool; this.updateHUD(); }
  }

  craftRecipe(id: string): void {
    if (!this.running || !this.ui.isCraftingOpen() || this.craftJob) return;
    const recipe = RECIPES.find(entry => entry.id === id);
    if (!recipe) return;
    if (recipe.upgrade ? !!this.upgradeProblem(recipe) : !canCraft(recipe, this.inventory, this.nearStations(),this.state.villageProgress)) {
      this.ui.toast('Confira os materiais, a ferramenta e a proximidade da bancada.');
      return;
    }
    if (recipe.durationSeconds) {
      this.craftJob = { id, name: recipe.name, elapsed: 0, duration: recipe.durationSeconds };
      this.ui.setCraftingProgress(recipe.name, 0);
    } else this.finishCrafting(id);
  }

  cancelCrafting(): void {
    if (!this.craftJob) return;
    this.craftJob = null;
    this.ui.setCraftingProgress('', 1);
    this.ui.refreshCrafting(this.inventory.data, this.nearStations());
    this.ui.toast('Fabricação cancelada. Nenhum material foi consumido.');
  }

  /** Melhoria de ferramenta na bancada de trabalho: aprendida, nível certo, materiais e bancada. */
  private upgradeProblem(recipe: CraftingRecipe): string {
    const u = recipe.upgrade!, s = { ...this.state, inventory: this.inventory.data };
    return upgradeProblem(s, u.tool, u.tier) || (!this.nearWorkbench() ? 'Aproxime-se da bancada de trabalho.' : !this.inventory.canAfford(recipe.cost) ? 'Faltam materiais.' : '');
  }
  private upgradeProblems(): Record<string, string> {
    const s = { ...this.state, inventory: this.inventory.data };
    return Object.fromEntries(RECIPES.filter(r => r.upgrade).map(r => [r.id, upgradeProblem(s, r.upgrade!.tool, r.upgrade!.tier)]));
  }
  private finishCrafting(id: string): void {
    const upgrade = RECIPES.find(r => r.id === id)?.upgrade;
    if (upgrade) {
      this.state.inventory = { ...this.inventory.data };
      const r = workbenchUpgrade(this.state, upgrade.tool, upgrade.tier, this.nearWorkbench());
      if (r.ok) { Object.assign(this.inventory.data, this.state.inventory); gameAudio.play('craft'); this.persist(); this.ui.toast(`${RECIPES.find(x => x.id === id)!.name}: melhoria concluída.`); }
      else this.ui.toast(r.message);
      this.craftJob = null; this.ui.setCraftingProgress('', 1); this.updateHUD(); this.ui.refreshCrafting(this.inventory.data, this.nearStations());
      return;
    }
    const result = craft(id, this.inventory, this.nearStations(),this.state.villageProgress);
    if (result.ok) {
      gameAudio.play('craft');
      this.state.progress.craftedTools = this.inventory.has('hatchet') && this.inventory.has('pickaxe') && this.inventory.has('hammer');
      if (id === 'rough-planks') this.state.progress.processed = true;
      if (id === 'sawn-planks') this.state.progress.sawn = true;
    }
    this.ui.setCraftingProgress('', 1);
    this.ui.toast(result.message);
    this.afterAction();
    this.ui.refreshCrafting(this.inventory.data, this.nearWorkbench());
  }

  mainMenu(): void {
    this.openingToken++;
    this.homeTransitionToken++;
    if(this.homeTransitionActive){this.homeTransitionActive=false;this.cameras.main.fadeIn(SCENE_FADE_MS);}
    this.world.well?.cancel();
    this.adminMenu?.close();
    this.cancelCrafting();
    if (this.running) this.persist();
    if (this.inHome) this.leaveHome(false);
    this.running = false;
    this.paused = true;
    this.ui.showTitle(hasSave());
  }

  async useVillageItem(item:import('../types').ItemId):Promise<void>{
    if(!this.canPlay()||this.player.isSwimming||this.toolBusy||this.time.now<this.nextInteractionAt)return;
    const machineResult=useMachineItem(this.machineRuntime,item);if(machineResult){this.ui.toast(machineResult.message);return;}
    const cropId=cropFromSeed(item);if(cropId){if(!this.inventory.has(item))return;this.state.selectedCrop=cropId;this.selectTool('plant');this.ui.toast('Sementes de '+cropDefinition(cropId).name.toLowerCase()+' equipadas. Escolha um canteiro e use E ou clique.');return;}
    if((item==='sickle'||item==='shovel')&&!this.inventory.has(item))return;
    this.state.inventory={...this.inventory.data};
    if(item==='sword'){const result=equipWorldSword(this.state,this.state.worldWeapon!=='sword',saveGame);this.ui.toast(result.message);this.updateHUD();return;}this.state.crops=this.farming.crops.map(c=>({...c}));
    const planting=item==='oakSeed'||item==='pineSeed';if(planting&&this.inHome){this.ui.toast('Plante a semente fora da casa.');return;}
    const point={x:Math.floor(this.player.x/32+this.player.facing.x),y:Math.floor(this.player.y/32+this.player.facing.y)};
    const water=(x:number,y:number)=>this.world.isSwimmingPoint(x,y);
    if(item==='furniture'){if(this.inHome){this.ui.toast('Posicione bancos e cercas no terreno da propriedade.');return;}if(!this.inventory.has(item))return;this.selectTool(item==='furniture'?'bench':'fence');this.ui.toast(item==='furniture'?'Escolha um espaço livre para o banco. R gira a vista; clique ou E coloca.':'Escolha onde colocar o módulo de cerca. Os trechos se conectam automaticamente.');return;}
    if(item==='doorKit'||item==='windowKit'){this.ui.toast('Leve estes materiais até a obra para concluir a construção.');return;}
    if(item==='shovel'||item==='sickle'){
      this.startGather(item,point);
      return;
    }

    const near=Array.from({length:7},(_,a)=>a-3).some(dx=>Array.from({length:7},(_,a)=>a-3).some(dy=>water(this.player.x+dx*16,this.player.y+dy*16)));
    // O aspersor funciona em qualquer lugar da propriedade (preview.42: sem precisar de água por perto).
    if(item==='fishingRod'||item==='net'){
      if(this.player.isSwimming||!near){this.ui.toast('Fique em terra firme, perto da água, para pescar.');return;}
      this.setPaused(true);const message=await fishAtBank(this.state,item==='net',()=>{Object.assign(this.inventory.data,this.state.inventory);this.updateHUD();},createFishingCast(this,this.player,(x,y)=>this.swimmingPoint(x,y)>0,(x,y)=>!this.movementBlockedPoint(x,y),item==='net'));this.setPaused(false);this.ui.toast(message);
    }else{const result=useConsumable(this.state,item,point,(x,y)=>machineReserved(this.state,'property',x,y)||this.world.isBlocked(x,y)||this.building.isBlocked(x,y)||planting&&((farmReserved(this.state,x,y)||machineReserved(this.state,'property',x,y))||!this.world.canPlantTree(x,y)||!naturalPlantGround(this.state.mapEdits?.terrain[`${x},${y}`])||this.farming.isPrepared(x,y)||!!this.world.resourceAt(x,y)||this.world.resources.some(n=>n.kind==='standingTree'&&Math.hypot(n.x-x,n.y-y)<2)));if(result.ok){Object.assign(this.inventory.data,this.state.inventory);if(planting)this.resourceLifecycle?.tick(true);this.farming=new Farming(this.state.crops,this.state.preparedSoil,this.state.farmingProgress,this.state.restoredFarmSoil);this.persist();}this.ui.toast(result.message);}
    this.updateHUD();
  }

  private startGather(tool: 'shovel' | 'sickle', target: TilePoint): void {
    if (this.player.mounted) { this.ui.toast('Desça do cavalo para usar a ferramenta.'); return; }
    const label = tool === 'shovel' ? 'A pá' : 'A foice';
    const copy = readyGatherCopy(this.state, tool);
    if (this.inHome || !copy) {
      this.ui.toast(label + ' precisa ser reparada ou usada fora da casa.');
      return;
    }
    this.inventory.data.toolInstances = this.state.inventory.toolInstances;

    if (tool === 'shovel') {
      const reason = this.farming.prepareReason(target.x, target.y, this.inventory, this.soilGround());
      if (reason || !this.clearReach(target)) {
        this.ui.toast(reason || 'Aproxime-se pelo lado livre do canteiro.');
        return;
      }
      const direction = directionFromVector(this.player.facing.x, this.player.facing.y);
      this.gather.start({ tool, target, direction, ...copy });
    } else {
      const nodes = this.world.resources
        .filter(node => node.kind === 'fiber' && this.tileDistance(node) < 80 && this.clearReach(node))
        .sort((a, b) => this.tileDistance(a) - this.tileDistance(b))
        .slice(0, toolWork(this.state, tool));
      if (!nodes.length) { this.ui.toast('Aproxime-se de uma planta coletável.'); return; }
      const direction = workDirection(nodes[0].x * TILE + TILE / 2 - this.player.x, nodes[0].y * TILE + TILE / 2 - this.player.y);
      this.player.facing = directionVector(direction);
      this.gather.start({ tool, nodes, direction, ...copy });
    }
    this.updateToolVisual();
  }

  private applyGatherImpact(action: PropertyGather): void {
    if (!this.canPlay() || this.inHome || this.player.isSwimming || this.player.mounted) return;
    this.state.inventory = { ...this.inventory.data };
    if (!gatherCopyStillReady(this.state, action)) return;

    if (action.tool === 'shovel') {
      const { x, y } = action.target;
      if (this.tileDistance(action.target) > 78 || !this.clearReach(action.target)) return;
      const result = this.farming.prepare(x, y, this.inventory, this.soilGround());
      if (result.ok) {
        const count = toolWork(this.state, action.tool);
        for (let n = 1; n < count; n++) {
          if (this.clearReach({ x: x + n, y })) this.farming.prepare(x + n, y, this.inventory, this.soilGround());
        }
        spendDurability(this.state, action.tool);
        this.resourceFeedback(action.target);
        gameAudio.play('plant');
      }
      this.ui.toast(result.message);
    } else {
      let done = false;
      for (const target of action.nodes) {
        const node = this.world.resourceAt(target.x, target.y);
        if (node?.id !== target.id || node.kind !== 'fiber' || this.tileDistance(node) >= 80 || !this.clearReach(node)) continue;
        const result = this.resources.hit(node, 'hand', this.inventory, this.state, undefined, resourceGroundSink(this.state, 'property', node));
        if (!result.depleted) continue;
        this.world.removeResource(node.id);
        if (!this.resourceLifecycle?.collected(node)) this.state.depletedResources.push(node.id);
        this.resourceFeedback(node);
        done = true;
      }
      if (done) {
        spendDurability(this.state, action.tool);
        gameAudio.play('plant');
      }
      this.ui.toast(done ? 'Vegetação recolhida.' : 'Aproxime-se de uma planta coletável.');
    }
    this.afterAction();
  }

  captureMap(): Promise<string> {
    const width = (this.inHome ? this.homeSize.width : WORLD_WIDTH) * TILE;
    const height = (this.inHome ? this.homeSize.height : WORLD_HEIGHT) * TILE;
    const scale = Math.min(1, 960 / width);
    const texture = this.make.renderTexture({ width: Math.round(width * scale), height: Math.round(height * scale) }, false);
    texture.camera.setZoom(scale).setScroll(0, 0).setOrigin(0, 0);
    this.children.depthSort();
    const objects = this.children.list.filter(object => !this.daylight?.contains(object) && object !== this.selection && object !== this.player.sprite && 'visible' in object && object.visible);
    texture.draw(objects);
    return new Promise(resolve => texture.snapshot(image => {
      const url = image instanceof HTMLImageElement ? image.src : '';
      texture.destroy(); resolve(url);
    }));
  }

  persist(): boolean {
    if (this.forestActive||this.villageActive) return true;
    if (!this.running || !this.state || this.editingMap) return false;
    const ok = saveGame(this.snapshotState());
    if (!ok && !this.saveWarningShown) {
      this.saveWarningShown = true;
      this.ui.toast('Não foi possível salvar localmente. Seu progresso atual dura apenas nesta sessão.');
    }
    return ok;
  }

  private snapshotState(): SaveData {
    syncToolInstances(this.inventory.data,this.state.economy6?.tools);
    this.animals?.store();
    return structuredClone({
      ...this.state,
      quickbar: this.ui.getQuickbar(),
      player: this.inHome ? { ...this.outdoorPosition } : this.playerPosition(),
      home: structuredClone(this.home.data),
      homePosition: this.inHome ? this.playerPosition() : undefined,
      inventory: { ...this.inventory.data },
      crops: this.farming.crops.map(crop => ({ ...crop })),
      preparedSoil: this.farming.preparedSoil.map(p => ({ ...p })),
      restoredFarmSoil: this.farming.restoredFarmSoil.map(p => ({ ...p })),
      farmingProgress: { ...this.farming.progress },
      buildings: this.building.buildings.map(building => ({ ...building })),
      resourceProgress: this.resources.progress.map(entry => ({ ...entry })),
      equippedTool: this.tool,
    });
  }

  private loadState(data: SaveData): void {
    data=structuredClone(data);initializeHomestead(data);initializePetShelter(data);
    this.rescueToken++;this.rescueStarting=false;this.rescueView?.destroy();this.rescueView=undefined;this.bentoView?.destroy();this.bentoView=undefined;this.unregisterBentoNavigation?.();
    this.homeTransitionActive=false;this.homeTransitionToken++;this.homePassage.reset();this.homeDoorWarningShown=false;
    this.fieldsPassage.reset();this.exitPassage.reset();this.villagePassage.reset();this.lakePassage.reset();this.exitWarningShown=false;
    this.daylight?.destroy();
    this.cancelToolActions(); this.toolVisual = undefined;
    this.craftJob = null;
    this.inHome = false;
    this.homeView = undefined;
    this.outdoorVisibility.clear();
    this.machineView?.destroy();this.machineView=undefined;
    this.farmView?.destroy();this.farmView=undefined;
    this.animals?.destroy();this.animals=undefined;

    getAmbientBirds(this)?.destroy();
    this.helpers?.destroy();this.helpers=undefined;this.visit?.destroy();this.visit=undefined;this.survivors?.destroy();this.survivors=undefined;
    destroySceneChildren(this);
    this.state = structuredClone(data);this.ui.setGameplayLocked(rescuePending(this.state));

    this.supplySprites = [];
    this.ui.setQuickbar(data.quickbar ?? emptyQuickbar());
    this.inventory = new Inventory(this.state.inventory);
    this.farming = new Farming(data.crops, data.preparedSoil, data.farmingProgress, data.restoredFarmSoil);
    this.farming.progress.harvested ||= data.inventory.turnip > 0;
    this.building = new Building(data.buildings, data.day);
    this.resources = new Resources(data.resourceProgress);
    this.home = new Home(data.home, true, playerHomeSize(data));
    // Partida carregada (ou outra partida): obras antigas não viram aviso novo.
    if(this.projectDay===undefined||data.day<this.projectDay)this.projectDay=data.day;
    // Depois que o mundo e a horta foram montados: desenha a estufa (ou escolhe o lugar dela).
    this.time.delayedCall(0,()=>{this.drawGreenhouse();this.ensureGreenhouse();});
    this.cropSprites = [];
    this.soilSprites = []; this.soilSignature = '';
    this.buildingSprites = [];
    this.roofSprites = [];
    this.cropSignature = '';
    this.buildingSignature = '';
    this.world = createWorld(this, data.depletedResources, data.buildings, data.mapEdits, 'world', (x,y)=>this.farming.isPrepared(x,y), this.state.petShelter);
    this.petShelterView = this.state.petShelter ? drawPetShelter(this, this.state.petShelter) : undefined;
    setupAnimalArt(this);
    // A warm refuge in the opening only; the facade and gameplay lighting stay intact.
    const house=this.children.list.find(object=>(object as Phaser.GameObjects.Image).texture?.key==='asset-house') as Phaser.GameObjects.Image|undefined;
    this.titleLights=(house?drawHouseWindowGlow(this,house):undefined)?.setVisible(false)??this.add.graphics().setVisible(false);
    // Uma estação já salva tem prioridade sobre novos pontos de coleta.
    for (const b of data.buildings) {
      for (const point of buildingFootprint(b)) {
        const resource = this.world.resourceAt(point.x, point.y);
        if (resource && !this.state.depletedResources.includes(resource.id)) {
          this.world.removeResource(resource.id);
          if(!this.resourceLifecycle?.collected(resource))this.state.depletedResources.push(resource.id);
          const partial = this.resources.progress.findIndex(entry => entry.id === resource.id);
          if (partial >= 0) this.resources.progress.splice(partial, 1);
        }
      }
    }
    this.cropSoil = this.add.graphics().setDepth(-49);
    this.damageMarks = this.add.graphics().setDepth(3500);
    this.player = new Player(this, data.profile, data.player.x, data.player.y);
    this.helpers=new SurvivorResidentsView(this,()=>{this.state.inventory={...this.inventory.data};return{save:this.state,area:'property',player:this.player,visible:this.running&&!this.inHome&&this.titleBackgroundMode==='off',blocked:(x,y)=>(farmBlocked(this.state,x,y)||machineReserved(this.state,'property',x,y))||this.world.isBlocked(x,y)||this.building.isBlocked(x,y)};},this.ui,()=>{Object.assign(this.inventory.data,this.state.inventory);this.updateHUD();});
    this.survivors=new PropertySurvivorsView(this,{state:()=>this.state,player:()=>this.player,visible:()=>this.running&&!this.inHome&&this.titleBackgroundMode==='off',active:()=>this.canPlay(),blocked:(x,y)=>farmBlocked(this.state,x,y)||machineReserved(this.state,'property',x,y)||this.world.isBlocked(x,y)||this.building.isBlocked(x,y)});
    this.visit=new PropertyVisit(this,{state:()=>this.state,snapshot:()=>this.snapshotState(),player:()=>this.player,visible:()=>this.running&&!this.inHome&&this.titleBackgroundMode==='off',active:()=>this.canPlay(),blocked:(x,y)=>farmBlocked(this.state,x,y)||machineReserved(this.state,'property',x,y)||this.world.isBlocked(x,y)||this.building.isBlocked(x,y),pause:v=>this.setPaused(v),toast:m=>this.ui.toast(m),syncInventory:inv=>this.syncInventory(inv)});
    this.toolVisual = new ToolVisual(this, data.profile);
    const direction = data.player.direction;
    this.player.facing = directionVector(direction ?? 'down');
    this.input.keyboard?.resetKeys();
    this.player.update(0, this.movementBlocked, this.movementBlockedPoint,true,this.swimmingPoint);
    this.recoverPlayerPosition();
    this.resourceLifecycle=new ResourceLifecycle(this.state,'property',this.world,(x,y)=>!propertyFieldsApproach(x,y)&&!(farmReserved(this.state,x,y)||machineReserved(this.state,'property',x,y))&&!wellSiteTile(x,y)&&!homesteadResourceReserved(x,y)&&!(this.state.petShelter&&shelterReserved(this.state.petShelter,x,y))&&!this.world.isBlocked(x,y)&&!this.world.resourceAt(x,y)&&!this.farming.isPrepared(x,y)&&!this.building.buildings.some(b=>buildingFootprint(b).some(p=>p.x===x&&p.y===y))&&Math.hypot(x-this.player.x/TILE,y-this.player.y/TILE)>3&&[this.state.mapEdits?.points?.entry,this.state.mapEdits?.points?.exit,{x:25,y:18}].every(p=>!p||Math.hypot(x-p.x,y-p.y)>3)&&(this.animals?.animals??this.state.animalPositions?.property??[]).every(a=>Math.hypot(x-a.x/TILE,y-a.y/TILE)>2));
    this.resources=new Resources(this.state.resourceProgress);
    this.animals=new AnimalPopulation(this,this.state,'property',this.animalBlocked,PLAYER_SPEED,()=>treeTiles(this.world.resources));
    this.recoverPlayerPosition();
    this.world.updateOcclusion(this.player.x, this.player.y);
    this.selection = this.add.graphics().setDepth(4000);
    this.daylight = new Daylight(this, WORLD_WIDTH * TILE, WORLD_HEIGHT * TILE);
    this.installCompanions();
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH * TILE, WORLD_HEIGHT * TILE);
    this.updateZoom();
    this.cameras.main.startFollow(this.player, false, 0.12, 0.12);
    this.cameras.main.centerOn(this.player.x, this.player.y);
    this.tool = isLegacyHouseTool(data.equippedTool)?'hand':data.equippedTool;
    this.machineView=new MachineView(this,()=>this.state,()=>this.inHome?undefined:'property');
    this.farmView=new FarmConstructionView(this,()=>this.state,()=>[this.player,...(this.animals?.animals??[])]);
    this.lastAim = null;
    this.saveTimer = 0;
    this.saveWarningShown = false;
    this.nextInteractionAt = 0;
    this.hudTimer = 0;
    this.currentRegion = getRegionAt(Math.floor(this.player.x / TILE), Math.floor(this.player.y / TILE)).id;
    this.syncSprites();
    this.updateNight();
    this.updateShelter();
    if (data.homePosition) this.enterHome(data.homePosition, false);
    this.unregisterBentoNavigation=registerBentoPropertyNavigation(this.state,{fits:p=>[[-7,-5],[7,-5],[-7,3],[7,3]].every(([x,y])=>!machinePointBlocked(this.state,'property',p.x+x,p.y+y)&&!farmPointBlocked(this.state,p.x+x,p.y+y)&&!this.world.isBlockedPoint(p.x+x,p.y+y)&&!this.building.isBlocked(Math.floor((p.x+x)/32),Math.floor((p.y+y)/32))),allows:(a,b)=>bridgeAllowsStep(a.x,a.y,b.x,b.y,this.world.isSwimmingPoint)});
    this.bentoView=new BentoTravelView(this,()=>this.state,()=>this.player,()=>this.inHome?'home':'property',this.ui,undefined,this.bentoWorkRuntime);
    if(this.state.animalEscort)this.ui.toast('Leve o animal ao cercado e aperte G para soltá-lo.');
    // A dica (porta, poço, animal...) já vale para onde o jogador apareceu, sem esperar o primeiro passo.
    if(this.running)this.updateHUD();
  }

  private beginRescueScene():void {
    if(!this.inHome||!this.state.mineRescue||this.rescueStarting)return;
    this.rescueStarting=true;this.ui.setGameplayLocked(true);const token=++this.rescueToken;
    this.paused=true;this.cancelToolActions();this.toolVisual?.hide();this.input.keyboard?.resetKeys();
    this.rescueView=new MineRescueView(this,this.snapshotState());this.player.sprite.setVisible(false);this.bentoView?.update();
    this.cameras.main.fadeIn(SCENE_FADE_MS);
    this.time.delayedCall(SCENE_FADE_MS+650,()=>{
      if(token!==this.rescueToken)return;this.rescueView?.wake();
      this.ui.showDialogue('Bento',rescueDialogue(this.state),()=>this.finishRescueScene(token));
    });
  }
  private finishRescueScene(token:number):void {
    if(token!==this.rescueToken)return;
    const draft=this.snapshotState();
    if(!acknowledgeMineRescue(draft,saveGame)){
      this.time.delayedCall(0,()=>this.ui.showDialogue('Bento',['Ainda não foi possível salvar o seu retorno. Vamos tentar novamente antes de você se levantar.'],()=>this.finishRescueScene(token)));return;
    }
    this.state.mineRescue=draft.mineRescue;this.state.bentoTravel=draft.bentoTravel;
    this.cameras.main.fadeOut(220);
    this.time.delayedCall(220,()=>{
      if(token!==this.rescueToken)return;
      this.rescueView?.destroy();this.rescueView=undefined;this.player.sprite.setVisible(true);this.input.keyboard?.resetKeys();
      this.rescueStarting=false;this.ui.setGameplayLocked(false);this.paused=false;this.updateHUD();this.cameras.main.fadeIn(220);this.persist();
    });
  }

  changeCameraZoom(direction: -1 | 0 | 1): void {
    if (!this.canPlay()) return;
    const next = stepCameraZoom(this.cameraZoomFactor, direction);
    if (next === this.cameraZoomFactor) { this.ui.updateCameraZoom(next,true,true); return; }
    this.cameraZoomFactor = next;
    saveCameraZoom(next);
    this.updateZoom(true,true);
  }

  private handleCameraWheel = (event: WheelEvent): void => {
    // Only the scene canvas consumes wheel input. Panels keep their own scrolling,
    // and browser zoom / trackpad pinch shortcuts are left to the browser.
    if (!this.canPlay() || event.ctrlKey || event.metaKey || event.altKey || !event.deltaY) return;
    event.preventDefault();
    if (event.timeStamp - this.lastWheelZoomAt > 250) this.wheelZoomDistance = 0;
    this.lastWheelZoomAt = event.timeStamp;
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.scale.height : 1);
    if (Math.sign(pixels) !== Math.sign(this.wheelZoomDistance)) this.wheelZoomDistance = 0;
    this.wheelZoomDistance += pixels;
    if (Math.abs(this.wheelZoomDistance) < 40) return;
    this.changeCameraZoom(this.wheelZoomDistance < 0 ? 1 : -1);
    this.wheelZoomDistance = 0;
  };

  private handleCameraResize = (): void => { if (this.mapEditor) this.mapEditor.resize(); else this.updateZoom(); };

  private updateZoom(animate = false, reveal = false): void {
    if(!this.player)return;
    if (this.titleBackgroundMode !== 'off') { this.updateTitleBackground(0); return; }
    const camera = this.cameras.main;
    const homeWidth = this.homeSize.width * TILE, homeHeight = this.homeSize.height * TILE;
    const zoom = baseCameraZoom(this.scale.width, this.scale.height, this.inHome ? homeHeight : undefined) * this.cameraZoomFactor;
    camera.zoomEffect.reset();
    if (animate) camera.zoomTo(zoom, 180, 'Sine.easeOut', true);
    else camera.setZoom(zoom);
    if (this.inHome) {
      camera.setBackgroundColor('#1b2b26');
      if (homeFitsCamera(this.scale.width, this.scale.height, zoom, homeWidth, homeHeight)) {
        camera.stopFollow().removeBounds().centerOn(homeWidth / 2, homeHeight / 2);
      } else {
        // Close views follow the player; the whole room stays centered when it fits.
        camera.setBounds(-TILE, -TILE, homeWidth + 2 * TILE, homeHeight + 2 * TILE)
          .startFollow(this.player, false, .12, .12).centerOn(this.player.x, this.player.y);
      }
    } else {
      camera.setBounds(0, 0, WORLD_WIDTH * TILE, WORLD_HEIGHT * TILE).setBackgroundColor('#6b8053')
        .startFollow(this.player, false, .12, .12);
    }
    this.ui.updateCameraZoom(this.cameraZoomFactor, this.canPlay(),reveal);
  }

  private feetTiles(x = this.player.x, y = this.player.y): TilePoint[] {
    return [[-7, -5], [7, -5], [-7, 3], [7, 3]].map(([ox, oy]) => ({ x: Math.floor((x + ox) / TILE), y: Math.floor((y + oy) / TILE) }));
  }

  private recoverPlayerPosition(): void {
    const clearFeet = (x: number, y: number): boolean => [[-7, -5], [7, -5], [-7, 3], [7, 3]]
      .every(([ox, oy]) => !this.movementBlockedPoint(x + ox, y + oy));
    if (clearFeet(this.player.x, this.player.y)) return;
    const startX = Math.floor(this.player.x / TILE);
    const startY = Math.floor(this.player.y / TILE);
    for (let radius = 0; radius < Math.max(WORLD_WIDTH, WORLD_HEIGHT); radius++) {
      for (let y = startY - radius; y <= startY + radius; y++) for (let x = startX - radius; x <= startX + radius; x++) {
        if (Math.max(Math.abs(x - startX), Math.abs(y - startY)) !== radius) continue;
        const px = x * TILE + 16; const py = y * TILE + 16;
        if (clearFeet(px, py)) {
          this.player.x = px; this.player.y = py;
          this.player.sprite.setPosition(px, py);
          return;
        }
      }
    }
  }

  private canPlay(): boolean { return !rescuePending(this.state) && !this.rescueStarting && !this.homeTransitionActive && !this.forestActive && !this.villageActive && !this.editingMap && this.running && !this.paused && !this.ui.isModalOpen() && !this.adminMenu?.isOpen && !document.hidden; }
  private blocked = (x: number, y: number): boolean => this.inHome ? this.home.isBlocked(x, y)
    : (farmBlocked(this.state,x,y)||machineReserved(this.state,'property',x,y))||this.world.isBlocked(x, y) || this.building.isBlocked(x, y);

  private animalBlocked=(x:number,y:number):boolean=>machineReserved(this.state,'property',x,y)||this.world.isBlocked(x,y)||this.farming.isPrepared(x,y)||this.building.isBlocked(x,y);
  private allowLeashMovement=(x:number,y:number):boolean=>(this.inHome || bridgeAllowsStep(this.player.x,this.player.y,x,y,this.world.isSwimmingPoint)) && (this.animals?.allowsPlayerCenter(x,y,this.player)??true);
  private releaseRope():void {
    if(!this.state.animalEscort)return;Object.assign(this.state.inventory,this.inventory.data);
    if(releaseAnimalEscort(this.state)){Object.assign(this.inventory.data,this.state.inventory);this.animals?.store();this.animals?.destroy();this.animals=new AnimalPopulation(this,this.state,'property',this.animalBlocked,PLAYER_SPEED,()=>treeTiles(this.world.resources));this.updateHUD();this.persist();this.ui.toast('Corda solta e guardada.');}
  }
  private movementBlocked=(x:number,y:number):boolean=>this.inHome?this.home.isBlocked(x,y):(farmBlocked(this.state,x,y)||machineReserved(this.state,'property',x,y))||invitationGateBlocked(this.state,'property',(x+.5)*TILE,(y+.5)*TILE)||this.world.isSolid(x,y)||this.building.isBlocked(x,y);
  private movementBlockedPoint=(x:number,y:number):boolean=>!!this.bentoView?.blocks(x,y)||(this.inHome?this.home.isBlocked(Math.floor(x/TILE),Math.floor(y/TILE)):!!this.animals?.blocksPoint(x,y)||(farmPointBlocked(this.state,x,y)||machinePointBlocked(this.state,'property',x,y))||!!this.helpers?.blocked(x,y)||invitationGateBlocked(this.state,'property',x,y)||this.world.isSolidPoint(x,y)||this.building.isBlocked(Math.floor(x/TILE),Math.floor(y/TILE)));
  private swimmingPoint=(x:number,y:number):number=>this.inHome||bridgeAtPoint(x,y)?0:sampleWaterDepth((px,py)=>!this.building.at(Math.floor(px/TILE),Math.floor(py/TILE),'floor')&&this.world.isWaterGroundPoint(px,py),x,y);

  private blockedPoint = (x: number, y: number): boolean => {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (this.inHome) return this.home.isBlocked(tx, ty);
    // A floor already saved on dry land covers a newly rounded shoreline sliver.
    // It never overrides solid obstacles or an original water cell.
    const savedFloor = this.building.at(tx, ty, 'floor')?.kind === 'floor' && !this.world.isBlocked(tx, ty);
    return (farmPointBlocked(this.state,x,y)||machinePointBlocked(this.state,'property',x,y))||(this.world.isBlockedPoint(x, y) && !savedFloor) || this.building.isBlocked(tx, ty);
  };

  private handleKey = (event: KeyboardEvent): void => {
    this.restoreSoilHeld = event.shiftKey;
    if(rescuePending(this.state)||this.rescueStarting)return;
    if(this.homeTransitionActive){event.preventDefault();return;}
    if (this.forestActive||this.villageActive) return;
    if (this.editingMap) return;
    if (event.ctrlKey && event.shiftKey && event.key === 'F10' && this.running) {
      event.preventDefault(); if (!event.repeat) this.openAdminMenu(); return;
    }
    if (this.adminMenu?.isOpen) {
      if (event.key === 'Escape') { event.preventDefault(); this.adminMenu.minimize(); }
      return;
    }
    const target = event.target;
    if (event.key !== 'Escape' && target instanceof HTMLElement && target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (DEVELOPMENT_TOOLS && event.key === 'F2' && !event.repeat) { event.preventDefault(); this.openMapEditor(); return; }
    if (event.key === ' ' && target instanceof HTMLElement && target.closest('button')) return;
    if (this.canPlay() && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    if (event.key === 'Escape' && this.running) {
      event.preventDefault();
      if (!this.ui.dismissTopToolbar()) this.ui.togglePause();
      return;
    }
    if (event.key.toLowerCase() === 'i' && this.running) { this.ui.toggleInventory(this.inventory.data); return; }
    if (event.key.toLowerCase() === 'c' && this.running) { event.preventDefault(); this.ui.toggleCrafting(this.inventory.data, this.nearWorkbench()); return; }
    if (event.key.toLowerCase() === 'b' && this.running) {
      event.preventDefault();
      if (this.inHome) this.ui.toast('Use H para personalizar os móveis da casa.');
      else this.ui.toggleBuilding(this.inventory.data, this.nearWorkbench());
      return;
    }
    if (event.key.toLowerCase() === 'm' && this.running) { event.preventDefault(); this.ui.toggleMap(); return; }
    if (event.key.toLowerCase() === 'h' && this.running) { event.preventDefault(); this.openHomeMenu(); return; }
    if (!this.canPlay()) return;
    if (event.key === 'Shift') { this.updateHUD(); return; }
    if (!event.ctrlKey && !event.metaKey && !event.altKey) {
      if (event.key === '+' || event.key === '=' || event.key === '-' || event.key === '_' || event.key === 'Home') {
        event.preventDefault();
        this.changeCameraZoom(event.key === 'Home' ? 0 : event.key === '-' || event.key === '_' ? -1 : 1);
        return;
      }
    }
    const number = Number(event.key);
    if (event.key >= '1' && event.key <= '9') this.ui.activateSlot(number - 1);
    if (event.key === '0') this.selectTool('wall');
    if (event.key.toLowerCase() === 'p') this.selectTool('door');
    if(!event.ctrlKey&&!event.metaKey&&!event.altKey&&event.key.toLowerCase()==='r'&&(this.tool==='roof'||this.tool==='gate'||this.tool==='bench')) {
      this.rotation=(this.tool==='gate'||this.tool==='bench')?((this.rotation+1)%4 as 0|1|2|3):this.rotation%2?0:1;
      this.ui.toast(this.tool==='bench'?`Banco voltado para ${['sul','oeste','norte','leste'][this.rotation]}.`:this.tool==='gate'?gatePlacementLabel({rotation:this.rotation,gateFlip:this.gateFlip}):this.rotation?'Cobertura na vertical.':'Cobertura na horizontal.');this.updateHUD();
    }
    if(!event.ctrlKey&&!event.metaKey&&!event.altKey&&event.key.toLowerCase()==='f'&&this.tool==='gate') {
      event.preventDefault();this.gateFlip=!this.gateFlip;this.ui.toast(gatePlacementLabel({rotation:this.rotation,gateFlip:this.gateFlip}));this.updateHUD();
    }
    if (event.key.toLowerCase() === 'g') {event.preventDefault();this.releaseRope();return;}
    if (event.key.toLowerCase() === 'e') { event.preventDefault(); this.interact(undefined, event.shiftKey); }
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    if (event.key !== 'Shift') return;
    this.restoreSoilHeld = false;
    if (this.canPlay()) this.updateHUD();
  };

  private handlePageHide = (): void => { if (this.running) this.persist(); };
  private handleContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
    if (this.editingMap) return;
    if (!this.running || this.adminMenu?.isOpen) return;
    if (this.ui.dismissTopToolbar()) return;
    if (!this.ui.isModalOpen()) this.ui.toggleTopToolbar();
  };
  private handleVisibility = (): void => {
    if (document.hidden && this.running) {
      this.cancelToolActions(); this.toolVisual?.hide();
      this.persist(); this.input.keyboard?.resetKeys();
    }
  };
  private handleBlur = (): void => { if (!this.editingMap && this.running && !this.ui.isModalOpen() && !this.adminMenu?.isOpen) this.ui.togglePause(); };

  private tileDistance(tile: TilePoint): number {
    return Phaser.Math.Distance.Between(this.player.x, this.player.y, tile.x * TILE + TILE / 2, tile.y * TILE + TILE / 2);
  }

  private clearReach(tile: TilePoint): boolean {
    const targetX = tile.x * TILE + 16; const targetY = tile.y * TILE + 16;
    const steps = Math.max(1, Math.ceil(Phaser.Math.Distance.Between(this.player.x, this.player.y, targetX, targetY) / 4));
    for (let i = 1; i < steps; i++) {
      const x = Math.floor((this.player.x + (targetX - this.player.x) * i / steps) / TILE);
      const y = Math.floor((this.player.y + (targetY - this.player.y) * i / steps) / TILE);
      if ((x !== tile.x || y !== tile.y) && this.blocked(x, y)) return false;
    }
    return true;
  }

  /** Retrato de lado (virado para a direita, parado) de um animal da fazenda, para o painel do abrigo. */
  private animalPortrait(animalId: string): string | undefined {
    const kind = animalId === HORSE_ID ? 'horse' : DOMESTIC_ANIMALS.find(a => a.id === animalId)?.kind;
    if (!kind || !animatedAnimal(kind) || !this.textures.exists(animalTexture(kind))) return;
    try { return this.textures.getBase64(animalTexture(kind), String(animalFrame(kind, 'right', false, 0))); } catch { return; }
  }
  private nearWorkbench(kind: 'workbench' | 'constructionBench' = 'workbench'): boolean {
    if (this.inHome) return false;
    return this.building.buildings.some(b => b.kind === kind && this.tileDistance(b) <= 112 && this.clearReach(b));
  }
  /** Bancadas ao alcance: de trabalho e de construção. */
  private nearStations() { return { workbench: this.nearWorkbench(), construction: this.nearWorkbench('constructionBench') }; }

  private targetTile(): TilePoint {
    if (this.lastAim && this.time.now < this.aimUntil && (isFarmTool(this.tool)||this.tileDistance(this.lastAim) <= 75)) return this.lastAim;
    return {
      x: Math.floor((this.player.x + this.player.facing.x * 28) / TILE),
      y: Math.floor((this.player.y + this.player.facing.y * 28) / TILE),
    };
  }

  private nearestResource(): ResourceNode | undefined {
    const nearby = this.world.resources.filter(r => this.tileDistance(r) <= 62 && this.clearReach(r));
    const usable = nearby.filter(r => RESOURCE_DEFINITIONS[r.kind].tool === 'hand' || RESOURCE_DEFINITIONS[r.kind].tool === this.tool);
    return (usable.length ? usable : nearby).sort((a, b) => this.tileDistance(a) - this.tileDistance(b))[0];
  }

  private soilGround(): SoilGround {
    return {
      area: 'property',
      terrainAt: (x,y) => this.state.mapEdits?.terrain[`${x},${y}`]
        ?? (this.world.isWater(x,y) ? 'water' : isBridgeTile(x,y) ? 'wood' : this.world.isFarm(x,y) ? 'soil' : isPathTile(x,y) ? 'path' : 'grass'),
      occupied: (x,y) => (farmReserved(this.state,x,y)||machineReserved(this.state,'property',x,y))||this.world.isBlocked(x,y) || (!this.world.isFarm(x,y) && !this.world.isBuildable(x,y))
        || !!this.world.resourceAt(x,y) || this.building.buildings.some(b => buildingFootprint(b).some(p => p.x===x && p.y===y))
        || (this.animals?.animals.some(a => Math.floor(a.x/TILE)===x && Math.floor(a.y/TILE)===y) ?? false),
      reserved: (x,y) => !!this.state.petShelter&&shelterReserved(this.state.petShelter,x,y) || (x>=20 && x<=28 && y>=9 && y<=17) || (x>=24 && x<=26 && y>=18 && y<=19)
        || [this.state.mapEdits?.points?.entry,this.forestGate()].some(p => !!p && Math.abs(x-p.x)<=1 && Math.abs(y-p.y)<=1),
    };
  }

  private animalOccupies(x:number,y:number):boolean {
    return this.animals?.animals.some(a=>a.brain.occupiesTile(x,y))??false;
  }

  private freeForBuilding(x: number, y: number, kind: BuildingData['kind']): boolean {
    if ((farmReserved(this.state,x,y)||machineReserved(this.state,'property',x,y))||this.state.petShelter && shelterReserved(this.state.petShelter,x,y)) return false;
    if (!this.world.isBuildable(x, y) || this.farming.isPrepared(x, y) || this.farming.cropAt(x, y)) return false;
    if (buildingLayer(kind) === 'structure') {
      if (this.feetTiles().some(point => point.x === x && point.y === y) || this.animalOccupies(x,y)) return false;
    }
    if (kind === 'door' || kind === 'gate') {
      // Há espaço para entrar/sair por pelo menos um eixo.
      const passable = (tx: number, ty: number) => !this.blocked(tx, ty);
      if (!((passable(x, y - 1) && passable(x, y + 1)) || (passable(x - 1, y) && passable(x + 1, y)))) return false;
    }
    return true;
  }

  private placementReason(tile: TilePoint, kind: BuildingData['kind']): string {
    const piece: BuildingData = { ...tile, kind, ...((kind === 'roof' || kind === 'gate') ? { rotation: this.rotation } : {}) };
    if (!buildingFootprint(piece).every(point => this.freeForBuilding(point.x, point.y, kind)
      && !this.building.at(point.x, point.y, buildingLayer(kind)))) return 'Espaço bloqueado ou camada ocupada.';
    const requirements = BUILD_REQUIREMENTS[kind];
    if (requirements.tools.some(item => !this.inventory.has(item))) return 'Fabrique um martelo antes de construir.';
    if (requirements.nearWorkbench && !this.nearWorkbench()) return 'Aproxime-se de uma bancada.';
    if (!this.inventory.canAfford(BUILD_COSTS[kind])) return kind==='bench'?'Fabrique o banco na bancada de construção ou compre um pronto na vila.':'Faltam materiais. Consulte o custo abaixo.';
    return '';
  }

  private blueprintReason(origin: TilePoint): string {
    for (const relative of BLUEPRINT_SHELTER) {
      const piece = { ...relative, x: relative.x + origin.x, y: relative.y + origin.y };
      if (!buildingFootprint(piece).every(point => this.freeForBuilding(point.x, point.y, piece.kind)
        && !this.building.at(point.x, point.y, buildingLayer(piece.kind)))) return 'O projeto precisa de uma área livre de 3×3.';
    }
    if (this.blocked(origin.x + 1, origin.y + 3)) return 'Deixe acesso livre ao sul da porta.';
    if (!this.inventory.has('hammer')) return 'Fabrique um martelo antes de construir.';
    if (!this.nearWorkbench()) return 'Aproxime-se de uma bancada.';
    if (!this.inventory.canAfford(BLUEPRINT_COST)) return 'Faltam materiais para o projeto. Consulte B.';
    return '';
  }

  private farmPlacementTileReason(x:number,y:number):string{
    if(machineReserved(this.state,'property',x,y))return 'Uma máquina ocupa esse espaço.';
    if(propertyFieldsApproach(x,y))return 'Deixe livre a passagem para os Campos Abertos.';
    if(this.world.isBlocked(x,y)||wellSiteTile(x,y)||x>=23&&x<=26&&y>=16&&y<=19||this.state.petShelter&&shelterReserved(this.state.petShelter,x,y))return 'Há obstáculos neste local.';
    if(this.world.resourceAt(x,y)||this.world.resources.some(r=>r.kind==='standingTree'&&Math.hypot(r.x-x,r.y-y)<1.6))return 'Limpe o terreno antes de colocar a base.';
    if(this.state.villageInstallations?.some(p=>Math.abs(p.x-x)<=1&&Math.abs(p.y-y)<=1))return 'Uma instalação já ocupa esta área.';
    if(this.farming.isPrepared(x,y)||this.farming.cropAt(x,y))return 'Retire os canteiros e plantações desta área.';
    if(this.building.buildings.some(b=>buildingFootprint(b).some(p=>p.x===x&&p.y===y)))return 'Já existe uma construção aqui.';
    const terrain=this.state.mapEdits?.terrain[`${x},${y}`],samples=[[2,2],[30,2],[2,30],[30,30],[16,16]];
    if(isBridgeTile(x,y)||terrain==='path'||terrain==='wood'||terrain==='paving'||!terrain&&samples.some(([dx,dy])=>roadDistanceAt(x*32+dx,y*32+dy)<4))return 'Deixe os caminhos da propriedade livres.';
    if(samples.some(([dx,dy])=>this.world.isWaterGroundPoint(x*32+dx,y*32+dy)||this.world.isSolidPoint(x*32+dx,y*32+dy)))return 'A base precisa ficar inteiramente em terra firme e livre.';
    if(this.feetTiles().some(p=>p.x===x&&p.y===y)||this.animalOccupies(x,y)||this.helpers?.blocked(x*32+16,y*32+16)||this.bentoView?.blocks(x*32+16,y*32+16))return 'Espere os personagens e animais saírem da área.';
    return '';
  }
  private interact(explicitTile?: TilePoint, restoreSoil = false): void {
    if(this.canPlay()&&exhausted(this.state)){
      if(this.inHome)this.interactHome(explicitTile);
      else blockExhausted(this.state,this.ui);
      return;
    }
    if (this.gather.active) return;
    if(this.canPlay()&&!this.inHome&&!this.player.isSwimming&&isFarmTool(this.tool)){
      const p=explicitTile??this.targetTile(),result=placeFarmBase(this.farmRuntime,this.tool.slice(5)as FarmKind,p.x,p.y);this.ui.toast(result.message);if(result.ok){gameAudio.play('build');this.selectTool('hand');}return;
    }
    if(this.canPlay()&&!this.inHome&&!this.player.isSwimming&&this.tool==='hand'){
      const oven=nearEmptyOven(this.machineRuntime);
      if(oven){this.ui.showCookbook(()=>this.getFishingState(),id=>{this.ui.closeModal();const r=loadOven(this.machineRuntime,oven.id,id);this.ui.toast(r.message);if(r.ok){gameAudio.play('craft');this.updateHUD();}return r;},{station:'oven',onPickUp:()=>{this.ui.closeModal();const r=collectMachine(this.machineRuntime,oven.id);this.ui.toast(r.message);return r;}});return;}
      const result=interactMachine(this.machineRuntime,this.ui.getActiveItem());if(result){this.ui.toast(result.message);return;}
      const door=nearFarmDoor(this.state,this.player);if(door){this.enterFarmInterior(door.id);return;}
      const site=nearFarmSite(this.state,this.player);if(site){showFarmConstruction(this.ui,this.farmRuntime,site.id,id=>this.enterFarmInterior(id),animalId=>this.animalPortrait(animalId));return;}
    }
    if(isFarmTool(this.tool))return;

    if(this.canPlay()&&!this.inHome&&this.visit?.interact())return;
    if(this.canPlay()&&!this.inHome&&this.tool==='hand'&&this.helpers?.interact())return;
    const forge=this.state.villageInstallations?.find(f=>f.kind==='forge'&&Math.hypot(f.x*32+16-this.player.x,f.y*32+16-this.player.y)<70);
    if(forge&&!this.inHome&&this.canPlay()&&this.tool==='hand'&&!this.ui.isModalOpen()){
      this.setPaused(true);openBlacksmithPanel(()=>this.snapshotState(),change=>{const before=this.snapshotState(),draft=structuredClone(before),r=change(draft);if(r.ok){if(!saveGame(draft))return{ok:false,message:'Falha ao salvar. Operação cancelada.'};this.state=draft;Object.assign(this.inventory.data,draft.inventory);this.updateHUD();}return r;},()=>this.setPaused(false),true);return;
    }

    if (!this.canPlay() || this.toolBusy || this.world.well?.busy || this.time.now < this.nextInteractionAt) return;
    if(this.bentoView?.talk())return;
    if (this.inHome) { this.interactHome(explicitTile); return; }
    if(this.player.isSwimming)return;
    if(this.tool==='hand'&&this.state.petShelter&&Math.hypot(this.player.x-this.state.petShelter.x,this.player.y-this.state.petShelter.y)<90){
      this.ui.showPetShelter(()=>this.snapshotState(),action=>{
        const draft=this.snapshotState(), result=action.kind==='deliver' ? deliverShelterMaterial(draft,action.item,action.amount) : shelterUpgrade(draft);
        if(result.ok){
          if(!saveGame(draft))return {ok:false,message:'Não foi possível salvar. Os materiais foram preservados.'};
          Object.assign(this.state.petShelter!,draft.petShelter);
          Object.assign(this.inventory.data,draft.inventory);
          this.petShelterView?.refresh();this.updateHUD();
        }
        return result;
      });return;
    }

    if(this.world.well&&nearPropertyWell(this.player.x,this.player.y)&&(!explicitTile||targetsPropertyWell(explicitTile.x,explicitTile.y))){
      if(this.tool!=='hand'&&this.tool!=='water'){this.ui.toast('Use as mãos ou equipe o regador para interagir com o poço.');return;}
      if(!this.state.homeSupplies?.wateringCan){this.ui.toast('Recolha o regador dentro da casa para buscar água no poço.');return;}
      if((this.state.wateringCanWater??0)>=WATER_CAPACITY){this.ui.toast('O regador já está cheio.');return;}
      this.cancelToolActions();this.toolVisual?.hide();this.player.facing=directionVector(directionFromVector(WELL_BASE.x-this.player.x,WELL_BASE.y-this.player.y));this.world.well.start();this.updateHUD();return;
    }
    if (this.tool === 'water' && this.state.homeSupplies?.wateringCan) {
      const px = Math.floor(this.player.x / TILE), py = Math.floor(this.player.y / TILE);
      for (let y = py - 1; y <= py + 1; y++) for (let x = px - 1; x <= px + 1; x++) {
        if (explicitTile && (x !== explicitTile.x || y !== explicitTile.y)) continue;
        if (this.world.isWater(x, y) && this.tileDistance({ x, y }) <= 48) {
          this.state.wateringCanWater = WATER_CAPACITY;
          this.waterFeedback({ x, y }, true);
          this.ui.toast('Regador cheio · 8 regas disponíveis.'); gameAudio.play('water');
          this.nextInteractionAt = this.time.now + 300; this.afterAction(); return;
        }
      }
    }
    let tile = explicitTile ?? this.targetTile();
    if (this.tileDistance(tile) > 78) { this.ui.toast('Chegue um pouco mais perto.'); return; }
    if (!this.clearReach(tile)) { this.ui.toast('Há um obstáculo entre você e o alvo.'); return; }
    if(this.tool==='repair') {
      const result=this.building.repairFence(tile.x,tile.y,this.inventory,this.state.day);
      this.ui.toast(result.message);if(result.ok){gameAudio.play('build');this.afterAction();}
      this.nextInteractionAt=this.time.now+220;return;
    }
    if(this.tool==='hand') {
      const gate=this.building.at(tile.x,tile.y,'structure');
      if(gate?.kind==='gate') {
        const occupied=this.feetTiles().some(p=>p.x===tile.x&&p.y===tile.y)||this.animalOccupies(tile.x,tile.y);
        const result=this.building.toggleGate(tile.x,tile.y,occupied);this.ui.toast(result.message);
        if(result.ok){gameAudio.play('door');this.afterAction();}this.nextInteractionAt=this.time.now+220;return;
      }
      const animal=this.animals?.nearest(this.player);
      if(animal&&(!explicitTile||Math.hypot((tile.x+.5)*TILE-animal.x,(tile.y+.5)*TILE-animal.y)<32)) {
        Object.assign(this.state.inventory,this.inventory.data);this.animals?.store();
        if(startAnimalEscort(this.state,animal.brain.snapshot())){Object.assign(this.inventory.data,this.state.inventory);this.ui.toast('Corda presa. Conduza o animal; G para soltar.');this.afterAction();}
        else this.ui.toast(this.state.animalEscort?'Você já está conduzindo um animal.':'Você precisa de uma corda vegetal (C).');
        this.nextInteractionAt=this.time.now+220;return;
      }
    }
    if (this.tool === 'hand') {
      const door = this.building.at(tile.x, tile.y, 'structure');
      if (door?.kind === 'door') {
        if (door.open && this.feetTiles().some(point => point.x === tile.x && point.y === tile.y)) {
          this.ui.toast('Saia da passagem antes de fechar a porta.'); return;
        }
        this.ui.toast(this.building.toggleDoor(tile.x, tile.y).message);
        gameAudio.play('door');
        this.nextInteractionAt = this.time.now + 220;
        this.afterAction(); return;
      }
      const station = this.building.at(tile.x, tile.y, 'structure');
      if (station?.kind === 'workbench' || station?.kind === 'constructionBench') { this.ui.toggleCrafting(this.inventory.data, this.nearStations(), station.kind === 'constructionBench' ? 'construction' : 'workbench'); return; }
    }
    if (this.tool === 'hoe') {
      const reason = restoreSoil ? this.farming.restoreReason(tile.x,tile.y,this.inventory)
        : this.farming.prepareReason(tile.x, tile.y, this.inventory, this.soilGround());
      if (reason) { this.ui.toast(reason); return; }
      const dx = (tile.x + .5) * TILE - this.player.x;
      const direction = dx < -4 ? 'left' : dx > 4 ? 'right' : this.player.facing.x < 0 ? 'left' : 'right';
      this.player.facing = directionVector(direction);
      this.player.update(0, this.blocked, this.blockedPoint, false);
      this.toolUse.start({ tool: 'hoe', direction, soilAction: restoreSoil ? 'restore' : 'prepare', target: { ...tile, id: 'prepare-soil', kind: 'seeds' } });
      this.nextInteractionAt = this.time.now + TOOL_USE_DURATION * 1000;
      this.updateToolVisual(); return;
    }
    // A deliberately aimed crop wins over automatic nearby resource pickup.
    if (this.tool === 'hand' && this.farming.cropAt(tile.x, tile.y)) {
      const crop = this.farming.cropAt(tile.x, tile.y), item = crop ? cropDefinition(crop.crop).harvest as import('../types').ItemId : undefined, before = item ? this.inventory.data[item] : 0;
      const result = this.farming.harvest(tile.x, tile.y, this.inventory,resourceGroundSink(this.state,'property',tile));
      if (result.ok) gameAudio.play('pickup');
      // Qualidade da colheita: só o que entrou na mochila (o que caiu no chão volta comum).
      const h = result.harvested, entered = h ? this.inventory.data[h.item] - before : 0;
      if (h && entered > 0) {
        // As melhores unidades entram primeiro no registro, até o que coube na mochila.
        const got = [...h.qualities].sort((a, b) => b - a).slice(0, entered), total = this.inventory.data[h.item];
        for (const q of [2, 1] as const) { const n = got.filter(x => x === q).length; if (n) gainQuality(this.state, h.item, total, q, n); }
      }
      this.ui.toast(result.message); this.afterAction(); return;
    }
    if (this.tool === 'hand' || this.tool === 'hatchet' || this.tool === 'pickaxe') {
      const resource = explicitTile ? this.world.resourceAt(tile.x, tile.y)
        : this.world.resourceAt(tile.x, tile.y) ?? this.nearestResource();
      if (resource && this.clearReach(resource) && this.tileDistance(resource) <= 78) {
        const required = RESOURCE_DEFINITIONS[resource.kind].tool;
        if (isAnimatedTool(this.tool) && this.inventory.has(this.tool) && (required === 'hand' || required === this.tool)) {
          const dx = (resource.x + .5) * TILE - this.player.x;
          const direction = dx < -4 ? 'left' : dx > 4 ? 'right' : this.player.facing.x < 0 ? 'left' : 'right';
          this.player.facing = directionVector(direction);
          this.player.update(0, this.blocked, this.blockedPoint, false);
          this.toolUse.start({ tool: this.tool, direction, target: resource });
          this.nextInteractionAt = this.time.now + TOOL_USE_DURATION * 1000;
          this.updateToolVisual();
          return;
        }
        this.applyResourceHit(resource, this.tool); return;
      }
      this.ui.toast('Recolha galhos, pedras e fibras. C abre fabricação; B abre construção.'); return;
    }
    if (!explicitTile && (this.tool === 'plant' || this.tool === 'water') && !this.farming.isPrepared(tile.x, tile.y)) {
      const candidates: TilePoint[] = [];
      const px = Math.floor(this.player.x / TILE), py = Math.floor(this.player.y / TILE);
      for (let y = py - 2; y <= py + 2; y++) for (let x = px - 2; x <= px + 2; x++) {
        const crop = this.farming.cropAt(x, y);
        if (this.farming.isPrepared(x,y) && !soilGroundReason(x,y,this.soilGround()) && this.tileDistance({ x, y }) <= 58 && this.clearReach({ x, y })
          && (this.tool === 'plant' ? !crop : crop && !crop.watered)) candidates.push({ x, y });
      }
      candidates.sort((a, b) => this.tileDistance(a) - this.tileDistance(b));
      if (candidates[0]) tile = candidates[0];
    }
    if (this.tool === 'water' && !this.state.homeSupplies?.wateringCan) { this.ui.toast('Recolha o regador dentro da casa.'); return; }
    if (this.tool === 'water') {
      if (!(this.state.wateringCanWater! > 0)) { this.ui.toast('Regador vazio. Equipe-o e pressione E no poço ou junto ao rio/lago para encher.'); return; }
      const crop = this.farming.cropAt(tile.x, tile.y);
      if (!crop || crop.watered) { this.ui.toast(crop ? 'A terra já está úmida.' : 'Plante uma semente antes de regar.'); return; }
      const dx = (tile.x + .5) * TILE - this.player.x;
      const direction = dx < -4 ? 'left' : dx > 4 ? 'right' : this.player.facing.x < 0 ? 'left' : 'right';
      this.player.facing = directionVector(direction);
      this.player.update(0, this.blocked, this.blockedPoint, false);
      this.toolUse.start({ tool: 'water', direction, target: { ...tile, id: 'watering', kind: 'seeds' } });
      this.nextInteractionAt = this.time.now + TOOL_USE_DURATION * 1000;
      this.updateToolVisual(); return;
    }
    if (this.tool === 'plant') {
      const reason = soilGroundReason(tile.x, tile.y, this.soilGround());
      if (reason) { this.ui.toast(reason); return; }
      const result = this.farming.plant(tile.x, tile.y, this.inventory, this.state.day,this.state.selectedCrop??'turnip');
      if (result.ok) gameAudio.play(this.tool);
      this.ui.toast(result.message);
    } else if (this.tool === 'remove') {
      const result = this.building.remove(tile.x, tile.y, this.inventory);
      if (result.ok) gameAudio.play('build');
      this.ui.toast(result.message);
    } else if (this.tool === 'blueprint') {
      const reason = this.blueprintReason(tile);
      if (reason) { this.ui.toast(reason); return; }
      const result = this.building.placeBlueprint(tile, this.inventory, (x, y, kind) => this.freeForBuilding(x, y, kind),
        { nearWorkbench: this.nearWorkbench() });
      if (result.ok) gameAudio.play('build');
      this.ui.toast(result.message);
    } else {
      const reason = this.placementReason(tile, this.tool);
      if (reason) { this.ui.toast(reason); return; }
      const result = this.building.place(this.tool, tile.x, tile.y, this.inventory, true,
        { nearWorkbench: this.nearWorkbench(), rotation: this.rotation, gateFlip: this.gateFlip, day: this.state.day });
      if (result.ok) gameAudio.play('build');
      if (result.ok && this.tool === 'workbench'){this.state.progress.builtWorkbench = true;this.selectTool('hand');}
      this.ui.toast(result.message);
    }
    this.nextInteractionAt = this.time.now + 220;
    this.afterAction();
  }

  private applyResourceHit(resource: ResourceNode, tool: Tool): void {
    this.state.inventory={...this.inventory.data};
    const result = this.resources.hit(resource, tool, this.inventory,this.state,undefined,resourceGroundSink(this.state,'property',resource));
    if (result.ok) {
      if (!isAnimatedTool(tool)) this.nextInteractionAt = this.time.now + 260;
      this.resourceFeedback(resource);
      gameAudio.play(tool === 'pickaxe' ? 'stone' : tool === 'hatchet' ? 'wood' : 'pickup');
      if (result.depleted) {
        this.world.removeResource(resource.id);
        if(!this.resourceLifecycle?.collected(resource))this.state.depletedResources.push(resource.id);
        this.state.progress.collected ||=this.inventory.data.wood>0&&this.inventory.data.stone>0&&this.inventory.data.fiber>0;
        this.state.progress.harvested ||= this.state.depletedResources.some(id => id.startsWith('standingTree-'))
          && this.state.depletedResources.some(id => id.startsWith('vein-'));
      }
    }
    this.ui.toast(result.message); this.afterAction();
  }

  private applyToolImpact(strike: ToolStrike): void {
    // Recheck the target at contact: no delayed reward for a removed, moved or unreachable node.
    if (!this.canPlay() || this.inHome || this.tool !== strike.tool) return;
    if (strike.tool === 'hoe') {
      if(toolCondition(this.state,'hoe').durability<=0){this.ui.toast('Enxada sem durabilidade. Repare-a com Bento.');return;}
      if (this.tileDistance(strike.target) > 78 || !this.clearReach(strike.target)) return;
      const result = strike.soilAction === 'restore' ? this.farming.restore(strike.target.x,strike.target.y,this.inventory)
        : this.farming.prepare(strike.target.x, strike.target.y, this.inventory, this.soilGround());
      if (result.ok && strike.soilAction === 'restore') markMissionEvent(this.state, 'restore-soil');
      if (result.ok) {
        const count=toolWork(this.state,'hoe');spendDurability(this.state,'hoe');
        if(strike.soilAction!=='restore')for(let n=1;n<count;n++){
          const extra={x:strike.target.x+n,y:strike.target.y};
          if(this.clearReach(extra)&&this.tileDistance(extra)<110)this.farming.prepare(extra.x,extra.y,this.inventory,this.soilGround());
        }
        this.resourceFeedback(strike.target);gameAudio.play('plant');
      }
      this.ui.toast(result.message); this.afterAction(); return;
    }
    if (strike.tool === 'water') {
      if (!this.state.homeSupplies?.wateringCan || !(this.state.wateringCanWater! > 0) || this.tileDistance(strike.target) > 78) return;
      const result = this.farming.water(strike.target.x, strike.target.y);
      if (result.ok) { this.state.wateringCanWater = (this.state.wateringCanWater ?? 0) - 1; spendVigor(this.state, WATER_VIGOR_COST); this.waterFeedback(strike.target); gameAudio.play('water'); }
      this.ui.toast(result.message); this.afterAction(); return;
    }
    if (!this.inventory.has(strike.tool)) return;
    const resource = this.world.resourceAt(strike.target.x, strike.target.y);
    if (resource?.id !== strike.target.id || resource.kind !== strike.target.kind
      || this.tileDistance(resource) > 78 || !this.clearReach(resource)) return;
    this.applyResourceHit(resource, strike.tool);
  }

  private updateToolVisual(): void {
    if (!this.toolVisual) return;
    const gather = this.gather.current;
    if (gather && !this.player.isSwimming && this.canPlay()) {
      this.toolVisual.show(gather.tool, gather.direction, this.player.x, this.player.y, this.gather, gather.tier, this.player.sprite);
      return;
    }
    if (this.player.isSwimming || !this.toolUse.active || !this.canPlay() || !isAnimatedTool(this.tool) || !(this.tool === 'water' ? this.state.homeSupplies?.wateringCan : this.inventory.has(this.tool))) { this.toolVisual.hide(); return; }
    const direction = this.toolUse.current?.direction ?? directionFromVector(this.player.facing.x, this.player.facing.y);
    this.toolVisual.show(this.tool, direction, this.player.x, this.player.y, this.toolUse, this.tool==='water'?0:toolCondition(this.state,this.tool).tier,this.player.sprite);
  }

  /** Short pixel droplets: draw water toward the can on refill and onto soil on use. */
  private waterFeedback(tile: TilePoint, filling = false): void {
    const tx = (tile.x + .5) * TILE, ty = (tile.y + .5) * TILE;
    for (let i = 0; i < 10; i++) {
      const spread = (i % 5 - 2) * 3;
      const x = filling ? tx + spread : tx + spread - this.player.facing.x * 9;
      const y = filling ? ty - 3 : ty - 22 - (i % 3) * 3;
      const drop = this.add.rectangle(x, y, 2, 4, i % 2 ? 0xaee6ed : 0x58b7da)
        .setDepth(Math.max(ty, this.player.y) + 5);
      this.tweens.add({ targets: drop,
        x: filling ? this.player.x + this.player.facing.x * 12 + spread / 3 : tx + spread,
        y: filling ? this.player.y - 18 : ty + (i % 2) * 3,
        alpha: 0, duration: filling ? 450 : 300, delay: i * 25,
        ease: 'Sine.easeIn', onComplete: () => drop.destroy() });
    }
    const ripple = this.add.ellipse(tx, ty, 8, 3).setStrokeStyle(1, 0x9edbe8, .8)
      .setDepth(ty + 1);
    this.tweens.add({ targets: ripple, scaleX: 3, scaleY: 2, alpha: 0, duration: 450,
      onComplete: () => ripple.destroy() });
  }

  private resourceFeedback(resource: TilePoint & { kind?: ResourceNode['kind'] }): void {
    const color = resource.kind === 'vein' || resource.kind === 'stone' ? 0xbfc6ac : 0xd9b778;
    for (let i = 0; i < 5; i++) {
      const chip = this.add.rectangle(resource.x * TILE + 16, resource.y * TILE + 12, 3, 3, color).setDepth(3600);
      this.tweens.add({ targets: chip, x: chip.x + (i - 2) * 8, y: chip.y - 10 - (i % 2) * 6,
        alpha: 0, duration: 350, onComplete: () => chip.destroy() });
    }
  }

  private afterAction(): void { this.syncSprites(); this.updateShelter(); this.updateHUD(); this.persist(); }

  private syncSprites(): void {
    const soilSignature = JSON.stringify([this.farming.soilTiles,this.farming.crops.filter(c=>c.watered).map(c=>[c.x,c.y])]);
    if (soilSignature !== this.soilSignature) {
      this.soilSprites.forEach(sprite => sprite.destroy());
      this.soilSprites = drawPreparedSoil(this, this.farming.soilTiles, this.farming.crops);
      this.soilSignature = soilSignature;
    }
    const crops = this.farming.crops;
    const cropSignature = crops.map(c => `${c.x},${c.y},${c.crop??'turnip'},${cropStage(c.growth)},${c.watered}`).join(';');
    if (cropSignature !== this.cropSignature) {
      this.cropSprites.forEach(sprite => sprite.destroy());
      this.cropSoil.clear();
      this.cropSprites = crops.map(c => {
        const art=cropSpriteLayout(c);
        const sprite = this.add.sprite(c.x*TILE+art.x,c.y*TILE+art.y,art.texture).setOrigin(art.originX,art.originY).setDisplaySize(art.width,art.height).setDepth(c.y*TILE+art.depth);
        if (!c.watered) sprite.setTint(0xd5ba86);
        return sprite;
      });
      this.cropSignature = cropSignature;
    }
    const buildingSignature = JSON.stringify(this.building.buildings.map(b => b.kind === 'fence' ? { ...b, stage: fenceStage(b, this.state.day) } : b));
    if (buildingSignature !== this.buildingSignature) {
      this.buildingSprites.forEach(sprite => sprite.destroy());
      this.roofSprites.forEach(sprite => sprite.destroy());
      this.roofSprites = [];
      this.buildingSprites = [];
      for (const b of this.building.buildings) {
        if (b.kind === 'fence') {
          this.buildingSprites.push(drawConnectedFence(this, b, this.building.buildings, this.state.day));
        } else if(b.kind==='bench'){this.buildingSprites.push(drawCraftedBench(this,b));
        } else if(wideBench(b)&&this.textures.exists(WIDE_BENCH_ART[b.kind as 'workbench'|'constructionBench'])){
          // Bancada de 2 blocos (arte de 16/11/2026): ocupa a largura dos dois e passa um pouco para cima.
          const img=this.add.image(b.x*TILE+TILE,b.y*TILE+30,WIDE_BENCH_ART[b.kind as 'workbench'|'constructionBench']).setOrigin(.5,1).setDepth(b.y*TILE+30);
          img.setScale(WIDE_BENCH_WIDTH/img.width);this.buildingSprites.push(img as unknown as Phaser.GameObjects.Sprite);
        } else if (b.kind === 'gate') {
          this.buildingSprites.push(...drawGate(this,b));
        } else if (b.kind === 'roof') {
          const sprite = this.add.image(b.x * TILE, b.y * TILE, b.rotation ? 'roof-vertical' : 'roof')
            .setOrigin(0, 0).setDepth(3000).setData('tiles', buildingFootprint(b));
          this.roofSprites.push(sprite);
        } else {
          const texture = b.kind === 'door' && b.open ? 'door-open' : b.kind;
          const sprite = b.kind === 'floor' ? this.add.sprite(b.x * TILE, b.y * TILE, texture).setOrigin(0, 0).setDepth(-20)
            : this.add.sprite(b.x * TILE + 16, b.y * TILE + 29, texture).setOrigin(0.5, 1).setDepth(b.y * TILE + 30);
          this.buildingSprites.push(sprite);
        }
      }
      this.buildingSignature = buildingSignature;
    }
    this.damageMarks.clear();
    for (const progress of this.resources.progress) {
      const node = this.world.resources.find(resource => resource.id === progress.id);
      if (!node) continue;
      const x = node.x * TILE; const y = node.y * TILE;
      this.damageMarks.fillStyle(0x253d32, 0.9).fillRect(x + 2, y + 27, 28, 5);
      this.damageMarks.fillStyle(0xe6c481, 1).fillRect(x + 3, y + 28, 26 * progress.hits / RESOURCE_DEFINITIONS[node.kind].hits, 3);
      this.damageMarks.lineStyle(2, 0xead6a8, 0.9).lineBetween(x + 12, y + 11, x + 18, y + 21);
    }
  }

  private updateShelter(): void {
    if (this.inHome) {
      this.shelter = { sheltered: true, tiles: [], reason: 'Você está dentro da casa da propriedade.' };
      return;
    }
    this.shelter = detectShelter({ x: Math.floor(this.player.x / TILE), y: Math.floor(this.player.y / TILE) }, this.building.buildings);
    if (this.shelter.sheltered && !this.state.progress.builtShelter) {
      this.state.progress.builtShelter = true;
      this.ui.toast('Seu primeiro abrigo está pronto. Um pequeno lar depois da chuva.');
      this.persist();
    }
    const connected = new Set([`${Math.floor(this.player.x / TILE)},${Math.floor(this.player.y / TILE)}`]);
    const hidden = new Set<Phaser.GameObjects.Image>();
    let expanded = this.roofSprites.some(roof => (roof.getData('tiles') as TilePoint[]).some(tile => connected.has(`${tile.x},${tile.y}`)));
    while (expanded) {
      expanded = false;
      for (const roof of this.roofSprites) {
        if (hidden.has(roof)) continue;
        const tiles = roof.getData('tiles') as TilePoint[];
        if (tiles.some(tile => [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => connected.has(`${tile.x + dx},${tile.y + dy}`)))) {
          hidden.add(roof); tiles.forEach(tile => connected.add(`${tile.x},${tile.y}`)); expanded = true;
        }
      }
    }
    for (const roof of this.roofSprites) roof.setAlpha(hidden.has(roof) ? 0.08 : 1);
  }

  private updateNight(): void {
    this.daylight?.update(this.state.time, this.inHome,this.state.day);
  }

  /** Obras que ficaram prontas desde o último dia visto (preview.48): avisa e, se for a casa, aumenta o cômodo. */
  private projectDay?: number;
  private checkProjects(): void {
    const prev=this.projectDay;this.projectDay=this.state.day;if(prev===undefined||prev>=this.state.day)return;
    const done=projectsFinishedBetween(this.state,prev,this.state.day);if(!done.length)return;
    this.ui.toast(done.map(d=>d.done).join(' '));
    if(done.some(d=>d.id==='greenhouse'))this.ensureGreenhouse();
    if(done.some(d=>d.group==='home')){this.home=new Home(this.home.data,true,playerHomeSize(this.state));if(this.inHome){this.refreshHomeView();this.updateZoom();}}
  }
  private updateHUD(): void {
    this.checkProjects();
    this.state.crops=this.farming.crops;updateVillageEquipment(this,this.state,this.player,this.inHome);notifyReadyOrders(this.state,m=>this.ui.toast(m));markMinerals(this,this.world.resources);
    if (this.inHome) {
      const playerTile = { x: Math.floor(this.player.x / TILE), y: Math.floor(this.player.y / TILE) };
      const bed = this.home.bedNear(playerTile, 1.1);
      const stove = !bed && this.home.furnitureNear('woodStove', playerTile, 1.1);
      const nearExit = this.nearHomeExit();
      const supply = HOME_SUPPLIES.find(s => !this.state.homeSupplies?.[s.id] && this.tileDistance(s) <= 48);
    this.ui.updateHUD({interiorMapSize:this.inHome?{width:this.homeSize.width,height:this.homeSize.height}:undefined,itemQuality:this.state.itemQuality,worldWeapon:this.state.worldWeapon,toolConditions:this.state.economy6?.tools,learnedRecipes:this.state.villageProgress?.recipes??[],vigor:this.state.villageProgress?.vigor??100, coins:this.state.villageEconomy?.coins??0,farmingProgress: this.farming.progress, wateringCanWater: this.state.wateringCanWater ?? 0, wateringCan: !!this.state.homeSupplies?.wateringCan, inHome: true, name: this.state.profile.name, day: this.state.day, time: this.state.time,
        inventory: this.inventory.data, tool: this.tool,
        playerTile: { x: this.player.x / TILE, y: this.player.y / TILE },
        interactionKey: nearExit ? null : bed || stove || supply ? 'E' : 'H',
        prompt: nearExit ? 'Caminhe pela porta para sair' : supply ? supply.label : bed ? 'Dormir até as 08:00 · disponível à noite' : stove ? 'Fogão a lenha · E abre o caderno de receitas' : 'Personalizar sua casa',
        location: 'Minha casa', harvests: this.inventory.data.turnip, metLia: this.state.metLia,
        nearWorkbench: false, sheltered: true, shelterReason: 'Interior da casa da propriedade.', resourceProgress: '', progress: this.state.progress });
      return;
    }
    const tile = this.targetTile();
    let prompt = 'Explorar e coletar';
    const resource = this.world.resourceAt(tile.x, tile.y) ?? this.nearestResource();
    let resourceProgress = '';
    if (this.tool === 'hoe') prompt = this.restoreSoilHeld
      ? this.farming.restoreReason(tile.x,tile.y,this.inventory) || 'Desfazer canteiro · Shift + E ou clique'
      : 'E: preparar · Shift + E: desfazer canteiro';
    else if (this.tool === 'repair') prompt = 'Reparar cerca desgastada · 2 madeiras · E ou clique';
    else if (this.tool === 'plant') prompt = 'Plantar '+cropDefinition(this.state.selectedCrop).name.toLowerCase()+' · 1 semente';
    else if (this.tool === 'water') prompt = `Regador: ${this.state.wateringCanWater ?? 0}/8 · E junto à água para encher`;
    else if (this.tool === 'blueprint') prompt = this.blueprintReason(tile) || `Montar ${BLUEPRINT_LABEL} · clique ou E`;
    else if(isFarmTool(this.tool))prompt=farmPlacementReason(this.state,this.tool.slice(5)as FarmKind,tile.x,tile.y,(x,y)=>this.farmPlacementTileReason(x,y))||'Colocar base de '+FARM_BUILDINGS[this.tool.slice(5)as FarmKind].name+' · clique ou E';
    else if(this.tool==='hand'&&nearFarmDoor(this.state,this.player))prompt=`Entrar no ${FARM_BUILDINGS[nearFarmDoor(this.state,this.player)!.kind].name.toLowerCase()} · E`;
    else if(this.tool==='hand'&&nearFarmSite(this.state,this.player))prompt='E · Materiais e cuidados da construção';
    else if (this.tool in BUILD_COSTS) prompt = this.placementReason(tile, this.tool as BuildingData['kind']) || (this.tool==='bench'?`Banco · ${['sul','oeste','norte','leste'][this.rotation]} · R girar · clique ou E colocar`:this.tool==='gate'?`${gatePlacementLabel({rotation:this.rotation,gateFlip:this.gateFlip})} · R girar · F inverter · E colocar`:`Colocar ${BUILD_NAMES[this.tool as BuildingData['kind']]} · clique ou E`);
    else if (this.tool === 'remove') prompt = 'Desmontar peça · novas peças devolvem 60%';
    else if (this.building.at(tile.x,tile.y,'structure')?.kind === 'gate' && this.tool === 'hand') prompt = 'Abrir ou fechar porteira · E';
    else if (this.building.at(tile.x, tile.y, 'structure')?.kind === 'door' && this.tool === 'hand') prompt = 'Abrir ou fechar porta';
    else if (this.building.at(tile.x, tile.y, 'structure')?.kind === 'workbench' && this.tool === 'hand') prompt = 'Usar bancada · fabricação';
    else if (this.building.at(tile.x, tile.y, 'structure')?.kind === 'constructionBench' && this.tool === 'hand') prompt = 'Usar bancada de construção · peças, máquinas e kits';
    else if (this.farming.cropAt(tile.x, tile.y)) {
      const crop = this.farming.cropAt(tile.x, tile.y)!;
      prompt = cropStatus(crop);
    } else if (resource) {
      const definition = RESOURCE_DEFINITIONS[resource.kind];
      const hits = this.resources.progress.find(entry => entry.id === resource.id)?.hits ?? 0;
      const toolName = definition.tool === 'hand' ? 'mãos' : ITEM_NAMES[definition.tool];
      prompt = `${definition.label} · use ${toolName}`;
      if (definition.hits > 1) resourceProgress = `${definition.label}: ${hits}/${definition.hits} golpes · ${toolName}`;
    }
    const nearHouse=this.nearHouseEntrance();
    if (nearHouse) prompt = 'Caminhe pela porta para entrar';
    if(this.player.isSwimming)prompt='Nadar · siga até a margem para sair';
    if(!this.player.isSwimming&&this.world.well&&nearPropertyWell(this.player.x,this.player.y))prompt=this.world.well.busy?'Buscando água no poço…':!this.state.homeSupplies?.wateringCan?'Recolha o regador dentro da casa':(this.state.wateringCanWater??0)>=WATER_CAPACITY?'Regador cheio':'Encher regador no poço';
    const nearPassage=[this.forestGate(),PROPERTY_VILLAGE_EXIT].some(point=>Math.abs(this.player.x-(point.x+.5)*TILE)<64&&Math.abs(this.player.y-(point.y+.5)*TILE)<TILE);
    if(this.tool==='hand'&&!this.player.isSwimming){const a=this.animals?.nearest(this.player);if(this.state.animalEscort)prompt='Conduzindo animal · G para soltar no cercado';else if(a)prompt=a.id===HORSE_ID&&!mountProblem(this.state)?`${this.state.horseTaming?.name??'Cavalo'} · V montar · E prender com corda`:'Prender animal com corda · E';}
    if(this.state.riding)prompt=`Montado em ${this.state.horseTaming?.name??'seu cavalo'} · V para descer · Shift galopa`;
    if(nearPassage&&!this.player.isSwimming)prompt=this.state.animalEscort?'Conclua a condução ou solte a corda antes de sair':'Siga a seta e ultrapasse a placa para continuar';
    if(!villageAccessUnlocked(this.state)&&Math.abs(this.player.x-93.5*TILE)<96&&Math.abs(this.player.y-52.5*TILE)<64)prompt=VILLAGE_LOCK_MESSAGE;
    if(this.tool==='hand'&&this.state.petShelter&&Math.hypot(this.player.x-this.state.petShelter.x,this.player.y-this.state.petShelter.y)<90)prompt='Casinha dos companheiros · E';
    const machine=this.tool==='hand'&&!this.player.isSwimming?nearMachine(this.machineRuntime):undefined;if(machine)prompt=machineHint(this.state,machine);
    this.ui.updateHUD({interiorMapSize:this.inHome?{width:this.homeSize.width,height:this.homeSize.height}:undefined,itemQuality:this.state.itemQuality,worldWeapon:this.state.worldWeapon,toolConditions:this.state.economy6?.tools,learnedRecipes:this.state.villageProgress?.recipes??[],vigor:this.state.villageProgress?.vigor??100, coins:this.state.villageEconomy?.coins??0,farmingProgress: this.farming.progress, wateringCanWater: this.state.wateringCanWater ?? 0, wateringCan: !!this.state.homeSupplies?.wateringCan, inHome: false, swimming:this.player.isSwimming, name: this.state.profile.name, day: this.state.day, time: this.state.time, inventory: this.inventory.data,
      selectedCrop:this.state.selectedCrop, tool: this.tool, prompt:this.visit?.near()?`Conversar com ${VILLAGE_NPCS.find(n=>n.id===this.visit!.visitor)?.name??'visita'} · E`:machine?prompt:this.helpers?.nearest()?`Conversar com ${this.helpers.nearest()!.name} · pedir ajuda`:prompt, interactionKey:nearPassage||nearHouse?null:undefined, location: locationAt(Math.floor(this.player.x / TILE), Math.floor(this.player.y / TILE)),
      playerTile: { x: this.player.x / TILE, y: this.player.y / TILE },
      harvests: this.inventory.data.turnip, metLia: this.state.metLia,
      nearWorkbench: this.nearWorkbench(), nearConstruction: this.nearWorkbench('constructionBench'), upgradeProblems: this.upgradeProblems(), sheltered: this.shelter.sheltered, shelterReason: this.shelter.reason,
      resourceProgress, progress: this.state.progress });
  }

  update(_time: number, deltaMs: number): void {
    if (!this.state) return;
    const delta = Math.min(deltaMs / 1000, 0.25);
    if (this.titleBackgroundMode !== 'off') { this.updateTitleBackground(delta); return; }
    this.updateNight();this.machineView?.update(_time);
    if (this.craftJob) {
      if (!this.ui.isCraftingOpen() || document.hidden) this.cancelCrafting();
      else {
        this.craftJob.elapsed += delta;
        this.ui.setCraftingProgress(this.craftJob.name, Math.min(0.999, this.craftJob.elapsed / this.craftJob.duration));
        if (this.craftJob.elapsed >= this.craftJob.duration) {
          const id = this.craftJob.id; this.craftJob = null; this.finishCrafting(id);
        }
      }
    }
    this.bentoView?.update();
    if(this.running&&rescuePending(this.state)&&!this.rescueStarting)this.beginRescueScene();
    if (!this.canPlay()) { this.cancelToolActions(); this.toolVisual?.hide(); return; }
    if(!this.inHome&&this.world.well?.advance(delta*1000)&&this.state.homeSupplies?.wateringCan&&nearPropertyWell(this.player.x,this.player.y)){
      this.state.wateringCanWater=WATER_CAPACITY;this.waterFeedback({x:Math.floor(WELL_BASE.x/TILE),y:Math.floor(WELL_BASE.y/TILE)},true);
      this.ui.toast('Regador cheio no poço · 8 regas disponíveis.');gameAudio.play('water');this.afterAction();
    }
    this.cameras.main.setLerp(1 - Math.exp(-9 * delta));
    const previousX = this.player.x, previousY = this.player.y;
    this.player.applyVigor(this.state);this.player.update(delta, this.movementBlocked, this.movementBlockedPoint, !this.toolBusy&&!this.world.well?.busy,this.swimmingPoint,this.allowLeashMovement);
    if(!this.player.isSwimming&&!this.toolBusy&&!this.world.well?.busy&&this.homePassage.update({x:previousX,y:previousY},this.player,this.inHome?homeInteriorDoorway(this.homeSize):HOME_OUTDOOR_DOORWAY)){
      if(this.inHome||!this.state.animalEscort){this.changeHomeScene(!this.inHome);return;}
      if(!this.homeDoorWarningShown){this.ui.toast('Conclua a condução do animal antes de entrar em casa.');this.homeDoorWarningShown=true;}
    }else this.homeDoorWarningShown=false;
    if(!this.inHome)this.animals?.update(delta,this.player);
    // Estufa (preview.48): a porta leva ao interior.
    this.greenhouseView?.setVisible(!this.inHome);
    if(!this.inHome&&this.state.greenhouse&&!this.player.isSwimming&&!this.toolBusy&&this.greenhousePassage.update({x:previousX,y:previousY},this.player,greenhouseDoorway(this.state.greenhouse))){this.enterGreenhouse();return;}
    if(!this.inHome&&!this.player.isSwimming&&this.exitPassage.update({x:previousX,y:previousY},this.player,this.forestGate(),this.state.mapEdits?.points?.entry)){
      if(!this.state.animalEscort){this.enterForest();return;}
      if(!this.exitWarningShown){this.ui.toast('Conclua a condução ou solte a corda com G antes de sair.');this.exitWarningShown=true;}
    }else this.exitWarningShown=false;
    if(!this.inHome&&!this.player.isSwimming&&this.fieldsPassage.update({x:previousX,y:previousY},this.player,PROPERTY_FIELDS_EXIT)){if(!this.state.animalEscort){this.enterFields();return;}this.ui.toast('Solte a corda antes de seguir para os campos.');}
    if(!this.inHome&&!this.player.isSwimming&&this.lakePassage.update({x:previousX,y:previousY},this.player,PROPERTY_LAKE_EXIT,PROPERTY_LAKE_ENTRY)){if(!this.state.animalEscort){this.enterLake();return;}this.ui.toast('Solte a corda antes de seguir para o lago.');}
    if(!this.inHome&&!this.player.isSwimming&&this.villagePassage.update({x:previousX,y:previousY},this.player,PROPERTY_VILLAGE_EXIT,PROPERTY_VILLAGE_ENTRY)){
      if(!this.state.animalEscort){this.enterVillage();return;}
      if(!this.exitWarningShown){this.ui.toast('Deixe o animal na propriedade ou solte a corda com G antes de visitar a vila.');this.exitWarningShown=true;}
    }
    if(this.player.isSwimming){this.tool='hand';this.state.equippedTool='hand';this.cancelToolActions();this.toolVisual?.hide();}
    const impact = this.toolUse.advance(delta);
    if (impact) this.applyToolImpact(impact);
    const gathered = this.gather.advance(delta);
    if (gathered) this.applyGatherImpact(gathered);
    this.updateToolVisual();
    if (!this.inHome) this.world.updateOcclusion(this.player.x, this.player.y);
    const withered = this.farming.update(delta,this.state.day);
    if (withered.length) this.ui.toast(`A estação mudou: ${[...new Set(withered)].join(', ').toLowerCase()} fora de época murchou.`);
    const previousDay = this.state.day;
    Object.assign(this.state, advanceClock(this.state, delta * GAME_MINUTES_PER_SECOND));
    processAnimalProduction(this.state);
    this.state.crops=this.farming.crops;this.state.homePosition=this.inHome?this.playerPosition():undefined;this.state.home=this.home.data;this.state.buildings=this.building.buildings;advanceBackgroundVillage(this.state, delta,this.player,this.bentoWorkRuntime);this.bentoView?.update();
    if (this.state.day !== previousDay) this.ui.toast(`Dia ${this.state.day}. A terra espera por você.`);
    if(!this.inHome)this.resourceLifecycle?.tick();
    this.updateNight();
    const tile = this.targetTile();
    this.selection.clear();
    const farmKind=!this.inHome&&!this.player.isSwimming&&isFarmTool(this.tool)?this.tool.slice(5)as FarmKind:undefined;
    const farmValid=!!farmKind&&!farmPlacementReason(this.state,farmKind,tile.x,tile.y,(x,y)=>this.farmPlacementTileReason(x,y));
    this.farmView?.preview(farmKind,tile,farmValid);
    if(farmKind)for(const p of farmFootprint(farmKind,tile.x,tile.y)){this.selection.lineStyle(1,farmValid?0xbad387:0xd87966,.9).strokeRect(p.x*32+1,p.y*32+1,30,30);}

    if (!this.inHome && !this.player.isSwimming && this.tool !== 'hand' && !farmKind && this.tileDistance(tile) < 80) {
      const kind = this.tool in BUILD_COSTS ? this.tool as BuildingData['kind'] : null;
      const crop = this.farming.cropAt(tile.x, tile.y);
      const valid = this.clearReach(tile) && (kind ? !this.placementReason(tile, kind) : this.tool === 'blueprint' ? !this.blueprintReason(tile)
        : this.tool === 'hoe' ? !(this.restoreSoilHeld ? this.farming.restoreReason(tile.x,tile.y,this.inventory) : this.farming.prepareReason(tile.x,tile.y,this.inventory,this.soilGround()))
        : this.tool === 'plant' ? this.farming.isPrepared(tile.x, tile.y) && !soilGroundReason(tile.x,tile.y,this.soilGround()) && !crop && this.inventory.has(cropDefinition(this.state.selectedCrop).seed)
        : this.tool === 'water' ? !!crop && !crop.watered : this.tool === 'remove' ? !!this.building.at(tile.x, tile.y) : !!this.world.resourceAt(tile.x, tile.y));
      const footprint = this.tool === 'blueprint' ? Array.from({ length: 9 }, (_, i) => ({ x: tile.x + i % 3, y: tile.y + Math.floor(i / 3) }))
        : kind ? buildingFootprint({ ...tile, kind, rotation: this.rotation }) : [tile];
      for (const point of footprint) {
        this.selection.fillStyle(valid ? 0xf5d795 : 0xc87d69, 0.18).fillRect(point.x * TILE + 1, point.y * TILE + 1, 30, 30);
        this.selection.lineStyle(1, valid ? 0xf5d795 : 0xc87d69, 0.9).strokeRect(point.x * TILE + 2, point.y * TILE + 2, 28, 28);
        if (!valid) this.selection.lineBetween(point.x * TILE + 9, point.y * TILE + 9, point.x * TILE + 23, point.y * TILE + 23);
      }
    }
    if(!this.inHome&&!this.player.isSwimming&&this.tool==='gate'&&this.tileDistance(tile)<80) {
      const pose=gateLayout({rotation:this.rotation,gateFlip:this.gateFlip});
      const x=tile.x*TILE+16+pose.hingeX-32,y=tile.y*TILE+16+pose.hingeFoot-65;
      const ex=x+pose.openX*28,ey=y+pose.openY*28;
      this.selection.lineStyle(1.3,0xf8e3af,.9).lineBetween(x,y,ex,ey);
      this.selection.lineBetween(ex,ey,ex-pose.openX*5-pose.openY*3,ey-pose.openY*5+pose.openX*3);
      this.selection.lineBetween(ex,ey,ex-pose.openX*5+pose.openY*3,ey-pose.openY*5-pose.openX*3);
    }
    this.hudTimer += delta;
    this.saveTimer += delta;
    if (this.hudTimer > 0.25) {
      this.hudTimer = 0;
      const region = getRegionAt(Math.floor(this.player.x / TILE), Math.floor(this.player.y / TILE));
      if (!this.inHome && region.id !== this.currentRegion) {
        this.currentRegion = region.id;
        // Internal biomes belong to the same Propriedade Abandonada area.
        this.persist();
      }
      this.updateShelter(); this.updateHUD(); if (!this.inHome) this.syncSprites();
    }
    if (this.saveTimer > 12) { this.saveTimer = 0; this.persist(); }
  }
}
