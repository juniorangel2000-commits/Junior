// Um único catálogo gerado: o jogo distribui a Wiki e seus recursos locais.
import {cpSync,existsSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,rmSync,statSync,writeFileSync,createReadStream} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,extname,sep} from 'node:path';

const repo='https://github.com/juniorangel2000-commits/Junior';
const references={
  [repo+'/blob/main/docs/COMO-JOGAR-EM-REDE.md']:['rede','Como jogar em rede','docs/COMO-JOGAR-EM-REDE.md'],
  [repo+'/blob/main/docs/ATUALIZACOES.md']:['atualizacoes','Guia de atualizações','docs/ATUALIZACOES.md'],
  [repo+'/blob/main/docs/PASSAGEM.md']:['registro','Registro técnico e testes','docs/PASSAGEM.md'],
  [repo+'/releases']:['versoes','Histórico local de versões',null],
};
const escapeHtml=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; font-src \'self\' data:; connect-src \'none\'; form-action \'none\'; object-src \'none\'; base-uri \'none\'">';
function referencePage(title,source){
  // Seguro e legível mesmo quando uma nota inclui código, marcação ou URLs externas.
  const body=source.split(/\r?\n/).map(line=>{
    const heading=/^(#{1,4})\s+(.+)$/.exec(line);
    return heading?`<h${heading[1].length+1}>${escapeHtml(heading[2])}</h${heading[1].length+1}>`:line.trim()?`<p>${escapeHtml(line)}</p>`:'';
  }).join('\n');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${csp}<title>${title}</title><style>body{margin:0;background:#263e35;color:#513c26;font:16px/1.65 system-ui}main{max-width:880px;margin:16px auto;padding:clamp(12px,4vw,36px);background:#f5e6c5;border:6px solid #87552f;box-shadow:inset 0 0 0 2px #b58d56;overflow-wrap:anywhere}h1,h2,h3,h4,h5{font-family:Georgia,serif;line-height:1.2}p{margin:6px 0}a{color:#405b31}header{padding-bottom:12px;border-bottom:1px solid #b58d56}small{display:block;color:#775b34}</style></head><body><main><header><a href="../almanaque.html#versoes">← Almanaque</a><h1>${title}</h1><small>Documento local da versão instalada. Não consulta o GitHub.</small></header>${body}</main></body></html>`;
}

export function packageAlmanaque(root,destination){
  const wiki=join(destination,'wiki');
  mkdirSync(wiki,{recursive:true});
  for(const dir of ['sprites','itens']){
    rmSync(join(wiki,dir),{recursive:true,force:true});
    cpSync(join(root,'docs/wiki',dir),join(wiki,dir),{recursive:true});
  }
  const referenceDir=join(wiki,'referencias');
  mkdirSync(referenceDir,{recursive:true});
  let html=readFileSync(join(root,'docs/wiki/almanaque.html'),'utf8');
  for(const [url,[slug,title,source]] of Object.entries(references)){
    const notesDir=join(root,'docs/cenarios');
    const content=source?readFileSync(join(root,source),'utf8'):
      readdirSync(notesDir).filter(name=>/^NOTAS-0\.10\.0-preview\.\d+\.md$/.test(name))
        .sort((a,b)=>Number(b.match(/preview\.(\d+)/)[1])-Number(a.match(/preview\.(\d+)/)[1]))
        .map(name=>readFileSync(join(notesDir,name),'utf8')).join('\n\n');
    writeFileSync(join(referenceDir,slug+'.html'),referencePage(title,content),'utf8');
    html=html.replaceAll(`href="${url}"`,`href="referencias/${slug}.html"`);
  }
  // O mapa em alta resolução fica no próprio painel, nunca em outra janela.
  html=html.replaceAll('target="_blank"','target="_self"').replace('<head>','<head>'+csp);
  writeFileSync(join(wiki,'almanaque.html'),html,'utf8');
  for(const name of readdirSync(join(wiki,'itens')).filter(name=>name.endsWith('.html'))){
    const file=join(wiki,'itens',name);
    writeFileSync(file,readFileSync(file,'utf8').replace('<head>','<head>'+csp),'utf8');
  }
  mkdirSync(join(destination,'cenarios'),{recursive:true});
  cpSync(join(root,'docs/cenarios/mapa-do-vale.jpg'),join(destination,'cenarios/mapa-do-vale.jpg'));
}

const mime={'.html':'text/html; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.gif':'image/gif'};
export function localAlmanaqueFile(root,rawUrl){
  let pathname;
  try{pathname=decodeURIComponent(new URL(rawUrl,'http://localhost').pathname);}catch{return null;}
  if(!/^\/(wiki\/(?:almanaque\.html|(?:itens|sprites|referencias)\/[^/]+)|cenarios\/mapa-do-vale\.jpg)$/.test(pathname))return null;
  const file=resolve(root,'.'+pathname);
  return file.startsWith(resolve(root)+sep)&&existsSync(file)&&statSync(file).isFile()?file:null;
}
export function almanaquePlugin(){
  let root;
  return {name:'after-rain-almanaque',
    configResolved(config){root=config.root;},
    configureServer(server){
      const stage=mkdtempSync(join(tmpdir(),'after-rain-almanaque-'));
      packageAlmanaque(root,stage);
      server.httpServer?.once('close',()=>rmSync(stage,{recursive:true,force:true}));
      server.middlewares.use((req,res,next)=>{
        if(req.method!=='GET'&&req.method!=='HEAD')return next();
        const file=localAlmanaqueFile(stage,req.url||'/');
        if(!file)return next();
        res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
        if(req.method==='HEAD')return res.end();
        createReadStream(file).pipe(res);
      });
    },
    writeBundle(options){packageAlmanaque(root,resolve(root,options.dir||'dist'));},
  };
}
