// Duas instâncias reais do Electron com perfis de teste independentes.
const { _electron:electron }=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.QA_OUT||'/workspace/afterrain-preview53-qa/lan';fs.mkdirSync(out,{recursive:true});
const applications=[],checks=[],errors=[];
const check=(name,ok)=>{checks.push({name,ok:!!ok});console.log(ok?'PASS':'FAIL',name);assert.ok(ok,name);};
async function launch(name){
 const app=await electron.launch({executablePath:require('electron'),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',path.resolve(__dirname,'..')],env:{...process.env,DISPLAY:process.env.DISPLAY||':99',AFTER_RAIN_QA_USER_DATA:path.join(out,name+'-profile'),AFTER_RAIN_QA_URL:process.env.QA_URL||'http://127.0.0.1:5191'},timeout:120000});
 applications.push(app);const page=await app.firstWindow();page.setDefaultTimeout(180000);page.on('pageerror',e=>{errors.push(name+': '+e.message);console.log('ERROR',name,e.message);});
 await page.setViewportSize({width:960,height:640});await page.locator('#play-lan').waitFor();
 return{app,page};
}
(async()=>{
 try{
  const host=await launch('host');console.log('Anfitrião aberto');
  await host.page.locator('#play-lan').click();await host.page.locator('#lan-name').fill('Casa LAN');await host.page.locator('#lan-host').click();
  await host.page.waitForFunction(()=>document.querySelector('#ui')?.dataset.area==='property');
  const hosting=await host.page.evaluate(()=>window.afterRainLan.status());
  check('Anfitrião abre sala com endereço e código',hosting.ok&&hosting.session.role==='host'&&hosting.session.code.length===8);
  const guest=await launch('guest');console.log('Convidado aberto');
  await guest.page.locator('#play-lan').click();await guest.page.locator('#lan-name').fill('Amigo LAN');await guest.page.locator('#lan-address').fill('127.0.0.1:28765');await guest.page.locator('#lan-code').fill(hosting.session.code);await guest.page.locator('#lan-character').selectOption('farmer-male');await guest.page.locator('#lan-join').click();
  await guest.page.waitForFunction(()=>document.querySelector('#ui')?.dataset.area==='property');
  const joining=await guest.page.evaluate(()=>window.afterRainLan.status());check('Convidado entra com personagem próprio',joining.ok&&joining.session.save.profile.name==='Amigo LAN'&&joining.session.playerId!==hosting.session.playerId);
  // Os commits atravessam a mesma ponte síncrona usada por todas as ações do jogo.
  const own=await host.page.evaluate(()=>window.afterRainLan.commit({save:{version:4},changes:[]})).catch(()=>null);
  // O pedido inválido acima deve ser rejeitado sem alterar a sessão.
  check('Ponte recusa rascunho inválido',own?.ok===false);
  await host.page.screenshot({path:out+'/anfitriao.png'});await guest.page.screenshot({path:out+'/convidado.png'});
  check('Sem erros de execução',errors.length===0);
 }finally{
  fs.writeFileSync(out+'/resultado.json',JSON.stringify({checks,errors},null,2));for(const app of applications.reverse())await app.close().catch(()=>{});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
