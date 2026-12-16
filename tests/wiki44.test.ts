import {describe,expect,it,vi} from 'vitest';
import {createRequire} from 'node:module';
import {WIKI_URL,wikiPanelMarkup} from '../src/wiki-link';
import {FENCE_REPAIR_WOOD} from '../src/data/blueprints';
import {systemData39} from '../scripts/almanaque/sistemas39-dados';
const {handleWikiWindowOpen,WIKI_URL:desktopUrl}=createRequire(import.meta.url)('../desktop/wiki-link.cjs');
describe('Wiki 4.4',()=>{
  it('uses the current official page and a safe external link',()=>{
    expect(desktopUrl).toBe(WIKI_URL);
    expect(wikiPanelMarkup('')).toContain(`href="${WIKI_URL}" target="_blank" rel="noopener noreferrer"`);
  });
  it('denies all Electron windows and opens only the official wiki externally',async()=>{
    const open=vi.fn().mockResolvedValue(undefined);
    for(const url of [WIKI_URL,WIKI_URL+'?other=1',WIKI_URL.replace('github.io','github.io.evil.test'),'file:///tmp/wiki.html','https://example.org']) {
      expect(handleWikiWindowOpen(url,open)).toEqual({action:'deny'});
    }
    await Promise.resolve();
    expect(open).toHaveBeenCalledExactlyOnceWith(WIKI_URL);
  });
  it('exports the actual fence repair cost',()=>expect(systemData39().building.fenceRepairWood).toBe(FENCE_REPAIR_WOOD));
});
