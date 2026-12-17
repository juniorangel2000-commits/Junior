// Importação de pranchas revisadas: recortes sem redimensionamento e quatro direções.
const fs=require('node:fs'),{PNG}=require('pngjs'),{createHash}=require('node:crypto');
const dirs=['down','left','right','up'],cell=224,foot=90,baseline=cell/2+foot,cutoff=200;
const root='public/assets/animals',anchorFile='src/data/animal-head-anchors.json';
const anchors=JSON.parse(fs.readFileSync(anchorFile,'utf8'));
function alpha(p,x,y){return p.data[(y*p.width+x)*4+3]>=cutoff;}
function separator(p,count,center,axis,start,end){
 const n=axis==='x'?p.width:p.height;
 const candidates=Array.from({length:Math.min(n,51)},(_,i)=>Math.round(center)-25+i)
  .filter(i=>i>0&&i<n).sort((a,b)=>Math.abs(a-center)-Math.abs(b-center));
 const result=candidates.find(i=>{for(let j=start;j<end;j++)if(axis==='x'?alpha(p,i,j):alpha(p,j,i))return false;return true;});
 if(result===undefined)throw Error('Sem margem transparente entre quadros: '+axis+' '+count);
 return result;
}
function slice(p,yEnd){const out=new PNG({width:p.width,height:yEnd});p.data.copy(out.data,0,0,p.width*yEnd*4);return out;}
for(const kind of ['goat','deer','rabbit']){
 const dir=root+'/'+kind,raw=fs.readFileSync(dir+'/source.png');let p=PNG.sync.read(raw);
 // O arquivo de geração pode conter 8 linhas, mas o jogo recebe só as quatro cardeais.
 if(p.height>p.width*1.2)p=slice(p,separator(p,4,p.height/2,'y',0,p.width));
 const source=PNG.sync.write(p);fs.writeFileSync(dir+'/source.png',source);
 const rows=[0,...[1,2,3].map(r=>separator(p,r,r*p.height/4,'y',0,p.width)),p.height];
 const atlas=new PNG({width:cell*5,height:cell*4}),frames=[];anchors[kind]=[];
 for(let row=0;row<4;row++){
  const cols=[0,...[1,2,3,4].map(c=>separator(p,c,c*p.width/5,'x',rows[row],rows[row+1])),p.width];
  const cuts=Array.from({length:5},(_,col)=>{
   let x=cols[col+1],y=rows[row+1],right=-1,bottom=-1;
   for(let py=rows[row];py<rows[row+1];py++)for(let px=cols[col];px<cols[col+1];px++)if(alpha(p,px,py)){x=Math.min(x,px);y=Math.min(y,py);right=Math.max(right,px);bottom=Math.max(bottom,py);}
   if(right<x||bottom<y||right-x+1>=cell||bottom-y+1>=cell)throw Error('Recorte inválido: '+kind+'/'+row+'/'+col);
   return{x,y,width:right-x+1,height:bottom-y+1};
  });
  const bottom=Math.max(...cuts.map(c=>c.y+c.height));
  for(const [col,c] of cuts.entries()){
   // Cada silhueta fica centrada no pivô; altura relativa mantém a pose aérea do coelho.
   const x=Math.round((cell-c.width)/2),y=baseline+c.y-bottom;
   if(y<0||y+c.height>cell)throw Error('Pivô inválido');
   const hx=c.width*(row===1?.22:row===2?.78:.5),hy=c.height*(kind==='rabbit'?.40:row===3?.22:.32);
   let nearest=Infinity,anchor;
   for(let py=0;py<c.height;py++)for(let px=0;px<c.width;px++)if(alpha(p,c.x+px,c.y+py)){
    const a=((c.y+py)*p.width+c.x+px)*4,b=((row*cell+y+py)*atlas.width+col*cell+x+px)*4;
    p.data.copy(atlas.data,b,a,a+3);atlas.data[b+3]=255;
    const d=(px-hx)**2+(py-hy)**2;if(d<nearest){nearest=d;anchor=[x+px-cell/2,y+py-baseline];}
   }
   anchors[kind].push(anchor);frames.push({row,col,x,y,source:c});
  }
 }
 fs.writeFileSync(dir+'/atlas.png',PNG.sync.write(atlas));
 fs.writeFileSync(dir+'/atlas.json',JSON.stringify({cell,columns:5,foot,source:'source.png',sha256:createHash('sha256').update(source).digest('hex'),alphaCutoff:cutoff,directions:dirs,walkPoses:4,frames},null,2)+'\n');
 console.log(kind,frames.length+' quadros, quatro direções');
}
fs.writeFileSync(anchorFile,JSON.stringify(anchors)+'\n');
