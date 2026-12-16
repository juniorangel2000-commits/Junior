import {describe,it,expect} from 'vitest';
import {createNewSave,validateSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
import {ensureFisherTravel,advanceFisherTravel,beginFisherLakeTrip,validFisherTravel,fisherBlocksLakePlayer,lakePlayerArrival} from '../src/systems/fisher-travel';
import {advanceBackgroundVillage} from '../src/systems/village-background';
import {damiaoAtLake} from '../src/data/fisher-schedule';
import {LAKE_CITY_ENTRY,lakeBlockedPoint} from '../src/data/fishing-lake';
import {actorsOverlap} from '../src/systems/actor-arrival';
const stock=()=>{const s=createNewSave(createCharacterProfile('Rota'));s.damiaoIntroduction=true;s.time=689;return s;};
describe('continuous fishing travel',()=>{
 it('libera a passagem da Estrada da Cidade para quem chega ou carrega a partida sobre o Wener',()=>{
  const save=stock();save.activeArea='fishingLake';
  const entry={x:(LAKE_CITY_ENTRY.x+.5)*32,y:(LAKE_CITY_ENTRY.y+.5)*32};
  save.fishingLakePosition={...entry,direction:'left'};
  const arrival=lakePlayerArrival(save,entry);
  expect(actorsOverlap(entry,arrival)).toBe(false);
  expect([[-7,-5],[7,-5],[-7,3],[7,3]].every(([x,y])=>!lakeBlockedPoint(arrival.x+x,arrival.y+y,undefined,true))).toBe(true);
  expect(lakePlayerArrival(save,undefined)).toEqual(entry);
  expect(fisherBlocksLakePlayer(entry,entry,entry)).toBe(false);
  expect(fisherBlocksLakePlayer(entry,arrival,entry)).toBe(true);
 });
 it('walks out of the village shop and reaches the lake through both map passages in the morning',()=>{const s=stock();s.time=420;s.activeArea='property';advanceBackgroundVillage(s,.1);const a=s.fisherTravel!,areas=new Set([a.area]);for(let i=0;i<10000&&a.mode!=='lake';i++){const before=s.villageRoutines!.damiao!;const p={x:before.x,y:before.y,area:before.area};s.time+=.1;advanceBackgroundVillage(s,.1);areas.add(a.area);const next=s.villageRoutines!.damiao!;if(p.area===next.area&&a.mode==='village')expect(Math.hypot(next.x-p.x,next.y-p.y)).toBeLessThanOrEqual(8.401);}expect(a.mode).toBe('lake');expect([...areas]).toEqual(['village','cityForest','fishingLake']);expect(validateSave(s)).toBe(true);});
 it('walks from the lake through the road and only reappears at the village passage',()=>{const s=stock(),a=ensureFisherTravel(s);s.time=690;const before={...a};advanceFisherTravel(s,.1);expect(a.area).toBe('fishingLake');expect(Math.hypot(a.x-before.x,a.y-before.y)).toBeLessThanOrEqual(8.401);const areas=new Set([a.area]);for(let i=0;i<30000&&a.mode!=='village';i++){const prev={...a};advanceFisherTravel(s,.1);areas.add(a.area);if(a.area===prev.area)expect(Math.hypot(a.x-prev.x,a.y-prev.y)).toBeLessThanOrEqual(8.401);}expect([...areas]).toEqual(['fishingLake','cityForest','village']);expect(a.mode).toBe('village');expect(a.y).toBe(4.5*32);expect(damiaoAtLake(s)).toBe(false);expect(validateSave(s)).toBe(true);});
 it('stays at the cabin after a late introduction and walks away instead of disappearing',()=>{const s=stock();s.time=900;s.damiaoIntroduction=false;const a=ensureFisherTravel(s),before={...a};advanceFisherTravel(s,.1);expect(a.x).toBe(before.x);s.damiaoIntroduction=true;advanceFisherTravel(s,.1);expect(a.area).toBe('fishingLake');expect(Math.hypot(a.x-before.x,a.y-before.y)).toBeLessThanOrEqual(8.401);});
 it('walks the reverse route from the road entrance to the cabin',()=>{const s=stock();s.time=430;beginFisherLakeTrip(s);const a=s.fisherTravel!;expect(a.area).toBe('cityForest');for(let i=0;i<30000&&a.mode!=='lake';i++)advanceFisherTravel(s,.1);expect(a.mode).toBe('lake');expect(a.area).toBe('fishingLake');expect(validFisherTravel(a)).toBe(true);});
 it('saves the actual route progress and waits when the player blocks the next step',()=>{const s=stock();s.time=690;const a=ensureFisherTravel(s); // old save after the visit: place at the cabin by receiving introduction
 s.fisherTravel=undefined;s.damiaoIntroduction=false;ensureFisherTravel(s);s.damiaoIntroduction=true;advanceFisherTravel(s,.1);const b=s.fisherTravel!;s.activeArea=b.area;const before={x:b.x,y:b.y};advanceFisherTravel(s,.1,b);expect({x:b.x,y:b.y}).toEqual(before);const loaded=structuredClone(s);expect(ensureFisherTravel(loaded)).toEqual(b);expect(validFisherTravel({...a,index:-1})).toBe(false);});
});
