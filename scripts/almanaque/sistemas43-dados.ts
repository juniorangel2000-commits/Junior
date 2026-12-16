/** Ideal harvest forecast calculated with the same crop advancement used in game. */
import {CROP_IDS,cropDefinition,type CropId} from '../../src/data/crops';
import {calendarDate,DAYS_PER_SEASON,DAYS_PER_YEAR,SEASONS,SEASON_NAMES} from '../../src/systems/calendar';
import {advanceCrop} from '../../src/systems/farming';
import {createNewSave} from '../../src/systems/save';
import {createCharacterProfile} from '../../src/data/characters';
import {collectHomeSupply} from '../../src/systems/home-supplies';
import {Inventory,occupiedInventorySlots} from '../../src/systems/inventory';
import {WATER_CAPACITY} from '../../src/data/watering-can';
import type {CropData} from '../../src/types';

export function idealHarvest(id:CropId,day:number):number|null{
 const def=cropDefinition(id);
 if(!Number.isSafeInteger(day)||day<1||!def.seasons.includes(calendarDate(day).season))return null;
 const crop:CropData={x:0,y:0,crop:id,growth:0,watered:false,day,days:0};
 for(let d=day;d<day+def.days;d++){
  crop.watered=true;
  if(!advanceCrop(crop,def,d+1))return null;
 }
 return crop.growth>=1?day+def.days:null;
}
export function systemData43(){
 const save=createNewSave(createCharacterProfile('Wiki'));
 const inv=new Inventory(save.inventory),initialSlots=occupiedInventorySlots(save.inventory);
 if(!collectHomeSupply(save,inv,'seedPacket')||!collectHomeSupply(save,inv,'wateringCan'))throw Error('Initial supplies changed');
 const harvests=Object.fromEntries(CROP_IDS.map(id=>[id,Array.from({length:DAYS_PER_YEAR},(_,i)=>idealHarvest(id,i+1))]));
 return {initial:{day:save.day,minute:save.time,coins:save.villageEconomy!.coins,seeds:inv.data.seeds,waterCapacity:WATER_CAPACITY,initialSlots},daysPerSeason:DAYS_PER_SEASON,daysPerYear:DAYS_PER_YEAR,seasons:SEASONS.map(id=>({id,name:SEASON_NAMES[id]})),harvests};
}
