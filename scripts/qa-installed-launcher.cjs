// Executado somente pelo job Windows, sobre o aplicativo instalado pelo NSIS.
const {_electron:electron}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const mode=process.argv[2],exe=process.env.QA_INSTALLED_EXE,out=process.env.QA_OUT;
if(process.env.GITHUB_ACTIONS!=='true'||process.platform!=='win32'||!exe||!out||!['before','after'].includes(mode))throw Error('Este teste exige um runner Windows descartável, modo before/after, QA_INSTALLED_EXE e QA_OUT.');
fs.mkdirSync(out,{recursive:true});
const checks=[],errors=[],check=(name,condition)=>{assert.ok(condition,name);checks.push(name);console.log('PASS',name);};
(async()=>{
 const app=await electron.launch({executablePath:exe,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout:120000});
 try{
  const page=await app.firstWindow();page.setDefaultTimeout(180000);page.on('pageerror',error=>errors.push(error.message));
  const userData=await app.evaluate(({app})=>app.getPath('userData'));
  const marker=path.join(userData,'lan','qa-preservar.json');
  const raw=fs.readFileSync(path.join(out,'save-anterior.json'),'utf8');
  if(mode==='before'){
   const previous=process.env.QA_PREVIOUS_VERSION||'0.10.0-preview.53';
   if(previous==='0.10.0-preview.57'){
    await page.locator('#launcher-play').waitFor();
    check('Launcher anterior instalado na versão correta',(await page.locator('#version').innerText()).includes(previous));
    await page.locator('#launcher-play').click();
   }
   await page.locator('#play-lan').waitFor();
   await page.evaluate(value=>{localStorage.setItem('depois-da-chuva-v1',value);localStorage.setItem('depois-da-chuva-v1-backup',value);localStorage.setItem('after-rain-active-save-slot','legacy');},raw);
   fs.mkdirSync(path.dirname(marker),{recursive:true});fs.writeFileSync(marker,'{"preservar":"dados da sala"}');
   await page.reload();await page.locator('#continue-game').waitFor();
   check('Versão anterior instalada reconhece a partida de teste',await page.locator('#continue-game').isVisible());
  }else{
   await page.locator('#launcher-play').waitFor();
   const expected=require('../package.json').version;
   check('Instalador novo abre o launcher na versão correta',(await page.locator('#version').innerText()).includes(expected));
   check('Dados da sala preservados pelo instalador',fs.readFileSync(marker,'utf8')==='{"preservar":"dados da sala"}');
   const deadline=Date.now()+60000;
   let status;
   do {
    status=await page.evaluate(()=>window.afterRainLauncher.status());
    if(!['checking','idle'].includes(status.phase))break;
    await new Promise(resolve=>setTimeout(resolve,250));
   }while(Date.now()<deadline);
   console.log('Estado da consulta:',JSON.stringify(status));
   let diagnostic;
   if(status.phase==='error') {
    diagnostic=await app.evaluate(async({net})=>{
     try {
      const response=await net.fetch('https://api.github.com/repos/juniorangel2000-commits/Junior/releases?per_page=100');
      return {status:response.status,remaining:response.headers.get('x-ratelimit-remaining'),body:(await response.text()).slice(0,400)};
     }catch(error){return {error:error.message};}
    });
    console.log('Diagnóstico da consulta:',JSON.stringify(diagnostic));
   }
   fs.writeFileSync(path.join(out,'consulta-windows.json'),JSON.stringify({status,diagnostic},null,2));
   if(status.phase==='error'&&[403,429].includes(diagnostic?.status)&&diagnostic.remaining==='0') {
    check('Launcher trata limite da API do GitHub mantendo o jogo disponível',await page.locator('#launcher-play').isEnabled());
   }else check('Consulta pública de atualização funciona no Windows',['current','available'].includes(status.phase));
   check('Jogar habilitado após consulta',await page.locator('#launcher-play').isEnabled());
   await page.screenshot({path:path.join(out,'launcher-instalado.png')});
   await page.locator('#launcher-play').click();await page.locator('#play-lan').waitFor();
   check('Menu do jogo abre na origem original',new URL(page.url()).protocol==='chuva:');
   const saved=await page.evaluate(()=>({main:localStorage.getItem('depois-da-chuva-v1'),backup:localStorage.getItem('depois-da-chuva-v1-backup')}));
   check('Save e backup preservados byte a byte',saved.main===raw&&saved.backup===raw);
   check('Partida anterior pode ser continuada',await page.locator('#continue-game').isVisible());
   const blocked=await page.evaluate(async()=>{try{await window.afterRainLauncher.install();return false;}catch{return true;}});
   check('Instalação bloqueada depois de abrir o jogo',blocked);
   await page.locator('#continue-game').click();
   await page.waitForFunction(()=>document.querySelector('#ui')?.dataset.area==='property');
   const continued=await page.evaluate(()=>JSON.parse(localStorage.getItem('depois-da-chuva-v1')));
   check('Progresso anterior permanece após continuar',continued.profile.name==='Instalação QA'&&continued.inventory.wood===17&&continued.villageEconomy.coins===777&&continued.damiaoIntroduction===true);
   await page.screenshot({path:path.join(out,'partida-preservada.png')});
   if(['0.10.0-preview.57','0.10.0-preview.58'].includes(expected)){
    await page.locator('.toolbar-handle').click();
    await page.locator('[data-toolbar-action="wiki"]').click();
    const frame=page.frameLocator('.wiki-panel iframe');
    await frame.locator('#portal').waitFor({state:'visible'});
    check('Almanaque local abre no Electron Windows',await frame.locator('.portal-grid a').count()===18);
    await frame.locator('#toc a[href="#atlas"]').click();
    await frame.locator('#atlas').waitFor({state:'visible'});
    check('Atlas local possui 13 regiões',await frame.locator('#atlas-pins a').count()===13);
    await page.screenshot({path:path.join(out,'almanaque-windows.png')});
    await page.locator('.wiki-close').click();
    check('Almanaque fecha na mesma partida',await page.locator('.wiki-panel').count()===0);
   }
  }
  check('Sem erros de execução',errors.length===0);
 }finally{
  fs.writeFileSync(path.join(out,mode+'-resultado.json'),JSON.stringify({mode,checks,errors},null,2));
  await app.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
