import type {SaveData} from '../types';
/** O modo offline não instala adaptador e mantém o fluxo de salvamento original. */
let commit:((save:SaveData)=>boolean)|undefined;
export function setLanPersistence(writer:typeof commit):void{commit=writer;}
export function persistLan(save:SaveData):boolean|undefined{return commit?.(save);}

export function isLanActive():boolean{return !!commit;}
