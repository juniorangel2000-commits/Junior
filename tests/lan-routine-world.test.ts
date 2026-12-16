import {describe,expect,it,vi} from 'vitest';
import {applyRoutineWorld} from '../src/lan/routine-world';
import {createCharacterProfile} from '../src/data/characters';
import {Farming} from '../src/systems/farming';
import {Resources} from '../src/systems/resources';
import {createNewSave} from '../src/systems/save';

describe('ações comuns na fazenda cooperativa',()=>{
 it('atualiza plantio e recursos sem trocar a cena, o jogador ou a mochila',()=>{
  const state=createNewSave(createCharacterProfile('Casa'));
  state.crops=[{x:22,y:21,crop:'turnip',growth:1,watered:true,day:1,days:4}];
  state.inventory.wood=7;
  const next=structuredClone(state);
  next.crops=[];
  next.inventory.wood=99;
  next.depletedResources=['standingTree-test'];
  next.resourceProgress=[{id:'vein-test',hits:2}];
  next.animalCare={day:state.day,animals:{}};
  const world={removeResource:vi.fn(),depleted:new Set<string>()};
  const scene={state,farming:new Farming(state.crops),resources:new Resources(),world,syncSprites:vi.fn(),player:{}};
  const player=scene.player;
  expect(applyRoutineWorld(scene,next,['crops','depletedResources','resourceProgress','animalCare'])).toBe(true);
  expect(scene.state).toBe(state);
  expect(scene.player).toBe(player);
  expect(state.inventory.wood).toBe(7);
  expect(scene.farming.crops).toEqual([]);
  expect(scene.resources.progress).toEqual(next.resourceProgress);
  expect(world.removeResource).toHaveBeenCalledWith('standingTree-test');
  expect(world.depleted.has('standingTree-test')).toBe(true);
  expect(scene.syncSprites).toHaveBeenCalledOnce();
 });
 it('deixa a cena intacta quando a mudança exige reabrir o mapa',()=>{
  const state=createNewSave(createCharacterProfile('Casa'));
  const next=structuredClone(state);
  next.depletedResources=['vein-test'];
  const scene={state,world:{removeResource:vi.fn()},syncSprites:vi.fn()};
  expect(applyRoutineWorld(scene,next,['mapEdits','depletedResources'])).toBe(false);
  expect(state.depletedResources).toEqual([]);
  expect(scene.world.removeResource).not.toHaveBeenCalled();
  expect(scene.syncSprites).not.toHaveBeenCalled();
 });
});
