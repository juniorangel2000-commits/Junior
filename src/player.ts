import {gameAudio} from './audio';
import {HorseMount,MOUNT_SPEED,horseTextureReady,HORSE_IN_FRONT} from './horse-mount';
import {dryStepAllowed} from './riding-guard';
import {SwimmingController} from './swimming/controller';
import {SWIMMING_CONFIG} from './swimming/config';
import { SwimmingVisual, prepareSwimmingTextures, SWIM_SPEED_FACTOR } from './swimming';
import Phaser from 'phaser';
import type { CharacterProfile, SaveData } from './types';
import {exhausted,playerSpeedFactor} from './systems/food-effects';
import { createCharacterFrames } from './art';
import { CHARACTER_WIDTH, CHARACTER_HEIGHT } from './character-sprites';
import { characterFrame, directionFromVector } from './character-directions';
import { resolveCharacter } from './data/characters';
import {characterLeftHand} from './character-attachments';
import { TILE } from './world';

type MovementKeys = Record<string, Phaser.Input.Keyboard.Key>;

export const PLAYER_SPEED = 84;
export const PLAYER_RUN_MULTIPLIER=1.5;
export const PLAYER_RUN_CYCLE_DISTANCE=64;
/** Two alternating footfalls over one complete walk cycle, in world pixels. */
export const PLAYER_WALK_CYCLE_DISTANCE = 48;
const RELEASE_TURN_GRACE = .03;
const COLLISION_PRECISION = .01;

/** Parte do personagem que aparece montado (da cabeça à cintura). */
const RIDER_VISIBLE=.6;
export class Player {
  readonly sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  facing = { x: 0, y: 1 };
  isSwimming=false;
  isRunning=false;
  speedMultiplier=1;
  private walkingOnly=false;
  applyVigor(save:SaveData):void{
    this.walkingOnly=exhausted(save);
    this.speedMultiplier=playerSpeedFactor(save);
  }
  readonly swimming=new SwimmingController();
  get characterId(){return resolveCharacter(this.profile).id;}
  get swimState(){return this.swimming.state;}
  get waterDepth(){return this.swimming.depth;}
  get leftHandPosition(){return characterLeftHand(this.profile,Number(this.sprite.frame.name),this.sprite,this.isRunning?'run':'walk');}
  private swimmingVisual?:SwimmingVisual;
  private mount?:HorseMount;
  get mounted(){return !!this.mount;}
  /** Conduzindo um animal na corda: não entra na água (atualizado a cada quadro pela montaria). */
  keepDry=false;
  /** Monta no cavalo (o cenário precisa ter o atlas do cavalo carregado). */
  mountHorse():boolean{if(this.mount||!horseTextureReady(this.scene,this.characterId)||this.isSwimming)return false;this.mount=new HorseMount(this.scene,this.x,this.y,this.characterId);if(this.mount.combined)this.sprite.setVisible(false);this.isRunning=false;this.sprite.setTexture(this.textureKey);return true;}
  dismountHorse():void{if(!this.mount)return;const hidden=this.mount.combined;this.mount.destroy();this.mount=undefined;if(hidden)this.sprite.setVisible(true);this.sprite.setCrop().setPosition(this.x,this.y).setDepth(this.y);}
  private walkDistance = 0;
  private runDistance=0;
  private readonly runFrames:number;
  private readonly runTextureKey:string;
  private previousInput = { x: 0, y: 0 };
  private releaseTurn?: { x: number; y: number; elapsed: number };
  private readonly keys: MovementKeys;
  private readonly walkFrames: number;

  constructor(private readonly scene: Phaser.Scene, private readonly profile: CharacterProfile, x: number, y: number, private readonly textureKey = 'player') {
    this.x = x;
    this.y = y;
    const character=resolveCharacter(profile);this.walkFrames=character.walkFrames;this.runFrames=character.runFrames;
    this.runTextureKey=createCharacterFrames(scene,profile,`character-run-${character.id}`,'run');
    const texture = createCharacterFrames(scene, profile, textureKey);
    // Prepare the expensive body/surface atlases before the player can move.
    prepareSwimmingTextures(scene, profile);
    this.sprite = scene.add.sprite(x, y, texture, characterFrame('down'))
      .setOrigin(0.5, 1).setDisplaySize(CHARACTER_WIDTH, CHARACTER_HEIGHT);
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT', false) as MovementKeys;
  }

