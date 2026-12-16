/** Interior diagrams sampled at tile centers from the game's own geometry. */
import {HOME_SIZES,createDefaultHome,Home,FURNITURE_CATALOG,RESIDENTIAL_FURNITURE_KINDS,furnitureLimit,homeExit,FLOOR_STYLES,WALL_STYLES} from '../../src/systems/home';
import {FARM_INTERIORS,interiorBlocked,interiorExit,interiorSpawn} from '../../src/data/farm-interiors';
import {greenhouseRoom,greenhousePlots,greenhouseDoor,greenhouseBarrel} from '../../src/systems/greenhouse';
import {RUINS_CELLAR_SIZE,RUINS_CELLAR_ENTRY,RUINS_CELLAR_EXIT,CELLAR_SEAL,CELLAR_PAPERS,createRuinsCellarLayout} from '../../src/data/ruins-cellar';
import {RAILWAY_HALL_SIZE,RAILWAY_HALL_ENTRY,RAILWAY_HALL_EXIT,HALL_COUNTER,HALL_TIMETABLE,createRailwayHallLayout} from '../../src/data/railway-hall';
import {MINE_ROOM,MINE_ARRIVAL,MINE_EXIT,MINE_TUNNELS,mineBlockedPoint} from '../../src/data/mine-room';
import {createSmithLayout,smithBlocked,smithDoor,smithSpawn} from '../../src/systems/smith-layout';
import {createMerchantLayout,merchantRoomBlocked,MERCHANT_ROOM_SIZE,MERCHANT_ROOM_EXIT,MERCHANT_ROOM_OWNER} from '../../src/data/merchant-rooms';
import {COMMUNITY_ROOM_EXIT,COMMUNITY_BEDS,communityRoomBlocked} from '../../src/data/community-room';
import {TAMING_DAYS,tamingPhase,HORSE_NAME_MAX} from '../../src/systems/horse-taming';
const pixels=(p:{x:number;y:number})=>({x:(p.x+.5)*32,y:(p.y+.5)*32});
const pin=(name:string,p:{x:number;y:number},detail:string)=>({name,...p,detail});
const sample=(width:number,height:number,blocked:(x:number,y:number)=>boolean,plots:{x:number;y:number}[]=[])=>
 ({width,height,cells:Array.from({length:width*height},(_,i)=>{const x=i%width,y=Math.floor(i/width);return plots.some(p=>p.x===x&&p.y===y)?'plot':blocked((x+.5)*32,(y+.5)*32)?'wall':'floor'})});
