import type {SaveData,TilePoint} from '../types';
import {Inventory} from './inventory';
/** Missing in older saves: their already available world remains available. */
export const villageAccessUnlocked=(save:{damiaoIntroduction?:boolean}):boolean=>save.damiaoIntroduction!==false;
export const needsDamiaoIntroduction=(save:{damiaoIntroduction?:boolean}):boolean=>save.damiaoIntroduction===false;
export const VILLAGE_LOCK_MESSAGE='Passagem fechada · converse com Wener na cabana do lago.';
export const DAMIAO_INTRODUCTION=[
 'Olá, viajante. Sou Wener. Esta cabana é meu ponto de pesca. Veio da propriedade abandonada, ao sul do lago?',
 'Há uma vila à direita da sua propriedade, a leste. Siga por aquele caminho para encontrar os outros moradores e seus comércios.',
 'Quer pegar na minha vara?',
 'Leve esta vara de pesca: é um presente para começar sua vida por aqui. Quando quiser aprender a pescar, peça uma aula comigo.',
];
export function receiveDamiaoIntroduction(save:SaveData,write:(draft:SaveData)=>boolean):{ok:boolean;message:string}{
 if(!needsDamiaoIntroduction(save)||save.activeArea!=='fishingLake')return{ok:false,message:'Este presente já foi recebido ou Wener não está por perto.'};
 const draft=structuredClone(save),inventory=new Inventory(draft.inventory);
 if(!inventory.transact({},{fishingRod:1}))return{ok:false,message:'Libere um espaço na mochila para receber a vara.'};
 draft.inventory={...inventory.data};draft.damiaoIntroduction=true;
 if(!write(draft))return{ok:false,message:'Não foi possível salvar. O presente não foi entregue; tente novamente.'};
 save.inventory=draft.inventory;save.damiaoIntroduction=true;return{ok:true,message:'Você recebeu uma vara de pesca! Siga à direita da propriedade para conhecer a vila.'};
}
export function invitationGate(area:'property'|'cityForest',exit?:TilePoint):{x:number;y:number;vertical:boolean}{
 const p=exit??(area==='property'?{x:94,y:52}:{x:48,y:70});
 return area==='property'?{x:(p.x-.5)*32,y:(p.y+.5)*32,vertical:true}:{x:(p.x+.5)*32,y:(p.y-.5)*32,vertical:false};
}
export function invitationGateBlocked(save:{damiaoIntroduction?:boolean},area:'property'|'cityForest',x:number,y:number,exit?:TilePoint):boolean{
 if(villageAccessUnlocked(save))return false;const gate=invitationGate(area,exit);
 return gate.vertical?Math.abs(x-gate.x)<7&&Math.abs(y-gate.y)<55:Math.abs(y-gate.y)<7&&Math.abs(x-gate.x)<55;
}
