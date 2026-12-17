// Real touch events in a phone-sized Chromium or WebKit viewport.
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async()=>{
 const {createServer}=await import('vite');
 const server=await createServer({server:{host:'127.0.0.1',port:4185,strictPort:true,hmr:false,watch:null}});
 await server.listen();let browser;
 try {
  const engine=process.env.WEBKIT?webkit:chromium;
  browser=await engine.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(process.env.WEBKIT?{}:{args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']})});
  const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:390,height:844}});
  page.setDefaultTimeout(90000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4185/?touch=1');
  await page.locator('#new-game').tap();
  await page.locator('#character-name').fill('iPhone QA');
  await page.getByRole('button',{name:'Começar minha história'}).tap();
  await page.waitForFunction(()=>{document.querySelector('[data-skip-intro]:not([hidden]):not([disabled])')?.click();return document.querySelector('#ui')?.dataset.area==='property';});
  await page.locator('#touch-controls').waitFor({state:'visible'});
  const pos=()=>page.evaluate(async()=>{const {game}=await import('/src/main.ts');const p=game.scene.getScene('Vale').player;return {x:p.x,y:p.y};});
  await page.waitForTimeout(600);
  const before=await pos();
  async function waitForMovement(){
   for(let i=0;i<20;i++){await page.waitForTimeout(250);const now=await pos();if(Math.hypot(now.x-before.x,now.y-before.y)>8)return;}
  }
  const stick=page.locator('.touch-stick');
  // Pointer events contain the same coordinates and capture behavior as multitouch.
  const box=await stick.boundingBox();
  if(!process.env.WEBKIT){
   const cdp=await page.context().newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width*.85,y:box.y+box.height/2}]});
   await waitForMovement();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
   await page.mouse.down();
   await page.mouse.move(box.x+box.width*.85,box.y+box.height/2);
   await waitForMovement();
   await page.mouse.up();
  }
  const after=await pos();
  console.log('Player:',before,after);
  assert(Math.hypot(after.x-before.x,after.y-before.y)>5,'Direcional desloca o personagem');
  await page.waitForTimeout(300);const stopped=await pos();
  assert(Math.hypot(stopped.x-after.x,stopped.y-after.y)<8,'Não continua andando após soltar');
  await page.locator('[data-key=i]').tap();
  await page.locator('.backpack-panel').waitFor({state:'visible'});
  await page.locator('#touch-controls').waitFor({state:'hidden'});
  await page.locator('.backpack-panel .icon-button').first().tap();
  await page.locator('#touch-controls').waitFor({state:'visible'});
  const layout=async()=>page.evaluate(()=>{
   const belt=document.querySelector('.toolbelt'),pad=document.querySelector('.touch-stick'),buttons=document.querySelector('.touch-actions');
   const b=belt.getBoundingClientRect(),p=pad.getBoundingClientRect(),a=buttons.getBoundingClientRect();
   const overlaps=(x,y)=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top;
   return {columns:getComputedStyle(belt).gridTemplateColumns.split(' ').length,overlap:overlaps(b,p)||overlaps(b,a)};
  });
  assert.deepEqual(await layout(),{columns:9,overlap:false});
  if(process.env.SCREENSHOTS)await page.screenshot({path:'/tmp/afterrain-iphone-portrait.png'});
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>{const c=document.querySelector('#game canvas');return c&&c.width>=800;});
  await page.waitForTimeout(500);
  await page.locator('[data-key=m]').tap();
  await page.locator('#touch-controls').waitFor({state:'hidden'});
  await page.keyboard.press('Escape');
  await page.locator('#touch-controls').waitFor({state:'visible'});
  assert.deepEqual(await layout(),{columns:9,overlap:false});
  if(process.env.SCREENSHOTS)await page.screenshot({path:'/tmp/afterrain-iphone-landscape.png'});
  assert.deepEqual(errors,[]);
  console.log('iPhone: novo jogo, movimento, soltura, mochila, mapa e rotação passaram.');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
