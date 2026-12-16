/* Browser regression for linked item sheets on desktop and mobile. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.WIKI_URL||pathToFileURL(path.resolve('docs/wiki/almanaque.html')).href;
const url=k=>new URL('itens/'+k+'.html',base).href;
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {})});
 try{
  for(const [name,width,height,mobile] of [['desktop',1440,900,false],['iphone',390,844,true],['iphone-se',375,667,true]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
   const snap=async suffix=>{if(process.env.WIKI_SCREENSHOTS){fs.mkdirSync(process.env.WIKI_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.WIKI_SCREENSHOTS,name+'-'+suffix+'.png')});}};
   await page.goto(url('ironIngot'));await page.locator('.item-hero img').evaluate(i=>i.decode());assert(!(await overflow()));await snap('iron');
   assert(await page.locator('#obtencao .relation-card').filter({hasText:'Fragmento bruto de Ferro'}).count());assert(await page.locator('#obras .relation-card').count()>3);
   await page.locator('.item-jump a[href="#obras"]').click();assert.equal(new URL(page.url()).hash,'#obras');await snap('obras');
   await page.locator('#item-search').fill('queijo');const cheese=page.locator('#item-matches a[href="cheese.html"]');assert(await cheese.isVisible());
   await cheese.click();await page.waitForURL(/cheese\.html$/);assert(await page.locator('#obtencao a[href="milk.html"]').count());await snap('cheese');
   await page.locator('#obtencao a[href="milk.html"]').first().click();await page.waitForURL(/milk\.html$/);assert(await page.locator('#usos a[href="cheese.html"]').count());assert(!(await overflow()));
   for(const k of ['wood','harvestBasket','pear','fenceKit','emptyHive','hay','strawberrySeeds','ruinSeal']){
    await page.goto(url(k));assert(!(await overflow()),k+' overflow');assert(await page.locator('.item-jump a').count()>0);assert(await page.locator('#obtencao').isVisible());const failed=await page.locator('.item-hero img').evaluateAll(async a=>{for(const i of a){try{await i.decode()}catch{return true}}return false});assert(!failed,k+' sprite');if(k==='wood')await snap('wood');
   }
   await page.goto(url('pear'));assert((await page.locator('#obtencao').textContent()).includes('Verão'));
   await page.goto(url('fenceKit'));assert((await page.locator('#obtencao').textContent()).includes('Item legado'));
   await page.locator('.back-link').click();await page.waitForURL(/#catalogo$/);assert.equal(await page.locator('.inventory-card').count(),177);
   assert.deepEqual(errors,[]);console.log(name+' — fichas, links, pesquisa e layout OK');await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
