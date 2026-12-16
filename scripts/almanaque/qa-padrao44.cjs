const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.WIKI_URL||pathToFileURL(path.resolve('docs/wiki/almanaque.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {})});
 try{for(const [name,width,height,mobile] of [['desktop',1440,900,false],['iphone',390,844,true],['iphone-se',375,667,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const get=id=>page.locator(id),noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  const snap=async suffix=>{if(process.env.WIKI_SCREENSHOTS){fs.mkdirSync(process.env.WIKI_SCREENSHOTS,{recursive:true});await page.waitForTimeout(350);await page.screenshot({path:path.join(process.env.WIKI_SCREENSHOTS,name+'-'+suffix+'.png')})}};
  await page.goto(base);
  assert.equal(await get('.portal-grid a>.icon-slot').count(),18);assert(await noOverflow());await snap('inicio');
  if(mobile)await get('#drawer-open').click();
  const slots=await get('#toc a>.icon-slot').evaluateAll(a=>a.map(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,b:getComputedStyle(el).borderTopWidth,children:el.children.length})));
  assert.equal(slots.length,21);assert(slots.every(x=>x.w===slots[0].w&&x.w===x.h&&x.b==='1px'&&x.children===1),JSON.stringify(slots));await snap('menu');
  await get('#toc a[href="#categoria-fabricacao"]').click();await get('#categoria-fabricacao').waitFor({state:'visible'});assert(await get('#categoria-fabricacao .category-topics a>.icon-slot').count()>0);await snap('categoria');
  const ids=await get('main section[id]').evaluateAll(a=>a.map(el=>el.id));assert.equal(ids.length,106);
  for(const id of ids){await page.evaluate(id=>location.hash=id,id);await get('#'+id).waitFor({state:'visible'});assert(await noOverflow(),id+' horizontal overflow');assert.equal(await get('#'+id+'>h2.topic-title>.icon-slot').count(),1,id+' title slot');}
  await page.evaluate(()=>location.hash='construir-manter');await get('#construir-manter').waitFor({state:'visible'});assert((await get('#construir-manter').textContent()).includes('2 madeiras'));
  await page.evaluate(()=>location.hash='catalogo');await get('#catalogo').waitFor({state:'visible'});assert.equal(await get('.inventory-card>.icon-slot').count(),177);
  await page.evaluate(()=>location.hash='cozinha');await get('#cozinha').waitFor({state:'visible'});await snap('cozinha');
  await page.goto(new URL('itens/wood.html',base).href);assert(await noOverflow());assert.equal(await get('.item-top .icon-slot').count(),2);assert((await get('#obras').textContent()).includes('Reparar cerca desgastada'));await snap('ficha');
  assert.deepEqual(errors,[]);console.log(name+' — '+ids.length+' tópicos, 21 ícones de menu e fichas padronizados');await page.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
