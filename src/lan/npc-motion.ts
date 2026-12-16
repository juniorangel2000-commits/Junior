import type {SaveData} from '../types';
import type {RoutineId} from '../systems/merchant-routine';
import type {LanFisher,LanNpcFrame,LanResident} from './contract';
import {AvatarMotion} from './avatar-motion';

export const NPC_INTERVAL_MS=100;
type NpcPose=LanFisher|LanResident;
type Tracked<T extends NpcPose>={pose:T;motion:AvatarMotion};
const room=(pose:NpcPose)=>'roomOwner' in pose?pose.roomOwner:undefined;
function receive<T extends NpcPose>(old:Tracked<T>|undefined,pose:T,now:number):Tracked<T>{
 if(!old||old.pose.area!==pose.area||room(old.pose)!==room(pose))return{pose,motion:new AvatarMotion(pose,now,NPC_INTERVAL_MS)};
 old.motion.receive(pose,now);
 old.pose=pose;
 return old;
}
function sample<T extends NpcPose>(tracked:Tracked<T>|undefined):T|undefined{
 return tracked&&{...tracked.pose,...tracked.motion.position(performance.now())};
}
export class LanNpcMotion {
 private fisher?:Tracked<LanFisher>;
 private residents:Partial<Record<RoutineId,Tracked<LanResident>>>={};
 receive(frame:LanNpcFrame,now:number):void{
  this.fisher=receive(this.fisher,frame.fisher,now);
  const residents:typeof this.residents={};
  for(const id of Object.keys(frame.residents) as RoutineId[]){
   const pose=frame.residents[id]!;
   residents[id]=receive(this.residents[id],pose,now);
  }
  this.residents=residents;
 }
 fisherPose(){return sample(this.fisher);}
 fisherArea(){return this.fisher?.pose.area;}
 residentPose(id:RoutineId){return sample(this.residents[id]);}
 hasResident(id:RoutineId){return !!this.residents[id];}
}

let remote:LanNpcMotion|undefined;
export function setLanNpcMotion(motion:LanNpcMotion|undefined):void{remote=motion;}
export const lanFisherPose=(save:{damiaoIntroduction?:boolean})=>save.damiaoIntroduction===false?undefined:remote?.fisherPose();
export const lanFisherArea=(save:{damiaoIntroduction?:boolean})=>save.damiaoIntroduction===false?undefined:remote?.fisherArea();
export const lanResidentPose=(id:RoutineId)=>remote?.residentPose(id);
export const hasLanResident=(id:RoutineId)=>remote?.hasResident(id)===true;

export function captureLanNpcs(save:SaveData,previous?:LanNpcFrame):LanNpcFrame|undefined{
 const travel=save.fisherTravel;
 if(!travel)return undefined;
 const {area,x,y,direction,moving,distance}=travel;
 const residents:LanNpcFrame['residents']={};
 for(const id of Object.keys(save.villageRoutines??{}) as RoutineId[]){
  const state=save.villageRoutines?.[id];
  if(!state||id==='bento'&&save.bentoTravel?.trip)continue;
  const {area,x,y,direction,roomOwner,serviceUntil}=state,old=previous?.residents[id];
  const moved=old&&old.area===area&&old.roomOwner===roomOwner?Math.hypot(x-old.x,y-old.y):0;
  residents[id]={area,x,y,direction,roomOwner,serviceUntil,moving:moved>0,distance:(old?.distance??0)+moved};
 }
 return {fisher:{area,x,y,direction,moving,distance},residents};
}
