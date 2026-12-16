/* Exercita a interface gerada, sem servidor ou dependências novas no jogo. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = process.env.WIKI_URL || pathToFileURL(path.resolve('docs/wiki/almanaque.html')).href;
const output = process.env.WIKI_SCREENSHOTS;
(async () => {
  const browser = await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {})});
  try {
    for (const [name, width, height, mobile] of [['desktop',1440,900,false],['iphone',390,844,true],['iphone-se',375,667,true]]) {
      const page = await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
      const errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      const get=id=>page.locator(id);
      const screenshot=async stage=>{if(output){await page.waitForTimeout(250);fs.mkdirSync(output,{recursive:true});await page.screenshot({path:path.join(output,`${name}-${stage}.png`)})}};
      const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
      await page.goto(root);
      await get('#atlas').waitFor({state:'visible'});
      await noOverflow();
      await screenshot('atlas');
      assert.equal(await get('#atlas-pins a').count(),13);
      await get('#zoom-in').click();assert.equal(await get('#atlas-layer').evaluate(el=>el.style.width),'150%');
      await get('#zoom-reset').click();assert.equal(await get('#atlas-layer').evaluate(el=>el.style.width),'100%');
      await get('#poi-filters [data-filter="pesca"]').click();
      assert(await get('#atlas-pins a[hidden]').count()>0);assert(await get('#atlas-pins a:not([hidden])').count()>0);
      await get('#poi-filters [data-filter="todos"]').click();
      await get('#region-grid button').first().click();assert(await get('#region-detail').innerText().then(t=>t.includes('Conexões documentadas')));
      await get('#region-detail .region-open').click();await page.waitForURL(/#regiao-/);await get('main section:not([hidden])').waitFor({state:'visible'});await noOverflow();
      await get('#drawer-open').click();assert.equal(await get('#drawer-open').getAttribute('aria-expanded'),String(mobile));
      if(!mobile)await get('#drawer-open').click();
      assert.equal(await get('#drawer-open').getAttribute('aria-expanded'),'true');
      await screenshot('menu');
      await get('#toc a[href="#horta"]').click();await page.waitForURL(/#horta$/);
      await get('#horta').waitFor({state:'visible'});assert(!(await get('#atlas').isVisible()));
      if(mobile)assert.equal(await get('#drawer-open').getAttribute('aria-expanded'),'false');
      await noOverflow();await screenshot('horta');
      await get('#busca').fill('queijo');await get('#results').waitFor({state:'visible'});
      assert(await get('#result-list .result-link').count()>0);await noOverflow();await screenshot('pesquisa');
      await get('.hud-action[href="#catalogo"]').click();await page.waitForURL(/#catalogo$/);
      await get('.inventory-card').first().waitFor({state:'visible'});assert(await get('.inventory-card').count()>100);await noOverflow();await screenshot('inventario');
      await get('.inventory-card:has(img)').first().click();await page.waitForURL(/itens\/.*\.html/);
      assert(await get('.item-hero img').evaluate(img=>img.complete&&img.naturalWidth>0));await noOverflow();await screenshot('ficha');
      await get('.back-link').click();await page.waitForURL(/#catalogo$/);
      const audit=await page.evaluate(async()=>{
        const forms=[...document.querySelectorAll('form[oninput]')];
        for(const f of forms){f.dispatchEvent(new Event('input'));if(!f.querySelector('output')?.textContent.trim()||f.querySelector('output').textContent.includes('Escolha os valores'))throw new Error('calculator output not updated')}
        const srcs=[...new Set([...document.querySelectorAll('img.game-sprite,img.creature-art')].map(i=>i.src))];
        const failures=[];for(const src of srcs){const im=new Image();im.src=src;try{await im.decode();if(!im.naturalWidth)throw Error('empty')}catch{failures.push(src)}}
        return {forms:forms.length,sprites:srcs.length,failures,sections:document.querySelectorAll('main section').length,cards:document.querySelectorAll('.inventory-card').length};
      });
      assert.equal(audit.forms,4);assert.equal(audit.failures.length,0, audit.failures.join('\n'));assert.deepEqual(errors,[]);
      console.log(name,JSON.stringify(audit));await page.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
