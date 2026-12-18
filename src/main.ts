import {installLanMenu,resumeLanCopy} from './lan/menu';
import { cookInScene } from './systems/kitchen';
import {installTravelLoading} from './travel-loading';
import {installCampfires,placeCampfireInScene,type CampfireScene} from './campfire-controller';
import {TrailScene} from './scenes/TrailScene';
import {OpenFieldsScene} from './scenes/OpenFieldsScene';
import {FarmInteriorScene} from './scenes/FarmInteriorScene';
import {GreenhouseScene} from './scenes/GreenhouseScene';
import {GroundItemsView} from './ground-items-view';
import {dropInventoryItem} from './systems/ground-items';
import {equipToolCopy} from './systems/economy';
import {blockExhausted} from './systems/food-effects';
import {isVigorRecoveryItem} from './systems/consumables';
import {MineScene} from './scenes/MineScene';
import {HighlandScene} from './scenes/HighlandScene';
import {SurvivorCampScene} from './scenes/SurvivorCampScene';
import {getWorldPetController} from "./dungeons/world-pet-controller";
import {DungeonScene} from './scenes/DungeonScene';
import {FishingLakeScene} from './scenes/FishingLakeScene';
import {CityForestScene} from './scenes/CityForestScene';
import {MapEditorScene} from './scenes/MapEditorScene';
import Phaser from 'phaser';
import { gameAudio } from './audio';
import {installAchievementFx} from './achievement-fx';
import { installFullscreenShortcut } from './fullscreen';
import { installPerformanceOverlay } from './performance-overlay';
import { installSceneTextureRelease } from './scene-texture-release';
import { installRiding, type RidingScene } from './riding-controller';
import { ForestScene } from './scenes/ForestScene';
import { VillageScene } from './scenes/VillageScene';
import { ValleyScene } from './scenes/ValleyScene';
import { GameUI } from './ui';
import './style.css';
import './garden-hud.css';
import './cozy-hud.css';
import './title-illustration.css';
import './character-studio.css';
import './mobile-controls.css';
import { installMobileControls, isTouchWeb } from './mobile-controls';
import { mobileMemoryMode } from './mobile-memory';

