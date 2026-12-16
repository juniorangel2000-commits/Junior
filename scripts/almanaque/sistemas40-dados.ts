import { getMerchant, MERCHANTS, MAX_TRADE_QUANTITY, MAX_COINS } from '../../src/data/village-commerce';
import { ECONOMY_BALANCE, FIRST_TOOL_MATERIALS } from '../../src/data/economy-balance';
import { DAYS_PER_YEAR } from '../../src/systems/calendar';
import { dishOfDay, DISH_OF_DAY_FACTOR } from '../../src/systems/kitchen';
import { qualityPrice } from '../../src/systems/item-quality';
import { stockInfo } from '../../src/systems/economy';
import { LUCIA_BUYS, LUCIA_PREMIUM, LUCIA_SELLS, JONAS_BREEDS, RESIDENT_HOURS } from '../../src/data/new-residents';
import { PROJECTS } from '../../src/data/projects';
import { projectStatus } from '../../src/systems/projects';
import { MACHINE_RECIPES } from '../../src/data/machines';
import type { ItemId } from '../../src/types';
export function systemData40() {
 const days=DAYS_PER_YEAR*10;
 const best=(item:string)=>Math.max(0,...Object.values(MERCHANTS).map(m=>m.sell[item as ItemId]??0));
 const daily=Array.from({length:days},(_,i)=>{
  const day=i+1,d=dishOfDay(day);
  return {augusto:Object.keys(getMerchant('general',day)!.buy),dish:d.id,dishPrice:[0,1,2].map(q=>qualityPrice(d.price,q as 0|1|2)*DISH_OF_DAY_FACTOR)};
 });
 const before=getMerchant('blacksmith',1)!.buy;
 const stock=Object.fromEntries(Object.entries(ECONOMY_BALANCE.stock).map(([id,s])=>[id,{...s,first:stockInfo({coins:0,met:[]},id as ItemId,ECONOMY_BALANCE.mineralTradeDay).nextDay}]));
 const projects=PROJECTS.map(p=>{
  const chain=[p];while(chain[0].requires){const prev=PROJECTS.find(x=>x.id===chain[0].requires);if(!prev||chain.includes(prev))throw Error('Project prerequisite cycle');chain.unshift(prev);}
  const funded:Record<string,{coins:number;items:typeof p.items;funded:number}>={};let day=1;
  for(const step of chain){if(projectStatus({day,projects:funded},step.id)!=='open')throw Error('Unexpected project gate '+step.id);funded[step.id]={coins:step.coins,items:step.items,funded:day};day+=step.days;if(projectStatus({day,projects:funded},step.id)!=='done')throw Error('Unexpected project completion '+step.id);}
  return {id:p.id,chain:chain.map(x=>x.id),days:day-1};
 });
 const processing=MACHINE_RECIPES.map(r=>{
  const input={...(r.ingredients??{[r.input]:r.amount})};
  for(const [id,n] of Object.entries(r.extra??{}))input[id as ItemId]=(input[id as ItemId]??0)+n!;
  const unknown=Object.keys(input).filter(id=>input[id as ItemId]!>0&&!best(id));
  const cost=Object.entries(input).reduce((sum,[id,n])=>sum+best(id)*n!,0), output=best(r.output)*r.quantity;
  return {id:r.id,machine:r.machine,input,output:r.output,quantity:r.quantity,minutes:r.minutes,cost,revenue:output,unknown};
 });
 return {days,daily,before,stock,mineralDay:ECONOMY_BALANCE.mineralTradeDay,firstToolMaterials:FIRST_TOOL_MATERIALS,maxQuantity:MAX_TRADE_QUANTITY,maxCoins:MAX_COINS,projects,processing,lucia:{items:LUCIA_BUYS.map(id=>({id,base:best(id),premium:Math.round(best(id)*LUCIA_PREMIUM)})),sells:LUCIA_SELLS,hours:RESIDENT_HOURS},jonas:JONAS_BREEDS};
}
