/** Preview atual: catálogos e resultados de funções reais do jogo usados nos guias 3.3. */
import {BAITS,RODS,ROD_UPGRADES,FISH_HABITS,specimenPrice,fishingOrder,rodControlLabel} from '../../src/systems/fishing-progress';
import {FISH_SPECIES} from '../../src/data/fishing-catches';
import {FOOD_EFFECTS,EXHAUSTED_SPEED,BEDROOM_VIGOR} from '../../src/systems/food-effects';
import {DISH_IDS} from '../../src/data/kitchen';
import {useConsumable} from '../../src/systems/consumables';
import {createNewSave} from '../../src/systems/save';
import {createCharacterProfile} from '../../src/data/characters';
import {CROP_QUALITY_CHANCES} from '../../src/systems/farming';
import {greenhouseRoom,greenhousePlots} from '../../src/systems/greenhouse';
import {ECOLOGY_BALANCE} from '../../src/data/ecology-balance';
import {SCRAP_SORT_FEE,SCRAP_SORT_MAX,SCRAP_CHANCES} from '../../src/systems/scrap-sorting';
import {MINE_HAZARDS} from '../../src/data/underground-hazards';
import {MINE_REQUESTS,MINE_MISSIONS,mineMissionTarget} from '../../src/data/mine-missions';
import {PET_SHELTER_CAPACITY,SHELTER_STEPS,SHELTER_SOURCES} from '../../src/systems/pet-shelter';
import {CAMP_VISIT_DAYS,MAX_CAMP_RESIDENTS} from '../../src/systems/survivor-camp';
import {SURVIVOR_TASKS} from '../../src/systems/survivor-residents';
import {SURVIVOR_DAY,SURVIVOR_NAMES} from '../../src/systems/property-survivors';
import {MORNING_MINUTES,NIGHT_START_MINUTES} from '../../src/systems/clock';
export function systemData(){
 const recovery=(['herb','bandage','herbalTonic','fungalInfusion','meal',...DISH_IDS] as const).map(id=>{
  const save=createNewSave(createCharacterProfile('Almanaque'));save.inventory[id]=1;save.villageProgress!.vigor=0;
  const result=useConsumable(save,id);if(!result.ok)throw Error('Falha ao documentar consumível '+id+': '+result.message);
  return {id,vigor:save.villageProgress!.vigor};
 });
 return {
  fishing:{baits:BAITS,rods:RODS.map((name,tier)=>({name,bonus:rodControlLabel(tier),upgrade:tier?ROD_UPGRADES[tier-1]:null})),species:FISH_SPECIES.map(f=>({id:f.id,name:f.name,hint:FISH_HABITS[f.id].hint,minPrice:specimenPrice({species:f.id,lengthCm:f.minCm,weightGrams:f.maxGrams}),maxPrice:specimenPrice({species:f.id,lengthCm:f.maxCm,weightGrams:f.maxGrams})})),orders:FISH_SPECIES.map((_,i)=>fishingOrder(i+1))},
  food:{effects:FOOD_EFFECTS,recovery,exhaustedSpeed:EXHAUSTED_SPEED,bedroomVigor:BEDROOM_VIGOR,sleepStart:NIGHT_START_MINUTES,wake:MORNING_MINUTES},
  agriculture:{quality:CROP_QUALITY_CHANCES,greenhouses:[1,2].map(level=>({level,...greenhouseRoom(level),plots:greenhousePlots(level).length})),ecology:ECOLOGY_BALANCE},
  scrap:{fee:SCRAP_SORT_FEE,max:SCRAP_SORT_MAX,chances:SCRAP_CHANCES},
  mine:{hazards:MINE_HAZARDS,repeatDays:MINE_REQUESTS.repeatDays,missions:MINE_MISSIONS.map(({id,title,kind,description,hint,reward,delivery,visits,object})=>({id,title,kind,description,hint,reward,delivery,visits:visits?.length,object:object?.label,target:mineMissionTarget(id)}))},
  shelter:{capacity:PET_SHELTER_CAPACITY,steps:SHELTER_STEPS,sources:SHELTER_SOURCES},
  survivors:{visitDays:CAMP_VISIT_DAYS,capacity:MAX_CAMP_RESIDENTS,tasks:SURVIVOR_TASKS,propertyDay:SURVIVOR_DAY,propertyNames:SURVIVOR_NAMES},
 };
}
