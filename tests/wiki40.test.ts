import {describe,it,expect} from 'vitest';
import {systemData40} from '../scripts/almanaque/sistemas40-dados';
import {getMerchant} from '../src/data/village-commerce';
import {stockInfo} from '../src/systems/economy';
import {dishOfDay,DISH_OF_DAY_FACTOR} from '../src/systems/kitchen';
import {qualityPrice} from '../src/systems/item-quality';
import type {ItemId} from '../src/types';

describe('Wiki 4.0 data contract',()=>{
 const d=systemData40();
 it('exports the actual daily offers and dish prices for ten years',()=>{
  expect(d.days).toBe(1120);
  for(let day=1;day<=d.days;day++){
   const row=d.daily[day-1],dish=dishOfDay(day);
   expect(row.augusto).toEqual(Object.keys(getMerchant('general',day)!.buy));
   expect(row.augusto).toHaveLength(4);
   expect(row.dish).toBe(dish.id);
   expect(row.dishPrice).toEqual([0,1,2].map(q=>qualityPrice(dish.price,q as 0|1|2)*DISH_OF_DAY_FACTOR));
  }
 });
 it('reproduces the stock replenishment formula across the ten-year range',()=>{
  for(const [id,s] of Object.entries(d.stock))for(let day=d.mineralDay;day<=d.days;day++){
   const info=stockInfo({coins:0,met:[]},id as ItemId,day);
   expect(info.nextDay).toBe(s.first+Math.floor((day-d.mineralDay)/s.interval)*s.interval);
   expect(info.remaining).toBe(s.quantity);
  }
  expect(Object.keys(d.before).sort()).toEqual(['shovel','sickle']);
 });
 it('keeps the train gated behind the other three Vale projects',()=>{
  expect(d.projects.find(p=>p.id==='vale-estacao')).toEqual({id:'vale-estacao',chain:['vale-moinho','vale-ponte','vale-farol','vale-estacao'],days:22});
 });
 it('compares complete processing lots, including extras, without invented prices',()=>{
  expect(d.processing.find(p=>p.id==='cheese')).toMatchObject({cost:30,revenue:70,unknown:[]});
  expect(d.processing.find(p=>p.id==='strawberryJam')).toMatchObject({input:{strawberry:3,honey:1}});
  expect(d.processing.find(p=>p.id==='compost-grass')?.unknown.length).toBeGreaterThan(0);
 });
});
