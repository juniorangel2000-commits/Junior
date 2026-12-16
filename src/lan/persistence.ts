import type {SaveData} from '../types';
/** O modo offline não instala adaptador e mantém o fluxo de salvamento original. */
let commit:((save:SaveData,sleep?:true)=>boolean)|undefined;
export function setLanPersistence(writer:typeof commit):void{commit=writer;}
export function persistLan(save:SaveData,sleep?:true):boolean|undefined{return commit?.(save,sleep);}

export function isLanActive():boolean{return !!commit;}
