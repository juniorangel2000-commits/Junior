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
      await get('#portal').waitFor({state:'visible'});assert(!(await get('#atlas').isVisible()));
      await noOverflow();await screenshot('inicio');
      const hubs=await get('#portal .portal-grid a').evaluateAll(els=>els.map(e=>e.getAttribute('href')));
      assert.equal(hubs.length,18);assert.equal(new Set(hubs).size,18);
      assert.equal(await get('#portal .portal-grid a:not(:has(img,i))').count(),0);
      if(mobile)assert.equal(await get('.portal-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2);
      for(const href of hubs){
        await get('#portal a[href="'+href+'"]').click();await page.waitForURL(url=>url.hash===href);
        const pageHub=get(href);await pageHub.waitFor({state:'visible'});await noOverflow();
        assert(!(await get('#portal').isVisible()));assert(!(await get('#atlas').isVisible()));
        assert(await pageHub.locator('.category-topics a').count()>0);
        if(href==='#categoria-agricultura'){await screenshot('categoria');await pageHub.locator('a[href="#horta"]').click();await get('#horta').waitFor({state:'visible'});assert((await get('#parent-path').innerText()).includes('Agricultura'));}
        await get('.hud-brand').click();await get('#portal').waitFor({state:'visible'});
      }
      assert(await page.evaluate(()=>[...document.querySelectorAll('main section[id]')].every(s=>document.querySelector('.category-topics a[href="#'+s.id+'"]'))),'Every topic reachable from a hub');
      await get('#portal .home-shortcuts a[href="#calculadoras"]').click();await get('#calculadoras').waitFor({state:'visible'});assert.equal(await get('#calculadoras a[data-calculator]').count(),4);
      await get('#calculadoras a[href="#horta"]').click();await get('#horta').waitFor({state:'visible'});
      await get('.hud-brand').click();await get('#portal').waitFor({state:'visible'});
      if(mobile)await get('#drawer-open').click();
      await get('#toc a[href="#atlas"]').click();await get('#atlas').waitFor({state:'visible'});assert(!(await get('#portal').isVisible()));
      await noOverflow();
      await screenshot('atlas');
      assert.equal(await get('#atlas-pins a').count(),13);
      await get('#zoom-in').click();assert.equal(await get('#atlas-layer').evaluate(el=>el.style.width),'150%');
      await get('#zoom-reset').click();assert.equal(await get('#atlas-layer').evaluate(el=>el.style.width),'100%');
      await get('#poi-filters [data-filter="pesca"]').click();
      assert(await get('#atlas-pins a[hidden]').count()>0);assert(await get('#atlas-pins a:not([hidden])').count()>0);
      await get('#poi-filters [data-filter="todos"]').click();
      await get('#route-from').selectOption('property');await get('#route-to').selectOption('coast');await get('#route-plan').click();
      assert.equal(await get('#route-result a').count(),3);
      assert((await get('#route-result').innerText()).includes('Campos Abertos'));
      await get('#route-to').selectOption('survivorCamp');await get('#route-plan').click();
      assert((await get('#route-result').innerText()).includes('centro comunitário'));assert.equal(await get('#route-result a').count(),0);
      await get('[data-route-gate="community"]').check();assert.equal(await get('#route-result a').count(),3);
      await get('#route-from').selectOption('cityForest');await get('#route-to').selectOption('village');await get('#route-plan').click();assert((await get('#route-result').innerText()).includes('Wener'));assert.equal(await get('#route-result a').count(),0);
      await get('[data-route-gate="wener"]').check();assert.equal(await get('#route-result a').count(),2);
      await get('#route-from').selectOption('village');await get('#route-to').selectOption('ruins');await get('#route-plan').click();assert.equal(await get('#route-result a').count(),3);
      await get('[data-route-gate="bridge"]').check();assert.equal(await get('#route-result a').count(),2);assert((await get('#route-result').innerText()).includes('pela ponte'));
      await get('#route-to').selectOption('coast');await get('#route-plan').click();await get('[data-route-gate="train"]').check();assert.equal(await get('#route-result a').count(),2);assert((await get('#route-result').innerText()).includes('30 C / 30 min'));
      await get('[data-route-gate="train"]').uncheck();await get('#route-preview').check();assert((await get('#route-result').innerText()).includes('Bloqueado'));await noOverflow();await screenshot('rota-desbloqueios');
      await get('#route-preview').uncheck();
      const regionCards=get('#poi-grid > .region-card');
      assert.equal(await regionCards.count(),13);
      assert.equal(await get('#poi-grid > *').count(),13);
      const hrefs=await regionCards.evaluateAll(els=>els.map(e=>e.getAttribute('href')));
      assert.equal(new Set(hrefs).size,13);
      for(const href of hrefs){
        await get('a.region-card[href="'+href+'"]').scrollIntoViewIfNeeded();
        assert(await get('a.region-card[href="'+href+'"]').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'clipped region card');
      }
      await get('#poi-grid').scrollIntoViewIfNeeded();await screenshot('regioes');
      for(const href of hrefs){
        await get('a.region-card[href="'+href+'"]').click();
        await page.waitForURL(url=>url.hash===href);
        const section=get(href);await section.waitFor({state:'visible'});await noOverflow();
        assert(await section.locator('.region-map-image').evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
        assert(await section.locator('.region-pin[data-kind="passagens"]').count()>0);
        assert(await section.locator('.region-block a[href^="#regiao-"]').count()>0);
        await section.locator('[data-region-filter="passagens"]').click();
        assert(await section.locator('.region-pin:not([hidden])').count()===await section.locator('.region-pin[data-kind="passagens"]').count());
        const pin=section.locator('.region-pin:not([hidden])').first();
        await pin.click();assert((await section.locator('.region-map-detail').textContent()).includes(await pin.getAttribute('data-label')));
        await section.locator('[data-region-zoom="50"]').click();
        assert.equal(await section.locator('.region-map-layer').evaluate(e=>e.style.width),'150%');
        await section.locator('[data-region-zoom="0"]').click();
        if(href==='#regiao-property'){await section.locator('[data-region-filter="todos"]').click();await section.scrollIntoViewIfNeeded();await screenshot('ficha-regiao')}
        await section.locator('.region-back').click();await page.waitForURL(/#atlas$/);
      }
      await get('#drawer-open').click();assert.equal(await get('#drawer-open').getAttribute('aria-expanded'),String(mobile));
      if(!mobile)await get('#drawer-open').click();
      assert.equal(await get('#drawer-open').getAttribute('aria-expanded'),'true');
      await screenshot('menu');
      await get('#toc a[href="#categoria-agricultura"]').click();await page.waitForURL(/#categoria-agricultura$/);await get('#categoria-agricultura a[href="#horta"]').click();await page.waitForURL(/#horta$/);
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
      // 3.3: new source-based guides and personal chapter tracking.
      for(const id of ['pesca-progresso','alimentos-efeitos','cultivo-avancado','ecologia','reciclagem','mina-expedicoes','casinha-companheiros','sobreviventes','trilha-missoes','mochila-atalhos','oficina-ferramentas','irrigacao-automatica','automacao-producao','combate-expedicoes','armas-expedicoes','fichas-moradores','presentes-amizade','historias-moradores','conversas-memorias','saidas-moradores','festivais-concursos','atlas-interiores','interior-casa','interior-animais','interior-estufa','interiores-historicos','viagens-montaria','atributos-permanentes','fichas-companheiros','equipamentos-exploracao','resgate-mina','progresso-resgates','lan-entrada','lan-mundo','lan-sono','partidas-salvas','lan-conexao','jornada-inicial','quadro-pedidos','ciclos-animais','visitas-propriedade','transporte-agua','construir-manter','ofertas-diarias','valor-processamento','rotas-obras','servicos-condicionais']){
        await page.goto(root+'#'+id);await get('#'+id).waitFor({state:'visible'});await noOverflow();
        assert(await get('#'+id+' .guide-source').count()===1);
        if(mobile)assert(await get('#'+id+' .guide-table').evaluateAll(tables=>tables.every(t=>t.scrollWidth<=t.clientWidth+1)),'guide table clipped');
        if(id==='mina-expedicoes'){assert.equal(await get('.mine-request').count(),7);await screenshot('mina-guia')}
        if(id==='pesca-progresso')await screenshot('pesca-guia');
      }
      await page.goto(root+'#irrigacao-automatica');await get('#irrigacao-automatica').waitFor({state:'visible'});
      assert.equal(await get('.irrigation-cell.covered').count(),28);assert.equal(await get('.irrigation-cell.outside').count(),20);
      await get('.irrigation-cell.covered').first().click();await get('.irrigation-cell.outside').first().click();
      assert.equal(await get('#irrigation-result').textContent(),'1 irrigados · 1 fora do alcance');await screenshot('irrigacao');
      await get('#irrigation-reset').click();assert.equal(await get('#irrigation-result').textContent(),'0 irrigados · 0 fora do alcance');
      await page.goto(root+'#trilha-missoes');await get('#trilha-missoes').waitFor({state:'visible'});
      await page.goto(root+'#fichas-moradores');await get('#fichas-moradores').waitFor({state:'visible'});
      assert.equal(await get('.resident-gift-link').count(),10);await screenshot('moradores');
      await get('.resident-gift-link[data-resident="bento"]').click();await get('#presentes-amizade').waitFor({state:'visible'});
      assert.equal(await get('#gift-npc').inputValue(),'bento');await get('#gift-item').selectOption('ironIngot');
      assert.equal(await get('#gift-result').textContent(),'Adora · +4 de afinidade');
      await get('#gift-conversation').selectOption('2');assert.equal(await get('#gift-days').textContent(),'5 dia(s) de presentes · 6 de afinidade por dia');await screenshot('presentes');
      await get('#gift-item').selectOption('daisy');await get('#gift-conversation').selectOption('0');assert.equal(await get('#gift-days').textContent(),'Este plano não aumenta a afinidade.');
      assert.equal(await get('.social-story').count(),10);assert.equal(await get('.social-festival').count(),4);
      await page.goto(root+'#historias-moradores');await get('#historias-moradores').waitFor({state:'visible'});await get('.social-story summary').first().click();await noOverflow();await screenshot('historias');
      await page.goto(root+'#trilha-missoes');await get('#trilha-missoes').waitFor({state:'visible'});
      await page.goto(root+'#atlas-interiores');await get('#atlas-interiores').waitFor({state:'visible'});assert.equal(await get('.interior-directory a').count(),5);await screenshot('atlas-interiores');
      await get('.interior-directory a[href="#interior-casa"]').click();await get('#interior-casa').waitFor({state:'visible'});
      const plan=get('#interior-casa .interior-map-card').first();assert.equal(await plan.locator('.interior-tile').count(),120);
      await plan.locator('.interior-pin').first().click();assert((await plan.locator('.interior-info').textContent()).includes('Porta para a propriedade'));await noOverflow();await screenshot('interior-casa');
      assert.equal(await get('.interior-map-card').count(),21);assert.equal(await get('#interior-casa .interior-fold').count(),9);await get('#interior-casa .interior-fold summary').first().click();assert.equal(await get('#interior-casa .interior-fold').first().locator('.interior-tile').count(),216);await noOverflow();
      await page.goto(root+'#interior-estufa');await get('#interior-estufa').waitFor({state:'visible'});assert.equal(await get('#interior-estufa .interior-tile.plot').count(),72);
      await get('#interior-estufa .interior-legend-point').last().click();assert((await get('#interior-estufa .interior-info').last().textContent()).includes('Reabastece'));await screenshot('interior-estufa');
      await page.goto(root+'#interiores-historicos');await get('#interiores-historicos').waitFor({state:'visible'});assert(await get('.mine-room-art').evaluate(async im=>{await im.decode();return im.naturalWidth>0}));await screenshot('interior-historico');
      await page.goto(root+'#trilha-missoes');await get('#trilha-missoes').waitFor({state:'visible'});
      await page.goto(root+'#atributos-permanentes');await get('#xp-planner').waitFor({state:'visible'});
      assert.equal(await get('#xp-cost').textContent(),'1.650 XP');
      await get('#xp-wallet').fill('2000');assert.equal(await get('#xp-balance').textContent(),'350 XP de saldo');
      await get('#xp-attribute').selectOption('survival');assert.equal(await get('#xp-target').textContent(),'+0,3 vida/s');
      await get('#xp-kind').selectOption('pet');assert.equal(await get('#xp-cost').textContent(),'1.340 XP');
      await get('#xp-attribute').selectOption('resistance');assert((await get('#xp-target').textContent()).includes('40% vida'));
      await noOverflow();await screenshot('atributos');
      await get('#xp-from').fill('20');await get('#xp-to').fill('20');assert.equal(await get('#xp-cost').textContent(),'0 XP');
      await page.goto(root+'#fichas-companheiros');await get('#fichas-companheiros').waitFor({state:'visible'});assert.equal(await get('.pet-profile').count(),4);await noOverflow();await screenshot('companheiros');
      await page.goto(root+'#resgate-mina');await get('#resgate-mina').waitFor({state:'visible'});assert.equal(await get('.recovery-items li').count(),15);await noOverflow();await screenshot('resgate');
      await page.goto(root+'#trilha-missoes');await get('#trilha-missoes').waitFor({state:'visible'});
      await page.goto(root+'#lan-entrada');await get('#lan-entrada').waitFor({state:'visible'});assert.equal(await get('#lan-entrada .lan-steps li').count(),8);await noOverflow();await screenshot('lan-entrada');
      await page.goto(root+'#lan-mundo');await get('#lan-mundo').waitFor({state:'visible'});await get('#lan-mundo details.lan-card summary').click();assert((await get('.lan-keys code').count())>=40);await noOverflow();await screenshot('lan-mundo');
      await page.goto(root+'#lan-conexao');await get('#lan-diagnostic').waitFor({state:'visible'});assert.equal(await get('[data-lan-case]').count(),8);
      for(const key of ['codigo','vaga','disputa','desconectou','gravacao','sumiu','save','nao-conecta']){await get('[data-lan-case="'+key+'"]').click();assert.equal(await get('[data-lan-case="'+key+'"]').getAttribute('aria-pressed'),'true');assert(await get('[data-lan-result="'+key+'"]').isVisible());assert.equal(await get('[data-lan-result]:visible').count(),1);await noOverflow();}
      await screenshot('lan-conexao');
      await page.goto(root+'#partidas-salvas');await get('#partidas-salvas').waitFor({state:'visible'});assert.equal(await get('.lan-save-states article').count(),4);await noOverflow();await screenshot('partidas-salvas');
      await page.goto(root+'#trilha-missoes');await get('#trilha-missoes').waitFor({state:'visible'});
      await page.goto(root+'#jornada-inicial');await get('#jornada-inicial').waitFor({state:'visible'});assert((await get('#jornada-inicial').textContent()).includes('libera a passagem'));await noOverflow();await screenshot('jornada');
      await page.goto(root+'#quadro-pedidos');await get('#request-calendar').waitFor({state:'visible'});assert.equal(await get('.request-cycle').count(),4);
      await get('#request-day').fill('4');assert((await get('.request-next').first().textContent()).includes('dia 7'));assert((await get('.request-next').nth(2).textContent()).includes('dia 5'));await noOverflow();await screenshot('pedidos');
      await get('#request-day').fill('999999');assert((await get('.request-next').first().textContent()).includes('Calendário no limite'));
      await page.goto(root+'#ciclos-animais');await get('#ciclos-animais').waitFor({state:'visible'});assert((await get('#ciclos-animais').textContent()).includes('2 manhãs'));await noOverflow();await screenshot('ciclos-animais');
      await page.goto(root+'#ofertas-diarias');await get('#shop-day').waitFor({state:'visible'});
      assert.equal(await get('.shop-offer:visible').count(),4);
      const original=await get('.shop-offer:visible').evaluateAll(a=>a.map(c=>c.dataset.item));
      await get('#shop-day').fill('2');assert.equal(await get('.shop-offer:visible').count(),4);assert.notDeepEqual(await get('.shop-offer:visible').evaluateAll(a=>a.map(c=>c.dataset.item)),original);
      await get('#shop-day').fill('30');await get('#shop-merchant').selectOption('blacksmith');assert.equal(await get('.shop-offer:visible').count(),2);
      await get('#shop-day').fill('31');assert(await get('.shop-offer[data-item="ironIngot"]:visible').isVisible());assert((await get('.shop-offer[data-item="ironIngot"]:visible .shop-stock').textContent()).includes('dia 34'));
      await get('#shop-side').selectOption('sell');await get('#shop-quality').selectOption('2');assert.equal(await get('.shop-offer[data-item="ironIngot"]:visible .shop-price').textContent(),'98 C');await noOverflow();await screenshot('ofertas');
      await page.goto(root+'#valor-processamento');await get('#process-machine').selectOption('cheesePress');assert.equal(await get('.process-card:visible').count(),2);assert((await get('.process-card:visible').first().textContent()).includes('+40 C'));await noOverflow();await screenshot('processamento');
      await page.goto(root+'#rotas-obras');await get('#project-target').selectOption('vale-estacao');assert.equal(await get('.project-plan:visible .project-path li').count(),4);assert.equal(await get('.project-plan:visible .project-total').textContent(),'320.000 C');await noOverflow();await screenshot('rotas-obras');
      await page.goto(root+'#servicos-condicionais');const dish=await get('#dish-result').textContent();await get('#dish-quality').selectOption('2');assert.notEqual(await get('#dish-result').textContent(),dish);await noOverflow();await screenshot('servicos');
      await page.goto(root+'#coleta-regional');await get('#resource-region').waitFor({state:'visible'});await get('#resource-region').selectOption('orchard');await get('#resource-season').selectOption('summer');assert.equal(await get('.regional-yield:visible').count(),1);assert((await get('.regional-yield:visible').textContent()).includes('Pera'));await noOverflow();await screenshot('coleta-regional');
      await get('#resource-region').selectOption('coast');assert.equal(await get('.regional-yield:visible').count(),2);
      await page.goto(root+'#descobertas-vale');await get('#descobertas-vale').waitFor({state:'visible'});const spoiler=get('#descobertas-vale details').first();assert.equal(await spoiler.evaluate(e=>e.open),false);await spoiler.locator('summary').click();assert.equal(await spoiler.evaluate(e=>e.open),true);assert((await spoiler.textContent()).includes('Pedestal entalhado'));await noOverflow();await screenshot('descobertas');
      await page.goto(root+'#trilha-missoes');await get('#trilha-missoes').waitFor({state:'visible'});
      const tracker=get('#trilha-missoes');const checks=tracker.locator('[data-chapter]');
      assert.equal(await checks.count(),47);
      await tracker.locator('#chapter-reset').click();await checks.first().check();
      assert.equal(await get('#chapter-progress').evaluate(e=>e.value),1);
      await page.reload();await get('#trilha-missoes').waitFor({state:'visible'});assert(await checks.first().isChecked());
      await tracker.locator('#chapter-reset').click();assert.equal(await get('#chapter-progress').evaluate(e=>e.value),0);
      await screenshot('trilha');
      const audit=await page.evaluate(async()=>{
        const forms=[...document.querySelectorAll('form[oninput]')];
        for(const f of forms){f.dispatchEvent(new Event('input'));if(!f.querySelector('output')?.textContent.trim()||f.querySelector('output').textContent.includes('Escolha os valores'))throw new Error('calculator output not updated')}
        const srcs=[...new Set([...document.querySelectorAll('img.game-sprite,img.creature-art')].map(i=>i.src))];
        const failures=[];for(const src of srcs){const im=new Image();im.src=src;try{await im.decode();if(!im.naturalWidth)throw Error('empty')}catch{failures.push(src)}}
        return {forms:forms.length,sprites:srcs.length,failures,sections:document.querySelectorAll('main section').length,cards:document.querySelectorAll('.inventory-card').length};
      });
      assert.equal(audit.forms,4);assert.equal(audit.sections,104);assert.equal(audit.failures.length,0, audit.failures.join('\n'));assert.deepEqual(errors,[]);
      console.log(name,JSON.stringify(audit));await page.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
