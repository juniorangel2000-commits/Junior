// Duas instâncias reais do Electron com perfis de teste independentes.
const { _electron:electron }=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.QA_OUT||'/workspace/afterrain-preview53-qa/lan';fs.mkdirSync(out,{recursive:true});
const applications=[],checks=[],errors=[];
const check=(name,ok)=>{checks.push({name,ok:!!ok});console.log(ok?'PASS':'FAIL',name);assert.ok(ok,name);};
async function watchWorldUpdates(page){
 await page.evaluate(async()=>{
  const {LanClient}=await import('/src/lan/client.ts');
  const pending=LanClient.prototype.pendingWorldKeys;
  window.lanChanges=[];
  LanClient.prototype.pendingWorldKeys=function(){const keys=pending.call(this);if(keys!==window.lanChanges.at(-1))window.lanChanges.push(keys);return keys;};
 });
}
async function launch(name){
 const app=await electron.launch({executablePath:require('electron'),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',path.resolve(__dirname,'..')],env:{...process.env,DISPLAY:process.env.DISPLAY||':99',AFTER_RAIN_QA_USER_DATA:path.join(out,name+'-profile'),AFTER_RAIN_QA_URL:process.env.QA_URL||'http://127.0.0.1:5191'},timeout:120000});
 applications.push(app);const page=await app.firstWindow();page.setDefaultTimeout(180000);page.on('pageerror',e=>{errors.push(name+': '+e.message);console.log('ERROR',name,e.message);});
 await page.setViewportSize({width:960,height:640});await page.locator('#launcher-play').click();await page.locator('#play-lan').waitFor();
 return{app,page};
}
(async()=>{
 try{
  const host=await launch('host');console.log('Anfitrião aberto');
  await host.page.evaluate(async()=>{
   const {createNewSave}=await import('/src/systems/save.ts'),{createCharacterProfile}=await import('/src/data/characters.ts'),{createSavedGame}=await import('/src/systems/save-library.ts');
   const {setVisualSettings}=await import('/src/visual-settings.ts');setVisualSettings({daylight:false,dynamicLighting:false});
   const save=createNewSave(createCharacterProfile('Casa LAN'));save.time=1180;save.villageEconomy.coins=321;save.inventory.wood=5;
   save.crops=[{x:25,y:21,crop:'turnip',growth:1,days:4,day:1,watered:true},{x:26,y:21,crop:'turnip',growth:1,days:4,day:1,watered:true}];
   if(!createSavedGame(save,'Origem solo QA').ok)throw Error('Não foi possível criar o save de teste');
  });
  await host.page.locator('#play-lan').click();await host.page.locator('#lan-name').fill('Casa LAN');await host.page.locator('#lan-host').click();
  await host.page.waitForFunction(()=>document.querySelector('#ui')?.dataset.area==='property');
  const hosting=await host.page.evaluate(()=>window.afterRainLan.status());
  check('Anfitrião abre sala com endereço e código',hosting.ok&&hosting.session.role==='host'&&hosting.session.code.length===8);
  await host.page.evaluate(async()=>{window.game=(await import(document.querySelector('script[src*="main.ts"]').src)).game;window.v=game.scene.getScene('Vale');game.loop.sleep();});
  const guest=await launch('guest');console.log('Convidado aberto');
  await guest.page.evaluate(async()=>{const {setVisualSettings}=await import('/src/visual-settings.ts');setVisualSettings({daylight:false,dynamicLighting:false});});
  await guest.page.locator('#play-lan').click();await guest.page.locator('#lan-name').fill('Amigo LAN');await guest.page.locator('#lan-address').fill('127.0.0.1:28765');await guest.page.locator('#lan-code').fill(hosting.session.code);await guest.page.locator('#lan-character').selectOption('farmer-male');await guest.page.locator('#lan-join').click();
  await guest.page.waitForFunction(()=>document.querySelector('#ui')?.dataset.area==='property');
  const joining=await guest.page.evaluate(()=>window.afterRainLan.status());check('Convidado entra com personagem próprio',joining.ok&&joining.session.save.profile.name==='Amigo LAN'&&joining.session.playerId!==hosting.session.playerId);
  await guest.page.evaluate(async()=>{window.game=(await import(document.querySelector('script[src*="main.ts"]').src)).game;window.v=game.scene.getScene('Vale');});
  check('Dinheiro e mochila continuam separados',hosting.session.save.villageEconomy.coins===321&&joining.session.save.villageEconomy.coins===100&&hosting.session.save.inventory.wood===5&&joining.session.save.inventory.wood===0);
  await host.page.evaluate(()=>{game.loop.wake();v.ui.closeModal();v.setPaused(false);});
  await guest.page.evaluate(()=>{game.loop.wake();v.ui.closeModal();v.setPaused(false);});
  await guest.page.waitForFunction(()=>v.children.list.some(o=>o.getData?.('lan-player')));
  await host.page.waitForFunction(()=>v.children.list.some(o=>o.getData?.('lan-player')));
  check('Os dois aplicativos mostram o outro personagem',true);
  await guest.page.bringToFront();await guest.page.evaluate(()=>{v.ui.closeModal();v.setPaused(false);window.startX=v.player.x;});
  await guest.page.keyboard.down('d');try{await guest.page.waitForFunction(()=>v.player.x>startX+10);}finally{await guest.page.keyboard.up('d');}
  const moved=await guest.page.evaluate(()=>v.player.x);
  await host.page.waitForFunction(x=>v.children.list.some(o=>o.getData?.('lan-player')&&Math.abs(o.x-x)<3),moved);
  check('Movimento do convidado chega ao anfitrião',true);
  await watchWorldUpdates(host.page);
  await host.page.evaluate(()=>{window.beforeHarvest=v.player;});
  await guest.page.evaluate(()=>{v.ui.closeModal();v.setPaused(false);v.player.x=816;v.player.y=720;v.player.facing={x:0,y:-1};v.player.update(0,v.movementBlocked,v.movementBlockedPoint,false,v.swimmingPoint);v.selectTool('hand');v.interact({x:25,y:21});});
  await guest.page.waitForFunction(()=>v.farming.crops.length===1);
  await host.page.bringToFront();await host.page.evaluate(()=>{v.ui.closeModal();v.setPaused(false);game.loop.wake();});
  await host.page.waitForFunction(()=>v.farming.crops.length===1);
  console.log('Alterações recebidas pelo anfitrião:',await host.page.evaluate(()=>window.lanChanges));
  check('Colheita do convidado atualiza o anfitrião sem recriar seu jogador',await host.page.evaluate(()=>v.player===window.beforeHarvest));
  await watchWorldUpdates(guest.page);
  await guest.page.evaluate(()=>{window.beforeHarvest=v.player;});
  await host.page.evaluate(()=>{v.player.x=848;v.player.y=720;v.player.facing={x:0,y:-1};v.player.update(0,v.movementBlocked,v.movementBlockedPoint,false,v.swimmingPoint);v.selectTool('hand');v.interact({x:26,y:21});});
  await host.page.waitForFunction(()=>v.farming.crops.length===0);
  await guest.page.waitForFunction(()=>v.farming.crops.length===0);
  console.log('Alterações recebidas pelo convidado:',await guest.page.evaluate(()=>window.lanChanges));
  check('Colheita do anfitrião atualiza o convidado sem recriar seu jogador',await guest.page.evaluate(()=>v.player===window.beforeHarvest));
  for(const {page} of [host,guest])await page.evaluate(()=>{
   v.state.villageProgress.vigor=0;v.persist();
   window.roomPositions=[];
   window.afterRainLan.subscribe(event=>{if(event.players)window.roomPositions=event.players.map(p=>p.pose?.area);});
  });
  const enterBedroom=page=>page.evaluate(async()=>{
   v.ui.closeModal();v.setPaused(false);
   const {validateSave}=await import('/src/systems/save.ts');
   const bed=v.home.data.furniture.find(piece=>piece.kind==='bed'),save=v.snapshotState();
   const position=[[-1,0],[2,0],[0,2],[1,2],[0,-1]].map(([dx,dy])=>({x:(bed.x+dx+.5)*32,y:(bed.y+dy+.5)*32,direction:'up'})).find(p=>v.home.bedNear({x:Math.floor(p.x/32),y:Math.floor(p.y/32)},1.1)&&validateSave({...save,homePosition:p}));
   if(!position)throw Error('Nenhuma posição válida ao lado da cama de QA.');
   v.enterHome(position);
  });
  await enterBedroom(host.page);
  await host.page.waitForFunction(()=>roomPositions.includes('Vale:inside')&&roomPositions.includes('Vale:outside'));
  await host.page.evaluate(()=>{
   const original=v.ui.toast.bind(v.ui);window.gameToasts=[];v.ui.toast=message=>{window.gameToasts.push(message);return original(message);};
   v.interactHome();
  });
  await host.page.locator('[data-sleep-confirm]').click();
  await host.page.waitForFunction(()=>gameToasts.some(message=>message.includes('dois jogadores precisam estar dentro')));
  check('Dormir é recusado enquanto o outro jogador está fora',await host.page.evaluate(()=>v.state.villageProgress.vigor===0));
  await enterBedroom(guest.page);
  await host.page.waitForFunction(()=>roomPositions.length===2&&roomPositions.every(area=>area==='Vale:inside'));
  await host.page.evaluate(()=>v.interactHome());
  await host.page.locator('[data-sleep-confirm]').click();
  for(const {page} of [host,guest])await page.waitForFunction(()=>v.state.villageProgress.vigor>=100&&v.state.time>=480&&v.state.time<490);
  check('Os dois acordam de manhã com o vigor recuperado',true);
  // Os commits atravessam a mesma ponte síncrona usada por todas as ações do jogo.
  const own=await host.page.evaluate(()=>window.afterRainLan.commit({save:{version:4},changes:[]})).catch(()=>null);
  // O pedido inválido acima deve ser rejeitado sem alterar a sessão.
  check('Ponte recusa rascunho inválido',own?.ok===false);
  await host.page.evaluate(()=>v.ui.closeModal());await guest.page.evaluate(()=>v.ui.closeModal());
  await host.page.screenshot({path:out+'/anfitriao.png'});await guest.page.screenshot({path:out+'/convidado.png'});
  check('Sem erros de execução',errors.length===0);
 }finally{
  fs.writeFileSync(out+'/resultado.json',JSON.stringify({checks,errors},null,2));for(const app of applications.reverse())await app.close().catch(()=>{});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
