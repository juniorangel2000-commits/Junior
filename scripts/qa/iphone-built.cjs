// Verify the production files served under the public GitHub Pages path, not Vite source.
const { chromium, webkit, devices }=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {listPngs,isPng}=require('../compress-distribution.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 for(const file of listPngs('dist'))assert(isPng(fs.readFileSync(file)),`PNG com conteúdo incompatível: ${file}`);
 console.log('Arquivos PNG do pacote validados.');
 const {preview}=await import('vite');
 const server=await preview({base:'/Junior/jogo/',preview:{host:'127.0.0.1',port:4186,strictPort:true}});
 let browser;
 try{
  const engine=process.env.WEBKIT?webkit:chromium;
  browser=await engine.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(process.env.WEBKIT?{}:{args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})});
  const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844}});
  page.setDefaultTimeout(120000);
  const failures=[],mobileAtlases=new Set(),loadedImages=new Set();
  page.on('response',r=>{if(r.ok()&&r.url().endsWith('.png'))loadedImages.add(r.url().split('/Junior/jogo/')[1]);});
  page.on('response',r=>{if(r.ok()&&r.url().endsWith('-mobile.png'))mobileAtlases.add(r.url().split('/').pop());});
  page.on('pageerror',e=>{failures.push(e.message);console.error('PAGE ERROR',e.message);});
  page.on('response',r=>{if(r.status()>=400){const failure=`HTTP ${r.status()} ${r.url()}`;console.error(failure);failures.push(failure);}});
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());if(m.text().includes('Falha ao preparar'))failures.push(m.text());}});
  page.on('requestfailed',r=>console.log('Request failed',r.url(),r.failure()?.errorText));
  await page.goto('http://127.0.0.1:4186/Junior/jogo/?touch=1');
  console.log('Menu inicial aberto.');
  await page.locator('#new-game').tap();
  await page.locator('#character-name').fill('iPhone public QA');
  await page.locator('[data-character=farmer-male]').tap();
  await page.getByRole('button',{name:'Começar minha história'}).tap();
  const waitForFarm=async()=>{
   const monitor=setInterval(async()=>{try{console.log('Carregamento:',await page.locator('body').innerText().then(s=>s.slice(0,180)));}catch{}},10000);
   try{await page.waitForFunction(()=>{
    document.querySelector('[data-skip-intro]:not([hidden]):not([disabled])')?.click();
    return document.querySelector('#ui')?.dataset.area==='property'||document.body.innerText.includes('Não foi possível preparar a partida')||document.body.innerText.includes('Não foi possível carregar os recursos');
   },{},{timeout:120000});}finally{clearInterval(monitor);}
   assert.equal(await page.locator('#ui').getAttribute('data-area'),'property',await page.locator('body').innerText());
   await page.locator('#touch-controls').waitFor({state:'visible'});
  };
  await waitForFarm();
  assert.equal(await page.locator('#game canvas').evaluate(c=>!!c.getContext('2d')),true,'Renderizador móvel deve usar Canvas 2D');
  assert.equal(mobileAtlases.size,4,'Todos os quatro atlas móveis devem ser carregados');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('after-rain-loading-stage')),null);
  if(process.env.QA_SCREENSHOT)await page.screenshot({path:process.env.QA_SCREENSHOT});
  console.log('Propriedade carregada em Canvas 2D com quatro atlas móveis.');
  for(const viewport of [{width:390,height:844},{width:844,height:390}]){
   await page.setViewportSize(viewport);await page.waitForTimeout(300);
   for(const selector of ['.touch-stick','.touch-actions','.mobile-display']){
    const b=await page.locator(selector).boundingBox();assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=viewport.width+1&&b.y+b.height<=viewport.height+1,selector+' fora da tela');
   }
  }
  await page.setViewportSize({width:390,height:844});
  const pwa=await page.evaluate(async()=>{const link=document.querySelector('link[rel=manifest]');return (await fetch(link.href)).json();});
  assert.equal(pwa.display,'standalone');
  assert.equal(await page.locator('.touch-more').getAttribute('aria-expanded'),'false');
  await page.locator('.touch-more').tap();await page.locator('[data-key=q]').waitFor({state:'visible'});
  await page.locator('.touch-more').tap();await page.locator('[data-key=q]').waitFor({state:'hidden'});

  await page.locator('[data-key=i]').tap();
  await page.locator('.backpack-panel').waitFor({state:'visible'});
  await page.locator('.backpack-panel .icon-button').first().tap();
  console.log('Mochila verificada.');
  await page.locator('.touch-more').tap();
  await page.locator('[data-key=k]').tap();
  await page.locator('[data-pet-collection]').tap();
  await page.locator('.pet-collection-card img').last().waitFor();
  assert.equal(await page.locator('.pet-collection-card img').evaluateAll(imgs=>imgs.filter(i=>i.src.startsWith('data:image/png')&&i.naturalWidth===96).length),8);
  await page.locator('[data-pet-close]').tap();
  console.log('Oito retratos de pets verificados. Recarregando…');
  await page.reload();
  await page.locator('#continue-game').tap();
  await waitForFarm();
  assert.deepEqual(failures,[]);
  let bytes=0;for(const f of loadedImages){const file='dist/'+decodeURIComponent(f);if(fs.existsSync(file)){const b=fs.readFileSync(file);if(isPng(b))bytes+=4*b.readUInt32BE(16)*b.readUInt32BE(20);}}
  console.log('Soma das dimensões RGBA dos PNGs únicos transferidos:',(bytes/1024/1024).toFixed(1),'MiB (não é medição do heap).');
  console.log(`Pacote web (${process.env.WEBKIT?'WebKit':'Chromium'}): PNGs válidos, partida nova, mochila e retomada aprovados.`);
 }finally{await browser?.close();await new Promise(resolve=>server.httpServer.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1});
