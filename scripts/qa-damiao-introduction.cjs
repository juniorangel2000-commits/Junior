// QA focado: conversa real do pescador, transação da primeira vara e recarga do save.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const out=process.env.QA_OUT||'/workspace/afterrain-preview53-qa/wener';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:960}});page.setDefaultTimeout(180000);const checks=[],errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message);});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 const check=(name,value)=>{console.log(name,value);checks.push({name,value});assert.ok(value,name);};
 // Carrega os mesmos assets do jogo, mas evita construir a propriedade e a estrada em cada recarga.
 const enterLake=async reload=>{
  console.log(reload?'Retomando save no lago':'Preparando partida nova no lago');
  await page.evaluate(async reload=>{
   window.game=(await import(document.querySelector('script[src*="main.ts"]').src)).game;
   const v=game.scene.getScene('Vale');await v.prepareWorld();
   const {createNewSave,loadSave}=await import('/src/systems/save.ts'),{createCharacterProfile}=await import('/src/data/characters.ts');
   const save=reload?loadSave():createNewSave(createCharacterProfile('Primeira vara'));
   if(!save)throw Error('Save ausente após recarregar');
   save.activeArea='fishingLake';
   const {Inventory}=await import('/src/systems/inventory.ts');v.state=structuredClone(save);v.inventory=new Inventory(v.state.inventory);
   const ui=v.ui;game.scene.sleep('Vale');game.scene.start('Lago',{save,ui,onReturn:()=>{}});
  },reload);
  await page.waitForFunction(()=>document.querySelector('#ui')?.dataset.area==='fishingLake'&&game.scene.getScene('Lago').player);
  await page.evaluate(()=>{window.lake=game.scene.getScene('Lago');lake.setPaused(true);lake.cameras.main.stopFollow().setZoom(1.65).centerOn(84*32,27*32);});
  console.log('Lago pronto');
 };
 const open=async()=>{
  await page.evaluate(()=>{lake.setPaused(true);lake.player.x=lake.fisher.sprite.x;lake.player.y=lake.fisher.sprite.y+32;lake.player.update(0,lake.movementBlockedTile,lake.movementBlockedPoint,false,lake.swimmingPoint);lake.updateHUD();lake.setPaused(false);});
  await page.keyboard.press('e');await page.locator('.village-layer[data-npc="damiao"]:not([hidden])').waitFor();
 };
 const finishLines=async()=>{for(let i=0;i<12&&/Continuar/.test(await page.locator('[data-village-dialogue-next]').innerText());i++)await page.locator('[data-village-dialogue-next]').click();};
 try{
  await page.goto(process.env.QA_URL||'http://127.0.0.1:5191');await page.locator('#new-game').waitFor();await enterLake(false);
  check('Nova partida começa sem vara e com a vila bloqueada',await page.evaluate(async()=>{const {villageAccessUnlocked}=await import('/src/systems/village-introduction.ts');return lake.state.damiaoIntroduction===false&&lake.state.inventory.fishingRod===0&&!villageAccessUnlocked(lake.state);}));
  await open();check('O painel mostra Wener e preserva o identificador damiao',await page.locator('#village-npc-name').innerText()==='Wener');
  check('Primeira conversa não oferece compra nem serviços antes do presente',await page.locator('[data-village-tab="buy"]').count()===0&&await page.locator('[data-village-tab="services"]').count()===0);
  await page.locator('[data-village-dialogue-next]').click();check('Wener explica o acesso à vila',/vila à direita da sua propriedade/.test(await page.locator('.village-dialogue-text').innerText()));
  await page.locator('[data-village-dialogue-next]').click();check('A fala exata aparece antes da entrega',await page.locator('.village-dialogue-text').innerText()==='Quer pegar na minha vara?'&&await page.evaluate(()=>lake.state.damiaoIntroduction===false&&lake.state.inventory.fishingRod===0)&&await page.getByRole('button',{name:'Receber vara de pesca',exact:true}).count()===0);
  await page.screenshot({path:out+'/wener-fala-antes-da-entrega.png'});
  await page.locator('[data-village-dialogue-next]').click();await page.getByRole('button',{name:'Receber vara de pesca',exact:true}).waitFor();await page.keyboard.press('Escape');
  check('Sair na última fala sem receber mantém a vila bloqueada',await page.evaluate(()=>lake.state.damiaoIntroduction===false&&lake.state.inventory.fishingRod===0));
  await open();await finishLines();await page.getByRole('button',{name:'Receber vara de pesca',exact:true}).click();
  check('Presente e desbloqueio são salvos juntos sem cobrar Coroas',await page.evaluate(async()=>{const {loadSave}=await import('/src/systems/save.ts'),s=loadSave();return s.damiaoIntroduction===true&&s.inventory.fishingRod===1&&s.villageEconomy.coins===100&&lake.state.inventory.fishingRod===1;}));
  await page.screenshot({path:out+'/primeira-vara-recebida.png'});await page.keyboard.press('Escape');
  await open();await finishLines();check('Uma nova conversa inteira não oferece outra vara',await page.getByRole('button',{name:'Receber vara de pesca',exact:true}).count()===0&&await page.evaluate(()=>lake.state.inventory.fishingRod===1));await page.keyboard.press('Escape');
  await page.evaluate(()=>lake.persist());console.log('Recarregando navegador');await page.reload();await page.locator('#new-game').waitFor();await enterLake(true);
  check('Recarregar conserva uma única vara e a vila liberada',await page.evaluate(()=>lake.state.damiaoIntroduction===true&&lake.state.inventory.fishingRod===1));
  await open();check('Após recarregar Wener não repete a apresentação',await page.locator('#village-npc-name').innerText()==='Wener'&&!/Sou Wener/.test(await page.locator('.village-dialogue-text').innerText()));
  await finishLines();check('Após recarregar a conversa não repete o presente',await page.getByRole('button',{name:'Receber vara de pesca',exact:true}).count()===0&&await page.evaluate(()=>lake.state.inventory.fishingRod===1));
  await page.screenshot({path:out+'/wener-apos-recarregar.png'});check('Sem erros de execução ou arquivos ausentes',errors.length===0);
 }catch(e){console.error(e);await page.screenshot({path:out+'/falha.png',timeout:15000}).catch(()=>{});throw e;}finally{fs.writeFileSync(out+'/resultado.json',JSON.stringify({checks,errors},null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
