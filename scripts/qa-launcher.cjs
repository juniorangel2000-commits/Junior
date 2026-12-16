// Launcher nativo, consulta pública real e abertura da distribuição sem instalar nada.
const {_electron:electron}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {X509Certificate,createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=process.env.QA_OUT||'/workspace/afterrain-preview54-qa/launcher';
fs.mkdirSync(out,{recursive:true});
// Opcional: confiar apenas na chave da CA do proxy de QA, sem desativar TLS.
const tlsArgs=process.env.QA_TLS_CA_FILE?['--ignore-certificate-errors-spki-list='+createHash('sha256').update(new X509Certificate(fs.readFileSync(process.env.QA_TLS_CA_FILE)).publicKey.export({type:'spki',format:'der'})).digest('base64')]:[];
(async()=>{
 const app=await electron.launch({executablePath:require('electron'),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',...tlsArgs,root],env:{...process.env,DISPLAY:process.env.DISPLAY||':99',AFTER_RAIN_QA_USER_DATA:path.join(out,'profile'),AFTER_RAIN_QA_URL:''},timeout:120000});
 const checks=[],errors=[];
 const check=(name,value)=>{assert.ok(value,name);checks.push(name);console.log('PASS',name);};
 try{
  const p=await app.firstWindow();p.setDefaultTimeout(180000);p.on('pageerror',e=>errors.push(e.message));
  await p.locator('#launcher-play').waitFor();
  await p.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('desenvolvimento'));
  check('Launcher abre com Jogar disponível sem rede',await p.locator('#launcher-play').isEnabled());
  check('Versão instalada visível',/0\.10\.0/.test(await p.locator('#version').innerText()));
  check('Instalação não aparece antes de um download verificado',!await p.locator('#launcher-install').isVisible());
  check('Renderer sem acesso ao Node',await p.evaluate(()=>typeof require==='undefined'));
  await p.screenshot({path:path.join(out,'launcher.png')});
  const remote=await app.evaluate(async({app,net})=>{
   const load=process.getBuiltinModule('module').createRequire(app.getAppPath()+'/package.json');
   const {createUpdater}=load('./desktop/updater.cjs');
   const updater=createUpdater({version:'0.10.0-preview.52',directory:app.getPath('temp')+'/afterrain-launcher-check',platform:'win32',enabled:true,fetch:(url,options)=>net.fetch(url,options)});
   return updater.check();
  });
  console.log('Consulta pública:',remote.phase,remote.availableVersion||remote.message);
  if(remote.phase==='error') console.log('Diagnóstico HTTP:',await app.evaluate(async({net})=>{
   try {const result=await net.fetch('https://api.github.com/repos/juniorangel2000-commits/Junior/releases?per_page=100');return {status:result.status,bytes:(await result.text()).length};}
   catch(error){return {error:error.message};}
  }));
  check('Consulta real encontra uma release Windows mais nova',remote.phase==='available'&&remote.availableVersion!=='0.10.0-preview.52');
  await p.locator('#launcher-check').click();
  check('Jogar continua disponível após nova consulta',await p.locator('#launcher-play').isEnabled());
  await p.locator('#launcher-play').click();await p.locator('#play-lan').waitFor();
  check('Jogar abre o menu com acesso ao cooperativo',new URL(p.url()).protocol==='chuva:');
  const blocked=await p.evaluate(async()=>{try{await window.afterRainLauncher.install();return false;}catch{return true;}});
  check('Atualização bloqueada após entrar no jogo',blocked);
  await p.screenshot({path:path.join(out,'menu-do-jogo.png')});
  check('Nenhum erro de execução',errors.length===0);
 }finally{fs.writeFileSync(path.join(out,'resultado.json'),JSON.stringify({checks,errors},null,2));await app.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
