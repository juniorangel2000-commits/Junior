/** Fullscreen is requested only from a tap. iPhone also offers Home Screen launch. */
export function installMobileDisplay():void {
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone===true;
 const button=document.createElement('button');button.className='mobile-display';button.type='button';button.textContent='⛶';button.setAttribute('aria-label','Tela cheia');
 const dialog=document.createElement('dialog');dialog.className='mobile-install';
 dialog.innerHTML='<h2>Jogar em tela cheia</h2><p>No Safari, abra Compartilhar, escolha “Adicionar à Tela de Início” e ative “Abrir como App”, se aparecer. Depois abra After Rain pelo novo ícone.</p><p>Para continuar esta partida, use o mesmo dispositivo. Não apague os dados do Safari.</p><button type="button">Entendi</button>';
 dialog.querySelector('button')!.onclick=()=>dialog.close();
 document.body.append(button,dialog);
 const sync=()=>{button.hidden=standalone();button.setAttribute('aria-label',document.fullscreenElement?'Sair da tela cheia':'Tela cheia');};
 button.onclick=()=>{
  if(document.fullscreenElement){void document.exitFullscreen().catch(()=>dialog.showModal());return;}
  if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){void document.documentElement.requestFullscreen().catch(()=>dialog.showModal());}
  else dialog.showModal();
 };
 document.addEventListener('fullscreenchange',sync);matchMedia('(display-mode: standalone)').addEventListener('change',sync);sync();
}
