import type {CharacterProfile,SaveData} from '../types';
export interface LanPose {id?:string;area:string;x:number;y:number;frame:number;running:boolean;profile?:CharacterProfile;day?:number;time?:number}
export interface LanPlayer {id:string;name:string;role:'host'|'guest';pose?:LanPose}
export interface LanSession {worldId:string;playerId:string;role:'host'|'guest';revision:number;sharedKeys:(keyof SaveData)[];save:SaveData;online:boolean;source?:string;code?:string;addresses?:string[]}
export interface LanReply {ok:boolean;message?:string;revision?:number;save?:SaveData}
export interface LanEvent {kind:'world'|'presence'|'closed';revision?:number;world?:Partial<SaveData>;players?:LanPlayer[];clock?:{day:number;time:number};restedVigor?:number;message?:string}
export interface LanBridge {
 host(data:{save:SaveData;source:string}):Promise<{ok:boolean;session?:LanSession;message?:string}>;
 join(data:{address:string;code:string;save:SaveData}):Promise<{ok:boolean;session?:LanSession;message?:string}>;
 leave():Promise<unknown>;
 commit(data:{save:SaveData;sleep?:true;changes:{key:keyof SaveData;before:unknown;after:unknown}[]}):LanReply;
 pose(data:LanPose):void;
 subscribe(listener:(event:LanEvent)=>void):()=>void;
}
declare global{interface Window{afterRainLan?:LanBridge}}
