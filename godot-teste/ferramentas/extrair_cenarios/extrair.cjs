// Exporta um cenário do After Rain (Phaser) para o protótipo Godot:
// chão (imagem), objetos (arte + posição + profundidade), bloqueio e água (grade de 16 px).
// Uso: node extrair.cjs <area> <pasta-saida>
const fs=require('node:fs'),path=require('node:path');
const {start,goArea}=require('./comum.cjs');
(async()=>{
const [area,outRoot]=process.argv.slice(2);const out=path.join(outRoot,area);fs.mkdirSync(path.join(out,'arte'),{recursive:true});
const {b,page,errs}=await start();
await page.evaluate(async()=>{window.game=(await import(document.querySelector('script[src*="main.ts"]').src)).game;});
if(area!=='property')await goArea(page,area);
await page.evaluate(()=>{for(const s of game.scene.scenes)if(s.scene.isActive()&&s.scene.key!=='Vale'||s.scene.key==='Vale')s.time&&(s.time.paused=true);});
const meta=await page.evaluate(()=>{
 const sc=game.scene.scenes.filter(s=>s.scene.isActive()&&s.scene.key!=='Vale').sort((a,b)=>b.children.list.length-a.children.list.length)[0]??game.scene.getScene('Vale');
 window.__sc=sc;const cam=sc.cameras.main;const W=cam._bounds.width,H=cam._bounds.height;
 const player=sc.player?.sprite;
 const GROUND=-60;
 const ground=[],objs=[],skip={};
 for(const o of sc.children.list){
  if(!o.visible||o.alpha<=0.01||o.scrollFactorX===0||o===player)continue;
  const key=o.texture?.key??'';
  if(o.depth<=GROUND&&o.type!=='Sprite'&&o.type!=='Graphics'&&o.type!=='Container'){ground.push(o);continue;}
  // Cercas, porteiras e poço são Sprites na V51 (animação de abrir/girar): entram no quadro atual.
  const staticSprite=o.type==='Sprite'&&/^(fence-|gate-|property-well)/.test(key);
  if((o.type!=='Image'&&!staticSprite)||!key||/^(solar-silhouette|__WHITE|__DEFAULT|__MISSING|ambient)/.test(key)){skip[o.type+':'+key.replace(/[:|].*/,'')]=(skip[o.type+':'+key.replace(/[:|].*/,'')]||0)+1;continue;}
  const f=o.frame;
  const decal=o.depth<0;const anim=o.getData?.('lake-cascade-flow')?'cascade':null;
  objs.push({decal,anim,tex:key,frame:f.name,x:o.x,y:o.y,ox:o.originX,oy:o.originY,w:o.displayWidth,h:o.displayHeight,flipX:o.flipX,flipY:o.flipY,rot:o.rotation,alpha:o.alpha,depth:o.depth,tint:o.isTinted?o.tintTopLeft:null});
 }
 window.__ground=ground;window.__objs=objs;
 return {scene:sc.scene.key,W,H,objs:objs.length,ground:ground.map(o=>o.type+':'+(o.texture?.key??'')+'@'+o.depth),skip};
});
console.log(JSON.stringify({...meta,objs:meta.objs},null,0).slice(0,2000));
// Chão em blocos de 1024 px (evita texturas enormes no navegador).
const tiles=[];
for(let y=0;y<meta.H;y+=1024)for(let x=0;x<meta.W;x+=1024){
 const url=await page.evaluate(async([x,y])=>{const sc=window.__sc;const w=Math.min(1024,sc.cameras.main._bounds.width-x),h=Math.min(1024,sc.cameras.main._bounds.height-y);
  const rt=sc.make.renderTexture({width:w,height:h},false);rt.camera.setScroll(x,y);const list=[...window.__ground].sort((a,b)=>a.depth-b.depth);rt.draw(list);
  return await new Promise(r=>rt.snapshot(img=>{const u=img.src;rt.destroy();r(u);}));},[x,y]);
 const file=`chao-${x}-${y}.png`;fs.writeFileSync(path.join(out,file),Buffer.from(url.split(',')[1],'base64'));tiles.push({x,y,file});
}
// Arte dos objetos: um PNG por textura+quadro.
const arts=await page.evaluate(()=>{const seen={};for(const o of window.__objs){const id=o.tex+'|'+o.frame;if(seen[id])continue;
 const tex=game.textures.get(o.tex),f=tex.get(o.frame);const c=document.createElement('canvas');c.width=f.cutWidth;c.height=f.cutHeight;const g=c.getContext('2d');
 g.drawImage(f.source.image,f.cutX,f.cutY,f.cutWidth,f.cutHeight,0,0,f.cutWidth,f.cutHeight);seen[id]=c.toDataURL('image/png');}return seen;});
// Cachoeira do Lago: a água caindo é desenhada por código (CascadeFlow); grava 32 quadros de
// um ciclo (512 px de material a 190 px/s ≈ 2,69 s) numa tira horizontal.
const cascade=await page.evaluate(()=>{const sc=window.__sc;let anim=null;const isAnim=v=>v&&typeof v==='object'&&v.cascade&&v.fall&&v.output;
 const seen=new Set();const queue=[[sc,0]];while(queue.length&&!anim){const [obj,depth]=queue.shift();if(!obj||typeof obj!=='object'||seen.has(obj))continue;seen.add(obj);
  for(const k of Object.keys(obj)){let v;try{v=obj[k];}catch{continue;}if(isAnim(v)){anim=v;break;}if(depth<3&&v&&typeof v==='object'&&!Array.isArray(v)&&!(v instanceof HTMLElement)&&k!=='sys'&&k!=='game'&&k!=='children'&&k!=='textures')queue.push([v,depth+1]);}}
 if(!anim)return null;const {width,height}=anim.cascade;const N=32,period=512/190*1000;const c=document.createElement('canvas');c.width=width*N;c.height=height;const g=c.getContext('2d');const img=g.createImageData(width,height);
 for(let i=0;i<N;i++){anim.cascade.update(i*period/N);img.data.set(anim.cascade.pixels);g.putImageData(img,i*width,0);}
 return {url:c.toDataURL('image/png'),frames:N,fps:N/(period/1000),key:anim.fallKey};});
// Canteiros preparados da V51 (farming-art.ts): 16 formatos × 4 variações, seco e molhado.
if(area==='property'){const url=await page.evaluate(()=>{const T=32;const sc=window.__sc;
 const noise=(x,y,seed)=>{const n=Math.imul(x+seed*31,374761393)^Math.imul(y+seed*17,668265263);return ((Math.imul(n^(n>>>13),1274126177)^(n>>>16))>>>0)/4294967296;};
 const atlas=document.createElement('canvas');atlas.width=16*T;atlas.height=8*T;const A=atlas.getContext('2d');
 for(let wet=0;wet<2;wet++)for(let variant=0;variant<4;variant++)for(let mask=0;mask<16;mask++){
  const c=document.createElement('canvas');c.width=c.height=T;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
  const src=sc.textures.get('asset-ground-soil').getSourceImage();ctx.drawImage(src,variant%3*T,Math.floor(variant/3)*T,T,T,0,0,T,T);
  const earth=ctx.getImageData(0,0,T,T);for(let y=0;y<T;y++)for(let x=0;x<T;x++){const i=(y*T+x)*4,nz=noise(x,y,variant)*8-4,sh=wet?.66:1.06;for(let k=0;k<3;k++)earth.data[i+k]=earth.data[i+k]*sh+nz;}
  ctx.putImageData(earth,0,0);
  for(let row=0;row<3;row++)for(let x=2;x<30;x++){if(noise(Math.floor(x/3),row,variant+7)<.14)continue;const y=7+row*8+Math.round(Math.sin(x*.29+variant+row)*1.1);ctx.fillStyle=wet?'#392b22':'#60442d';ctx.fillRect(x,y,1,2);ctx.fillStyle=wet?'#735437':'#a17b4e';ctx.fillRect(x,y+2,1,1);}
  for(let i=0;i<27;i++){const x=2+Math.floor(noise(i,1,variant+11)*28),y=2+Math.floor(noise(i,2,variant+11)*28);ctx.fillStyle=wet?(i%3?'#59402b':'#80613e'):(i%3?'#87613c':'#b48b57');ctx.fillRect(x,y,i%4===0?2:1,1);if(wet&&i%9===0){ctx.fillStyle='#a48c66';ctx.fillRect(x,y,1,1);}}
  const px=ctx.getImageData(0,0,T,T);for(let y=0;y<T;y++)for(let x=0;x<T;x++){const top=mask&1?0:2+(Math.floor(x/3)+variant)%3,right=mask&2?0:2+(Math.floor(y/4)+variant)%3,bottom=mask&4?0:2+(Math.floor(x/4)+variant)%3,left=mask&8?0:2+(Math.floor(y/3)+variant)%3;if(x<left||x>=T-right||y<top||y>=T-bottom)px.data[(y*T+x)*4+3]=0;}
  ctx.putImageData(px,0,0);A.drawImage(c,mask*T,(wet*4+variant)*T);}
 return atlas.toDataURL('image/png');});
 fs.writeFileSync(path.join(out,'canteiros.png'),Buffer.from(url.split(',')[1],'base64'));}
const names={};let n=0;
if(cascade){fs.writeFileSync(path.join(out,'arte','cascata-animada.png'),Buffer.from(cascade.url.split(',')[1],'base64'));}
for(const [id,url] of Object.entries(arts)){const name=(id.replace(/\|__BASE$/,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'obj'+(n++)).slice(0,90)+'.png';names[id]=name;fs.writeFileSync(path.join(out,'arte',name),Buffer.from(url.split(',')[1],'base64'));}
const objs=await page.evaluate(()=>window.__objs);for(const o of objs){o.arte=names[o.tex+'|'+o.frame];if(o.anim==='cascade'&&cascade){o.arte='cascata-animada.png';o.frames=cascade.frames;o.fps=cascade.fps;}}
// Bloqueio e água a cada 16 px (centro da célula).
const grid=await page.evaluate(()=>{const sc=window.__sc;const W=sc.cameras.main._bounds.width,H=sc.cameras.main._bounds.height;
 const blocked=sc.movementBlockedPoint??sc.blockedPoint??(sc.movementBlockedAt?((x,y)=>sc.movementBlockedAt(Math.floor(x/32),Math.floor(y/32))):null)??(sc.blockedTile?((x,y)=>sc.blockedTile(Math.floor(x/32),Math.floor(y/32))):null);
 const swim=sc.swimmingPoint;const cols=W/16,rows=H/16;let solid='',water='';
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const px=x*16+8,py=y*16+8;let s=false,w=0;try{s=!!blocked?.call(sc,px,py);}catch{}try{w=Number(swim?.call(sc,px,py))||0;}catch{}
  solid+=s?'1':'0';water+=String(Math.max(0,Math.min(9,Math.round(w*9))));}
 return {cols,rows,solid,water,hasBlocked:!!blocked,hasSwim:!!swim};});
fs.writeFileSync(path.join(out,'cenario.json'),JSON.stringify({area,scene:meta.scene,width:meta.W,height:meta.H,ground:tiles,objs,grid}));
console.log('ok',area,'objetos',objs.length,'artes',Object.keys(arts).length,'grade',grid.cols+'x'+grid.rows,'bloq',grid.hasBlocked,'agua',grid.hasSwim,'erros',errs.slice(0,3));
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
