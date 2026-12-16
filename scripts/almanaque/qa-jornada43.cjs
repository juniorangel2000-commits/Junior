const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.WIKI_URL||pathToFileURL(path.resolve('docs/wiki/almanaque.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {})});
 try{for(const [name,width,height,mobile] of [['desktop',1440,900,false],['iphone',390,844,true],['iphone-se',375,667,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const get=id=>page.locator(id),noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  const snap=async suffix=>{if(process.env.WIKI_SCREENSHOTS){fs.mkdirSync(process.env.WIKI_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.WIKI_SCREENSHOTS,name+'-'+suffix+'.png')})}};
  await page.goto(base);await get('#portal .home-shortcuts a[href="#plano-jornada"]').click();await get('#plano-jornada').waitFor({state:'visible'});assert(await noOverflow());await snap('jornada');
  const checks=get('[data-journey-task]');assert.equal(await checks.count(),31);const first=get('[data-journey-task="suprimentos"]');await first.check();
  assert.equal(await get('#journey-progress').evaluate(e=>e.value),1);
  await page.reload();await get('#plano-jornada').waitFor({state:'visible'});assert(await first.isChecked());await get('#journey-stage').selectOption('inicio');assert.equal(await get('.journey-task[data-stage]:visible').count(),8);
  await get('#journey-hide').check();assert.equal(await get('.journey-task[data-stage]:visible').count(),7);
  await get('#journey-focus').selectOption('agricultura');assert.equal(await get('.journey-task[data-stage]:visible').count(),2);
  await get('#journey-focus').selectOption('animais');assert.equal(await get('.journey-task[data-stage]:visible').count(),0);assert((await get('#journey-visible').textContent()).includes('Nenhuma'));
  page.once('dialog',d=>d.accept());await get('#journey-reset').click();assert.equal(await get('#journey-progress').evaluate(e=>e.value),0);
  await page.goto(base+'#planejar-ano');await get('#planejar-ano').waitFor({state:'visible'});assert(await noOverflow());await snap('estacoes');
  const turnip=get('[data-year-crop="turnip"]');assert((await turnip.locator('.year-harvest').textContent()).includes('Primavera 5'));
  await get('#year-day').selectOption('24');assert(await turnip.isVisible());assert((await turnip.locator('.year-harvest').textContent()).includes('Primavera 28'));
  await get('#year-day').selectOption('25');assert(!(await turnip.isVisible()));await get('#year-only-ready').uncheck();assert(await turnip.isVisible());assert((await turnip.locator('.year-harvest').textContent()).includes('murchar'));await get('#year-forecast').scrollIntoViewIfNeeded();await snap('plantio-risco');
  await get('[data-year-season="1"]').click();assert.equal(await get('#year-season').inputValue(),'1');assert.equal(await get('#year-day').inputValue(),'1');assert(!(await turnip.isVisible()));assert(await get('[data-year-crop="corn"]').isVisible());assert(await noOverflow());await snap('plantio-verao');
  await page.goto(base+'#trilha-missoes');assert.equal(await get('[data-chapter]').count(),47);assert.equal(await get('#chapter-progress').evaluate(e=>e.value),0);
  assert.deepEqual(errors,[]);console.log(name+' — roteiro, persistência, calendário e layout OK');await page.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
