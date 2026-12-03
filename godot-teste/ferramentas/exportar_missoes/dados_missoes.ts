// Exporta os capítulos de missões da V51 (textos, conquistas e ordem). Os testes de cada missão
// são reescritos em GDScript em scripts/missoes.gd, com o mesmo id ("capítulo/missão").
import {CHAPTERS} from '/home/user/v51/src/data/missions';
console.log(JSON.stringify(CHAPTERS.map(c=>({id:c.id,title:c.title,achievement:c.achievement,description:c.description,after:c.after??[],side:c.side===true,missions:c.missions.map(m=>({id:m.id,text:m.text}))}))));
