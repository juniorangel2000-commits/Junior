import type {SaveData} from '../types';
import {Farming} from '../systems/farming';
import {Resources} from '../systems/resources';
import type {ResourceLifecycle} from '../resource-lifecycle';

const farmKeys = new Set<keyof SaveData>(['crops','preparedSoil','restoredFarmSoil']);
const resourceKeys = new Set<keyof SaveData>(['depletedResources','resourceProgress','resourceFields','treeGrowth','resourceMilestones']);
const routineKeys = new Set<keyof SaveData>([...farmKeys,...resourceKeys,'animalCare','campfires','groundItems','openFields']);

export interface RoutineWorldScene {
  state?: SaveData;
  farming?: Farming;
  resources?: Resources;
  resourceLifecycle?: ResourceLifecycle;
  world?: {removeResource?: (id:string)=>void;depleted?: Set<string>};
  inHome?: boolean;
  syncSprites?: ()=>void;
}

/** Aplica ações frequentes preservando jogador, câmera, controles e a cena em execução. */
export function applyRoutineWorld(scene: RoutineWorldScene, next: SaveData, changed: readonly (keyof SaveData)[]): boolean {
  const state = scene.state;
  if (!state || !changed.every(key=>routineKeys.has(key))) return false;
  if (changed.includes('depletedResources')) {
    const depleted = new Set(next.depletedResources);
    if (!scene.world?.removeResource || state.depletedResources.some(id=>!depleted.has(id))) return false;
  }
  const refreshNatural = changed.includes('resourceFields') || changed.includes('treeGrowth');
  if (scene.resourceLifecycle && refreshNatural && !next.resourceFields) return false;

  const farm = scene.farming;
  const farming = farm && changed.some(key=>farmKeys.has(key)) ? new Farming(
    changed.includes('crops') ? next.crops : farm.crops,
    changed.includes('preparedSoil') ? next.preparedSoil : farm.preparedSoil,
    farm.progress,
    changed.includes('restoredFarmSoil') ? next.restoredFarmSoil : farm.restoredFarmSoil,
  ) : farm;
  const resources = scene.resources && changed.includes('resourceProgress') ? new Resources(next.resourceProgress) : scene.resources;
  const previousDepleted = new Set(state.depletedResources);
  const values = state as unknown as Record<keyof SaveData,unknown>;
  for (const key of changed) {
    if (key === 'openFields' && state.openFields?.animals) {
      state.openFields = {...structuredClone(next.openFields ?? {version:1,cut:{}}),animals:state.openFields.animals};
      continue;
    }
    if (next[key] === undefined) delete values[key];
    else values[key] = structuredClone(next[key]);
  }
  scene.farming = farming;
  scene.resources = resources;
  if (changed.includes('depletedResources')) for (const id of state.depletedResources) {
    if (previousDepleted.has(id)) continue;
    scene.world?.removeResource?.(id);
    scene.world?.depleted?.add(id);
  }
  if (refreshNatural) scene.resourceLifecycle?.applySharedResources(state);
  if (!scene.inHome && changed.some(key=>farmKeys.has(key)||resourceKeys.has(key))) scene.syncSprites?.();
  return true;
}
