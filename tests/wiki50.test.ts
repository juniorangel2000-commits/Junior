import {describe,expect,it} from 'vitest';
import {createRequire} from 'node:module';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {WIKI_LOCAL_PATH,WikiHistory,isLocalWikiLocation,wikiPanelMarkup} from '../src/wiki-link';
const {packageAlmanaque,localAlmanaqueFile}=createRequire(import.meta.url)('../scripts/almanaque/empacotar.mjs');
describe('Almanaque integrado 5.0',()=>{
  it('uses a bundled frame with no external navigation or popups',()=>{
    const markup=wikiPanelMarkup('');
    expect(WIKI_LOCAL_PATH).toBe('./wiki/almanaque.html');
    expect(markup).toContain(`src="${WIKI_LOCAL_PATH}"`);
    expect(markup).toContain('sandbox="allow-scripts allow-same-origin allow-modals"');
    expect(markup).not.toMatch(/https?:|allow-popups|allow-top-navigation/);
  });
  it('only navigates within the local wiki and map under the game base',()=>{
    for(const base of ['chuva://jogo/index.html','http://localhost:4173/index.html','https://example.org/Junior/index.html']){
      expect(isLocalWikiLocation('./wiki/almanaque.html#atlas',base)).toBe(true);
      expect(isLocalWikiLocation('./wiki/itens/wood.html',base)).toBe(true);
      expect(isLocalWikiLocation('./cenarios/mapa-do-vale.jpg',base)).toBe(true);
      for(const url of ['https://github.com','./index.html','./wiki/../index.html','javascript:alert(1)','file:///tmp/wiki/almanaque.html','./wiki/sprites/item.png','./wiki/itens/..%2f..%2findex.html']){
        expect(isLocalWikiLocation(url,base)).toBe(false);
      }
    }
  });
  it('tracks internal pages and fragments without using browser-wide history',()=>{
    const history=new WikiHistory();
    history.visit('inicio');history.visit('inicio');expect(history.canBack).toBe(false);
    history.visit('atlas');history.visit('wood');expect(history.back()).toBe('atlas');
    history.visit('atlas');expect(history.back()).toBe('inicio');expect(history.back()).toBeUndefined();
  });
  it('packages the same wiki, local reference snapshots and map without modifying source',()=>{
    const root=mkdtempSync(join(tmpdir(),'wiki50-fixture-')),dist=join(root,'dist');
    const put=(file:string,content:string)=>{mkdirSync(join(root,file,'..'),{recursive:true});writeFileSync(join(root,file),content)};
    const remote='https://github.com/juniorangel2000-commits/Junior';
    const html=`<html><head></head><body><a href="${remote}/releases">Versões</a><a href="../cenarios/mapa-do-vale.jpg" target="_blank">Mapa</a></body></html>`;
    try{
      put('docs/wiki/almanaque.html',html);put('docs/wiki/itens/wood.html','<head></head><p>Madeira</p>');
      put('docs/wiki/sprites/wood.png','sprite');put('docs/cenarios/mapa-do-vale.jpg','map');
      put('docs/COMO-JOGAR-EM-REDE.md','Rede');put('docs/ATUALIZACOES.md','Atualização');
      put('docs/PASSAGEM.md','<script>bad</script>');put('docs/cenarios/NOTAS-0.10.0-preview.56.md','Preview 56');
      packageAlmanaque(root,dist);
      expect(readFileSync(join(root,'docs/wiki/almanaque.html'),'utf8')).toBe(html);
      const page=readFileSync(join(dist,'wiki/almanaque.html'),'utf8');
      expect(page).toContain('referencias/versoes.html');expect(page).toContain('target="_self"');
      expect(page).toContain('Content-Security-Policy');expect(page).not.toContain(remote);
      expect(readFileSync(join(dist,'wiki/referencias/registro.html'),'utf8')).toContain('&lt;script&gt;');
      expect(readFileSync(join(dist,'wiki/referencias/versoes.html'),'utf8')).toContain('Preview 56');
      expect(readFileSync(join(dist,'wiki/itens/wood.html'),'utf8')).toContain('Madeira');
      expect(localAlmanaqueFile(dist,'/wiki/sprites/wood.png')).toBe(join(dist,'wiki/sprites/wood.png'));
      expect(localAlmanaqueFile(dist,'/cenarios/mapa-do-vale.jpg')).toBe(join(dist,'cenarios/mapa-do-vale.jpg'));
      for(const url of ['/wiki/itens/../../package.json','/wiki/sprites/%2e%2e%2falmanaque.html','/index.html','/wiki/missing.html'])expect(localAlmanaqueFile(dist,url)).toBeNull();
    }finally{rmSync(root,{recursive:true,force:true});}
  });
});
