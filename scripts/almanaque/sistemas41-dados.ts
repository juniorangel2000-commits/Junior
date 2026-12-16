/** Geographic references from authored maps and transition constants. No Phaser scene is run. */
import {defaultMap} from '../../src/data/default-maps';
import {PROPERTY_VILLAGE_EXIT} from '../../src/data/property-village-gate';
import {VILLAGE_EXIT} from '../../src/data/village';
import {VILLAGE_ORCHARD_EXIT,ORCHARD_EXIT} from '../../src/data/orchard-gate';
import {PROPERTY_LAKE_EXIT,LAKE_PROPERTY_EXIT,LAKE_CITY_EXIT,CITY_LAKE_EXIT} from '../../src/data/fishing-lake';
import {VILLAGE_NORTH_GATE,CITY_FOREST_EXIT,CITY_ACCESS} from '../../src/data/city-forest';
import {LAKE_HIGHLAND_EXIT,HIGHLAND_LAKE_PASSAGE,highlandMineApproach} from '../../src/data/highland';
import {CITY_RUINS_EXIT,RUINS_EXIT,RUINS_RAILWAY_EXIT,RAILWAY_EXIT,COAST_EXIT} from '../../src/data/ruins-road';
import {FOREST_CAMP_EXIT,CAMP_APPROACH} from '../../src/data/forest-camp-access';
import {CAMP_EXIT} from '../../src/data/survivor-camp';
import {FOREST_SWAMP_EXIT,SWAMP_EXIT} from '../../src/data/swamp';
import {PROPERTY_FIELDS_EXIT,FIELDS_EXIT,FIELDS_COAST_EXIT,MEADOW_PATCHES,FIELDS_IPES,IPE_HITS,IPE_REGROW_DAYS} from '../../src/data/open-fields';
import {TILE} from '../../src/data/world-size';
import {VALLEY_LAYOUT,type ValleyArea} from '../../src/data/valley-seams';
import {TRAIN_STOPS,TRAIN_FARE,TRAIN_MINUTES} from '../../src/train-travel';
import {hardwoodYield} from '../../src/systems/open-fields';
import {FORAGE_SPOTS} from '../../src/systems/forage';
import {createOrchardLayout,ORCHARD_FRUIT_SEASONS,ORCHARD_REGROW_DAYS} from '../../src/data/orchard';
import {RUINS_LANDMARKS,RUINS_HATCH_ID} from '../../src/data/ruins-story';
import {RUINS_CELLAR_SIZE,CELLAR_SEAL} from '../../src/data/ruins-cellar';
import {GLASS} from '../../src/systems/village-services';
import {DAYS_PER_SEASON,SEASONS} from '../../src/systems/calendar';
type Point={x:number;y:number};
type Gate='wener'|'community'|'bridge'|'train';
type Passage={a:ValleyArea;b:ValleyArea;from:Point;to:Point;forward:string;back:string;forwardGate?:Gate;backGate?:Gate;requirement?:string};
const tile=(p:Point)=>({x:(p.x+.5)*TILE,y:(p.y+.5)*TILE});
const px=(p:Point)=>({x:p.x,y:p.y});
export const ROUTE_GATES:Record<Gate,string>={wener:'Converse com Wener na cabana do lago para receber a vara e liberar a Vila.',community:'Conclua as três etapas do centro comunitário da Vila.',bridge:'Conclua a obra da ponte do Vale.',train:'Conclua a obra da Estação Ferroviária.'};
export function physicalPassages():Passage[]{
 const passage=(a:ValleyArea,b:ValleyArea,from:Point,to:Point,forward:string,back:string,forwardGate?:Gate,backGate?:Gate):Passage=>({a,b,from,to,forward,back,forwardGate,backGate,requirement:forwardGate||backGate?ROUTE_GATES[(forwardGate??backGate)!]:undefined});
 return [
  passage('property','village',tile(PROPERTY_VILLAGE_EXIT),tile(VILLAGE_EXIT),'Estrada leste da propriedade','Estrada oeste da Vila','wener'),
  passage('property','forest',tile(defaultMap('property').points!.exit!),tile(defaultMap('forest').points!.exit!),'Saída oeste da propriedade','Saída leste da floresta'),
  passage('property','fishingLake',tile(PROPERTY_LAKE_EXIT),tile(LAKE_PROPERTY_EXIT),'Trilha norte da propriedade','Saída sul do lago'),
  passage('property','openFields',px(PROPERTY_FIELDS_EXIT),px(FIELDS_EXIT),'Trilha sul da propriedade','Saída norte dos campos'),
  passage('village','orchard',tile(VILLAGE_ORCHARD_EXIT),tile(ORCHARD_EXIT),'Saída leste da Vila','Saída oeste do pomar'),
  passage('village','cityForest',tile(VILLAGE_NORTH_GATE),tile(CITY_FOREST_EXIT),'Portão norte da Vila','Saída sul da estrada',undefined,'wener'),
  passage('fishingLake','cityForest',tile(LAKE_CITY_EXIT),tile(CITY_LAKE_EXIT),'Borda leste do lago','Saída oeste da estrada'),
  passage('fishingLake','highland',tile(LAKE_HIGHLAND_EXIT),px(HIGHLAND_LAKE_PASSAGE),'Escadaria no interior do mapa, a oeste da cachoeira','Escadaria sudoeste, desça ao lago'),
  passage('cityForest','ruins',tile(CITY_RUINS_EXIT),tile(RUINS_EXIT),'Estrada leste','Estrada oeste das Ruínas'),
  passage('ruins','railway',tile(RUINS_RAILWAY_EXIT),tile(RAILWAY_EXIT),'Estrada leste das Ruínas','Estrada oeste da estação'),
  passage('forest','survivorCamp',tile(FOREST_CAMP_EXIT),tile(CAMP_EXIT),'Trilha discreta norte da floresta','Saída sul do acampamento','community'),
  passage('forest','swamp',tile(FOREST_SWAMP_EXIT),tile(SWAMP_EXIT),'Saída sul da floresta','Saída norte do pântano'),
  passage('openFields','coast',px(FIELDS_COAST_EXIT),tile(COAST_EXIT),'Trilha sul dos campos','Saída norte da costa'),
 ];
}
export interface TravelEdge{from:ValleyArea;to:ValleyArea;instruction:string;gate?:Gate;mode:'walk'|'bridge'|'train';coins:number;minutes?:number}
export function travelEdges():TravelEdge[]{
 const walk=physicalPassages().flatMap(p=>[
  {from:p.a,to:p.b,instruction:p.forward,gate:p.forwardGate,mode:'walk' as const,coins:0},
  {from:p.b,to:p.a,instruction:p.back,gate:p.backGate,mode:'walk' as const,coins:0}
 ]);
 const bridge:TravelEdge={from:'village',to:'ruins',instruction:'Portão norte da Vila: escolha Ruínas, pela ponte',gate:'bridge',mode:'bridge',coins:0};
 const stops=Object.keys(TRAIN_STOPS) as (keyof typeof TRAIN_STOPS)[];
 const trains:TravelEdge[]=stops.flatMap(from=>stops.filter(to=>to!==from).map(to=>({from,to,instruction:'Embarque na placa do trem e escolha '+TRAIN_STOPS[to].name,gate:'train',mode:'train',coins:TRAIN_FARE,minutes:TRAIN_MINUTES})));
 return [...walk,bridge,...trains];
}
/** Shared fixtures validate the directed graph; the browser consumes these exact edges. */
export function routeFor(from:ValleyArea,to:ValleyArea,enabled:readonly Gate[],includeLocked=false):TravelEdge[]|undefined{
 const queue=[{at:from,path:[] as TravelEdge[]}],seen=new Set([from]),edges=travelEdges();
 for(let i=0;i<queue.length;i++){
  const {at,path}=queue[i];if(at===to)return path;
  for(const edge of edges.filter(e=>e.from===at))if(!seen.has(edge.to)&&(includeLocked||!edge.gate||enabled.includes(edge.gate))){seen.add(edge.to);queue.push({at:edge.to,path:[...path,edge]});}
 }
}
export function systemData41(){
 const harvest=FORAGE_SPOTS.map(p=>({...p,amount:p.amount??1}));
 const fruit=createOrchardLayout().fruit.map(p=>({...p,area:'orchard',regrow:ORCHARD_REGROW_DAYS,amount:1,seasons:ORCHARD_FRUIT_SEASONS[p.item]}));
 const meadow=MEADOW_PATCHES.map(p=>({id:p.id,x:p.x,y:p.y,item:p.kind==='grass'?'freshGrass':p.kind,area:'openFields',regrow:p.regrow,amount:p.kind==='grass'?2:1}));
 return {edges:travelEdges(),gates:ROUTE_GATES,areas:Object.keys(VALLEY_LAYOUT),passages:physicalPassages(),harvest,fruit,meadow,ipes:{points:FIELDS_IPES.map(p=>({id:p.id,x:p.x,y:p.y})),hits:IPE_HITS,regrow:IPE_REGROW_DAYS,yields:[1,2,3].map(hardwoodYield)},clues:Object.entries(RUINS_LANDMARKS).filter(([,p])=>p.clue||p.map||p.cellar).map(([id,p])=>({id,name:p.name,clue:p.clue,map:p.map,cellar:p.cellar})),hatch:RUINS_HATCH_ID,cellar:{size:RUINS_CELLAR_SIZE,seal:CELLAR_SEAL},city:CITY_ACCESS,camp:CAMP_APPROACH,mine:highlandMineApproach(),glass:GLASS,calendar:{seasons:SEASONS,days:DAYS_PER_SEASON},train:{stops:TRAIN_STOPS,fare:TRAIN_FARE,minutes:TRAIN_MINUTES}};
}
