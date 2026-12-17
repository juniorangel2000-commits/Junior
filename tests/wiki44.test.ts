import {describe,expect,it} from 'vitest';
import {FENCE_REPAIR_WOOD} from '../src/data/blueprints';
import {systemData39} from '../scripts/almanaque/sistemas39-dados';
describe('Wiki 4.4',()=>{
  it('exports the actual fence repair cost',()=>expect(systemData39().building.fenceRepairWood).toBe(FENCE_REPAIR_WOOD));
});
