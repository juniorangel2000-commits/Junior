// Data used by the practical Wiki 3.4 guides, exported from the game implementation.
import {inventoryCapacity,MAX_ITEM_COUNT} from '../../src/systems/inventory';
import {INDIVIDUAL_TOOLS,WEARING_TOOLS} from '../../src/systems/tool-instances';
import {emptyQuickbar} from '../../src/systems/quickbar';
import {GROUND_ITEM_LIFETIME} from '../../src/systems/ground-items';
import {ECONOMY_BALANCE as B,TOOL_IDS,minToolTier,FIRST_TOOL_PRICE,FIRST_TOOL_MATERIALS} from '../../src/data/economy-balance';
import {toolUpgradeCost,TOOL_VIGOR_COST,WATER_VIGOR_COST} from '../../src/systems/economy';
import {WATER_CAPACITY} from '../../src/data/watering-can';
import {MACHINES} from '../../src/data/machines';
import {DUNGEON_BALANCE,DUNGEONS,WEAPONS} from '../../src/dungeons/config';
import {UPGRADES} from '../../src/dungeons/upgrades';
import {WEAPON_DESCRIPTIONS,WEAPON_EVOLUTIONS} from '../../src/dungeons/weapon-identity';
import {experienceForLevel} from '../../src/dungeons/director';
export function systemData34(){
 return {
  bag:{capacity:[0,1,2].map(backpack=>inventoryCapacity({backpack})),stackLimit:MAX_ITEM_COUNT,quickSlots:emptyQuickbar().length,groundDays:GROUND_ITEM_LIFETIME/1440,individual:[...new Set(INDIVIDUAL_TOOLS)],wearing:[...new Set(WEARING_TOOLS)]},
  tools:{tiers:B.durability.map((durability,tier)=>({tier,durability,efficiency:B.efficiency[tier],days:B.workDays[tier]})),upgrades:TOOL_IDS.flatMap(tool=>[1,2,3].filter(tier=>tier>minToolTier(tool)).map(tier=>({tool,tier,cost:toolUpgradeCost(tool,tier),fee:B.labor[tool][tier],days:B.workDays[tier]}))),firstPrice:FIRST_TOOL_PRICE,firstMaterials:FIRST_TOOL_MATERIALS,vigor:TOOL_VIGOR_COST},
  water:{capacity:WATER_CAPACITY,vigor:WATER_VIGOR_COST,radius:3}, // radius in updateVillageEquipment
  production:{machines:MACHINES,smelt:B.smeltMinutes,fragments:B.fragmentsPerIngot,maxOrders:B.maxOrders},
  combat:{balance:DUNGEON_BALANCE,maps:DUNGEONS,weapons:WEAPONS,descriptions:WEAPON_DESCRIPTIONS,evolutions:WEAPON_EVOLUTIONS,upgrades:UPGRADES,xp:[1,5,10,15,16,20,30].map(level=>({level,cost:experienceForLevel(level)}))}
 };
}
