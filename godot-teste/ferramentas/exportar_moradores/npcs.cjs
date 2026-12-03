// Exporta os atlas dos moradores (como o jogo publicado monta) e o tamanho/âncora em que aparecem.
const fs=require('node:fs'),path=require('node:path');const {start,goArea}=require('../extrair_cenarios/comum.cjs');
(async()=>{const out=process.argv[2];fs.mkdirSync(out,{recursive:true});const {b,page,errs}=await start();
await page.evaluate(async()=>{window.game=(await import(document.querySelector('script[src*="main.ts"]').src)).game;});
await goArea(page,'village');
const info=await page.evaluate(async()=>{
 const res={};
 for(const sc of game.scene.scenes){for(const o of sc.children?.list??[]){const k=o.texture?.key;if(!k||!/^village-npc-/.test(k))continue;const id=k.replace('village-npc-','');
  if(res[id])continue;const f=o.frame;res[id]={key:k,frameW:f.cutWidth,frameH:f.cutHeight,displayW:o.displayWidth,displayH:o.displayHeight,originY:o.originY,scale:o.scaleX};}}
 const ids=['augusto','bento','rosa','tobias','amelia','nilo','celina','damiao','icaro','helena'];
 const out={};
 for(const id of ids){const key='village-npc-'+id;const tex=game.textures.get(key);if(!tex||tex.key==='__MISSING')continue;const src=tex.getSourceImage();
  const c=document.createElement('canvas');c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);
  const frames=tex.getFrameNames();const f0=tex.get(frames[0]);
  out[id]={png:c.toDataURL('image/png'),w:src.width,h:src.height,frames:frames.length,frameW:f0.cutWidth,frameH:f0.cutHeight,live:res[id]??null};}
 return out;});
const meta={};for(const [id,v] of Object.entries(info)){fs.writeFileSync(path.join(out,id+'.png'),Buffer.from(v.png.split(',')[1],'base64'));delete v.png;meta[id]=v;}
fs.writeFileSync(path.join(out,'npcs.json'),JSON.stringify(meta,null,1));console.log(JSON.stringify(meta));console.log(errs.slice(0,3));await b.close();})().catch(e=>{console.error(e);process.exit(1)});
