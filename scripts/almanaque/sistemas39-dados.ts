import {PROPERTY_VISIT,PROPERTY_VISIT_GIFTS} from '../../src/systems/property-visits';
import {TROUGH_CAPACITY,NEST_COUNT,MANURE_SPOTS,MAX_CATCH_UP,WOOL_FED_DAYS,DUCK_FED_DAYS,FEATHER_EVERY,MILKING_SECONDS,SHEARING_SECONDS} from '../../src/systems/animal-production';
import {FARM_BASE_COST,FIBERS_PER_HAY} from '../../src/data/farm-buildings';
import {DAY_START,NIGHT_START} from '../../src/systems/farm-interior';
import {TRAIN_FARE,TRAIN_MINUTES,TRAIN_STOPS} from '../../src/train-travel';
import {SWIMMING_CONFIG} from '../../src/swimming/config';
import {WATER_CAPACITY} from '../../src/data/watering-can';
import {MAX_CAMPFIRES_PER_SPACE,CAMPFIRE_REACH} from '../../src/systems/placed-campfires';
import {FENCE_REPAIR_WOOD} from '../../src/data/blueprints';
import {FENCE_STAGE_DAYS,FENCE_NAMES} from '../../src/data/fences';
import {BUILD_RECOVERY_RATE} from '../../src/systems/building';
import {FISHING_RULES} from '../../src/systems/fishing';
import {MORNING_MINUTES,NIGHT_START_MINUTES,GAME_MINUTES_PER_SECOND} from '../../src/systems/clock';

export const systemData39=()=>({
 visit:PROPERTY_VISIT,gifts:Object.fromEntries(Object.entries(PROPERTY_VISIT_GIFTS).map(([npc,gifts])=>[npc,gifts!.map(g=>g.items)])),
 animal:{trough:TROUGH_CAPACITY,nests:NEST_COUNT,manure:MANURE_SPOTS,catchUp:MAX_CATCH_UP,wool:WOOL_FED_DAYS,duck:DUCK_FED_DAYS,feather:FEATHER_EVERY,milking:MILKING_SECONDS,shearing:SHEARING_SECONDS,day:DAY_START,night:NIGHT_START,fibers:FIBERS_PER_HAY},
 train:{fare:TRAIN_FARE,minutes:TRAIN_MINUTES,stops:TRAIN_STOPS},swim:SWIMMING_CONFIG.speedFactor,water:WATER_CAPACITY,fire:{limit:MAX_CAMPFIRES_PER_SPACE,reach:CAMPFIRE_REACH},
 building:{base:FARM_BASE_COST,fenceRepairWood:FENCE_REPAIR_WOOD,fenceDays:FENCE_STAGE_DAYS,fenceNames:FENCE_NAMES,recovery:BUILD_RECOVERY_RATE},
 fishing:FISHING_RULES,clock:{morning:MORNING_MINUTES,night:NIGHT_START_MINUTES,minutesPerSecond:GAME_MINUTES_PER_SECOND}
});
