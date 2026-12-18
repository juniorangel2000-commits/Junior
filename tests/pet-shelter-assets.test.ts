import {it,expect,vi} from 'vitest';
import type Phaser from 'phaser';
import {preloadPetShelter} from '../src/pet-shelter-art';
it('keeps the required property and shelter art inside the deployed game base path',()=>{
 const image=vi.fn();
 const scene={textures:{exists:()=>false},load:{image}} as unknown as Phaser.Scene;
 preloadPetShelter(scene);
 expect(image).toHaveBeenCalledTimes(5);
 for(const [,url] of image.mock.calls){
  expect(url).toMatch(/^assets\//);
  expect(new URL(url,'https://example.test/Junior/jogo/').pathname).toMatch(/^\/Junior\/jogo\/assets\//);
 }
});
