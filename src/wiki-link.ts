import {toolbarIcon} from './toolbar-icons';

export const WIKI_LOCAL_PATH = './wiki/almanaque.html';

export function wikiPanelMarkup(closeIcon: string): string {
  return `<section class="panel wiki-panel" role="dialog" aria-modal="true" aria-label="Almanaque do Vale">
    <div class="modal-heading wiki-heading"><h2>${toolbarIcon('wiki')} Almanaque do Vale</h2>
      <div class="wiki-actions"><button class="button button-light wiki-back" type="button" disabled>← Voltar</button>
        <button class="button button-light wiki-home" type="button">Início</button>
        <button class="icon-button wiki-close" type="button" aria-label="Voltar ao jogo (Esc)" title="Voltar ao jogo (Esc)">${closeIcon}</button></div>
    </div>
    <p class="wiki-status" role="status">Carregando Almanaque…</p>
    <iframe title="Almanaque interativo do After Rain" tabindex="0" sandbox="allow-scripts allow-same-origin allow-modals" referrerpolicy="no-referrer" src="${WIKI_LOCAL_PATH}"></iframe>
  </section>`;
}

/** Explicit local navigation history: never navigate the game or open a new window. */
export class WikiHistory {
  private entries:string[]=[];
  get canBack():boolean{return this.entries.length>1;}
  visit(url:string):void{if(this.entries.at(-1)!==url)this.entries.push(url);}
  back():string|undefined{if(!this.canBack)return;this.entries.pop();return this.entries.at(-1);}
}

export function isLocalWikiLocation(url:string,base:string):boolean {
  try{
    const current=new URL(url,base), wiki=new URL('./wiki/',base), map=new URL('./cenarios/mapa-do-vale.jpg',base);
    return current.protocol===wiki.protocol&&current.host===wiki.host&&
      ((current.pathname.startsWith(wiki.pathname)&&/^(?:almanaque\.html|(?:itens|referencias)\/[A-Za-z0-9_-]+\.html)$/.test(current.pathname.slice(wiki.pathname.length)))||current.pathname===map.pathname);
  }catch{return false;}
}

/** The iframe is a trusted, bundled document; it never receives a remote URL. */
export function mountWikiPanel(host:HTMLElement,closeIcon:string,onClose:()=>void):()=>void {
  host.innerHTML=wikiPanelMarkup(closeIcon);
  const panel=host.querySelector<HTMLElement>('.wiki-panel')!;
  const frame=panel.querySelector<HTMLIFrameElement>('iframe')!;
  const back=panel.querySelector<HTMLButtonElement>('.wiki-back')!;
  const home=panel.querySelector<HTMLButtonElement>('.wiki-home')!;
  const close=panel.querySelector<HTMLButtonElement>('.wiki-close')!;
  const status=panel.querySelector<HTMLElement>('.wiki-status')!;
  const base=document.baseURI, start=new URL(WIKI_LOCAL_PATH,base).href;
  const history=new WikiHistory();
  const life=new AbortController();
  let documentLife:AbortController|undefined;
  function record(){
    try{
      const url=frame.contentWindow?.location.href;
      if(url&&isLocalWikiLocation(url,base)){history.visit(url);back.disabled=!history.canBack;}
    }catch{/* Cross-origin frames are never accepted. */}
  }
  function navigate(url:string){if(isLocalWikiLocation(url,base))frame.src=url;}
  back.onclick=()=>{const url=history.back();back.disabled=!history.canBack;if(url)navigate(url);};
  home.onclick=()=>navigate(start);
  close.onclick=onClose;
  frame.addEventListener('load',()=>{
    documentLife?.abort();
    documentLife=new AbortController();
    const options={signal:documentLife.signal};
    try{
      const child=frame.contentDocument, win=frame.contentWindow;
      if(!child||!win||!isLocalWikiLocation(win.location.href,base))return;
      record();
      status.hidden=true;
      win.addEventListener('hashchange',record,options);
      child.addEventListener('click',event=>{
        const link=(event.target as Element|null)?.closest?.('a[href]') as HTMLAnchorElement|null;
        if(!link)return;
        if(!isLocalWikiLocation(link.href,base)){event.preventDefault();return;}
        // Includes the zoomable original atlas image. No external windows.
        if(link.target==='_blank'){event.preventDefault();navigate(link.href);}
      },{...options,capture:true});
      child.addEventListener('keydown',event=>{
        if(event.key==='Escape'&&!child.body.classList.contains('drawer-active')){
          event.preventDefault();event.stopPropagation();onClose();
        }
      },{...options,capture:true});
      // Respect the Wiki's own mobile drawer focus loop; otherwise return Tab to HUD.
      child.addEventListener('keydown',event=>{
        if(event.key!=='Tab'||event.defaultPrevented||child.body.classList.contains('drawer-active'))return;
        const controls=[...child.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')]
          .filter(element=>element.getClientRects().length&&!element.closest('[inert]')&&element.tabIndex>=0);
        if((event.shiftKey&&child.activeElement===controls[0])||(!event.shiftKey&&child.activeElement===controls.at(-1))){
          event.preventDefault();(event.shiftKey?close:back.disabled?home:back).focus();
        }
      },options);
    }catch{status.hidden=false;status.textContent='Não foi possível carregar o Almanaque local. Tente Início.';}
  },{signal:life.signal});
  close.focus();
  return ()=>{life.abort();documentLife?.abort();frame.remove();};
}
