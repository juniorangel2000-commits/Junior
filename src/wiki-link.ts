import {toolbarIcon} from './toolbar-icons';

export const WIKI_URL = 'https://juniorangel2000-commits.github.io/Junior/wiki/almanaque.html';

export function wikiPanelMarkup(closeIcon: string): string {
  return `<section class="panel wiki-panel" role="dialog" aria-modal="true" aria-label="Wiki do After Rain">
    <div class="modal-heading"><h2>Almanaque do Vale</h2><button class="icon-button" aria-label="Fechar Wiki">${closeIcon}</button></div>
    <p>Consulte itens, receitas, moradores, regiões e calculadoras na Wiki oficial.</p>
    <a class="button button-primary" tabindex="0" href="${WIKI_URL}" target="_blank" rel="noopener noreferrer">${toolbarIcon('wiki')} Abrir Wiki</a>
    <p class="wiki-note">Abre no navegador e requer conexão à internet. Volte ao jogo para continuar sua jornada.</p>
  </section>`;
}
