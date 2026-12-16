/** Social guide: derive gift reactions by evaluating the actual game functions. */
import {ITEM_IDS} from '../../src/data/items';
import {SOCIAL_NPCS,SOCIAL_MEMORY_KINDS} from '../../src/data/npc-social';
import {giftable,giftTaste} from '../../src/systems/npc-gifts';
import {MAX_KNOWN_GIFTS} from '../../src/systems/npc-social-state';
import {NPC_CONVERSATIONS} from '../../src/data/npc-conversations';
import {NPC_OUTINGS} from '../../src/systems/npc-outings';
import {FESTIVALS} from '../../src/systems/festivals';
import {restDays,innGuests,INN_EVENING,STROLL} from '../../src/data/village-schedule';
import {friendshipLabel} from '../../src/systems/npc-social';
import {DAYS_PER_SEASON,DAYS_PER_YEAR} from '../../src/systems/calendar';
export function systemData35(){
 const gifts=ITEM_IDS.filter(giftable);
 return {
  npcs:SOCIAL_NPCS,
  tastes:Object.fromEntries(SOCIAL_NPCS.map(npc=>[npc,Object.fromEntries(gifts.map(item=>[item,giftTaste(npc,item)]))])),
  knownLimit:MAX_KNOWN_GIFTS,memories:SOCIAL_MEMORY_KINDS,
  labels:[-100,-4,0,3,8,15,25,100].map(affinity=>({affinity,label:friendshipLabel(affinity)})),
  conversations:NPC_CONVERSATIONS,
  outings:NPC_OUTINGS.map(o=>({...o,days:Array.from({length:DAYS_PER_SEASON},(_,i)=>i+1).filter(d=>o.weekdays.includes(d%7)&&!restDays(o.id).includes(d))})),
  rests:Object.fromEntries(SOCIAL_NPCS.map(npc=>[npc,restDays(npc)])),
  inn:{...INN_EVENING,rotation:[1,2,3].map(day=>({day,guests:innGuests(day)}))},stroll:STROLL,
  festivals:FESTIVALS,seasonDays:DAYS_PER_SEASON,yearDays:DAYS_PER_YEAR
 };
}
