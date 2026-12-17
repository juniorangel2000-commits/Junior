import {describe,it,expect} from 'vitest';
import {CaimanReaction,SWAMP_FAUNA,faunaDistance,faunaLineClear,faunaStep,frogEscape} from '../src/systems/swamp-fauna';
describe('Reações da fauna do Pântano',()=>{
 it('sapo foge do jogador e contorna um obstáculo',()=>{
  const origin={x:100,y:100},player={x:80,y:100};
  const goal=frogEscape(origin,player,(x,y)=>x<120||y<90||y>110)!;
  expect(goal).toBeDefined();expect(faunaDistance(goal,player)).toBeGreaterThan(20);
 });
 it('não atravessa a água ou uma parede no meio do salto',()=>{
  expect(faunaStep({x:0,y:0},0,48,x=>x<12,p=>p.x>25)).toBeUndefined();
 });
 it('evita atravessar margem e faz saltos menores quando o corredor é estreito',()=>{
  expect(faunaLineClear({x:0,y:0},{x:29,y:0},x=>x<13||x>16)).toBe(false);
  const p=frogEscape({x:0,y:0},{x:-20,y:0},(x,y)=>x>=0&&x<=20&&Math.abs(y)<4);
  expect(p).toEqual({x:16,y:0});
 });
 it('jacaré anuncia o bote, respeita intervalo e cancela se o alvo escapar',()=>{
  const r=new CaimanReaction();
  expect(r.update(.2,true)).toBe(false);expect(r.warning).toBe(true);
  expect(r.update(.2,false)).toBe(false);expect(r.warning).toBe(false);
  expect(r.update(.2,true)).toBe(false);expect(r.update(.2,true)).toBe(true);
  expect(r.update(.2,true)).toBe(false);expect(r.update(SWAMP_FAUNA.caimanCooldown-.2,true)).toBe(false);expect(r.update(.19,true)).toBe(false);expect(r.update(.2,true)).toBe(true);
 });
});