  setVisible(visible:boolean):void {this.mount?.setVisible(visible);this.sprite.setVisible(visible&&!this.mount?.combined);this.swimmingVisual?.setVisible(visible&&this.isSwimming);}

  update(delta: number, isBlocked: (x: number, y: number) => boolean,
    isBlockedPoint?: (x: number, y: number) => boolean, movementEnabled = true, isWaterPoint?: (x:number,y:number)=>boolean|number, canMoveCenter?: (x:number,y:number)=>boolean): void {
    const depthAt=(x:number,y:number):number=>{const value=isWaterPoint?.(x,y);return typeof value==='number'?Math.max(0,Math.min(1,value)):value?1:0;};
    const initialDepth=depthAt(this.x,this.y);
    const swimAmount=Math.max(0,(initialDepth-SWIMMING_CONFIG.deepThreshold)/(1-SWIMMING_CONFIG.deepThreshold));
    const wantsRun=movementEnabled&&!this.walkingOnly&&!!this.keys.SHIFT?.isDown&&initialDepth<=.005;
    const speed=PLAYER_SPEED*this.speedMultiplier*(this.mount?MOUNT_SPEED:1)*(wantsRun?(this.mount?1.25:PLAYER_RUN_MULTIPLIER):1)*(1-(1-SWIM_SPEED_FACTOR)*swimAmount);
    const inputX = movementEnabled ? Number(this.keys.D.isDown || this.keys.RIGHT.isDown) - Number(this.keys.A.isDown || this.keys.LEFT.isDown) : 0;
    const inputY = movementEnabled ? Number(this.keys.S.isDown || this.keys.DOWN.isDown) - Number(this.keys.W.isDown || this.keys.UP.isDown) : 0;
    const moving = inputX !== 0 || inputY !== 0;
    const previousX = this.x, previousY = this.y;
    let distance = 0;
    if (moving) {
      const length = Math.hypot(inputX, inputY);
      const dx = inputX / length, dy = inputY / length;
      // Montado ou com um animal na corda, não se entra na água (só se sai dela).
      const depthHere=depthAt(this.x,this.y);
      const canStand = (x: number, y: number) =>
        dryStepAllowed(!!this.mount||this.keepDry,depthHere,depthAt(x,y)) && (!canMoveCenter || canMoveCenter(x,y)) && [[-7, -5], [7, -5], [-7, 3], [7, 3]].every(([ox, oy]) =>
          isBlockedPoint ? !isBlockedPoint(x + ox, y + oy)
            : !isBlocked(Math.floor((x + ox) / TILE), Math.floor((y + oy) / TILE)));
      const moveAxis = (amount: number, horizontal: boolean): void => {
        if (!amount) return;
        const fits = (offset: number) => canStand(this.x + (horizontal ? offset : 0), this.y + (horizontal ? 0 : offset));
        let allowed = amount;
        if (!fits(amount)) {
          // Clip the last substep to the wall instead of stopping a whole step early.
          // This keeps wall sliding consistent at different rendering frame rates.
          if (!fits(0)) return;
          let low = 0, high = 1;
          for (let i = 0; i < 10; i++) {
            const fraction = (low + high) / 2;
            if (fits(amount * fraction)) low = fraction; else high = fraction;
          }
          allowed = amount * low;
          if (Math.abs(allowed) < COLLISION_PRECISION) return;
        }
        if (horizontal) this.x += allowed; else this.y += allowed;
      };
      // Small substeps preserve the existing foot collision box even after a slow frame.
      const steps = Math.max(1, Math.ceil(speed * delta / 6));
      for (let i = 0; i < steps; i++) {
        const startX = this.x, startY = this.y;
        moveAxis(dx * speed * delta / steps, true);
        moveAxis(dy * speed * delta / steps, false);
        distance += Math.hypot(this.x - startX, this.y - startY);
      }

      const actualX = this.x - previousX, actualY = this.y - previousY;
      // Follow the actual sliding axis; when fully blocked, still face the interaction target.
      const slideX = Math.abs(actualX) > COLLISION_PRECISION ? Math.sign(actualX) : 0;
      const slideY = Math.abs(actualY) > COLLISION_PRECISION ? Math.sign(actualY) : 0;
      const facingX = distance > COLLISION_PRECISION ? slideX : inputX;
      const facingY = distance > COLLISION_PRECISION ? slideY : inputY;
      const releasedDiagonal = this.previousInput.x !== 0 && this.previousInput.y !== 0
        && ((inputX === this.previousInput.x && inputY === 0) || (inputY === this.previousInput.y && inputX === 0));
      if (releasedDiagonal) this.releaseTurn = { x: inputX, y: inputY, elapsed: 0 };
      if (this.releaseTurn && (this.releaseTurn.x !== inputX || this.releaseTurn.y !== inputY)) this.releaseTurn = undefined;
      if (this.releaseTurn) {
        this.releaseTurn.elapsed += delta;
        if (this.releaseTurn.elapsed >= RELEASE_TURN_GRACE) this.releaseTurn = undefined;
      }
      if (!this.releaseTurn && (facingX || facingY)) {
        const facingLength = Math.hypot(facingX, facingY);
        this.facing = { x: facingX / facingLength, y: facingY / facingLength };
      }
    } else {
      // Stop immediately, without inertia; a fresh walk starts at the contact pose.
      this.walkDistance = 0;this.runDistance=0;
      this.releaseTurn = undefined;
    }
    this.previousInput = { x: inputX, y: inputY };
    const walked = distance > 1e-7;
    const wasRunning=this.isRunning;this.isRunning=wantsRun&&walked&&depthAt(this.x,this.y)<=.005;
    if(this.isRunning)this.runDistance=(this.runDistance+distance)%PLAYER_RUN_CYCLE_DISTANCE;else this.runDistance=0;
    if (walked) this.walkDistance = (this.walkDistance + distance) % PLAYER_WALK_CYCLE_DISTANCE;
    const phase = Math.floor((this.walkDistance + 1e-7) / PLAYER_WALK_CYCLE_DISTANCE * this.walkFrames) % this.walkFrames + 1;
    const direction = directionFromVector(this.facing.x, this.facing.y);
    const wasWet=this.swimming.depth>0;this.swimming.update(depthAt(this.x,this.y),walked,direction,delta);this.isSwimming=this.swimming.isSwimming;
    if(walked)gameAudio.play(this.isSwimming||depthAt(this.x,this.y)>.005?'swim':'step');
    if(this.swimming.depth>.005&&!this.mount){
      this.swimmingVisual??=new SwimmingVisual(this.scene,this.profile);
      this.swimmingVisual.update(this.sprite,this.x,this.y,direction,walked,delta,this.swimming.depth,characterFrame(direction,walked?phase:0,this.walkFrames),speed/PLAYER_SPEED);return;
    }
    if(this.mount){
      // Sentado no lombo: pose parada de frente para a direção, só da cintura para cima.
      this.swimmingVisual?.setVisible(false);
      const saddle=this.mount.update(this.x,this.y,direction,distance,wantsRun&&walked);
      if(this.mount.combined){this.sprite.setPosition(this.x,this.y).setDepth(this.y);return;}
      this.isRunning=false;if(this.sprite.texture.key!==this.textureKey)this.sprite.setTexture(this.textureKey);
      this.sprite.setFrame(characterFrame(direction,0,this.walkFrames));
      const frameHeight=this.sprite.frame.height;this.sprite.setCrop(0,0,this.sprite.frame.width,Math.round(frameHeight*RIDER_VISIBLE));
      this.sprite.setPosition(this.x,this.y-saddle+CHARACTER_HEIGHT*(1-RIDER_VISIBLE)).setDepth(HORSE_IN_FRONT.includes(direction)?this.y-1:this.y);
      return;
    }
    if(wasWet||wasRunning!==this.isRunning){this.sprite.setTexture(this.isRunning?this.runTextureKey:this.textureKey).setCrop().setOrigin(.5,1);this.swimmingVisual?.setVisible(false);}
    const shownPhase=this.isRunning?Math.floor(this.runDistance/PLAYER_RUN_CYCLE_DISTANCE*this.runFrames)%this.runFrames+1:walked?phase:0;
    this.sprite.setFrame(characterFrame(direction,shownPhase,this.isRunning?this.runFrames:this.walkFrames));
    this.sprite.setPosition(this.x, this.y).setDepth(this.y);
  }
}