export function systemData36(){
 const house=new Home(createDefaultHome()),smith=createSmithLayout();
 return {
  home:{sizes:HOME_SIZES,styles:{floor:FLOOR_STYLES,wall:WALL_STYLES},furniture:RESIDENTIAL_FURNITURE_KINDS.map(kind=>({kind,...FURNITURE_CATALOG[kind],expanded:furnitureLimit(kind,HOME_SIZES[1])})),map:{...sample(12,10,(x,y)=>house.isBlocked(Math.floor(x/32),Math.floor(y/32))),pins:[pin('Saída',pixels(homeExit()),'Porta para a propriedade.'),...createDefaultHome().furniture.filter(f=>['bed','woodStove','shelf','table'].includes(f.kind)).map(f=>pin(FURNITURE_CATALOG[f.kind].name,pixels(f),'Posição inicial; pode mudar com a decoração.'))]}},
  farm:Object.entries(FARM_INTERIORS).map(([kind,l])=>({kind,...l,map:{...sample(l.width,l.height,(x,y)=>interiorBlocked(l,x,y)),pins:[pin('Porta',interiorExit(l),'Saída para a propriedade.'),...l.fixtures.filter((f,i)=>l.fixtures.findIndex(v=>v.label===f.label)===i).map(f=>pin(f.label,{x:f.x+f.w/2,y:f.y+f.h/2},`${l.fixtures.filter(v=>v.label===f.label).length} ponto(s) no interior.`))]}})),
  greenhouses:[1,2].map(level=>{const r=greenhouseRoom(level),plots=greenhousePlots(level),door=greenhouseDoor(level);return{level,plots:plots.length,map:{...sample(r.width,r.height,(x,y)=>{const ix=Math.floor(x/32),iy=Math.floor(y/32);return ix===0||ix===r.width-1||iy<2||iy===r.height-1&&ix!==door.x||ix===greenhouseBarrel(level).x&&iy===greenhouseBarrel(level).y},plots),pins:[pin('Porta',pixels(door),'Entrada e saída.'),pin('Barril',pixels(greenhouseBarrel(level)),'Reabastece o regador.')]}}}),
  ruins:{...sample(RUINS_CELLAR_SIZE.width/32,RUINS_CELLAR_SIZE.height/32,createRuinsCellarLayout().blocked),pins:[pin('Escada',pixels(RUINS_CELLAR_EXIT),'Retorno às Ruínas.'),pin('Chegada',pixels(RUINS_CELLAR_ENTRY),'Ponto inicial no interior.'),pin('Inventário do posto',CELLAR_PAPERS,'Examine as anotações.'),pin('Mesa do encarregado',CELLAR_SEAL,'Local da descoberta do selo de bronze.')]},
  railway:{...sample(RAILWAY_HALL_SIZE.width/32,RAILWAY_HALL_SIZE.height/32,createRailwayHallLayout().blocked),pins:[pin('Porta',pixels(RAILWAY_HALL_EXIT),'Retorno à plataforma.'),pin('Chegada',pixels(RAILWAY_HALL_ENTRY),'Ponto inicial.'),pin('Bilheteria',HALL_COUNTER,'Ponto de inspeção.'),pin('Quadro de horários',HALL_TIMETABLE,'Ponto de inspeção.') ]},
  mine:{...sample(MINE_ROOM.width/32,MINE_ROOM.height/32,mineBlockedPoint),pins:[pin('Saída',MINE_EXIT,'Volte ao Platô da Nascente.'),pin('Chegada',MINE_ARRIVAL,'Entrada do salão.'),...MINE_TUNNELS.map(t=>pin(t.label,t,'Acesso à mineração subterrânea.'))],file:MINE_ROOM.file},
  blacksmith:{...sample(18,11,(x,y)=>smithBlocked(smith,x,y)),pins:[pin('Porta',smithDoor(smith),'Saída para a Vila.'),pin('Chegada',smithSpawn(smith),'Ponto de entrada.'),...(['mesa_atendimento','bigorna_e_toco','fornalha_completa','bancada_ferraria'] as const).map((id,i)=>pin(['Balcão','Bigorna','Fornalha','Bancada'][i],smith.pieces.find(p=>p.id===id)!,'Posição original do objeto na ferraria.'))]},
  merchants:(['augusto','rosa','tobias','amelia','nilo','celina','damiao','helena','icaro'] as const).map(id=>{const layout=createMerchantLayout(id);return {id,...sample(MERCHANT_ROOM_SIZE.width/32,MERCHANT_ROOM_SIZE.height/32,(x,y)=>merchantRoomBlocked(id,x,y,layout)),pins:[pin('Porta',MERCHANT_ROOM_EXIT,'Saída para a Vila.'),pin('Atendimento',MERCHANT_ROOM_OWNER,'Posição-base do morador no interior; pode variar conforme a rotina.')]}}),
  community:{...sample(18,12,communityRoomBlocked),pins:[pin('Porta',COMMUNITY_ROOM_EXIT,'Saída para a Vila.'),pin('Camas',COMMUNITY_BEDS[0],'Oito camas distribuídas no salão.')]},

  horse:{days:TAMING_DAYS,maxName:HORSE_NAME_MAX,phases:[1,3,5].map(day=>({day,...tamingPhase(day)}))}
 };
}
