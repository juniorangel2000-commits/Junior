/** Decisões da fauna do Pântano, independentes de Phaser e do save. */
export interface FaunaPoint {x:number;y:number}
export const SWAMP_FAUNA = {
 frogAlert:95,frogSafe:155,frogHop:48,
 caimanAlert:145,caimanLeash:230,caimanBite:29,caimanWindup:.38,caimanCooldown:2.8,caimanVigorLoss:8,
} as const;
export const faunaDistance=(a:FaunaPoint,b:FaunaPoint)=>Math.hypot(a.x-b.x,a.y-b.y);
/** Amostra todo o caminho, inclusive o destino; não atravessa árvores ou margens. */
export function faunaLineClear(from:FaunaPoint,to:FaunaPoint,allowed:(x:number,y:number)=>boolean):boolean{
 const steps=Math.max(1,Math.ceil(faunaDistance(from,to)/4));
 for(let i=1;i<=steps;i++)if(!allowed(from.x+(to.x-from.x)*i/steps,from.y+(to.y-from.y)*i/steps))return false;
 return true;
}
/** Procura uma direção alternativa quando a rota direta está bloqueada, sem atravessar obstáculos. */
export function faunaStep(from:FaunaPoint,angle:number,distance:number,allowed:(x:number,y:number)=>boolean,accept:(p:FaunaPoint)=>boolean=()=>true):FaunaPoint|undefined{
 for(const offset of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,3*Math.PI/4,-3*Math.PI/4,Math.PI]){
  const a=angle+offset,p={x:from.x+Math.cos(a)*distance,y:from.y+Math.sin(a)*distance};
  if(!accept(p))continue;
  if(faunaLineClear(from,p,allowed))return p;
 }
}
export function frogEscape(from:FaunaPoint,player:FaunaPoint,allowed:(x:number,y:number)=>boolean):FaunaPoint|undefined{
 const angle=Math.atan2(from.y-player.y,from.x-player.x);
 for(const distance of [SWAMP_FAUNA.frogHop,32,16]){
  const next=faunaStep(from,angle,distance,allowed,p=>faunaDistance(p,player)>faunaDistance(from,player));
  if(next)return next;
 }
 return undefined;
}
export class CaimanReaction {
 private windup=0;
 private cooldown=0;
 get warning(){return this.windup>0;}
 update(dt:number,near:boolean):boolean{
  const elapsed=Math.max(0,dt),available=Math.max(0,elapsed-this.cooldown);
  this.cooldown=Math.max(0,this.cooldown-elapsed);
  if(!near){this.windup=0;return false;}
  if(this.cooldown>0)return false;
  this.windup+=available;
  if(this.windup<SWAMP_FAUNA.caimanWindup)return false;
  this.windup=0;this.cooldown=SWAMP_FAUNA.caimanCooldown;return true;
 }
}
