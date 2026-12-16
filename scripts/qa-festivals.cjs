// QA no Chromium: cenas reais, sprites, luzes, quatro concursos e limites de horário.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const out=process.env.QA_OUT||'/workspace/afterrain-preview53-qa/festivals';
const url=process.env.QA_URL||'http://127.0.0.1:5190';
const festivals=[
 {id:'seed-fair',day:14,time:660,scene:'Vila',area:'village',host:'rosa',item:'daisy',amount:3,coins:200,stalls:['seeds','flowers','pots']},
 {id:'harvest-festival',day:77,time:660,scene:'Vila',area:'village',host:'augusto',item:'wheat',amount:5,coins:400,stalls:['pumpkins','fruit','grain']},
 {id:'lantern-night',day:105,time:1200,scene:'Vila',area:'village',host:'helena',item:'homemadeBread',amount:1,coins:150,stalls:['lanterns','gifts','tea']},
 {id:'beach-party',day:42,time:1200,scene:'Costa',area:'coast',host:'damiao',item:'crab',amount:3,coins:300},
];
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const results=[];
 const context=await browser.newContext({viewport:{width:1280,height:900}}),page=await context.newPage();page.setDefaultTimeout(180000);
 try{for(const f of festivals.filter(f=>!process.env.QA_FESTIVAL||f.id===process.env.QA_FESTIVAL)){

  const errors=[],checks=[],requests=[];const error=e=>errors.push(e.message),response=r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());},request=r=>{if(r.url().includes('/festivals/'))requests.push(r.url());};page.on('pageerror',error);page.on('response',response);page.on('request',request);
  const check=(name,value)=>{checks.push({name,ok:!!value});console.log(value?'PASS':'FAIL',f.id,name);assert.ok(value,`${f.id}: ${name}`);};
  try{
   if(page.url()==='about:blank'){await page.goto(url);await page.locator('#new-game').waitFor();}
   await page.evaluate(async f=>{
    window.game=(await import(document.querySelector('script[src*="main.ts"]').src)).game;
    const v=game.scene.getScene('Vale');await v.prepareWorld();
    const {createNewSave}=await import('/src/systems/save.ts'),{createCharacterProfile}=await import('/src/data/characters.ts');
    const save=createNewSave(createCharacterProfile('Festivais'));
    save.damiaoIntroduction=true;save.day=f.day;save.time=f.area==='coast'?899:f.time;save.activeArea=f.area;save.inventory[f.item]=f.amount;
    save.villageEconomy.coins=100;save.festivalDone={};save.villagePosition={x:1472,y:1350};save.coastPosition={x:1500,y:1780};
    const {Inventory}=await import('/src/systems/inventory.ts');v.state=structuredClone(save);v.inventory=new Inventory(v.state.inventory);
    const ui=v.ui;game.scene.sleep('Vale');game.scene.stop('Vila');game.scene.stop('Costa');game.scene.start(f.scene,{save,ui,onReturn:()=>{}});
   },f);
   await page.waitForFunction(f=>document.querySelector('#ui')?.dataset.area===f.area&&game.scene.getScene(f.scene).player,f);
   await page.evaluate(f=>{window.s=game.scene.getScene(f.scene);s.setPaused(true);s.cameras.main.stopFollow().setZoom(f.area==='coast'?2.5:1.6).centerOn(f.area==='coast'?1500:1472,f.area==='coast'?1640:1190);},f);
   if(f.area==='coast'){check('antes das 15h não carrega arte nem cria fogueira',await page.evaluate(()=>!s.outings.fire)&&requests.length===0);await page.evaluate(()=>{s.state.time=900;s.outings.update(0,16);});}
   await page.waitForFunction(f=>f.area==='coast'?s.outings?.fire?.length===1&&[...s.outings.workers.values()].filter(w=>w.sprite.visible).length===10:f.stalls.every(a=>s.children.list.some(o=>o.texture?.key==='festival-stall-'+a)),f);
   if(f.area==='coast')await page.evaluate(()=>{s.state.time=1200;s.daylight.update(1200,false,s.state.day);});
   const art=await page.evaluate(f=>{
    const objects=s.children.list.filter(o=>o.texture?.key?.startsWith('festival-'));
    const host=f.area==='coast'?s.outings.workers.get(f.host).sprite:s.villagers.find(v=>v.data.id===f.host).sprite;
    return {textures:objects.map(o=>o.texture.key),lights:objects.filter(o=>o.visible&&o.getData?.('fixture-light')).length,
     host:{x:host.x,y:host.y},invalid:objects.some(o=>!Number.isFinite(o.scaleX)||o.width===0),blocked:s.movementBlockedPoint(host.x,host.y+32)};
   },f);
   check('sprites prontos e anfitrião acessível',!art.invalid&&!art.blocked);
   if(f.id==='lantern-night')check('lanternas com fontes de luz quente',art.lights>=6);
   if(f.area==='coast'){
    const animation=await page.evaluate(()=>{const sprite=s.outings.fire.list[0],anim=sprite.anims.currentAnim,frames=[];for(let i=0;i<4;i++){frames.push(sprite.frame.name);sprite.anims.nextFrame();}return{frames,playing:sprite.anims.isPlaying,rate:anim.frameRate,repeat:anim.repeat};});
    check('quatro quadros carregados e animação contínua a 8 fps',new Set(animation.frames).size===4&&animation.playing&&animation.rate===8&&animation.repeat===-1);
    check('conchas e cesto ao redor da fogueira',art.textures.includes('festival-shell-crate')&&art.textures.includes('festival-beach-basket'));
   }
   if(f.area==='village')await page.evaluate(()=>s.cameras.main.stopFollow().setZoom(1).centerOn(1472,1150));
   await page.screenshot({path:out+'/'+f.id+'.png'});
   await page.evaluate(f=>{
    const host=f.area==='coast'?s.outings.workers.get(f.host).sprite:s.villagers.find(v=>v.data.id===f.host).sprite;
    s.player.x=host.x;s.player.y=host.y+32;s.player.update(0,()=>false,()=>false,false);s.updateHUD();s.setPaused(false);
   },f);
   await page.keyboard.press('e');await page.locator(`.village-layer[data-npc="${f.host}"]:not([hidden])`).waitFor();
   if(f.host==='damiao')check('anfitrião identificado como Wener',(await page.locator('.village-layer:not([hidden])').innerText()).includes('Wener'));
   const button=page.locator('[data-village-dialogue-next]');
   for(let i=0;i<12&&!/Participar:/.test(await button.innerText());i++)await button.click();
   check('concurso disponível na conversa',/Participar:/.test(await button.innerText()));await button.click();
   check('prêmio e entrega preservados',await page.evaluate(f=>s.state.festivalDone?.[f.id]===1&&s.state.villageEconomy.coins===100+f.coins&&s.state.inventory[f.item]===0,f));
   await page.screenshot({path:out+'/'+f.id+'-premio.png'});await page.keyboard.press('Escape');await page.evaluate(()=>s.setPaused(true));
   check('repetir concurso não duplica prêmio',await page.evaluate(async f=>{
    const {enterFestivalContest,FESTIVALS}=await import('/src/systems/festivals.ts'),{createSocialRuntime}=await import('/src/systems/npc-social.ts');
    const rt=createSocialRuntime(()=>s.snapshotState(),()=>true,()=>s.state),before=s.state.villageEconomy.coins;
    return !enterFestivalContest(rt,FESTIVALS.find(x=>x.id===f.id)).ok&&s.state.villageEconomy.coins===before;
   },f));
   if(f.area==='coast'){
    await page.evaluate(()=>{s.state.time=1260;s.outings.update(0,16);});
    check('festa e moradores encerram às 21h',await page.evaluate(()=>!s.outings.fire.visible&&s.outings.props.every(o=>!o.visible)&&[...s.outings.workers.values()].every(w=>!w.sprite.visible)));
   }else{
    const transition=await page.evaluate(()=>{s.festivalDecor.update(s.state.day,true);const cleared=s.festivalDecor.items.length===0;s.festivalDecor.update(s.state.day,false);return {cleared,stalls:s.children.list.filter(o=>o.texture?.key?.startsWith('festival-stall-')).length};});
    check('decoração sai ao entrar no interior',transition.cleared);check('decoração retorna uma vez ao sair',transition.stalls===3);
   }
   check('sem erros ou arquivos ausentes',errors.length===0);results.push({festival:f.id,art,checks,requests:requests.length,errors,ok:true});
  }catch(e){await page.screenshot({path:out+'/'+f.id+'-falha.png'}).catch(()=>{});results.push({festival:f.id,ok:false,error:String(e),checks,errors});throw e;}
  finally{page.off('pageerror',error);page.off('response',response);page.off('request',request);fs.writeFileSync(out+'/resultado.json',JSON.stringify(results,null,2));}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
