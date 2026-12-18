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
  const failures=[];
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
  console.log('Propriedade carregada.');
  await page.locator('[data-key=i]').tap();
  await page.locator('.backpack-panel').waitFor({state:'visible'});
  await page.locator('.backpack-panel .icon-button').first().tap();
  console.log('Mochila verificada. Recarregando…');
  await page.reload();
  await page.locator('#continue-game').tap();
  await waitForFarm();
  assert.deepEqual(failures,[]);
  console.log(`Pacote web (${process.env.WEBKIT?'WebKit':'Chromium'}): PNGs válidos, partida nova, mochila e retomada aprovados.`);
 }finally{await browser?.close();await new Promise(resolve=>server.httpServer.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1});
