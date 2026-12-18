import {isTouchWeb} from './mobile-controls';

/** Keep native and desktop quality unchanged. The browser touch edition uses a
 * smaller backing store for scenery; all world coordinates remain in pixels. */
export function mobileMemoryMode():boolean {
  return typeof window !== 'undefined' && isTouchWeb();
}
export function sceneryDivisor():1|2 {return mobileMemoryMode()?2:1;}

const KEY='after-rain-loading-stage';
export function markMobileLoading(stage:string):void {
  if(!mobileMemoryMode())return;
  try{sessionStorage.setItem(KEY,stage);}catch{/* Storage may be unavailable in private mode. */}
}
export function clearMobileLoading():void {
  try{sessionStorage.removeItem(KEY);}catch{/* optional diagnosis */}
}
export function interruptedMobileLoading():string|undefined {
  if(!mobileMemoryMode())return;
  try{return sessionStorage.getItem(KEY)??undefined;}catch{return undefined;}
}
