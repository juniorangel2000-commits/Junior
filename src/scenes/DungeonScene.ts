import {sampleWaterDepth} from '../swimming';
import {destroySceneChildren} from '../scene-children';
import {paintedWaterPoint} from '../data/terrain-paint';
import {DEVELOPMENT_TOOLS} from '../development-tools';
import type {MapArea} from '../data/default-maps';
import {setupTreeWind} from '../tree-wind';
import {canAdoptPet} from '../systems/pet-shelter';
import type {CityTravelTransition} from '../dungeons/city-travel-transition';
import type { DungeonReward } from "../dungeons/progression";
import { getVisualSettings } from "../visual-settings";
import { dungeonLightingState } from "../dungeons/lighting";
import { petSpritePose, setupPetArt } from "../dungeons/pet-sprites";
import Phaser from "phaser";
import type { SaveData, Tool, ItemId } from "../types";
import {exhausted,EXHAUSTED_SPEED} from '../systems/food-effects';
import type { GameUI } from "../ui";
import { Player } from "../player";
import { gameAudio } from "../audio";
import { saveGame } from "../systems/save";
import {
  WEAPONS,
  type DungeonId,
  type WeaponId,
} from "../dungeons/config";
import { DungeonRun } from "../dungeons/run";
import {
  createDungeonProgress,
  applyDungeonResult,
  buyPermanentAttribute,
  claimDungeonMaterials,
} from "../dungeons/progression";
import { preloadDungeonArt, setupDungeonArt } from "../dungeons/art";
import { DungeonWorld, dungeonPreview } from "../dungeons/world";
import { dungeonBlocked } from "../dungeons/maps";
import {
  attackSpritePose,
  weaponDisplaySize,
} from "../dungeons/weapon-presentation";
import { drawWeaponEffects } from "../dungeons/weapon-render";
import { setupWeaponEffects } from "../dungeons/weapon-effects";
import { bossProfile } from "../dungeons/bosses";
import { bossSpritePose } from "../dungeons/boss-sprites";
import { enemySpritePose } from "../dungeons/enemy-sprites";
import { drawBossAttacks } from "../dungeons/boss-render";
import {
  weaponSpriteFrame,
  type WeaponIcons,
  weaponIdentity,
  WEAPON_EVOLUTIONS,
} from "../dungeons/weapon-identity";
import { DungeonUI } from "../dungeons/ui";
import { decodeExpeditionPreviews } from "../dungeons/expedition-intro";
interface DungeonStart {
  travel?: CityTravelTransition;
  skipTravel?:boolean;
  save: SaveData;
  ui: GameUI;
  onReturn: (save: SaveData, title?: boolean) => void;
}
export class DungeonScene extends Phaser.Scene {
  private state!: SaveData;
  private gameUI!: GameUI;
  private onReturn!: DungeonStart["onReturn"];
  private ui!: DungeonUI;
  private travel?: CityTravelTransition;
  private mode: "travel" | "menu" | "run" = "travel";
  private run?: DungeonRun;
  private player?: Player;
  private world?: DungeonWorld;
  private elapsedSave = 0;
  private elapsedHUD = 0;
  private lastPhase = "";
  private settled = false;
  private returning = false;
  private previews!: Record<DungeonId, string>;
  private enemyImages = new Map<number, Phaser.GameObjects.Image>();
  private projectileImages = new Map<number, Phaser.GameObjects.Image>();
  private enemyPool: Phaser.GameObjects.Image[] = [];
  private projectilePool: Phaser.GameObjects.Image[] = [];
  private effects: Phaser.GameObjects.Image[] = [];
  private actorShadows?: Phaser.GameObjects.Graphics;
  private impactGraphics?: Phaser.GameObjects.Graphics;
  private bossGraphics?: Phaser.GameObjects.Graphics;
  private damageNumbers: Phaser.GameObjects.Text[] = [];
  private lastImpactAt = -1;
  private lastAttackEffect = 0;
  private orbitals: Phaser.GameObjects.Image[] = [];
  private petDodgeText?: Phaser.GameObjects.Text;
  private petImage?: Phaser.GameObjects.Image;
  private rescueImage?: Phaser.GameObjects.Image;
  private pickups?: Phaser.GameObjects.Graphics;
  private reward: Omit<DungeonReward, "applied"> = { coins: 0, xp: 0 };
  constructor() {
    super("Dungeons");
  }
  init(data: DungeonStart): void { this.travel = data.travel; }
  preload(): void {
    if (this.travel) {
      const failed = (file: { key: string }): void => { this.travel?.fail(Error(`Failed to load ${file.key}`)); };
      this.load.once("loaderror", failed);
      this.load.once("complete", () => this.load.off("loaderror", failed));
    }
    preloadDungeonArt(this);
  }
  create(data: DungeonStart): void {
    setupTreeWind(this);
    this.state = structuredClone(data.save);
    this.state.activeArea = "cityForest";
    this.state.dungeons ??= createDungeonProgress();
    claimDungeonMaterials(this.state);
    this.gameUI = data.ui;
    this.onReturn = data.onReturn;
    this.returning = false;
    this.settled = false;
    this.run = undefined;
    this.mode = "travel";
    this.elapsedSave = 0;
    this.elapsedHUD = 0;
    this.lastPhase = "";
    this.enemyImages.clear();
    this.projectileImages.clear();
    this.enemyPool = [];
    this.projectilePool = [];
    this.effects = [];
    this.damageNumbers = [];
    this.actorShadows = undefined;
    this.impactGraphics = undefined;
    this.bossGraphics = undefined;
    this.lastImpactAt = -1;
    this.lastAttackEffect = 0;
    this.orbitals = [];
    this.petImage = undefined;
    this.petDodgeText = undefined;
    this.rescueImage = undefined;
    setupDungeonArt(this);
    setupPetArt(this);
    setupWeaponEffects(this);
    this.cameras.main.setBounds(0, 0, 3072, 2304);
    this.gameUI.suspendExploration();
    const icons = Object.fromEntries(
      (Object.keys(WEAPONS) as WeaponId[]).flatMap((id) =>
        [id, `${id}-evolved`].map((frame) => [
          frame,
          this.textures.getBase64("dungeon-weapons", frame),
        ]),
      ),
    ) as WeaponIcons;
    this.previews = {
      "abandoned-central-square": dungeonPreview(
        this,
        "abandoned-central-square",this.state.dungeonMapEdits?.['abandoned-central-square'],
      ),
      "mall-parking": dungeonPreview(this, "mall-parking",this.state.dungeonMapEdits?.["mall-parking"]),
    };
    this.ui = new DungeonUI(
      {
        start: (id, pet) => this.startRun(id, pet),
        back: () => this.back(),
        menu: () => this.menu(),
        choose: (id) => {
          if (this.run?.choose(id)) {
            if (Object.values(WEAPON_EVOLUTIONS).some((e) => e.id === id))
              gameAudio.play("weapon-evolution");
            this.lastPhase = "";
            this.persist();
          }
        },
        resume: () => {
          this.run?.resume();
          this.lastPhase = "";
        },
        abandon: () => {
          this.run?.abandon();
          this.lastPhase = "";
          this.finish();
        },
        retry: () => this.finish(),
        editMap:()=>this.openMapEditor(),
        pet: (id) => {
          const p = this.state.dungeons!,
            before = p.selectedPet;
          p.selectedPet = id;
          if (!this.persist()) p.selectedPet = before;
        },
        evolve: (key, pet, petKey) => {
          const p = this.state.dungeons!,
            before = structuredClone(p);
          if (buyPermanentAttribute(p, key, pet, petKey) && !this.persist())
            Object.assign(p, before);
        },
      },
      icons,
    );
    this.input.keyboard!.on("keydown", this.key, this);
    window.addEventListener("pagehide", this.save);
    window.addEventListener("beforeunload", this.save);
    window.addEventListener("blur", this.blur);
    document.addEventListener("visibilitychange", this.visibility);
    this.events.once("shutdown", () => {
      this.travel?.destroy(); this.travel = undefined;
      this.ui.destroy();
      gameAudio.setScene("game");
      gameAudio.setRainAtmosphere(false);
      this.world?.destroy();
      this.world = undefined;
      this.input.keyboard?.off("keydown", this.key, this);
      window.removeEventListener("pagehide", this.save);
      window.removeEventListener("beforeunload", this.save);
      window.removeEventListener("blur", this.blur);
      document.removeEventListener("visibilitychange", this.visibility);
    });
    if (this.state.dungeonRun) {
      const snapshot = this.state.dungeonRun;
      this.startRun(snapshot.dungeon, snapshot.pet?.id, true);
      this.run!.restore(snapshot);
      this.syncPlayer();
      if (snapshot.phase === "fighting") this.run!.pause();
      this.lastPhase = "";
    } else if(data.skipTravel)this.menu();else this.startTravel();
  }
  private startTravel(): void {
    this.cameras.main.setBackgroundColor("#101c1a");
    gameAudio.setScene("expedition");
    gameAudio.setRainAtmosphere(true);
    const complete = (): void => { if (this.mode === "travel" && !this.returning) this.menu(); };
    const resources = decodeExpeditionPreviews(this.previews);
    if (this.travel) this.travel.ready(resources, complete);
    else this.ui.travel(this.state.profile, resources, complete);
  }
  private clearExpedition(): void {
    this.cameras.main.stopFollow();
    this.world?.destroy();
    this.world = undefined;
    destroySceneChildren(this);
    this.player = undefined;
    this.enemyImages.clear();
    this.projectileImages.clear();
    this.enemyPool = [];
    this.projectilePool = [];
    this.effects = [];
    this.damageNumbers = [];
    this.orbitals = [];
    this.actorShadows = undefined;
    this.impactGraphics = undefined;
    this.bossGraphics = undefined;
    this.pickups = undefined;
    this.petImage = undefined;
    this.petDodgeText = undefined;
    this.rescueImage = undefined;
    this.lastImpactAt = -1;
    this.lastAttackEffect = 0;
    this.elapsedHUD = 0;
    this.elapsedSave = 0;
    this.lastPhase = "";
  }
  private menu(): void {
    // Only a successfully saved result can leave the reward screen.
    if (this.run && !this.settled) return;
    this.clearExpedition();
    this.run = undefined;
    this.settled = false;
    this.mode = "menu";
    this.cameras.main
      .setBackgroundColor("#101c1a")
      .setZoom(1)
      .centerOn(1536, 1152);
    gameAudio.setRainAtmosphere(false);
    gameAudio.setScene("expedition");
    this.ui.menu(this.state.dungeons!, this.previews);
  }
  private startRun(id: DungeonId, pet?: string, resume = false): void {
    if (!resume && this.state.dungeonRun) return;
    this.clearExpedition();
    this.mode = "run";
    this.settled = false;
    this.reward = { coins: 0, xp: 0 };
    gameAudio.setRainAtmosphere(false);
    this.run = new DungeonRun(
      "run-" + crypto.randomUUID(),
      id,
      this.state.dungeons!,
      pet,
      Math.floor(Math.random() * 4294967295),
      canAdoptPet(this.state),
      this.state.dungeonMapEdits?.[id],
    );
    this.world?.destroy();
    this.world = new DungeonWorld(this, id,this.run.state.mapEdits);
    this.player = new Player(
      this,
      this.state.profile,
      this.run.state.player.x,
      this.run.state.player.y,
      "dungeon-player",
    );
    this.cameras.main
      .setBackgroundColor("#18262d")
      .setZoom(this.scale.width < 1000 ? 1.3 : 1.8)
      .centerOn(this.player.x, this.player.y)
      .startFollow(this.player.sprite, true, 0.16, 0.16);
    this.actorShadows?.destroy();
    this.actorShadows = this.add.graphics().setDepth(4);
    this.pickups = this.add.graphics().setDepth(5);
    this.impactGraphics = this.add.graphics().setDepth(5000);
    this.bossGraphics = this.add.graphics().setDepth(6);
    this.lastPhase = "";
    this.syncPlayer();
    gameAudio.setScene("combat");
    if (!resume) {
      gameAudio.play("dungeon-start");
      this.persist();
    }
  }
  private swimmingPoint=(x:number,y:number):number=>sampleWaterDepth((px,py)=>paintedWaterPoint(this.run?.state.mapEdits?.terrain,px,py,()=>false),x,y);
  private syncPlayer(): void {
    const p = this.run!.state.player;
    this.player!.x = p.x;
    this.player!.y = p.y;
    this.player!.update(
      0,
      () => false,
      () => false,
      false,this.swimmingPoint,
    );
  }
  private key(e: KeyboardEvent): void {
    if (
      e.repeat ||
      this.returning ||
      (e.target instanceof HTMLElement &&
        e.target.matches('input,select,textarea,[contenteditable="true"]'))
    )
      return;
    if(DEVELOPMENT_TOOLS&&e.key==='F2'){e.preventDefault();this.openMapEditor();return;}
    if (e.key === "Escape") {
      e.preventDefault();
      if (this.mode === "travel") return;
      if (this.mode === "menu") {
        this.back();
        return;
      }
      if (this.run?.state.phase === "fighting") {
        this.run.pause();
        this.input.keyboard?.resetKeys();
        this.ui.pause(this.run);
        this.lastPhase = "paused";
        this.persist();
      } else if (this.run?.state.phase === "paused") {
        this.run.resume();
        this.ui.resume();
        this.lastPhase = "";
      }
    }
  }
  private imagePool(
    map: Map<number, Phaser.GameObjects.Image>,
    pool: Phaser.GameObjects.Image[],
    ids: Set<number>,
  ): void {
    for (const [id, img] of map)
      if (!ids.has(id)) {
        img.setVisible(false);
        pool.push(img);
        map.delete(id);
      }
  }
  private renderRun(): void {
    const run = this.run!,
      s = run.state,
      p = s.player;
    this.world?.update(s.elapsed);
    const shade = this.actorShadows!,
      lighting = dungeonLightingState(getVisualSettings(), s.elapsed);
    shade.clear();
    if (lighting.visible) {
      shade.fillStyle(0x07151d, lighting.shadowAlpha);
      shade.fillEllipse(p.x, p.y + 2, 23, 8, 16);
      for (const enemy of s.enemies)
        shade.fillEllipse(
          enemy.x,
          enemy.y + 2,
          enemy.kind === "boss" ? 44 : 22,
          enemy.kind === "boss" ? 13 : 7,
          16,
        );
      if (s.pet) shade.fillEllipse(s.pet.x, s.pet.y + 2, 19, 6, 16);
    }
    this.imagePool(
      this.enemyImages,
      this.enemyPool,
      new Set(s.enemies.map((e) => e.id)),
    );
    const flashed = new Set(
      run.impacts.filter((h) => s.elapsed - h.at < 0.09).map((h) => h.enemyId),
    );
    for (const e of s.enemies) {
      let image = this.enemyImages.get(e.id);
      if (!image) {
        image =
          this.enemyPool.pop() ??
          this.add.image(e.x, e.y, "dungeon-zombie-courier", "south-0");
        image.clearTint().setVisible(true);
        this.enemyImages.set(e.id, image);
      }
      const action = e.boss?.action;
      const locked =
        action &&
        (action.stage === "warning" ||
          (action.kind === "charge" && action.stage === "active"));
      const dx = locked ? Math.cos(action.angle) : p.x - e.x,
        dy = locked ? Math.sin(action.angle) : p.y - e.y,
        direction =
          Math.abs(dx) > Math.abs(dy)
            ? dx < 0
              ? "west"
              : "east"
            : dy < 0
              ? "north"
              : "south";
      const resting =
        action?.stage === "warning" || action?.stage === "recovery";
      const ordinaryPose =
        e.kind === "boss"
          ? undefined
          : enemySpritePose(e.id, direction, s.elapsed, e.kind === "runner");
      const pose =
        e.kind === "boss"
          ? bossSpritePose(
              bossProfile(e.bossTier ?? s.round).art,
              direction,
              s.elapsed,
              resting,
            )
          : ordinaryPose;
      const texture = e.kind === 'boss'
        ? 'dungeon-boss-' + bossProfile(e.bossTier ?? s.round).art
        : ordinaryPose!.texture;
      const frame = pose?.frame ?? direction + '-' +
        (resting ? 0 : Math.floor(s.elapsed * (e.kind === 'runner' ? 9 : 5)) % 4);
      if (image.texture.key !== texture || image.frame.name !== frame) image.setTexture(texture, frame);
      const originX = pose?.originX ?? .5, originY = pose?.originY ?? 1;
      if (image.originX !== originX || image.originY !== originY) image.setOrigin(originX, originY);
      const height = e.kind === 'boss' ? ((e.bossTier ?? s.round) === 50 ? 112 : 94) : e.special ? 65 : 52;
      const scale = pose?.referenceHeight
        ? height / pose.referenceHeight
        : e.kind === 'boss' ? height / image.frame.realHeight : e.special ? .25 : .2;
      if (image.scaleX !== scale || image.scaleY !== scale) image.setScale(scale);
      image.setPosition(e.x, e.y).setDepth(e.y);
      if (flashed.has(e.id)) image.setTintFill(0xffebc2);
      else if (e.kind === "boss") image.clearTint();
      else if (e.special) image.setTint(0xb59e8b);
      else image.clearTint();
    }
    this.imagePool(
      this.projectileImages,
      this.projectilePool,
      new Set(s.projectiles.map((p) => p.id)),
    );
    for (const q of s.projectiles) {
      let img = this.projectileImages.get(q.id);
      if (!img) {
        img =
          this.projectilePool.pop() ??
          this.add.image(q.x, q.y, "dungeon-weapons", "spear");
        this.projectileImages.set(q.id, img);
      }
      const display = weaponDisplaySize(
        q.weapon === "bow" ? "arrow" : "boomerang",
        weaponIdentity(q.weapon, s.levels).evolved,
      );
      img
        .setVisible(true)
        .setTexture(
          q.weapon === "bow"
            ? run.level("bow-triple")
              ? "dungeon-arrow-evolved"
              : "dungeon-arrow"
            : "dungeon-weapons",
          q.weapon === "bow"
            ? undefined
            : weaponSpriteFrame("boomerang", s.levels),
        )
        .clearTint()
        .setPosition(q.x, q.y - 18)
        .setDisplaySize(display.width, display.height)
        .setRotation(
          q.weapon === "boomerang" ? s.elapsed * 12 : Math.atan2(q.vy, q.vx),
        )
        .setDepth(q.y + 1);
    }
    const ink = this.impactGraphics!;
    ink.clear();
    this.bossGraphics!.clear();
    drawBossAttacks(this.bossGraphics!, s.enemies, s.round);
    for (const e of s.enemies)
      if (e.kind === "boss")
        ink
          .lineStyle(3, bossProfile(e.bossTier ?? s.round).color, 0.8)
          .strokeEllipse(e.x, e.y - 3, 60, 24);
    this.damageNumbers.forEach((text) => text.setVisible(false));
    for (const [i, hit] of run.impacts.entries()) {
      const age = s.elapsed - hit.at,
        alpha = Math.max(0, 1 - age / 0.42);
      const text =
        this.damageNumbers[i] ??
        (this.damageNumbers[i] = this.add
          .text(0, 0, "", {
            fontFamily: "monospace",
            fontSize: "12px",
            fontStyle: "bold",
            stroke: "#1c231e",
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(5001));
      text
        .setVisible(true)
        .setText(String(Math.round(hit.damage)) + (hit.critical ? "!" : ""))
        .setColor(hit.critical ? "#ffb48e" : hit.killed ? "#ffe3a0" : "#f0eee0")
        .setPosition(hit.x, hit.y - 42 - age * 32)
        .setAlpha(alpha);
      ink.lineStyle(1.5, hit.killed ? 0xe6c17c : 0xf5ecd1, alpha);
      if (age < 0.14) {
        const r = 4 + age * 50;
        ink.lineBetween(hit.x - r, hit.y - 24 - r, hit.x + r, hit.y - 24 + r);
        ink.lineBetween(hit.x + r, hit.y - 24 - r, hit.x - r, hit.y - 24 + r);
      }
    }
    // Sound follows simulation time; repeated renders while paused never replay a hit.
    const latest = run.impacts.at(-1);
    if (latest && latest.at - this.lastImpactAt >= 0.1) {
      gameAudio.play("combat-hit");
      this.lastImpactAt = latest.at;
    }
    const attackEffect = [...run.effects]
      .reverse()
      .find(
        (e) => e.weapon !== "rotating-blade" && e.id > this.lastAttackEffect,
      );
    if (attackEffect) {
      gameAudio.play(
        attackEffect.weapon === "sword"
          ? "sword-swing"
          : attackEffect.weapon === "bow"
            ? "bow-shot"
            : attackEffect.weapon === "boomerang"
              ? "boomerang-throw"
              : attackEffect.weapon === "spear"
                ? "spear-thrust"
                : attackEffect.weapon === "orbiting-shield"
                  ? "shield-burst"
                  : "hammer-impact",
      );
      this.lastAttackEffect = attackEffect.id;
    }
    drawWeaponEffects(ink, run);
    this.effects.forEach((img) => img.setVisible(false));
    for (const [i, e] of run.effects
      .filter(
        (e) =>
          e.weapon !== "rotating-blade" &&
          e.weapon !== "orbiting-shield" &&
          e.weapon !== "boomerang",
      )
      .entries()) {
      const image =
        this.effects[i] ??
        (this.effects[i] = this.add.image(
          e.x,
          e.y,
          "dungeon-weapons",
          e.weapon,
        ));
      const pose = attackSpritePose(
        e,
        e.radius ?? run.weaponStats(e.weapon).range,
        run.level("sword-wide"),
        weaponIdentity(e.weapon, s.levels).evolved,
      );
      image
        .setVisible(true)
        .setTexture("dungeon-weapons", weaponSpriteFrame(e.weapon, s.levels))
        .setPosition(pose.x, pose.y)
        .setDisplaySize(pose.width, pose.height)
        .setRotation(pose.angle)
        .clearTint()
        .setAlpha(pose.alpha)
        .setDepth(e.y + 2);
    }
    this.orbitals.forEach((img) => img.setVisible(false));
    let oi = 0;
    for (const id of ["rotating-blade"] as const)
      if (s.weapons.includes(id)) {
        const prefix = "blade",
          count = run.level(prefix + "-double") ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const a = run.orbitalAngle(id) + i * Math.PI,
            r = run.orbitalRadius(id),
            img =
              this.orbitals[oi] ??
              (this.orbitals[oi] = this.add.image(0, 0, "dungeon-weapons", id));
          oi++;
          const evolved = weaponIdentity(id, s.levels).evolved;
          const display = weaponDisplaySize(id, evolved);
          ink.lineStyle(2, evolved ? 0xefc76e : 0xb4d1bd, 0.45);
          ink
            .beginPath()
            .arc(p.x, p.y - 20, r, a - 0.5, a, false)
            .strokePath();
          img
            .setVisible(true)
            .setAlpha(1)
            .setTexture("dungeon-weapons", weaponSpriteFrame(id, s.levels))
            .setPosition(p.x + Math.cos(a) * r, p.y - 20 + Math.sin(a) * r)
            .setDisplaySize(display.width, display.height)
            .setRotation(a * 3)
            .clearTint()
            .setDepth(p.y + Math.sin(a) * r);
        }
      }
    if (s.weapons.includes("orbiting-shield")) {
      const display = weaponDisplaySize(
        "orbiting-shield",
        weaponIdentity("orbiting-shield", s.levels).evolved,
      );
      for (let i = 0; i < run.shieldCapacity; i++) {
        const img =
          this.orbitals[oi] ??
          (this.orbitals[oi] = this.add.image(
            0,
            0,
            "dungeon-weapons",
            "orbiting-shield",
          ));
        oi++;
        img
          .setVisible(true)
          .setTexture(
            "dungeon-weapons",
            weaponSpriteFrame("orbiting-shield", s.levels),
          )
          .setDisplaySize(display.width, display.height)
          .setPosition(p.x + (i ? -24 : 24), p.y - 18)
          .setRotation(0)
          .clearTint()
          .setAlpha((s.shield?.charges ?? run.shieldCapacity) > i ? 0.9 : 0.2)
          .setDepth(p.y + 2);
      }
    }
    this.pickups!.clear();
    for (const q of s.pickups) {
      if (q.kind === "pet") continue;
      if (q.kind === "level") {
        this.pickups!.lineStyle(3, 0xffdd7c, 1)
          .strokeCircle(q.x, q.y - 4, 10)
          .lineBetween(q.x - 5, q.y - 4, q.x, q.y - 10)
          .lineBetween(q.x, q.y - 10, q.x + 5, q.y - 4)
          .lineBetween(q.x, q.y - 10, q.x, q.y + 3);
        continue;
      }
      if (q.kind === "critical") {
        this.pickups!.lineStyle(2, 0xffb48e, 0.95)
          .strokeCircle(q.x, q.y - 3, 10)
          .lineBetween(q.x - 6, q.y - 3, q.x + 6, q.y - 3)
          .lineBetween(q.x, q.y - 9, q.x, q.y + 3);
        continue;
      }
      if (q.kind === "magnet") {
        this.pickups!.lineStyle(4, 0x94d4dc, 0.95)
          .beginPath()
          .arc(q.x, q.y - 3, 7, 0, Math.PI, false)
          .strokePath()
          .lineBetween(q.x - 7, q.y - 3, q.x - 7, q.y - 11)
          .lineBetween(q.x + 7, q.y - 3, q.x + 7, q.y - 11);
        continue;
      }
      this.pickups!.fillStyle(
        q.kind === "xp"
          ? q.xpTier === "boss"
            ? 0xf4ce72
            : q.xpTier === "elite"
              ? 0x97cce8
              : 0xb6c99a
          : q.kind === "health"
            ? 0xd9a392
            : 0x97b8bd,
        0.9,
      ).fillCircle(
        q.x,
        q.y - 3,
        q.kind === "xp"
          ? q.xpTier === "boss"
            ? 6
            : q.xpTier === "elite"
              ? 4
              : 3
          : 7,
      );
    }
    const rescue = s.pickups.find((q) => q.kind === "pet");
    if (rescue?.species) {
      const pose = petSpritePose(rescue.species, "idle", "south", s.elapsed);
      this.rescueImage ??= this.add
        .image(rescue.x, rescue.y, pose.texture, pose.frame)
        .setData("dungeon-rescue-pet", true);
      this.rescueImage
        .setVisible(true)
        .setTexture(pose.texture, pose.frame)
        .setOrigin(pose.originX, pose.originY)
        .setScale(pose.scale)
        .setPosition(rescue.x, rescue.y)
        .setDepth(rescue.y);
    } else this.rescueImage?.setVisible(false);
    this.petImage?.setVisible(!!s.pet);
    this.petDodgeText?.setVisible(false);
    if (s.pet) {
      const pet = s.pet,
        pose = petSpritePose(
          pet.species,
          pet.action
            ? "attack"
            : pet.hp <= 0
              ? "rest"
              : pet.walking
                ? pet.running
                  ? "run"
                  : "walk"
                : "idle",
          pet.action?.direction ?? pet.direction ?? "south",
          pet.action?.age ?? s.elapsed,
          !pet.action,
          pet.rare,
        );
      this.petImage ??= this.add.image(pet.x, pet.y, pose.texture, pose.frame);
      this.petImage
        .setVisible(true)
        .setTexture(pose.texture, pose.frame)
        .setOrigin(pose.originX, pose.originY)
        .setScale(pose.scale)
        .setPosition(pet.x, pet.y)
        .setDepth(pet.y)
        .setAlpha(pet.hp > 0 ? (pet.evade ? 0.72 : 1) : 0.45);
      if (pet.evade) {
        this.petDodgeText ??= this.add
          .text(0, 0, "Esquiva", {
            fontFamily: "Arial",
            fontSize: "12px",
            color: "#dcf5da",
            stroke: "#19372e",
            strokeThickness: 3,
          })
          .setOrigin(0.5, 1)
          .setDepth(5001);
        this.petDodgeText
          .setVisible(true)
          .setPosition(
            pet.x,
            pet.y - 38 - (1 - pet.evade.remaining / 0.24) * 12,
          )
          .setAlpha(Math.min(1, pet.evade.remaining / 0.12));
      }
      this.petImage.clearTint();
    }
    this.player!.sprite.setAlpha(s.player.invulnerable > 0 ? 0.65 : 1);
  }
  private finish(): void {
    if (
      !this.run ||
      !["victory", "defeat", "abandoned"].includes(this.run.state.phase)
    )
      return;
    if (this.settled) {
      this.ui.result(this.run, this.reward, true);
      return;
    }
    const before = structuredClone(this.state),
      result = applyDungeonResult(this.state, this.run.result());
    delete this.state.dungeonRun;
    if (saveGame(this.state)) {
      this.reward = result;
      this.settled = true;
      this.ui.result(this.run, this.reward, true);
    } else {
      this.state = before;
      this.ui.result(this.run, result, false);
    }
  }
  private back(title = false): void {
    if (this.returning) return;
    if (this.run && !this.settled) {
      if (["victory", "defeat", "abandoned"].includes(this.run.state.phase)) {
        this.finish();
        return;
      }
      this.run.pause();
      this.ui.pause(this.run);
      return;
    }
    if (!this.persist()) return;
    this.returning = true;
    const state = structuredClone(this.state);
    this.scene.stop();
    this.onReturn(state, title);
  }
  persist(): boolean {
    if (this.returning) return false;
    this.state.activeArea = "cityForest";
    if (this.run && !this.settled) this.state.dungeonRun = this.run.snapshot();
    return saveGame(this.state);
  }
  private save = (): void => {
    this.persist();
  };
  private blur = (): void => {
    this.input.keyboard?.resetKeys();
    if (this.run?.state.phase === "fighting") {
      this.run.pause();
      this.lastPhase = "";
    }
    this.persist();
  };
  private visibility = (): void => {
    if (document.hidden) this.blur();
  };
  setPaused(paused: boolean): void {
    if (
      this.mode !== "run" ||
      !this.run ||
      !["fighting", "paused"].includes(this.run.state.phase)
    )
      return;
    if (paused) this.run?.pause();
    else {
      this.run?.resume();
      this.ui.resume();
    }
    this.lastPhase = "";
  }
  selectTool(_tool: Tool): void {
    this.gameUI.toast("Os ataques desta expedição são automáticos.");
  }
  craftRecipe(_id: string): void {
    this.gameUI.toast("As melhorias são escolhidas nas cartas da expedição.");
  }
  async useVillageItem(_item: ItemId): Promise<void> {
    this.gameUI.toast("Use os suprimentos encontrados durante a expedição.");
  }
  openMapEditor(): void {
    if(!DEVELOPMENT_TOOLS||this.returning||this.mode==='travel')return;
    if(!this.persist())return;const original=structuredClone(this.state);this.run?.pause();
    this.ui.setVisible(false);this.gameUI.showMapEditorMode();this.scene.setVisible(false);this.scene.pause();
    this.scene.launch('Editor',{save:original,area:this.run?.state.dungeon??'abandoned-central-square',onClose:(updated:SaveData|undefined,_area:MapArea)=>{
      this.scene.resume();this.scene.setVisible(true);this.scene.restart({save:updated??original,ui:this.gameUI,onReturn:this.onReturn,skipTravel:true});
    }});
  }
  changeCameraZoom(direction: -1 | 0 | 1): void {
    this.cameras.main.setZoom(
      direction === 0
        ? 1.8
        : Math.max(0.7, Math.min(3, this.cameras.main.zoom + direction * 0.1)),
    );
  }
  captureMap(): Promise<string> {
    return Promise.resolve(
      this.previews[this.run?.state.dungeon ?? "abandoned-central-square"],
    );
  }
  mainMenu(): void {
    if (this.run && !this.settled) {
      this.run.abandon();
      this.finish();
    }
    if (!this.run || this.settled) this.back(true);
  }
  update(_time: number, ms: number): void {
    if (this.returning || document.hidden) return;
    const dt = Math.min(ms / 1000, 0.1);
    if (this.mode === "travel") return;
    if (this.mode !== "run" || !this.run || !this.player) return;
    const run = this.run,
      s = run.state;
    if (s.phase === "fighting") {
      const tired=exhausted(this.state);
      this.player.applyVigor(this.state);
      this.player.speedMultiplier = run.moveSpeed / 84 * (tired ? EXHAUSTED_SPEED : 1);
      this.player.update(
        dt,
        () => false,
        (x, y) => dungeonBlocked(s.dungeon, x, y,s.mapEdits,true),
        true,this.swimmingPoint,
      );
      s.player.x = this.player.x;
      s.player.y = this.player.y;
      run.step(dt,!tired);
      if (this.player.x < 32 || this.player.y < 48) {
        this.player.x = s.player.x;
        this.player.y = s.player.y;
      }
    } else
      this.player.update(
        0,
        () => false,
        () => false,
        false,this.swimmingPoint,
      );
    this.renderRun();
    this.ui.updateRescue(
      run,
      this.cameras.main.worldView,
      this.game.canvas.getBoundingClientRect(),
    );
    this.elapsedHUD += dt;
    if (this.elapsedHUD > 0.1 || s.phase !== this.lastPhase) {
      this.ui.update(run);
      this.elapsedHUD = 0;
    }
    if (s.phase !== this.lastPhase) {
      this.lastPhase = s.phase;
      if (s.phase !== "fighting") this.input.keyboard?.resetKeys();
      if (s.phase === "choice") this.ui.cards(run);
      else if (s.phase === "paused") this.ui.pause(this.run);
      else if (["victory", "defeat", "abandoned"].includes(s.phase))
        this.finish();
    }
    this.elapsedSave += dt;
    if (this.elapsedSave > 5) {
      this.elapsedSave = 0;
      this.persist();
    }
  }
}
