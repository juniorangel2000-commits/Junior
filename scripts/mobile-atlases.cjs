// Derived web assets only. Original atlas PNGs, frame order and logical sizes are preserved.
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 for(const species of ['cat','dog','golden-retriever','border-collie']){
  const manifest=JSON.parse(fs.readFileSync(path.join('public/assets/visual/dungeons',`pet-${species}.json`),'utf8'));
  for(const r of Object.values(manifest.frames))for(const k of ['x','y','width','height'])if(r[k]%2)throw Error('Quadro não divisível por dois: '+species);
  const input=path.join('dist',manifest.file),output=input.replace(/\.png$/,'-mobile.png');
  const {width,height}=await sharp(input).metadata();
  if(width%2||height%2)throw Error('Atlas não divisível por dois: '+species);
  await sharp(input).resize(width/2,height/2,{kernel:'nearest'}).png().toFile(output);
  console.log('Atlas móvel:',species,width/2,height/2);
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
