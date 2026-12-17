import {describe, it, expect} from 'vitest';
import {touchDirections} from '../src/mobile-controls';
describe('direcional por toque', () => {
  it('retorna as oito direções e respeita a zona neutra', () => {
    expect(touchDirections(.1,.1)).toEqual([]);
    expect([[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].map(([x,y])=>touchDirections(x,y))).toEqual([
      ['d'],['d','s'],['s'],['a','s'],['a'],['a','w'],['w'],['d','w']
    ]);
  });
});
