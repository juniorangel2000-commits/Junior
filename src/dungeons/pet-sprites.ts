import {mobileMemoryMode} from "../mobile-memory";
import golden from '../../public/assets/visual/dungeons/pet-golden-retriever.json';
import collie from '../../public/assets/visual/dungeons/pet-border-collie.json';
import { PET_SPECIES, isDogPet } from './config';
import { petTextureKey, recolorPetPixels } from "./pet-appearance";
import type Phaser from "phaser";
import cat from "../../public/assets/visual/dungeons/pet-cat.json";
import dog from "../../public/assets/visual/dungeons/pet-dog.json";
import type { PetSpecies } from "./config";
import { setupVillagePropAtlas } from "../village-prop-atlas";
import type { PetDirection } from "./pet-directions";
export { petDirection, type PetDirection } from "./pet-directions";
export type PetAction =
  "idle" | "walk" | "run" | "attack" | "bark" | "sit" | "stand" | "rest";
export const PET_ART = { cat, dog, 'golden-retriever': golden, 'border-collie': collie };
export const petDivisor=()=>mobileMemoryMode()&&import.meta.env.MODE==="web"?2:1;
const scaledRect=(r:{x:number;y:number;width:number;height:number})=>{const d=petDivisor();return {x:r.x/d,y:r.y/d,width:r.width/d,height:r.height/d};};
export function preloadPetArt(scene: Phaser.Scene): void {
  for (const species of PET_SPECIES)
    if (
      !scene.textures.exists(`dungeon-pet-${species}`) &&
      !scene.textures.exists(`dungeon-pet-${species}-source`)
    )
      scene.load.image(`dungeon-pet-${species}-source`, petDivisor()===2?PET_ART[species].file.replace(/\.png$/,"-mobile.png"):PET_ART[species].file);
}
export function setupPetArt(scene: Phaser.Scene): void {
  for (const species of PET_SPECIES) {
    const key = `dungeon-pet-${species}`;
    if (!scene.textures.exists(key) && scene.textures.exists(key + "-source")) {
      const atlas=PET_ART[species];
      setupVillagePropAtlas(scene, key, key + "-source", {...atlas,frames:Object.fromEntries(Object.entries(atlas.frames).map(([id,r])=>[id,scaledRect(r)]))});
      scene.textures.remove(key + "-source");
    }
    const variantKey = petTextureKey(species, true);
    if (scene.textures.exists(key) && !scene.textures.exists(variantKey)) {
      const source = scene.textures
        .get(key)
        .getSourceImage() as HTMLCanvasElement;
      const canvas = document.createElement("canvas");
      canvas.width = source.width;
      canvas.height = source.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(source, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      recolorPetPixels(pixels.data, species);
      context.putImageData(pixels, 0, 0);
      const texture = scene.textures.addCanvas(variantKey, canvas)!;
      texture.setFilter(0);
      for (const [id, frame] of Object.entries(PET_ART[species].frames))
        {const r=scaledRect(frame);texture.add(id,0,r.x,r.y,r.width,r.height);}
    }
  }
}
/** Locomotion and quiet poses are slower; attack timing stays at 10 fps. */
export const petFrameRate = (action: PetAction) =>
  action === "attack" ? 10 : action === "bark" ? 8 : action === "run" ? 8 : action === "rest" ? 4 : 6;

export function petSpritePose(
  species: PetSpecies,
  action: PetAction,
  direction: PetDirection,
  time: number,
  loop = true,
  rare = false,
) {
  const atlas = PET_ART[species];
  const animations = atlas.animations as Partial<
    Record<PetAction, Partial<Record<PetDirection, string[]>>>
  >;
  let playback = Math.max(0, time);
  const bark = animations.bark;
  if ((action === 'idle' || action === 'rest') && bark) {
    const phase = playback % 18, duration = bark.south!.length / petFrameRate('bark');
    if (phase >= 14 && phase < 14 + duration) { action = 'bark'; playback = phase - 14; }
  }
  const clips = animations[action] ?? animations.idle!;
  const cardinal = direction.endsWith("east")
    ? "east"
    : direction.endsWith("west")
      ? "west"
      : direction;
  const list =
    clips[direction] ??
    clips[cardinal] ??
    animations.idle![direction] ??
    animations.idle![cardinal]!;
  const rate = petFrameRate(action);
  // Dogs stay quiet between occasional idle sequences, including wait mode.
  if (isDogPet(species) && (action === "idle" || action === "rest")) {
    const phase = playback % 12;
    playback = phase >= 4 && phase < 4 + list.length / rate ? phase - 4 : 0;
  }
  const index = Math.floor((playback + 1e-9) * rate);
  const frame =
    list[loop ? index % list.length : Math.min(list.length - 1, index)];
  const rect = (
    atlas.frames as Record<string, { width: number; height: number }>
  )[frame];
  const pivot = (
    atlas.sources as Record<string, { pivot: { x: number; y: number } }>
  )[frame].pivot;
  return {
    texture: petTextureKey(species, rare),
    frame,
    scale: petDivisor() * atlas.animation.bodyHeight * (isDogPet(species) ? 1.15 : 1) / atlas.animation.referenceHeight,
    originX: pivot.x / rect.width,
    originY: pivot.y / rect.height,
  };
}
export function petActionDuration(
  species: PetSpecies,
  action: PetAction,
): number {
  const atlas = PET_ART[species],
    animations = atlas.animations as Partial<
      Record<PetAction, Partial<Record<PetDirection, string[]>>>
    >;
  return (
    (animations[action] ?? animations.idle!).south!.length /
    petFrameRate(action)
  );
}
export const PET_ATTACK_HIT_AT =
  cat.animation.attackHitFrame / cat.animation.frameRate;

/** Shared framing uses world proportions rather than the source frame's padding. */
export function petPortrait(
  scene: Phaser.Scene,
  species: PetSpecies,
  rare = false,
): string {
  const pose = petSpritePose(species, "idle", "south", 0, true, rare);
  if (!scene.textures.exists(pose.texture)) return "";
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingEnabled = false;
  const atlas = PET_ART[species];
  const frame = (
    atlas.frames as Record<
      string,
      { x: number; y: number; width: number; height: number }
    >
  )[pose.frame];
  const r=scaledRect(frame);
  const scale = pose.scale * 2.4;
  context.drawImage(
    scene.textures.get(pose.texture).getSourceImage() as HTMLCanvasElement,
    r.x,
    r.y,
    r.width,
    r.height,
    48 - pose.originX * r.width * scale,
    90 - pose.originY * r.height * scale,
    r.width * scale,
    r.height * scale,
  );
  const url=canvas.toDataURL();canvas.width=canvas.height=1;return url;
}

export const petAttackHitAt = (species: PetSpecies): number => PET_ART[species].animation.attackHitFrame / petFrameRate('attack');
export const petAttackMoves = (species: PetSpecies): boolean => species !== 'golden-retriever';