gameAudio.init();
const scene = new ValleyScene();
const activeForest=():GreenhouseScene|FarmInteriorScene|OpenFieldsScene|TrailScene|ForestScene|VillageScene|CityForestScene|FishingLakeScene|SurvivorCampScene|HighlandScene|MineScene|DungeonScene|undefined=>scene.scene?.isActive('Estufa')?scene.scene.get('Estufa') as GreenhouseScene:scene.scene?.isActive('Pomar')?scene.scene.get('Pomar') as TrailScene:scene.scene?.isActive('Costa')?scene.scene.get('Costa') as TrailScene:scene.scene?.isActive('Estacao')?scene.scene.get('Estacao') as TrailScene:scene.scene?.isActive('Ruinas')?scene.scene.get('Ruinas') as TrailScene:scene.scene?.isActive('Pantano')?scene.scene.get('Pantano') as TrailScene:scene.scene?.isActive('Interior')?scene.scene.get('Interior') as FarmInteriorScene:scene.scene?.isActive('Campos')?scene.scene.get('Campos') as OpenFieldsScene:scene.scene?.isActive('Mineracao')?scene.scene.get('Mineracao') as MineScene:scene.scene?.isActive('Mina')?scene.scene.get('Mina') as MineScene:scene.scene?.isActive('Serra')?scene.scene.get('Serra') as HighlandScene:scene.scene?.isActive('Acampamento')?scene.scene.get('Acampamento') as SurvivorCampScene:scene.scene?.isActive('Lago')?scene.scene.get('Lago') as FishingLakeScene:scene.scene?.isActive('Dungeons')?scene.scene.get('Dungeons') as DungeonScene:scene.scene?.isActive('AcessoCidade')?scene.scene.get('AcessoCidade') as CityForestScene:scene.scene?.isActive('Vila')?scene.scene.get('Vila') as VillageScene:scene.scene?.isActive('Floresta')?scene.scene.get('Floresta') as ForestScene:undefined;
const ui = new GameUI({
  getMineMissionRuntime:()=>{const current=activeForest()??scene;return current instanceof DungeonScene?undefined:current.getMineMissionRuntime();},
  getFishingState: () => {const current=activeForest()??scene;return current instanceof DungeonScene?undefined:current.getFishingState();},
  onDropItem:(item,amount,toolId)=>{const current=activeForest()??scene;if(current instanceof DungeonScene||blockExhausted(current.getFishingState(),ui))return;const rt=current.getGroundItemRuntime();if(!rt)return;const result=dropInventoryItem(rt,item,amount,toolId);ui.toast(result.message);},
  onUseItem: (item,toolId) => {const current=activeForest()??scene;
    if(!(current instanceof DungeonScene)&&!isVigorRecoveryItem(item)&&blockExhausted(current.getFishingState(),ui))return;
    // Fogueira portátil: montada no chão, na frente do personagem, e fica ali (preview.42).
    if(item==='campfire'&&!toolId){
      if(current instanceof DungeonScene||current instanceof FarmInteriorScene||current instanceof GreenhouseScene){ui.toast('Monte a fogueira ao ar livre.');return;}
      const c=current as unknown as CampfireScene&{movementBlockedPoint?:(x:number,y:number)=>boolean;swimmingPoint?:(x:number,y:number)=>number};
      const r=placeCampfireInScene(c,(x,y)=>!!c.movementBlockedPoint?.(x,y)||(c.swimmingPoint?.(x,y)??0)>0);ui.toast(r.message);if(r.ok)gameAudio.play('craft');return;
    }if(toolId&&!(current instanceof DungeonScene)&&!equipToolCopy(current.getFishingState(),toolId))return;void current.useVillageItem(item);},
  onNewGame: profile => scene.startNew(profile),
  onContinue: () => {if(!resumeLanCopy())void scene.continueGame();},
  onTool: (tool,toolId) => {const current=activeForest()??scene;if(toolId&&!(current instanceof DungeonScene)&&!equipToolCopy(current.getFishingState(),toolId))return;current.selectTool(tool);},
  onCraft: recipeId => {const current=activeForest()??scene;if(!(current instanceof DungeonScene)&&blockExhausted(current.getFishingState(),ui))return;current.craftRecipe(recipeId);},
  onCancelCraft: () => scene.cancelCrafting(),
  onBlueprint: () => {const forest=activeForest();if(forest)forest.selectTool('blueprint');else scene.selectTool('blueprint');},
  onPause: paused => {const forest=activeForest();if(forest)forest.setPaused(paused);else scene.setPaused(paused);},
  onTitleBackground: mode => scene.setTitleBackground(mode),
  onSave: () => activeForest()?.persist()??scene.persist(),
  onMap: () => activeForest()?.captureMap()??scene.captureMap(),
  onMainMenu: () => {const forest=activeForest();if(forest)forest.mainMenu();else scene.mainMenu();},
  onAdminMenu: () => {if(activeForest())ui.toast('A administração fica disponível na propriedade.');else scene.openAdminMenu();},
  onMapEditor: () => {const forest=activeForest();if(forest)forest.openMapEditor();else scene.openMapEditor();},
  onCompanions: () => { const current=activeForest()??scene;getWorldPetController(current)?.openMenu(); },
  onZoom: direction => {const forest=activeForest();if(forest)forest.changeCameraZoom(direction);else scene.changeCameraZoom(direction);},
});
scene.ui = ui;
// Montaria em todos os cenários (riding-controller.ts).
installRiding(()=>{const c=activeForest()??scene;return c instanceof DungeonScene?undefined:c as unknown as RidingScene;},ui);
installCampfires(()=>{const c=activeForest()??scene;return c instanceof DungeonScene||c instanceof FarmInteriorScene?undefined:c as unknown as CampfireScene;},ui,
 (c,id)=>{const s=c.getFishingState();const r=cookInScene(s,id,'campfire',()=>c.persist(),inv=>c.syncInventory?.(inv));if(r.ok)gameAudio.play('craft');return r;});
installFullscreenShortcut(() => ui.toast('Não foi possível ativar tela cheia neste navegador.'));

export const game = new Phaser.Game({
  type: mobileMemoryMode() ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#6b8053',
  pixelArt: true,
  roundPixels: true,
  render: { antialias: false, powerPreference: 'high-performance' },
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  scene: [scene,new FarmInteriorScene(),new GreenhouseScene(),new OpenFieldsScene(),new TrailScene('swamp'),new TrailScene('ruins'),new TrailScene('railway'),new TrailScene('coast'),new TrailScene('orchard'), new ForestScene(),new VillageScene(),new CityForestScene(),new FishingLakeScene(),new SurvivorCampScene(),new HighlandScene(),new MineScene(),new MineScene('Mineracao'),new DungeonScene(),new MapEditorScene()],
  loader: isTouchWeb() ? { maxParallelDownloads: 2, imageLoadType: 'HTMLImageElement' } : undefined,
  audio: { noAudio: true },
  banner: false,
});
installMobileControls(() => ui.isModalOpen(), () => {
  if (game.isBooted) game.scale.resize(window.innerWidth, window.innerHeight);
});
installAchievementFx(game);
installTravelLoading(game,{isTitle:()=>ui.onTitle});

installPerformanceOverlay(game);
installSceneTextureRelease(game);

export { gameAudio };

const groundViews=new WeakMap<Phaser.Scene,GroundItemsView>();
game.events.on(Phaser.Core.Events.POST_STEP,(time:number)=>{
 const current=activeForest()??scene;if(current instanceof DungeonScene||!current.sys.isActive())return;
 const rt=current.getGroundItemRuntime();if(!rt)return;let view=groundViews.get(current);
 if(!view){view=new GroundItemsView(current);groundViews.set(current,view);current.events.once('shutdown',()=>{view!.destroy();groundViews.delete(current);});}
 view.tick(rt,time);
});

installLanMenu(game,ui);
