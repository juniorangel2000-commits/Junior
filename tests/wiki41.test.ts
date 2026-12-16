import {describe,it,expect} from 'vitest';
import {physicalPassages,travelEdges,routeFor,systemData41} from '../scripts/almanaque/sistemas41-dados';
import {VALLEY_LAYOUT} from '../src/data/valley-seams';
import {villageAccessUnlocked} from '../src/systems/village-introduction';
import {communityReady} from '../src/systems/community-center';
import {defaultMap} from '../src/data/default-maps';
import {TRAIN_FARE,TRAIN_MINUTES} from '../src/train-travel';
import {MEADOW_PATCHES} from '../src/data/open-fields';
import {FORAGE_SPOTS} from '../src/systems/forage';
import {orchardFruitInSeason} from '../src/data/orchard';
describe('Wiki 4.1 directed Valley route and collection contract',()=>{
 it('maps thirteen physical passages using in-bounds authored scene points',()=>{
  expect(physicalPassages()).toHaveLength(13);
  expect(new Set(physicalPassages().flatMap(p=>[p.a,p.b])).size).toBe(13);
  for(const p of physicalPassages())for(const [id,point] of [[p.a,p.from],[p.b,p.to]] as const){expect(point.x,id).toBeGreaterThanOrEqual(0);expect(point.y,id).toBeGreaterThanOrEqual(0);expect(point.x,id).toBeLessThan(VALLEY_LAYOUT[id].width);expect(point.y,id).toBeLessThan(VALLEY_LAYOUT[id].height);}
  const forest=physicalPassages().find(p=>p.a==='property'&&p.b==='forest')!;
  expect(forest.to.x).toBe((defaultMap('forest').points!.exit!.x+.5)*32);
 });
 it('blocks both entry paths to the village in a new game',()=>{
  expect(villageAccessUnlocked({damiaoIntroduction:false})).toBe(false);
  expect(routeFor('property','village',[])).toBeUndefined();
  expect(routeFor('cityForest','village',[])).toBeUndefined();
  expect(routeFor('cityForest','village',['wener'])).toHaveLength(1);
  expect(routeFor('property','fishingLake',[])).toHaveLength(1);
 });
 it('requires community restoration for the camp entry only',()=>{
  expect(communityReady({})).toBe(false);
  expect(routeFor('property','survivorCamp',[])).toBeUndefined();
  expect(routeFor('property','survivorCamp',['community'])).toHaveLength(2);
  expect(routeFor('survivorCamp','forest',[])).toHaveLength(1);
  expect(routeFor('property','survivorCamp',[],true)?.some(e=>e.gate==='community')).toBe(true);
 });
 it('adds the one-way bridge and all six train directions only when enabled',()=>{
  expect(routeFor('village','ruins',['wener'])).toHaveLength(2);
  expect(routeFor('village','ruins',['wener','bridge'])?.[0].mode).toBe('bridge');
  expect(routeFor('ruins','village',['wener','bridge'])).toHaveLength(2);
  expect(travelEdges().filter(e=>e.mode==='train')).toHaveLength(6);
  expect(routeFor('village','coast',['wener','train'])?.[0]).toMatchObject({mode:'train',coins:TRAIN_FARE,minutes:TRAIN_MINUTES});
  expect(routeFor('property','coast',[])?.map(e=>e.to)).toEqual(['openFields','coast']);
 });
 it('preserves fixed forage and meadow counts and orchard seasons',()=>{
  const d=systemData41();
  expect(d.harvest).toHaveLength(FORAGE_SPOTS.length);
  expect(d.meadow).toHaveLength(MEADOW_PATCHES.length);
  expect(d.harvest.filter(p=>p.item==='sand').every(p=>p.amount===2)).toBe(true);
  for(const p of d.fruit)for(let i=0;i<4;i++)expect(p.seasons.includes(d.calendar.seasons[i])).toBe(orchardFruitInSeason(p.item,i*d.calendar.days+1));
  expect(d.ipes.yields).toEqual([1,2,3]);
 });
});
