import {describe,it,expect} from 'vitest';
import {idealHarvest,systemData43} from '../scripts/almanaque/sistemas43-dados';
import {CROP_IDS,cropDefinition} from '../src/data/crops';
import {calendarDate,DAYS_PER_YEAR,DAYS_PER_SEASON} from '../src/systems/calendar';
import {Farming} from '../src/systems/farming';
import {Inventory} from '../src/systems/inventory';
describe('Wiki 4.3 journey data',()=>{
 it('extracts actual new-save resources and calendar',()=>{
  const d=systemData43();expect(d.initial).toMatchObject({day:1,minute:480,coins:100,seeds:7,waterCapacity:8,initialSlots:0});
  expect(d.daysPerYear).toBe(112);expect(d.daysPerSeason).toBe(28);
 });
 it('shows the first day a turnip can be harvested, not the last watering day',()=>{
  expect(idealHarvest('turnip',1)).toBe(5);expect(idealHarvest('turnip',24)).toBe(28);
  expect(idealHarvest('turnip',25)).toBeNull();expect(idealHarvest('turnip',29)).toBeNull();
 });
 it('matches every planting day and confirms survival through harvest day',()=>{
  const d=systemData43();
  for(const id of CROP_IDS){const def=cropDefinition(id);expect(d.harvests[id]).toHaveLength(DAYS_PER_YEAR);
   for(let day=1;day<=DAYS_PER_YEAR;day++){
    const valid=Array.from({length:def.days+1},(_,i)=>calendarDate(day+i).season).every(s=>def.seasons.includes(s));
    expect(d.harvests[id][day-1],id+' day '+day).toBe(valid?day+def.days:null);
   }
  }
 });
 it('agrees with the actual farming harvest and withering across a season',()=>{
  for(const day of [24,25]){
   const farm=new Farming(),inv=new Inventory({seeds:1});
   expect(farm.plant(21,20,inv,day,'turnip').ok).toBe(true);
   for(let d=day;d<day+4;d++){farm.water(21,20);farm.update(0,d+1)}
   expect(farm.harvest(21,20,inv).ok).toBe(idealHarvest('turnip',day)!==null);
  }
 });
 it('handles consecutive supported seasons and the calendar year boundary',()=>{
  let crossing=0;for(const id of CROP_IDS){const def=cropDefinition(id);for(const d of [28,56,84,112])if(idealHarvest(id,d)!==null){crossing++;expect(def.seasons).toContain(calendarDate(d+def.days).season);}}
  expect(crossing).toBeGreaterThan(0);
 });
});
