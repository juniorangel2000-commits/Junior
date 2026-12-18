import {preloadPetArt,petDivisor} from "./pet-sprites";
import type Phaser from "phaser";
import benches from "../../public/assets/visual/dungeons/benches.json";
import urban from "../../public/assets/visual/dungeons/urban.json";
import weapons from "../../public/assets/visual/dungeons/weapons-remake.json";
import petCat from "../../public/assets/visual/dungeons/pet-cat.json";
import petDog from "../../public/assets/visual/dungeons/pet-dog.json";
import courier from "../../public/assets/visual/dungeons/zombie-courier.json";
import resident from "../../public/assets/visual/dungeons/zombie-resident.json";
import demolisher from "../../public/assets/visual/dungeons/boss-demolisher.json";
import sentinel from "../../public/assets/visual/dungeons/boss-sentinel.json";
import chained from "../../public/assets/visual/dungeons/boss-chained.json";
import contaminated from "../../public/assets/visual/dungeons/boss-contaminated.json";
import devourer from "../../public/assets/visual/dungeons/boss-devourer.json";
import { setupVillagePropAtlas } from "../village-prop-atlas";
export const DUNGEON_ART = {
  urban, weapons, benches, "pet-cat": petCat, "pet-dog": petDog,
  "zombie-courier": courier, "zombie-resident": resident,
  "boss-demolisher": demolisher, "boss-sentinel": sentinel,
  "boss-chained": chained, "boss-contaminated": contaminated,
  "boss-devourer": devourer,
};
export function preloadDungeonArt(scene: Phaser.Scene): void {
  if(petDivisor()===2)preloadPetArt(scene);
  for (const [id, m] of Object.entries(DUNGEON_ART))
    if (petDivisor()!==2||!id.startsWith("pet-"))
    if (!scene.textures.exists("dungeon-" + id) && !scene.textures.exists("dungeon-" + id + "-source"))
      scene.load.image("dungeon-" + id + "-source", m.file);
}
export function setupDungeonArt(scene: Phaser.Scene): void {
  for (const [id, m] of Object.entries(DUNGEON_ART)) {
    if(petDivisor()===2&&id.startsWith("pet-"))continue;
    setupVillagePropAtlas(
      scene,
      "dungeon-" + id,
      "dungeon-" + id + "-source",
      m,
      id.startsWith("zombie-") || id.startsWith("boss-"),
    );
    if (scene.textures.exists("dungeon-" + id + "-source"))
      scene.textures.remove("dungeon-" + id + "-source");
  }
}

export function preloadDungeonScenery(scene:Phaser.Scene):void {
 for(const id of ['urban','benches'] as const){const m=DUNGEON_ART[id];if(!scene.textures.exists('dungeon-'+id)&&!scene.textures.exists('dungeon-'+id+'-source'))scene.load.image('dungeon-'+id+'-source',m.file);}
}
export function setupDungeonScenery(scene:Phaser.Scene):void {
 for(const id of ['urban','benches'] as const){if(!scene.textures.exists('dungeon-'+id))setupVillagePropAtlas(scene,'dungeon-'+id,'dungeon-'+id+'-source',DUNGEON_ART[id]);}
}
