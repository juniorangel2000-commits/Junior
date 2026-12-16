import type Phaser from 'phaser';
import type {GameUI} from '../ui';
import {createNewSave,loadSave,validateSave} from '../systems/save';
import {createCharacterProfile} from '../data/characters';
import {activeSaveKey} from '../systems/save-slot-keys';
import {LanRuntime} from './runtime';
import type {LanSession} from './contract';
import './network.css';
export function resumeLanCopy():boolean{
 if(!window.afterRainLan)return false;
 try{if(!localStorage.getItem('after-rain-lan-kind:'+activeSaveKey()))return false;}catch{return false;}
 document.dispatchEvent(new Event('after-rain:lan-menu'));return true;
}
export function installLanMenu(game:Phaser.Game,ui:GameUI):void{
 const bridge=window.afterRainLan;if(!bridge)return;
 let current:LanRuntime|undefined,dialog:HTMLDialogElement|undefined;
 document.addEventListener('after-rain:lan-menu',()=>{
  if(dialog?.isConnected){dialog.showModal();return;}
  dialog=document.createElement('dialog');dialog.className='lan-menu';
  dialog.innerHTML=`<form method="dialog"><button class="lan-close" aria-label="Fechar">×</button></form><p class="lan-eyebrow">REDE LOCAL · DUAS PESSOAS</p><h2>Uma fazenda, duas histórias</h2><p>Joguem no mesmo Wi-Fi, cada um com seu personagem, mochila e dinheiro. O anfitrião mantém o jogo aberto e guarda o mundo. Histórias e expedições são individuais.</p><label>Seu nome<input id="lan-name" maxlength="40" autocomplete="off" /></label><label>Personagem do convidado<select id="lan-character"><option value="farmer-female">Fazendeira</option><option value="farmer-male">Fazendeiro</option></select></label><div class="lan-choices"><section><h3>Hospedar partida</h3><p>Compartilhe uma cópia da partida selecionada. A partida original fica guardada em Partidas salvas.</p><button type="button" id="lan-host">Abrir minha fazenda</button></section><section><h3>Entrar na partida</h3><label>Endereço do anfitrião<input id="lan-address" placeholder="192.168.1.20:28765" autocomplete="off" /></label><label>Código de entrada<input id="lan-code" maxlength="8" autocomplete="off" spellcheck="false" /></label><button type="button" id="lan-join">Entrar na fazenda</button></section></div><p class="lan-feedback" role="status" aria-live="polite"></p>`;
  const name=dialog.querySelector<HTMLInputElement>('#lan-name')!,address=dialog.querySelector<HTMLInputElement>('#lan-address')!,code=dialog.querySelector<HTMLInputElement>('#lan-code')!,feedback=dialog.querySelector<HTMLElement>('.lan-feedback')!;
  name.value=loadSave()?.profile.name??'';
  try{address.value=localStorage.getItem('after-rain-lan-address')??'';}catch{/* opcional */}
  const begin=async(host:boolean)=>{
   if(!name.value.trim()){feedback.textContent='Escolha seu nome para entrar na partida.';name.focus();return;}
   const buttons=dialog!.querySelectorAll<HTMLButtonElement>('#lan-host,#lan-join');buttons.forEach(b=>b.disabled=true);feedback.textContent=host?'Abrindo sua fazenda…':'Conectando à fazenda…';
   try{
    if(current){await current.stop();current=undefined;}
    let reply;
    if(host){
     const save=loadSave()??createNewSave(createCharacterProfile(name.value.trim()));save.profile.name=name.value.trim();
     let source=activeSaveKey();try{source=localStorage.getItem('after-rain-lan-source:'+source)??source;}catch{/* opcional */}
     reply=await bridge.host({save,source});
    }else{
     const character=dialog!.querySelector<HTMLSelectElement>('#lan-character')!.value==='farmer-male'?'farmer-male':'farmer-female';
     const save=createNewSave(createCharacterProfile(name.value.trim(),character));
     reply=await bridge.join({address:address.value.trim(),code:code.value.trim().toUpperCase(),save});
     if(reply.ok)try{localStorage.setItem('after-rain-lan-address',address.value.trim());}catch{/* opcional */}
    }
    if(!reply.ok||!reply.session)throw Error(reply.message??'Não foi possível abrir a partida em rede.');
    const session=reply.session as LanSession;if(!validateSave(session.save))throw Error('A partida recebida não pôde ser validada.');
    current=new LanRuntime(game,ui,bridge,session,()=>{current=undefined;});
    dialog?.close();dialog?.remove();dialog=undefined;
    await current.launch();
    ui.toast(host?'Fazenda aberta. Passe o endereço e o código mostrados na tela para seu amigo.':'Você entrou na fazenda. Sua mochila e seu dinheiro são individuais.');
   }catch(error){await current?.stop();current=undefined;await bridge.leave();const message=error instanceof Error?error.message:'Não foi possível conectar à partida.';if(dialog?.isConnected){feedback.textContent=message;buttons.forEach(b=>b.disabled=false);}else ui.toast(message);}
  };
  dialog.querySelector('#lan-host')!.addEventListener('click',()=>void begin(true));dialog.querySelector('#lan-join')!.addEventListener('click',()=>void begin(false));
  dialog.addEventListener('close',()=>{dialog?.remove();dialog=undefined;});document.body.append(dialog);dialog.showModal();name.focus();
 });
}
