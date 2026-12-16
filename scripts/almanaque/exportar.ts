import {INDIVIDUAL_TOOLS,WEARING_TOOLS} from '../../src/systems/tool-instances';
import {permanentUpgradeCost,PET_ATTRIBUTES,CHARACTER_ATTRIBUTES} from '../../src/dungeons/progression';
import {UNDERGROUND_BALANCE} from '../../src/data/underground-balance';
import {PERMANENT_EFFECTS} from '../../src/dungeons/permanent-effects';
import {petBonusDescription} from '../../src/dungeons/pet-passives';
import {SWARM_EVERY_DAYS,SWARM_CHANCE,MAX_TRAPS,WAX_EVERY,FLOWER_RADIUS} from '../../src/systems/beekeeping';
import {TAMING_DAYS,tamingPhase} from '../../src/systems/horse-taming';
import {QUALITY_NAMES,QUALITY_FACTOR,QUALITY_BOND} from '../../src/systems/item-quality';
import {COMMUNITY_STEPS} from '../../src/systems/community-center';
import {HOME_STAGES} from '../../src/systems/home-level';
import {NPC_TASTES,GIFT_AFFINITY,FRIENDSHIP_LEVELS,FRIENDSHIP_REWARD_LEVELS,FRIENDSHIP_REWARDS,NOT_GIFTABLE} from '../../src/data/npc-gifts';
import {VILLAGE_NPCS} from '../../src/data/village';
import {REST_WEEKDAY} from '../../src/data/village-schedule';
import {FISHER_LAKE_HOURS} from '../../src/data/fisher-schedule';
import {BENTO_WEEKLY_PLAN} from '../../src/data/bento-schedule';
import {DUNGEONS,DUNGEON_BALANCE,WEAPONS,PETS} from '../../src/dungeons/config';
import {bossProfile,TIMED_BOSS_SCHEDULE} from '../../src/dungeons/bosses';
import {writeFileSync} from 'node:fs';
import {CROP_CATALOG} from '../../src/data/crop-catalog';
import {ITEMS} from '../../src/data/items';
import {DISH_RECIPES} from '../../src/data/kitchen';
import {RECIPES} from '../../src/data/recipes';
import {MACHINES,MACHINE_RECIPES} from '../../src/data/machines';
import {FARM_BUILDINGS,FARM_LABOR_COINS} from '../../src/data/farm-buildings';
import {FISH_SPECIES,FISHING_HABITATS,FISHING_TRASH} from '../../src/data/fishing-catches';
import {MERCHANTS} from '../../src/data/village-commerce';
import {AREA_NAMES} from '../../src/data/area-names';
import {PROJECTS} from '../../src/data/projects';
import {WILD_GROUPS} from '../../src/data/wild-animals';
import {listVillageServices} from '../../src/systems/village-services';
import {createNewSave} from '../../src/systems/save';
import {createCharacterProfile} from '../../src/data/characters';
import * as fest from '../../src/systems/festivals';
import {ECONOMY_BALANCE,METAL_NAMES,TOOL_IDS} from '../../src/data/economy-balance';
import {FORAGE_SPOTS} from '../../src/systems/forage';
import {BUILD_COSTS} from '../../src/systems/building';
/** Exporta os dados do jogo para o Almanaque. Uso: npx vite-node scripts/almanaque/exportar.ts -- <saida.json> */
import {CHAPTERS} from '../../src/data/missions';
const outPath=process.argv.at(-1)!.endsWith('.json')?process.argv.at(-1)!:'scripts/almanaque/dados.json';
{
 const s=createNewSave(createCharacterProfile('Wiki'));s.day=200;s.villageEconomy!.coins=999999;
 const npcs=['rosa','augusto','tobias','amelia','nilo','helena','celina','damiao','icaro','bento','lucia','jonas'];
 const services=Object.fromEntries(npcs.map(n=>[n,listVillageServices(n,s).map(o=>({id:o.id,label:o.label,desc:o.description}))]));
 const out={equipment:{individual:INDIVIDUAL_TOOLS,wearing:WEARING_TOOLS,petAttributes:PET_ATTRIBUTES,characterAttributes:CHARACTER_ATTRIBUTES,costs:Array.from({length:20},(_,rank)=>({rank,character:permanentUpgradeCost(rank),pet:permanentUpgradeCost(rank,true)}))},advanced:{mine:UNDERGROUND_BALANCE,permanent:PERMANENT_EFFECTS,petBonuses:Object.keys(PETS).map(species=>({species,common:petBonusDescription({species:species as keyof typeof PETS,rare:false}),rare:petBonusDescription({species:species as keyof typeof PETS,rare:true})}))},guides:{bees:{days:SWARM_EVERY_DAYS,chance:SWARM_CHANCE,max:MAX_TRAPS,wax:WAX_EVERY,radius:FLOWER_RADIUS},horse:{days:TAMING_DAYS,phases:[1,3,5].map(tamingPhase)},quality:{names:QUALITY_NAMES,factors:QUALITY_FACTOR,bond:QUALITY_BOND},community:COMMUNITY_STEPS,home:HOME_STAGES},friendship:{tastes:NPC_TASTES,affinity:GIFT_AFFINITY,levels:FRIENDSHIP_LEVELS,rewardLevels:FRIENDSHIP_REWARD_LEVELS,rewards:FRIENDSHIP_REWARDS,excluded:[...NOT_GIFTABLE]},dungeonCatalog:{maps:DUNGEONS,balance:DUNGEON_BALANCE,weapons:WEAPONS,pets:PETS,bosses:TIMED_BOSS_SCHEDULE.map(s=>({...s,...bossProfile(s.tier)}))},residents:VILLAGE_NPCS.map(({id,name,role,x,y})=>({id,name,role,x,y})),restWeekday:REST_WEEKDAY,fisherHours:FISHER_LAKE_HOURS,bentoPlan:BENTO_WEEKLY_PLAN,crops:CROP_CATALOG,items:Object.fromEntries(Object.entries(ITEMS).map(([k,v])=>[k,{name:(v as any).name,desc:(v as any).description}])),dishes:DISH_RECIPES,recipes:RECIPES,machines:MACHINES,machineRecipes:MACHINE_RECIPES,farm:FARM_BUILDINGS,labor:FARM_LABOR_COINS,fish:FISH_SPECIES,fishingHabitats:FISHING_HABITATS,fishingTrash:FISHING_TRASH,merchants:Object.fromEntries(Object.entries(MERCHANTS).map(([k,m])=>[k,{name:(m as any).name,owner:(m as any).owner,description:(m as any).description,buy:(m as any).buy,sell:(m as any).sell}])),areas:AREA_NAMES,projects:PROJECTS,wild:WILD_GROUPS,services,festivals:Object.keys(fest).map(k=>[k,typeof (fest as any)[k]==='object'?(fest as any)[k]:typeof (fest as any)[k]]),economy:ECONOMY_BALANCE,metals:METAL_NAMES,tools:TOOL_IDS,forage:FORAGE_SPOTS.map(f=>({area:f.area,item:f.item,regrow:f.regrow,amount:(f as any).amount})),build:BUILD_COSTS,
  chapters:CHAPTERS.map(c=>({id:c.id,title:c.title,achievement:c.achievement,description:c.description,side:c.side===true,missions:c.missions.map(m=>m.text)}))};
 writeFileSync(outPath,JSON.stringify(out,null,1));
}
