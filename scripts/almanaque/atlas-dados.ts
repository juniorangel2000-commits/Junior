import {physicalPassages} from './sistemas41-dados';
/** Dados geográficos da Wiki extraídos de catálogos do jogo, sem executar as cenas. */
import {VALLEY_LAYOUT} from '../../src/data/valley-seams';
import {RESOURCE_DEFINITIONS} from '../../src/systems/resources';
import {RESOURCE_LIMITS,SPAWN_KINDS,resourceRespawnMinutes} from '../../src/systems/resource-spawns';
import {createOrchardLayout,ORCHARD_FRUIT_SEASONS,ORCHARD_REGROW_DAYS,ORCHARD_PRESS,ORCHARD_SHED} from '../../src/data/orchard';
import {FORAGE_SPOTS} from '../../src/systems/forage';
import {VILLAGE_BUILDINGS,VILLAGE_NPCS,VILLAGE_PLAZA} from '../../src/data/village';
import {HIGHLAND_OBJECTS,HIGHLAND_PROP_NAMES,highlandMineApproach} from '../../src/data/highland';
import {RUINS_LANDMARKS} from '../../src/data/ruins-story';
import {RAILWAY_LANDMARKS,STATION_DOOR} from '../../src/data/railway';
import {HOMESTEAD_HOUSE,HOMESTEAD_GARDEN} from '../../src/data/property-homestead';
import {FIELDS_IPES} from '../../src/data/open-fields';
import {CAMP_CENTER} from '../../src/data/survivor-camp';
import {CABIN_APPROACH} from '../../src/data/fisher-cabin';
const tile=(x:number,y:number)=>({x:(x+.5)*32,y:(y+.5)*32});
const labels:Record<string,string>={armazem:'Armazém',ferraria:'Ferraria',ervas:'Ervas medicinais',carpintaria:'Carpintaria',sementes:'Loja de sementes',antiquario:'Antiquário',costura:'Costura',pescador:'Loja do pescador',pousada:'Pousada',oficina:'Oficina'};
const landmark=(key:string,name:string,point:{x:number;y:number})=>({id:key,name,...point});
const encodedLandmarks=(records:Readonly<Record<string,{name:string}>>)=>Object.entries(records).flatMap(([id,v])=>{const m=id.match(/-(\d+)-(\d+)$/);return m?[landmark(id,v.name,tile(Number(m[1]),Number(m[2])))]:[]});
export function atlasData(){
 return {
  layout:VALLEY_LAYOUT,
  passages:physicalPassages(),
  dynamic:{limits:RESOURCE_LIMITS,types:SPAWN_KINDS.map(id=>({id,...RESOURCE_DEFINITIONS[id],minutes:resourceRespawnMinutes(id)}))},
  forage:FORAGE_SPOTS,
  orchard:{fruit:createOrchardLayout().fruit,seasons:ORCHARD_FRUIT_SEASONS,regrow:ORCHARD_REGROW_DAYS},
  landmarks:{
   property:[landmark('house','Casa inicial',HOMESTEAD_HOUSE),landmark('garden','Horta inicial',tile((HOMESTEAD_GARDEN.left+HOMESTEAD_GARDEN.right)/2,(HOMESTEAD_GARDEN.top+HOMESTEAD_GARDEN.bottom)/2))],
   village:[...VILLAGE_BUILDINGS.map(b=>landmark(b.id,labels[b.id]||b.id,tile(b.x,b.y))),landmark('plaza','Praça da Vila',tile(VILLAGE_PLAZA.x,VILLAGE_PLAZA.y))],
   orchard:[landmark('press','Prensa antiga',tile(ORCHARD_PRESS.x,ORCHARD_PRESS.y)),landmark('shed','Galpão',tile(ORCHARD_SHED.x,ORCHARD_SHED.y))],
   fishingLake:[landmark('cabin','Cabana do pescador',CABIN_APPROACH[0])],
   highland:[...HIGHLAND_OBJECTS.filter(o=>Object.hasOwn(HIGHLAND_PROP_NAMES,o.kind)).map(o=>landmark(o.id,HIGHLAND_PROP_NAMES[o.kind as keyof typeof HIGHLAND_PROP_NAMES],o)),...((p)=>p?[landmark('mine-entrance','Acesso à Mina Antiga',p)]:[])(highlandMineApproach())],
   openFields:FIELDS_IPES.map((o,i)=>landmark(o.id,`Ipê ${i+1}`,o)),
   ruins:encodedLandmarks(RUINS_LANDMARKS),
   railway:[...encodedLandmarks(RAILWAY_LANDMARKS),landmark('station-hall','Sala de espera',STATION_DOOR)],
   survivorCamp:[landmark('camp','Centro do acampamento',CAMP_CENTER)],
   swamp:[landmark('alligator','Jacaré (posição inicial documentada)',tile(49,45))],
  },
  npcPositions:VILLAGE_NPCS.map(n=>({id:n.id,name:n.name,...tile(n.x,n.y)})),
 };
}
