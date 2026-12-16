import json,html,sys,shutil
from PIL import Image
from pathlib import Path
D=json.load(open(sys.argv[1]))
it=D['items'];N=lambda k:it.get(k,{}).get('name',k)
E=html.escape
# Usa exclusivamente arquivos reais do jogo, sem inventar imagens.
root=Path('public')
dest=Path(sys.argv[3]).parent/'sprites'
dest.mkdir(parents=True,exist_ok=True)
icons={}
def register(k,paths):
  for path in paths:
    src=root/'assets/visual'/path
    if src.is_file():
      target=dest/(k+src.suffix)
      shutil.copyfile(src,target)
      icons[k]=target.name
      return
for k in it:
  register(k,[f'items/{k}.png',f'machines/{k}-icon.png',f'machines/{k}.png',f'kitchen/dishes/{k}.png',f'icons/{k}.png'])
for c in D['crops']:
  register(c['seed'],[f"crops/{c['id']}/seed.png"])
  register(c['harvest'],[f"crops/{c['id']}/harvest.png"])
for k,path in {'branch':'nature/fallen-branches.png','egg':'farm/products/egg.png','milk':'farm/products/milk.png','goatMilk':'farm/products/goat-milk.png','wool':'farm/products/wool.png','hay':'farm/hay.png','honey':'kitchen/honey.png','beeswax':'kitchen/beeswax.png','fertilizer':'kitchen/fertilizer.png','emptyHive':'kitchen/empty-hive.png','duckEgg':'kitchen/duck-egg.png','feather':'kitchen/feather.png','manure':'kitchen/manure.png','campfire':'kitchen/campfire.png','fishingRod':'fishing/fishing-rod.png','bait':'fishing/basic-worm.png','freshGrass':'open-fields/fresh-grass.png','hardwood':'open-fields/hardwood.png','milkPail':'farm/products/milk-pail.png','shears':'farm/products/shears.png','harvestBasket':'crops/harvest-basket.png','lamp':'equipment/lamp-off.png','waterPump':'equipment/irrigation-sprinkler-off.png','sword':'items/swords/improvisada.png'}.items():
  register(k,[path])
# Use the same explicit icon paths as the game.
for k in ['ironShard','ironOre','ironIngot','goldShard','goldOre','goldIngot','blackMetalShard','blackMetalOre','blackMetalIngot','forge','crown','furniture','doorKit','windowKit','fenceKit','mushroom']:
  register(k,[f'economy/icons/{k}.png'])
for k in ['apple','pear','orange']:
  register(k,[f'orchard/{k}.png'])
for k,material in [('hoe','stone'),('sickle','iron'),('shovel','iron')]:
  register(k,[f'economy/tools/{material}-{k}.png'])
# Read PNG dimensions directly so SVG atlas crops use native pixel coordinates.
def png_dimensions(path):
  with path.open('rb') as f:
    header=f.read(24)
  return int.from_bytes(header[16:20],'big'),int.from_bytes(header[20:24],'big')
for k,p in {'daisyHoney':'kitchen/daisy-honey.png','sunflowerHoney':'kitchen/sunflower-honey.png','ruinSeal':'ruins/bronze-seal.png'}.items():
  register(k,[p])
# Standalone SVG wrappers preserve the original ecology atlas coordinates.
import base64
ecology=root/'assets/visual/ecology'
source=ecology/'herbal-trees.png'
if source.is_file() and (ecology/'manifest.json').is_file():
  aw,ah=png_dimensions(source)
  encoded=base64.b64encode(source.read_bytes()).decode('ascii')
  for f in json.loads((ecology/'manifest.json').read_text())['frames']:
    if f['id'] not in ('oakSeed','pineSeed','herbs','herbalTonic','fungalInfusion'):continue
    k='herb' if f['id']=='herbs' else f['id']
    target=dest/(k+'.svg')
    target.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f["x"]} {f["y"]} {f["width"]} {f["height"]}"><image href="data:image/png;base64,{encoded}" width="{aw}" height="{ah}"/></svg>')
    icons[k]=target.name
for k,fragment in [('fish','tilapia'),('rareFish','dourado')]:
  icons[k]='catch-fish.svg#'+fragment
def sprite(k):
  return f'<img class="game-sprite" src="sprites/{E(icons[k])}" alt="" loading="lazy" width="48" height="48">' if k in icons else ''
def illustrated(k,name):
  return '<span class="sprite-label">'+sprite(k)+'<b>'+ (f'<a href="itens/{E(k)}.html">{E(name)}</a>' if k in it else E(name))+'</b></span>'

SEAS={'spring':'Primavera','summer':'Verão','autumn':'Outono','winter':'Inverno'}
def table(head,rows,cls=''):
  h=''.join(f'<th>{E(x)}</th>' for x in head)
  b=''.join('<tr>'+''.join(f'<td>{c}</td>' for c in r)+'</tr>' for r in rows)
  return f'<div class="tbl {cls}"><table><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table></div>'
def link(k):
  return f'<a href="itens/{E(k)}.html">{E(N(k))}</a>' if k in it else E(N(k))
def cost(d):return ', '.join(f'{link(k)} × {v}' for k,v in d.items())
# Crops
crow=[]
for c in D['crops']:
  rg=c.get('regrow')
  crow.append([illustrated(c['harvest'],c['name']),' · '.join(SEAS[s] for s in c['seasons']),f'{c["seedPrice"]} C',f'{c["salePrice"]} C',f'{c["days"]} dias',f'a cada {rg} dias' if rg else '—'])
crops_tbl=table(['Planta','Estações','Semente','Venda','Fica pronta','Rebrota'],crow,'crops')
# Illustrated growth atlas, using the same four textures as src/crop-art.ts.
growth_cards=[]
register('crop-planted-seed',['crops/planted-seed.png'])
for c in D['crops']:
  cid=c['id']
  frames=[('crop-planted-seed','Plantio')]
  for stage in range(4):
    key=f'crop-{cid}-stage-{stage}'
    register(key,[f'crops/{cid}/stage-{stage}.png'])
    frames.append((key,f'Estágio {stage+1}'))
  frames.append((c['harvest'],'Colheita'))
  art=''.join('<div style="text-align:center;min-width:76px">'+(sprite(k) or '<small>Arte indisponível</small>')+'<br><small>'+E(label)+'</small></div>' for k,label in frames)
  seasons=' · '.join(SEAS[x] for x in c['seasons'])
  regrow=f' · Rebrota: {c["regrow"]} dias' if c.get('regrow') else ''
  growth_cards.append(f'<article class="illustrated-card"><h3>{E(c["name"])}</h3><p>{E(seasons)} · {c["days"]} dias{regrow}</p><p>Semente: {link(c["seed"])} ({c["seedPrice"]} C) · Colheita: {link(c["harvest"])} ({c["salePrice"]} C)</p><div style="display:flex;flex-wrap:wrap;gap:10px">{art}</div></article>')
crops_tbl+='<h3>Atlas de crescimento das plantas</h3><p>Sequência visual original do jogo. O tempo total de cultivo consta em cada ficha.</p>'+''.join(growth_cards)

# Dishes
stmap={'oven':'Forno de barro (ou fogão da cozinha nova)','campfire':'Fogueira'}
srcmap={'mine':'Anotação perdida na Mina','survivors':'Sobreviventes do acampamento','oldMap':'Segredo do mapa antigo','campfire':'Já se sabe','helena':'Helena ensina'}
drow=[]
for r in sorted(D['dishes'],key=lambda r:-r['price']):
  st=stmap.get(r.get('station'),'Fogão')
  drow.append([illustrated(r['id'],N(r['id'])),cost(r['ingredients']),st,f'{r["price"]} C',f'+{r["vigor"]}',srcmap.get(r.get('source') or 'helena','')])
dish_tbl=table(['Prato','Ingredientes','Onde','Vale','Vigor','Como aprender'],drow)
# Machines
mnames={k:v['name'] for k,v in D['machines'].items()}
npcN={'bento':'Bento','tobias':'Tobias','helena':'Helena','augusto':'Augusto','icaro':'Ícaro'}
mrow=[]
for k,m in D['machines'].items():
  recs=[r for r in D['machineRecipes'] if r['machine']==k]
  what='; '.join(f"{cost(r['ingredients']) if 'ingredients' in r else str(r['amount'])+' '+E(N(r['input']))}{(' + '+cost(r['extra'])) if r.get('extra') else ''} → {r['quantity']} {E(N(r['output']))} ({r['minutes']} min)" for r in recs)
  if k=='beehive':what='Produção automática de mel a cada 4 dias; sem carga.'
  teacher='Enxame dos ipês; não se aprende' if k=='beehive' else f'{npcN.get(m["npc"],m["npc"])} · {m["learnFee"]} C'
  mrow.append([illustrated(k,m['name']),what,teacher,cost(m['cost']) or '—'])
mach_tbl=table(['Máquina','O que faz','Quem ensina','Materiais para montar'],mrow)
# Crafting
skip=set()
rrow=[[f'<b>{E(x.get("name"))}</b>',cost(x.get('cost') or {}),E(x.get('description',''))] for x in D['recipes']]
craft_tbl=table(['Receita','Materiais','Para que serve'],rrow,'craft')
# Fish
rar={'common':'Comum','uncommon':'Incomum','rare':'Raro','very-rare':'Muito raro'}
frow=[[f'<b>{E(f["name"])}</b>',rar[f['rarity']],f'{f["minCm"]}–{f["maxCm"]} cm',E(f['description'])] for f in D['fish']]
fish_tbl=table(['Peixe','Raridade','Tamanho','Como é'],frow)
# Fishing encyclopedia
for kind in ('fish','trash'):
  shutil.copyfile(root/f'assets/visual/fishing/catches/{kind}.svg',dest/f'catch-{kind}.svg')
def catch_art(kind,k):
  return f'<img class="catch-art" src="sprites/catch-{kind}.svg#{E(k)}" alt="" loading="lazy" width="128" height="80">'
fish_sections=[]
fish_cards=[]
for f in D['fish']:
  k=f['id']; name=E(f['name']); rare=f['stock']=='rareFish'
  habitat='Lago da Cachoeira; Costa à noite com farol aceso' if rare else 'Águas com pesca comum'
  fish_cards.append(f'<a class="fish-card" href="#peixe-{k}">{catch_art("fish",k)}<b>{name}</b><small>{E(f["label"])}</small></a>')
  fish_sections.append(f'<section id="peixe-{k}" data-title="{name}"><h2>{name}</h2>{catch_art("fish",k)}<p>{E(f["description"])}</p>'+table(['Característica','Valor'],[['Raridade',E(f['label'])],['Habitat',habitat],['Comprimento',f'{f["minCm"]}–{f["maxCm"]} cm'],['Peso de referência',f'{f["maxGrams"]} g'],['Peso relativo no grupo',str(f['weight'])],['Item recebido',link(f['stock'])]])+'<p>O peso real varia com o comprimento e um fator aleatório de 0,9 a 1,1. O peso relativo não é a chance total de captura; iscas podem alterar a distribuição.</p><a href="#pesca">Voltar à pesca</a></section>')
hab_names={'lake':'Lago da Cachoeira','other':'Outras águas','lighthouse':'Costa à noite, farol aceso'}
fish_details='<h3>Espécies</h3><div class="fish-grid">'+''.join(fish_cards)+'</div><h3>Habitats</h3>'+table(['Local','Peixe raro possível','Resíduo em captura não rara'],[[hab_names[k],'Sim' if v['rare'] else 'Não',f'{v["trash"]*100:.0f}%'] for k,v in D['fishingHabitats'].items()])+'<h3>Resíduos reaproveitáveis</h3>'+table(['Captura','Material','Descrição'],[[catch_art('trash',t['id'])+E(t['name']),link(t['item']),E(t['description'])] for t in D['fishingTrash']])+'<p>A rede gera duas capturas de peixe ou duas unidades do resíduo. A vara gera uma.</p>'
# Merchants
mer=[]
owners={'general':'Armazém do Augusto','seeds':'Sementes da Rosa','blacksmith':'Ferraria do Bento','herbalist':'Ervas da Amélia','carpenter':'Carpintaria do Tobias','traveler':'Nilo, o viajante','tailor':'Ateliê da Celina','fisher':'Cabana do Wener','inn':'Pousada da Helena','mechanic':'Oficina do Ícaro'}
for k,m in D['merchants'].items():
  sells=', '.join(f'{link(k)}: {v} C' for k,v in (m['buy'] or {}).items())
  buys=', '.join(f'{link(k)}: {v} C' for k,v in (m['sell'] or {}).items())
  mer.append([f'<b>{E(m["name"])}</b>',owners.get(k,k),sells or '—',buys or '—'])
shop_tbl=table(['Morador','Loja','Vende (preço em coroas)','O que compra de você'],mer)
# Services
npcFull={'rosa':'Rosa','augusto':'Augusto','tobias':'Tobias','amelia':'Amélia','nilo':'Nilo','helena':'Helena','celina':'Celina','damiao':'Wener','icaro':'Ícaro','bento':'Bento','lucia':'Lúcia','jonas':'Jonas'}
srow=[]
for n,v in D['services'].items():
  if not v:continue
  labs=[o['label'] for o in v]
  labs=[l for l in labs if not l.startswith('Reparar ')]+(['Reparar ferramentas, vara, rede e tesoura'] if n=='bento' else [])
  srow.append([f'<b>{npcFull[n]}</b>',' · '.join(E(l) for l in labs)])
serv_tbl=table(['Morador','Serviços'],srow)
# Friendship guide, generated from the same catalog as the game.
friend=D.get('friendship')
if friend:
  labels={'loved':'Adora','liked':'Gosta','neutral':'Neutro','disliked':'Não gosta'}
  guide='<h3>Amizade e presentes</h3><p>Um presente por morador por dia. Pratos preparados são apreciados quando não há preferência explícita. As reações descobertas ficam registradas na mochila. Recompensas ficam pendentes se a mochila estiver cheia.</p>'
  guide+=table(['Reação','Afinidade'],[[labels[k],f'{v:+d}'] for k,v in friend['affinity'].items()])
  guide+=table(['Nível','Afinidade'],[[E(l['label']),str(l['at'])] for l in friend['levels']])
  for npc,tastes in friend['tastes'].items():
    guide+=f'<article class="illustrated-card"><h3>{E(npcFull.get(npc,npc))}</h3>'
    for taste in ('loved','liked','disliked'):
      guide+=f'<h4>{labels[taste]}</h4><div style="display:flex;flex-wrap:wrap;gap:8px">'+''.join(illustrated(k,N(k)) for k in tastes[taste])+'</div>'
    guide+=table(['Afinidade','Recompensa'],[[str(level),cost(reward['items'])] for level,reward in zip(friend['rewardLevels'],friend['rewards'][npc])])+'</article>'
  guide+='<h3>Itens que não podem ser presenteados</h3><p>'+', '.join(link(k) for k in friend['excluded'])+'</p>'
  serv_tbl+=guide

# Projects
prow=[[f'<b>{E(p["name"])}</b>',npcFull[p['npc']],f'{p["coins"]:,}'.replace(',','.')+' C',cost(p['items']),f'{p["days"]} dias',E(p['description'])] for p in D['projects']]
proj_tbl=table(['Obra','Com quem','Coroas','Materiais','Fica pronta em','O que muda'],prow)
# Farm buildings
lab=D['labor'];frm=[]
anim={'coop':'Galinhas e patos','barn':'Vacas','stable':'1 cavalo','aprisco':'Ovelhas e cabras','pigsty':'Porcos','silo':'Palha (até 240)'}
for k,v in D['farm'].items():
  l=lab.get(k);frm.append([f'<b>{E(v["name"])}</b>',anim[k],str(v['capacity']) if k!='silo' else '—',cost(v['cost']),(f'{l:,}'.replace(',','.')+' C') if l else '—'])
farm_tbl=table(['Construção','Para quem','Vagas','Materiais','Mão de obra do Tobias'],frm)
# Animal encyclopedia: rules audited in src/systems/animal-production.ts.
animal_cards=[]
for kind,name,home,food,product,period,tool,cap in [
 ('chicken','Galinha','coop','Palha','egg','Uma manhã alimentada, com ninho livre',None,12),
 ('duck','Pato','coop','Palha','duckEgg','Duas manhãs alimentadas, com ninho livre',None,12),
 ('cow','Vaca','barn','Palha','milk','Uma manhã alimentada','milkPail',8),
 ('goat','Cabra','aprisco','Palha','goatMilk','Uma manhã alimentada','milkPail',8),
 ('sheep','Ovelha','aprisco','Palha','wool','Três manhãs alimentadas','shears',8),
 ('pig','Porco','pigsty','Legumes, frutas ou grãos colhidos','manure','Uma manhã alimentada, com espaço livre',None,8)]:
  art=''
  folder=root/'assets/animals'/kind
  atlas=folder/'atlas-packed.png'
  meta=folder/'atlas-packed.json'
  if atlas.is_file() and meta.is_file():
    frame=json.loads(meta.read_text()).get('frames',{}).get('0',{}).get('frame',{})
    if all(k in frame for k in ('x','y','w','h')):
      filename='animal-'+kind+'.png'
      with Image.open(atlas) as im:
        x,y,w,h=(frame[k] for k in ('x','y','w','h'))
        assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height
        im.crop((x,y,x+w,y+h)).convert('RGBA').save(dest/filename)
      art=f'<img class="creature-art" src="sprites/{filename}" alt="{name}" width="96" height="96">'
  extra='<p>Uma pena a cada quatro ovos de pato recolhidos.</p>' if kind=='duck' else ''
  animal_cards.append(f'<article class="illustrated-card"><h3>{name}</h3>{art}<p>Habitação: {E(D["farm"][home]["name"])} · Cocho: {cap} porções.</p><p>Alimentação: {food} (uma porção às 06:00).</p><p>Produto: {illustrated(product,N(product))} · {period}.</p>'+ (f'<p>Ferramenta: {link(tool)}.</p>' if tool else '')+extra+'</article>')
farm_tbl+='<h3>Enciclopédia dos animais</h3>'+''.join(animal_cards)+'<h3>Cuidados e qualidade</h3><p>Amizade de 0 a 30: +1 por manhã alimentada, +1 por carinho diário e −2 por manhã sem alimento. Animais de raça produzem no mínimo qualidade boa. O galinheiro possui seis ninhos compartilhados; o chiqueiro possui quatro pontos de esterco. Leite pendente não acumula. A recuperação de produção fora da propriedade é limitada a sete manhãs.</p>'

# Festivals
fest=D['festivals'][0][1];frow2=[]
for f in fest:
  opts=[N(o) for o in f['contest']['options']]
  o=', '.join(opts) if len(opts)<8 else 'qualquer prato'
  rw=f"{f['reward']['coins']} C + "+cost(f['reward']['items'])
  frow2.append([f'<b>{E(f["name"])}</b>',f"{['Primavera','Verão','Outono','Inverno'][f['seasonIndex']]} {f['dayOfSeason']}",f"{f['start']//60}h às {f['end']//60}h",{'village':'Praça da Vila','coast':'Costa das Marés'}[f['place']],f"{E(f['contest']['name'])}: {f['contest']['amount']} × {E(o)}",E(rw)])
fest_tbl=table(['Festa','Dia','Horário','Onde','Concurso','Prêmio'],frow2)
# Missions (capítulos e conquistas, direto de src/data/missions.ts)
chs=D['chapters'];mrow=[];n=0
for c in chs:
  if c['id']=='vale-renasceu':lab='Final'
  elif c['side']:lab='Em paralelo'
  else:n+=1;lab=f'Capítulo {n}'
  mrow.append([f'<b>{E(c["title"])}</b><br><small>{lab}</small>','<br>'.join('• '+E(x) for x in c['missions']),f'<b>{E(c["achievement"])}</b><br><small>{E(c["description"])}</small>'])
miss_tbl=table(['Capítulo','Missões','Conquista'],mrow)
items_tbl=table(['Item','Identificador','Descrição'],[[illustrated(k,v['name']),E(k),E(v.get('desc') or '')] for k,v in sorted(it.items(),key=lambda kv:kv[1]['name'].casefold())])
# Wiki 3.2: links to category hubs, not arbitrary first chapters.
portal_entries=[
 ('primeiros','Primeiros dias','Comece sua jornada','hatchet',['comecando','jornada-inicial','controles','partidas-salvas','tempo','festivais-concursos','vigor','exaustao','alimentos-efeitos','mochila-atalhos']),
 ('agricultura','Agricultura','Sementes e colheitas','turnip',['horta','estufa','cultivo-avancado','irrigacao-automatica','interior-estufa']),
 ('animais','Animais','Criação e produtos','egg',['animais','ciclos-animais','fauna','abrigos']),
 ('maquinas','Máquinas','Produção e processamento','cheesePress',['maquinas','automacao-producao','valor-processamento']),
 ('culinaria','Culinária','Pratos e ingredientes','campfire',['cozinha','alimentos-efeitos']),
 ('pesca','Pesca','Espécies e equipamentos','fishingRod',['pesca','pesca-progresso','peixe-*']),
 ('mineracao','Mineração','Minérios e ferramentas','pickaxe',['mina','mina-expedicoes','resgate-mina','evolucao-ferramentas','oficina-ferramentas']),
 ('fabricacao','Fabricação','Receitas e materiais','@work',['fabricacao','oficina-ferramentas','automacao-producao']),
 ('moradores','Moradores','Comércio e serviços','@house',['fichas-moradores','presentes-amizade','historias-moradores','conversas-memorias','saidas-moradores','visitas-propriedade','festivais-concursos','vila','rotinas-moradores','ofertas-diarias','servicos-condicionais','servicos-detalhados','quadro-pedidos','sobreviventes','progresso-resgates']),
 ('construcoes','Construções','Melhorias da propriedade','plank',['obras','rotas-obras','construir-manter','abrigos','interior-casa','interior-animais','interior-estufa']),
 ('exploracao','Exploração','Regiões do vale','oldMap',['atlas','descobertas-vale','coleta-regional','atlas-interiores','interiores-historicos','viagens-montaria','transporte-agua','cenarios','regiao-*']),
 ('combate','Combate','Inimigos e masmorras','sword',['companheiros','fichas-companheiros','casinha-companheiros','atributos-permanentes','progresso-resgates','combate-expedicoes','armas-expedicoes','bestiario','chefe-*']),
 ('missoes','Missões','Capítulos e conquistas','@journal',['missoes','trilha-missoes']),
 ('itens','Itens','Enciclopédia completa','backpack',['catalogo','mochila-atalhos','equipamentos-exploracao']),
 ('coleta','Coleta','Recursos e natureza','branch',['coleta','coleta-regional','recursos-detalhados','ecologia','reciclagem']),
 ('cooperativo','Cooperativo','Jogue em rede','@controls',['cooperativo','lan-entrada','lan-mundo','lan-sono','lan-conexao','partidas-salvas']),
 ('economia','Economia','Renda e comércio','goldIngot',['dinheiro','ofertas-diarias','valor-processamento','servicos-condicionais','rotas-obras','quadro-pedidos','servicos-detalhados','reciclagem']),
 ('atualizacoes','Atualizações','Versões e launcher','hammer',['launcher','versoes']),
]
def portal_art(key):
  if key.startswith('@'):return f'<i class="hud-icon portal-icon icon-{key[1:]}" aria-hidden="true"></i>'
  art=sprite(key)
  if not art:raise ValueError(f'Categoria sem sprite: {key}')
  return art
portal=''.join(f'<a href="#categoria-{key}" data-category="{key}" data-topics="{E(" ".join(topics))}">{portal_art(art)}<span><strong>{E(name)}</strong><small>{E(desc)}</small></span></a>' for key,name,desc,art,topics in portal_entries)
areas=D['areas']
forage_rows=[]
for f in D['forage']:
  area=areas.get(f['area'],f['area']) if isinstance(areas,dict) else f['area']
  forage_rows.append([E(str(area)),illustrated(f['item'],N(f['item'])),E(str(f.get('regrow','—'))),E(str(f.get('amount','—')))])
forage_tbl=table(['Região','Recurso','Regeneração (valor do código)','Quantidade'],forage_rows)
detailserv=table(['Morador','Serviço','Descrição'],[[E(npcFull.get(n,n)),E(o['label']),E(o.get('desc') or '—')] for n,opts in D['services'].items() for o in opts])
animal_names={'chicken':'Galinha','duck':'Pato','cow':'Vaca','goat':'Cabra','sheep':'Ovelha','pig':'Porco','horse':'Cavalo'}
wild_rows=[]
for area,groups in D['wild'].items():
  for g in groups:
    wild_rows.append([E(animal_names.get(g['kind'],g['kind'])),E(str(areas.get(area,area) if isinstance(areas,dict) else area)),f"{g['min']}–{g['max']}",str(len(g['ids']))])
wild_tbl=table(['Animal','Região','Sorteio diário (mín.–máx.)','Total de IDs no grupo'],wild_rows)
building_tbl=table(['Abrigo','Dimensões (blocos)','Capacidade','Materiais','Função'],[[E(b['name']),f"{b['width']} × {b['height']}",str(b['capacity']),cost(b['cost']),E(b['description'])] for b in D['farm'].values()])
eco=D['economy']
tiers=['Pedra','Ferro','Ouro','Metal Negro']
tool_rows=[]
for k in D['tools']:
  for i,t in enumerate(tiers):
    if i==0 and k in ('sickle','shovel'):continue
    tool_rows.append([illustrated(k,N(k)),t,str(eco['efficiency'][i])+'×',str(eco['durability'][i]) if k!='sword' else 'Sem desgaste',str(eco['labor'][k][i])+' C',str(eco['ingots'][k][i]),str(eco['workDays'][i])])
tool_tbl=table(['Ferramenta','Nível','Eficiência','Durabilidade','Mão de obra','Lingotes','Dias'],tool_rows)
metal_tbl=table(['Metal','Tempo de fundição (min)','Taxa'],[[E(n),str(eco['smeltMinutes'][k]),str(eco['smeltFee'][k])+' C'] for k,n in D['metals'].items()])
# Atlas esquemático: posições documentadas em docs/cenarios/MAPA-DO-VALE.md.
def creature_art(key):
  folder=root/'assets/visual/dungeons'
  manifest=folder/(key+'.json')
  if not manifest.is_file():return ''
  data=json.loads(manifest.read_text())
  source=root/data['file']
  if not source.is_file():return ''
  f=data['frames'].get('idle-south') or data['frames'].get('south-0')
  if not f:return ''
  with Image.open(source) as im:
    x,y,w,h=(f[k] for k in ('x','y','width','height'))
    assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height
    im.crop((x,y,x+w,y+h)).convert('RGBA').save(dest/(key+'.png'))
  return f'<img class="creature-art" src="sprites/{key}.png" alt="" width="96" height="96">'
dc=D['dungeonCatalog']; bal=dc['balance']
attacks=['Impacto no chão','Investida','Varredura de correntes','Contaminação','Alterna os quatro ataques']
boss_rows=[]
boss_sections=[]
for i,b in enumerate(dc['bosses']):
  anchor='chefe-'+b['art']
  boss_rows.append([f'{creature_art("boss-"+b["art"])}<a href="#{anchor}">{E(b["name"])}</a>',str(b['tier']),f"{b['at']//60} min",str(b['health']),str(b['damage']),str(b['speed']),str(b['xp']),attacks[i]])
  boss_sections.append(f'<section id="{anchor}" data-title="{E(b["name"])}"><p><a href="#bestiario">← Bestiário</a></p><h2>{E(b["name"])}</h2>{creature_art("boss-"+b["art"])}<p>Rodada {b["tier"]} ou minuto {b["at"]//60} da Praça Central Abandonada.</p><p>Vida do perfil: {b["health"]} · Dano do perfil: {b["damage"]} · Multiplicador de velocidade: {b["speed"]} · XP: {b["xp"]}.</p><h3>Ataque</h3><p>{attacks[i]}. Observe a indicação de perigo e saia da área antes da fase ativa.</p><p>Valores do perfil, sujeitos às regras da simulação.</p></section>')
bestiary=table(['Chefe','Rodada','Praça','Vida','Dano','Velocidade (fator)','XP','Ataque'],boss_rows)
# Permanent dungeon rewards: parameters from config.ts, rules from progression.ts.
reward=bal['reward']
bestiary+='<h3>Recompensas das masmorras</h3><p>Os ganhos permanentes são calculados ao encerrar a partida, não por uma tabela de saque individual de cada chefe. É necessário derrotar pelo menos um inimigo para receber ganhos por progresso.</p>'
bestiary+=table(['Masmorra','Objetivo','Coroas por progresso','XP por progresso'],[[E(m['name']),f'{m["duration"]//60} minutos' if m['mode']=='timed' else f'{m["rounds"]} rodadas',str(reward['coinsPerMinute'])+' por minuto' if m['mode']=='timed' else str(reward['coinsPerRound'])+' por rodada concluída',str(reward['xpPerMinute'])+' por minuto' if m['mode']=='timed' else str(reward['xpPerRound'])+' por rodada concluída'] for m in dc['maps'].values()])
bestiary+=f'<p>Por nível adicional válido: {reward["coinsPerLevel"]} C e {reward["xpPerLevel"]} XP. Vitória: +{reward["coinsOnWin"]} C e +{reward["permanentXPOnWin"]} XP. Limite de {reward["maxCoins"]} C por partida. Coroas são arredondadas para baixo. O progresso de nível é limitado ao dobro dos inimigos derrotados.</p>'
bestiary+=table(['Material','Quantidade máxima','Condição'],[[illustrated(m['item'],N(m['item'])),str(m['max']),f'1 por {m["progressPerUnit"]} pontos de progresso material' if m['progressPerUnit'] else 'Vitória com pelo menos um inimigo derrotado'] for m in bal['materialRewards']])
bestiary+='<p>Progresso material = minutos na Praça (até 15) ou rodadas concluídas no Shopping × 0,3, mais progresso de nível ÷ 20. Sem inimigos derrotados, o progresso é zero. Abandonar não concede coroas nem materiais; o XP de progresso ainda pode ser recebido. Materiais ficam pendentes se a mochila estiver cheia.</p>'
bestiary+=f'<h3>Resgate de companheiros</h3><p>A cada evento de {bal["eventInterval"]} segundos, se o resgate estiver permitido, não houver outro companheiro encontrado ou disponível e houver espaço livre, a chance de aparecer um companheiro é {bal["petFindChance"]*100:g}%. Ao recolhê-lo, a chance de raridade é {bal["rarePetChance"]*100:g}%. A adoção depende da capacidade de acolhimento. Não são probabilidades por chefe nem por partida.</p>'
bestiary+='<p>Os chefes concedem XP temporário conforme a tabela acima. Não há recompensa material individual confirmada para cada chefe no cálculo de encerramento.</p>'

bestiary+=f'<h3>Horda de zumbis</h3><p>Parâmetros base: vida {bal["enemyHealth"]}, dano {bal["enemyDamage"]}, velocidade {bal["enemySpeed"]} e XP {bal["enemyXP"]}. A pressão aumenta com o progresso; variantes especiais e corredores alteram o comportamento. Entregador e morador são variantes visuais.</p>'
bestiary+='<div class="creature-gallery">'+''.join('<div>'+creature_art(k)+'<p>'+n+'</p></div>' for k,n in [('zombie-resident','Zumbi morador'),('zombie-courier','Zumbi entregador')])+'</div>'
bestiary+='<h3>Criaturas fora das masmorras</h3><p><b>Mina Antiga:</b> zumbis dormentes podem reagir ao ruído da picareta. Morcegos têm 6 pontos de vida e podem ser pacíficos, reativos ou agressivos. Os pacíficos fogem quando perturbados; os demais podem preparar um mergulho de ataque.</p><p><b>Pântano:</b> o registro do mapa de 22/11 documenta um jacaré na lagoa da passarela. Atributos e recompensas ainda não auditados.</p>'
bestiary+=table(['Arma','Dano base','Intervalo (s)','Alcance'],[[E(w['name']),str(w['damage']),str(w['cooldown']),str(w['range'])] for w in dc['weapons'].values()])
bestiary+=table(['Companheiro','Vida','Dano','Velocidade'],[[E(w['name']),str(w['health']),str(w['damage']),str(w['speed'])] for w in dc['pets'].values()])
resident_rows=[]
def hhmm(m):return f'{m//60:02d}:{m%60:02d}'
for n in D['residents']:
  k=n['id']; rest=D['restWeekday'].get(k)
  days=', '.join(str(d) for d in range(1,29) if rest is not None and d%7==rest) or 'Sem folga semanal cadastrada'
  routine='Localização variável conforme horário, clima e progresso.'
  if k=='damiao':routine='Lago da Cachoeira: '+D['fisherHours']['label']+' (horário previsto; introdução e deslocamento podem alterar a presença).'
  if k=='bento':
    b=D['bentoPlan'];routine='Viagens à mina nos dias semanais '+', '.join(map(str,b['regularDays']))+'; dia '+str(b['occasionalDay'])+' com chance de '+str(round(b['occasionalChance']*100))+'%. Preparação '+hhmm(b['preparationStart'])+', saída até '+hhmm(b['latestDeparture'])+', retorno previsto até '+hhmm(b['latestReturn'])+'.'
  resident_rows.append([E(n['name']),E(n['role']),f"({n['x']}, {n['y']})",E(days),E(routine)])
resident_tbl=table(['Morador','Atividade','Posição base na Vila (ladrilhos)','Folgas por estação','Rotina'],resident_rows)
# Wiki 3: expanded guides from exported game constants.
g=D.get('guides')
if g:
  b=g['bees']; h=g['horse']; q=g['quality']
  farm_tbl+=f'<h3>Apicultura: captura e produção</h3><p>{link("emptyHive")}: compre com Augusto e coloque nos Campos Abertos, até dois passos de um ipê em pé. Uma armadilha por ipê, máximo de {b["max"]}. A cada {b["days"]} dias há {b["chance"]*100:g}% de chance de captura; recarregar o save não altera o sorteio. Recolha a colmeia e instale a povoada na propriedade.</p><p>Produz mel a cada quatro dias, exceto no inverno, e cera a cada {b["wax"]} coletas. Margaridas ou girassóis maduros a até {b["radius"]} passos permitem mel de flores.</p>'
  farm_tbl+=f'<h3>Domesticação do cavalo</h3><p>Use uma cesta de colheita nos Campos Abertos durante {h["days"]} dias consecutivos. Afaste-se para que o cavalo coma. Um dia perdido antes da doma zera a confiança. Após completar a doma, dê um nome ao cavalo; tenha um estábulo concluído antes de conduzi-lo com a corda.</p>'
  farm_tbl+=table(['Dias','Comportamento','Distância livre (px)'],[[label,E(p['label']),str(p['clearance'])] for label,p in zip(['1–2','3–4','5–7'],h['phases'])])
  quality_guide='<h3>Qualidade dos produtos</h3><p>Produtos agrícolas e animais elegíveis podem ter três qualidades. Venda, cozinha e máquinas usam primeiro as melhores unidades. A qualidade dos ingredientes elegíveis influencia a dos produtos processados.</p>'+table(['Qualidade','Multiplicador de preço e vigor','Vínculo animal mínimo'],[[E(n),f'{f:g}×',str(v)] for n,f,v in zip(q['names'],q['factors'],q['bond'])])
  crops_tbl+=quality_guide
  farm_tbl+=quality_guide
  proj_tbl+='<h3>Centro comunitário</h3><p>Entregue os materiais de cada etapa e use um martelo em condições de uso para concluí-la. A ferramenta sofre desgaste, mas não é consumida. Ao terminar, o interior, o acampamento e o recrutamento de sobreviventes são liberados, com alojamento para oito moradores.</p>'+table(['Etapa','Descrição','Materiais'],[[E(p['name']),E(p['description']),cost(p['cost'])] for p in g['community']])
  proj_tbl+='<h3>Evolução da residência</h3><p>O nível da casa é determinado pelas obras concluídas com Tobias, em ordem. Os custos estão na tabela de obras acima.</p>'+table(['Nível','Obra','Benefício'],[['0','—','Casa inicial']]+[[str(i+1),E(k),v] for i,(k,v) in enumerate(zip(g['home'],['Primeira ampliação','Quarto: vigor ao acordar aumentado de 100 para 120','Cozinha: fogão sem lenha e pratos de forno em casa']))])

# Advanced gameplay guides, derived from current balance.
adv=D.get('advanced')
if adv:
  m=adv['mine']; regen=m['regeneration']
  tool_tbl+='<h3>Mineração subterrânea e renovação</h3><p>A recepção da Mina Antiga é separada da galeria de mineração. A renovação acontece somente ao iniciar uma nova expedição após sair da anterior, nunca durante a exploração ou ao carregar um save dentro da mina. Galerias permanentes e rotas essenciais são preservadas.</p><p>Valores provisórios de balanceamento, sujeitos a mudanças.</p>'
  tool_tbl+=table(['Profundidade','Ferro','Ouro','Metal negro'],[[label]+[f'{m["deposits"][k][metal]*100:g}%' for metal in ['iron','gold','blackMetal']] for k,label in [('surface','Superficial'),('middle','Intermediária'),('deep','Profunda'),('extreme','Extrema')]])
  tool_tbl+=table(['Material','Dias mínimos para renovação'],[[label,str(regen['days'][k])] for k,label in [('stone','Pedra'),('iron','Ferro'),('gold','Ouro'),('blackMetal','Metal negro')]])
  tool_tbl+=f'<p>Até {regen["fraction"]*100:g}% das células elegíveis (arredondado para cima), limitado a {regen["maxPerEntry"]} por entrada; intervalo mínimo de {regen["minimumDaysBetweenRenewals"]} dias entre renovações efetivas. A presença de atores e a conectividade das galerias podem reduzir esse número.</p>'
  labels={'strength':'Força','resistance':'Resistência','agility':'Agilidade','vitality':'Vitalidade','precisionAccuracy':'Precisão: acerto','precisionCritical':'Precisão: crítico','survival':'Sobrevivência','petResistance':'Resistência do companheiro'}
  bestiary+='<h3>Progressão permanente de combate</h3><p>Incrementos de balanceamento por nível adquirido (não representam os atributos finais).</p>'+table(['Atributo','Incremento por nível'],[[labels.get(k,k),(f'{v:g} vida/s' if k=='survival' else f'{v*100:g}%')] for k,v in adv['permanent'].items()])
  bestiary+='<h3>Arsenal das masmorras</h3><p>Valores básicos, antes das melhorias. O escudo é defensivo e não possui dano básico.</p>'+table(['Arma','Dano','Intervalo (s)','Alcance (px)','Tipo'],[[E(w['name']),str(w['damage']),str(w['cooldown']),str(w['range']),'Corpo a corpo' if w['kind']=='melee' else 'Distância'] for w in dc['weapons'].values()])
  bestiary+=f'<p>Até {bal["maxWeapons"]} armas por expedição.</p><h3>Companheiros: atributos e bônus</h3>'+table(['Espécie','Vida','Dano','Velocidade','Evasão','Intervalo de ataque (s)'],[[E(p['name']),str(p['health']),str(p['damage']),str(p['speed']),f'{p["evasion"]*100:g}%',str(p['cooldown'])] for p in dc['pets'].values()])
  bestiary+=table(['Espécie','Bônus comum','Bônus raro'],[[E(dc['pets'][p['species']]['name']),E(p['common']),E(p['rare'])] for p in adv['petBonuses']])
  bestiary+='<p>Os bônus passivos permanecem ativos enquanto o companheiro estiver equipado, inclusive durante sua recuperação.</p>'

# Individual equipment and permanent XP training.
eq=D.get('equipment')
if eq:
  tool_tbl+='<h3>Equipamentos individuais e desgaste</h3><p>Cada ferramenta física possui condição própria. Se houver várias cópias, selecione a que deseja utilizar. O desgaste afeta a cópia ativa; o reparo restaura a durabilidade máxima do nível atual. Ferramentas sem melhoria de metal permanecem no nível básico.</p>'
  tool_tbl+=table(['Equipamento','Desgaste','Melhoria de metal'],[[illustrated(k,N(k)),'Sim' if k in eq['wearing'] else 'Não','Sim' if k in D['tools'] else 'Não'] for k in eq['individual']])
  bestiary+='<h3>Treinamento individual e custo de experiência</h3><p>Personagem e companheiros têm reservas de XP separadas. O companheiro participante recebe a mesma quantidade de XP concedida ao personagem ao encerrar a expedição. Cada atributo pode chegar ao nível 20; os níveis temporários da partida não são preservados.</p><p>Companheiros: velocidade, resistência, percepção, proteção e eficiência. Personagem: força, resistência, agilidade, vitalidade, precisão e sobrevivência.</p>'
  total_c=total_p=0; xp_rows=[]
  for v in eq['costs']:
    total_c+=v['character']; total_p+=v['pet']
    xp_rows.append([str(v['rank']+1),str(v['character']),str(v['pet']),str(total_c),str(total_p)])
  bestiary+=table(['Nível desejado','XP personagem','XP companheiro','Total personagem','Total companheiro'],xp_rows)
  bestiary+='<p>Os totais correspondem à evolução de um único atributo desde o nível zero. Cada compra consome XP da reserva correspondente.</p>'

# Resident stories and social mechanics; narrative spoilers collapsed by default.
sg=D.get('socialGuide')
if sg:
  serv_tbl+=f'<h3>Histórias pessoais dos moradores</h3><p>As histórias avançam em três partes, na ordem, conforme a amizade e as entregas. Cada parte concluída concede +{sg["storyAffinity"]} de amizade. Libere espaço na mochila para receber os prêmios. Abra uma ficha para consultar requisitos e recompensas (contém spoilers).</p>'
  for npc,story in sg['stories'].items():
    serv_tbl+=f'<details><summary>{E(npcFull.get(npc,npc))} — {E(story["title"])}</summary>'
    for i,p in enumerate(story['parts']):
      reward=p['reward']; rewards=[cost(reward['items'])] if reward.get('items') else []
      if reward.get('coins'):rewards.append(str(reward['coins'])+' C')
      if reward.get('recipe'):rewards.append('Receita: '+E(N(reward['recipe'])))
      serv_tbl+=f'<h4>Parte {i+1}: {E(p["title"])}</h4><p>Amizade mínima: {p["affinity"]}. Entrega: {cost(p["need"])}. Recompensa: {", ".join(rewards)}.</p><details><summary>Ver diálogo da história</summary><p>{E(" ".join(p["ask"]))}</p><p>{E(" ".join(p["thanks"]))}</p></details>'
    serv_tbl+='</details>'
  serv_tbl+='<h3>Diálogos e respostas</h3><p>Uma resposta por dia. Nas conversas com três alternativas, os efeitos de afinidade são:</p>'+table(['Resposta','Afinidade'],[[label,f'{sg["answerAffinity"][k]:+d}'] for k,label in [('good','Agradável'),('neutral','Neutra'),('bad','Desagradável')]])
  for npc,conversations in sg['answers'].items():
    serv_tbl+=f'<details><summary>Respostas de {E(npcFull.get(npc,npc))} (spoilers)</summary>'
    for i,answers in enumerate(conversations):
      serv_tbl+=f'<h4>Conversa {i+1}</h4>'+table(['Resposta','Afinidade','Reação'],[[E(a['text']),f'{sg["answerAffinity"][a["tone"]]:+d}',E(a['reply'])] for a in answers])
    serv_tbl+='</details>'
  social=sg['social']
  resident_tbl+=f'<h3>Comportamento social e memórias</h3><p>A afinidade social varia de {social["min"]} a {social["max"]}. Conversas sociais simples permitem uma resposta por dia: calorosa (+1) ou distante (−1). Cumprimentos mudam com a amizade. Memórias podem voltar ao diálogo após {social["memoryCooldownDays"]} dias; Bento recorda viagens, pedidos, galerias e resgates. Relações entre moradores podem gerar conversas amigáveis ou divergências, sem mudar o comércio ou os horários.</p>'
  resident_tbl+='<details><summary>Exemplos de divergências entre moradores</summary>'+table(['Moradores','Opiniões'],[[E(' / '.join(npcFull.get(k,k) for k in pair.split(':'))),E(' / '.join(lines))] for pair,lines in sg['disagreements'].items()])+'</details>'

# Advanced farming: verified against farming.ts, greenhouse.ts, tree-growth.ts and orchard.ts.
crops_tbl+='<h3>Agricultura avançada: rega, adubo e qualidade</h3><p>Na horta externa, cada dia regado ou chuvoso conta como um dia de crescimento. Na mudança para uma estação incompatível, a planta murcha. O adubo aplicado a uma planta em crescimento acrescenta imediatamente um dia de crescimento, rega o canteiro e registra o cuidado. A rebrota reinicia o registro de cuidado.</p>'
crops_tbl+=table(['Cuidado','Comum','Boa','Excelente'],[['Nenhum','85%','15%','0%'],['Rega diária ou adubo','50%','40%','10%'],['Rega diária e adubo','25%','50%','25%']])
crops_tbl+='<p>A qualidade é sorteada por unidade, com base no canteiro e no dia: recarregar a partida no mesmo dia não altera o resultado.</p><h3>Estufa: cultivo o ano inteiro</h3>'
crops_tbl+=table(['Nível','Interior (blocos)','Canteiros'],[['Inicial','12 × 9','24'],['Ampliada','16 × 11','48']])
crops_tbl+='<p>Obra do Tobias. Aceita sementes de qualquer estação, sem murchar na virada. A chuva não rega o interior: use o regador e o barril junto à porta. Apenas os canteiros fixos aceitam plantio.</p><h3>Silvicultura e renovação de madeira</h3><p>Plante sementes de carvalho ou pinheiro em terra livre na propriedade ou floresta, longe de água, construções e outras árvores. A árvore adulta leva sete dias. Cortar uma árvore adulta deixa um toco que pode ser recolhido.</p><h3>Pomar Abandonado: calendário de frutas</h3>'
crops_tbl+=table(['Fruta','Estação','Renovação'],[[illustrated('orange',N('orange')),'Inverno e primavera','3 dias'],[illustrated('pear',N('pear')),'Verão','3 dias'],[illustrated('apple',N('apple')),'Outono','3 dias']])
crops_tbl+='<p>Recolha as frutas caídas perto das árvores; cada coleta rende uma unidade. Fora da estação não há fruta disponível. O galpão e a prensa antiga são pontos de interesse do pomar.</p>'

# Residential decoration and building interiors (home.ts, farm-interiors.ts, blueprints.ts).
proj_tbl+='<h3>Construção livre e decoração da propriedade</h3>'+table(['Peça','Materiais'],[[label,cost(items)] for label,items in [('Cerca',{'wood':3}),('Portão',{'wood':4}),('Banco',{'furniture':1}),('Bancada de trabalho',{'plank':4,'peg':4}),('Bancada de construção',{'board':8,'stone':6,'peg':4}),('Parede',{'plank':2,'peg':1}),('Porta',{'plank':3,'peg':2}),('Janela',{'plank':2,'peg':1}),('Piso',{'plank':1}),('Telhado',{'plank':2,'fiber':3})]])
proj_tbl+='<p>Restaurar uma cerca desgastada custa 2 madeiras. O projeto Abrigo 3 × 3 contém nove pisos, seis paredes, uma janela, uma porta e três peças de telhado.</p><h3>Interiores da residência</h3>'+table(['Nível','Dimensões em blocos'],[[str(i),v] for i,v in enumerate(['12 × 10','16 × 12','20 × 12','20 × 14'])])
proj_tbl+=table(['Móvel','Dimensões','Limite inicial','Limite ampliado'],[[n,d,str(l),str(l if n=='Fogão a lenha' else l*2)] for n,d,l in [('Cama','2 × 2',2),('Mesa','2 × 2',2),('Cadeira','1 × 1',6),('Estante','2 × 1',3),('Tapete','3 × 2',2),('Vaso de planta','1 × 1',6),('Fogão a lenha','2 × 1',1)]])
proj_tbl+='<p>Personalize o piso (madeira clara, madeira escura ou pedra recuperada) e as paredes (reboco creme, verde sálvia ou argila suave). Preserve a saída, mantenha pelo menos uma cama e deixe todos os móveis sólidos acessíveis. Tapetes não bloqueiam a passagem.</p>'
building_tbl+='<h3>Plantas dos interiores dos animais</h3>'+table(['Construção','Dimensões','Piso','Instalações'],[['Galinheiro','10 × 8','Palha','Cocho, bebedouro, 6 ninhos'],['Aprisco','12 × 9','Palha','Cocho, bebedouro, área de tosquia'],['Chiqueiro','10 × 8','Palha','Cocho, bebedouro, 4 pontos de esterco'],['Curral','14 × 10','Tábuas','4 baias, cocho, bebedouro']])
building_tbl+='<p>Os interiores usam blocos de 32 pixels. A saída fica no centro da parede sul; divisórias e equipamentos sólidos bloqueiam a passagem.</p>'

# Atlas 3.1 – region cards, scene maps and source-based catalogs.
from atlas31 import render_atlas
atlas_index_html,atlas_svg,region_sections=render_atlas(D,dest,areas,N,sprite,link,cost,animal_names,resident_tbl)

# Visual audit, included in the existing item encyclopedia.
items_tbl+='<h3>Galeria de auditoria dos sprites</h3><p>Arte original associada a cada identificador. Itens sem referência própria são sinalizados.</p>'+table(['Sprite','Item','Identificador','Estado'],[[sprite(k) or 'Sem arte',link(k),E(k),'Referência encontrada' if k in icons else 'Revisar'] for k in sorted(it,key=N)])
tpl=open(sys.argv[2]).read().replace('{{FISHDETAIL}}',fish_details).replace('{{FISHPAGES}}',''.join(fish_sections)).replace('{{BESTIARY}}',bestiary).replace('{{BOSSPAGES}}',''.join(boss_sections)).replace('{{RESIDENTS}}',resident_tbl).replace('{{ATLASINDEX}}',atlas_index_html).replace('{{ATLASMAP}}',atlas_svg).replace('{{REGIONPAGES}}',''.join(region_sections)).replace('{{WILDDETAIL}}',wild_tbl).replace('{{BUILDDETAIL}}',building_tbl).replace('{{TOOLDETAIL}}',tool_tbl).replace('{{METALDETAIL}}',metal_tbl).replace('{{PORTAL}}',portal).replace('{{FORAGE}}',forage_tbl).replace('{{DETAILSERV}}',detailserv)
for k,v in dict(ITEMS=items_tbl,CROPS=crops_tbl,DISHES=dish_tbl,MACHINES=mach_tbl,CRAFT=craft_tbl,FISH=fish_tbl,SHOPS=shop_tbl,SERVICES=serv_tbl,PROJECTS=proj_tbl,FARM=farm_tbl,FEST=fest_tbl,MISSIONS=miss_tbl,NCAP=str(len(chs)),NMIS=str(sum(len(c['missions']) for c in chs))).items():tpl=tpl.replace('{{'+k+'}}',v)


# Interactive calculators, scoped to their existing topic pages.
def calculator(title,options,fields,script,note):
  opts=''.join(f'<option value="{i}">{E(name)}</option>' for i,name in enumerate(options))
  inputs=''.join(f'<label style="display:block;margin:8px 0">{E(label)} <input name="{key}" type="number" min="0" max="100000" step="1" value="{value}" style="width:100px"></label>' for key,label,value in fields)
  handler="const f=this;const n=k=>Math.max(0,Math.min(100000,Math.floor(Number(f.elements[k].value)||0)));"+script
  return f'<article class="calculator"><h3>{E(title)}</h3><form oninput="{E(handler,quote=True)}"><label>Selecione <select name="choice">{opts}</select></label>{inputs}<button type="button" onclick="this.form.dispatchEvent(new Event(\'input\'))">Calcular</button><p><output aria-live="polite">Escolha os valores e calcule.</output></p></form><small>{E(note)}</small></article>'
cropdata=json.dumps([[c['days'],c.get('regrow',0),c['yieldCount'],c['seedPrice'],c['salePrice']] for c in D['crops']])
cropcalc=calculator('Simulador de lucro agrícola',[c['name'] for c in D['crops']],[('plants','Plantas',10),('days','Dias disponíveis de cultivo',28)],'const [d,r,y,p,v]='+cropdata+'[Number(f.choice.value)];const t=n("days"),a=n("plants"),h=t<d?0:r?1+Math.floor((t-d)/r):1;const units=a*h*y;f.querySelector("output").textContent="Colheitas: "+h+" | Unidades: "+units+" | Sementes: "+a*p+" C | Receita: "+units*v+" C | Saldo: "+(units*v-a*p)+" C";','Uma plantação inicial, regada diariamente, em estação compatível. Sem replantio, sementes recuperadas, bônus de qualidade ou outros custos.')
mr=D['machineRecipes']
machine_data=[]
for rec in mr:
  ins=rec.get('ingredients',{rec['input']:rec['amount']}).copy()
  for k,v in (rec.get('extra') or {}).items():ins[k]=ins.get(k,0)+v
  machine_data.append([[[N(k),v] for k,v in ins.items()],N(rec['output']),rec['quantity'],rec['minutes']])
machinecalc=calculator('Planejador de processamento',[mnames[r['machine']]+' — '+N(r['output']) for r in mr],[('batches','Lotes',10),('machines','Máquinas disponíveis',1)],'const [ins,out,q,t]='+json.dumps(machine_data,ensure_ascii=False)+'[Number(f.choice.value)];const b=n("batches"),m=Math.max(1,n("machines"));f.querySelector("output").textContent="Ingredientes: "+ins.map(([k,v])=>k+": "+v*b).join(", ")+" | Produção: "+q*b+" "+out+" | Tempo ideal: "+Math.ceil(b/m)*t+" min";','Lotes iguais, máquinas disponíveis em paralelo, recarga imediata; não inclui espera ou construção.')
animalcalc=calculator('Planejador de alimentação e produção',['Galinha','Pato','Vaca','Cabra','Ovelha','Porco'],[('animals','Animais',4),('days','Manhãs alimentadas',7)],'const i=Number(f.choice.value),a=n("animals"),d=n("days"),p=[1,2,1,1,3,1][i];f.querySelector("output").textContent="Alimento: "+a*d+" porções | Produção estimada: "+a*Math.floor(d/p)+" "+["ovos","ovos de pato","leites","leites de cabra","lãs","estercos"][i];','Estimativa a partir de ciclo zerado, com coleta regular, espaço livre, cochos reabastecidos e ferramentas disponíveis. Não inclui penas ou qualidade.')

# Calendar: 28 days per season, as defined in src/systems/calendar.ts.
calendar_data=[]
for si,season in enumerate(SEAS):
  days=[]
  for day in range(1,29):
    events=[f['name']+' · '+hhmm(f['start'])+'–'+hhmm(f['end']) for f in fest if f['seasonIndex']==si and f['dayOfSeason']==day]
    rests=[npcFull.get(k,k) for k,v in D['restWeekday'].items() if v is not None and day%7==v]
    crops=[c['name'] for c in D['crops'] if season in c['seasons'] and day+c['days']<=28]
    harvest=[c['name']+' (plantar dia '+str(day-c['days'])+')' for c in D['crops'] if season in c['seasons'] and day-c['days']>=1]
    days.append([events,rests,crops,harvest])
  calendar_data.append(days)
calendar_script="""const f=this;const data=DATA;const day=Number(f.elements.day.value);const row=data[Number(f.elements.season.value)][day-1];const labels=['Festivais','Folgas previstas','Plantios com tempo até o fim da estação','Colheitas previstas de primeiro ciclo'];const out=f.querySelector('output');out.replaceChildren();row.forEach((items,i)=>{const p=document.createElement('p');const b=document.createElement('strong');b.textContent=labels[i]+': ';p.append(b,document.createTextNode(items.join(', ')||'Nenhum registrado'));out.append(p);});""".replace('DATA',json.dumps(calendar_data,ensure_ascii=False))
calendar_html='<article class="calculator"><h3>Calendário interativo do vale</h3><p>Quatro estações de 28 dias; 112 dias por ano.</p><form oninput="'+E(calendar_script,quote=True)+'"><label>Estação <select name="season">'+''.join(f'<option value="{i}">{E(n)}</option>' for i,n in enumerate(SEAS.values()))+'</select></label> <label>Dia <select name="day">'+''.join(f'<option>{d}</option>' for d in range(1,29))+'</select></label> <button type="button" onclick="this.form.dispatchEvent(new Event(&quot;input&quot;))">Consultar</button><output style="display:block" aria-live="polite">Selecione a estação e o dia.</output></form><small>Previsão agrícola conservadora: plantio + dias de crescimento, com rega diária, sem bônus ou rebrota. Folgas são previstas; clima, missões e deslocamento podem alterar a rotina.</small></article>'
tpl=tpl.replace(fest_tbl,calendar_html+fest_tbl,1)
# Insert before the existing topic tables, retaining the page navigation.
for marker,calc in [(crops_tbl,cropcalc),(mach_tbl,machinecalc),(farm_tbl,animalcalc)]:
  tpl=tpl.replace(marker,calc+marker,1)

# Páginas individuais, relações extraídas dos mesmos catálogos.
pages=Path(sys.argv[3]).parent/'itens'
pages.mkdir(exist_ok=True)
frame=Path('public/assets/ui/cozy-frame.svg')
if frame.exists():
  target=Path(sys.argv[3]).parent/'sprites'/'cozy-frame.svg'
  target.parent.mkdir(exist_ok=True)
  shutil.copyfile(frame,target)
# Recursos visuais originais da interface e da abertura, em tamanho web.
for source,name,size in [(Path('public/assets/ui/toolbar-icons.png'),'wiki-toolbar.png',(420,420)),(Path('public/assets/visual/title/abandoned-property.png'),'wiki-landscape.webp',(1200,675))]:
  with Image.open(source) as original:
    original=original.convert('RGBA')
    original.thumbnail(size,Image.Resampling.NEAREST if name=='wiki-toolbar.png' else Image.Resampling.LANCZOS)
    original.save(dest/name,quality=86,method=6) if name.endswith('.webp') else original.save(dest/name,optimize=True)
def page_link(k):
  return f'<a href="{E(k)}.html">{E(N(k))}</a>' if k in it else E(N(k))
def ingredients(d):
  return ', '.join(f'{page_link(k)} × {v}' for k,v in d.items())
def block(title,rows):
  return '<section><h2>'+E(title)+'</h2><ul>'+''.join('<li>'+v+'</li>' for v in rows)+'</ul></section>' if rows else ''
# Static category addresses permit direct links, search and reload.
import re
from sistemas33 import render_systems
tpl=tpl.replace('{{SYSTEMGUIDES}}',render_systems(D,N,sprite,link,cost,table))
from sistemas34 import render_systems34
tpl=tpl.replace('{{GUIDES34}}',render_systems34(D,N,sprite,link,cost))
from sistemas35 import render_systems35,resident_art
resident_art(dest,root,D['systems35']['npcs'],icons)
tpl=tpl.replace('{{GUIDES35}}',render_systems35(D,N,sprite,link,cost,npcFull))
from sistemas36 import render_systems36
with Image.open(root/D['systems36']['mine']['file']) as mine_art:
  mine_art.thumbnail((960,640));mine_art.save(dest/'interior-mine.webp',quality=88)
tpl=tpl.replace('{{GUIDES36}}',render_systems36(D,N,sprite,link,cost))
from sistemas37 import pet_art,render_systems37
pet_art(root,dest,D['dungeonCatalog']['pets'])
tpl=tpl.replace('{{GUIDES37}}',render_systems37(D,N,sprite,link))
from sistemas38 import render_systems38
tpl=tpl.replace('{{GUIDES38}}',render_systems38(sprite))
from sistemas39 import render_systems39
tpl=tpl.replace('{{GUIDES39}}',render_systems39(D,N,sprite,link,cost))
from sistemas40 import render_systems40
tpl=tpl.replace('{{GUIDES40}}',render_systems40(D,N,sprite,link,cost,npcFull))
from sistemas41 import render_systems41
tpl=tpl.replace('{{GUIDES41}}',render_systems41(D,N,sprite,link,cost))
# Contextual cross-links keep existing topic text intact and make the new guides discoverable.
related={'vigor':[('alimentos-efeitos','Alimentos, vigor e efeitos')],'cozinha':[('alimentos-efeitos','Efeitos e recuperação dos pratos')],'horta':[('cultivo-avancado','Qualidade, adubo e estufas')],'estufa':[('cultivo-avancado','Regras de cultivo e qualidade')],'pesca':[('pesca-progresso','Diário e evolução da pesca')],'coleta':[('coleta-regional','Coleta por região e estação'),('ecologia','Árvores e recursos renováveis'),('reciclagem','Sucata e reciclagem')],'mina':[('mina-expedicoes','Expedições, perigos e pedidos da Mina')],'evolucao-ferramentas':[('mina-expedicoes','Expedições e renovação da Mina')],'companheiros':[('casinha-companheiros','Etapas e materiais da casinha')],'vila':[('sobreviventes','Sobreviventes e tarefas')],'missoes':[('trilha-missoes','Trilha de progresso e conquistas')],'dinheiro':[('reciclagem','Reciclagem com Ícaro')]}
for id, entries in {
 'maquinas':[('valor-processamento','Valor do processamento')],
 'servicos-detalhados':[('servicos-condicionais','Serviços e ofertas condicionais'),('ofertas-diarias','Ofertas diárias e estoque'),('presentes-amizade','Planejador de amizade'),('historias-moradores','Histórias pessoais')],
 'vila':[('ofertas-diarias','Ofertas diárias e estoque'),('fichas-moradores','Fichas dos moradores')],
 'obras':[('rotas-obras','Rotas de desbloqueio'),('interior-casa','Planta e decoração da casa'),('construir-manter','Manutenção e reparação')],
 'dinheiro':[('ofertas-diarias','Ofertas diárias'),('valor-processamento','Valor do processamento'),('quadro-pedidos','Quadro de pedidos e contratos')],
 'animais':[('ciclos-animais','Ciclos de produção e cochos')],
 'viagens-montaria':[('transporte-agua','Trem e natação')],
 'saidas-moradores':[('visitas-propriedade','Visitas à propriedade')],
 'cooperativo':[('lan-entrada','Criar ou entrar numa partida'),('lan-mundo','Sincronização do mundo'),('lan-sono','Relógio e sono'),('lan-conexao','Diagnóstico de conexão'),('partidas-salvas','Salvamento e recuperação')],
 'companheiros':[('fichas-companheiros','Fichas de companheiros'),('atributos-permanentes','Planejador de evolução')],
 'combate-expedicoes':[('atributos-permanentes','Planejador de evolução'),('progresso-resgates','Recompensas e sobreviventes')],
 'mina-expedicoes':[('resgate-mina','Perdas e recuperação com Bento')],
 'mochila-atalhos':[('equipamentos-exploracao','Efeitos dos equipamentos')],
 'sobreviventes':[('progresso-resgates','Recrutamento e progressão')],
 'abrigos':[('interior-animais','Plantas dos abrigos')],
 'estufa':[('interior-estufa','Planta da estufa')],
 'cenarios':[('descobertas-vale','Descobertas e passagens especiais'),('coleta-regional','Coleta por região'),('atlas-interiores','Atlas de interiores'),('viagens-montaria','Viagens e montaria')],
 'mina':[('interiores-historicos','Planta do salão')],
 'rotinas-moradores':[('saidas-moradores','Saídas e encontros'),('conversas-memorias','Conversas e memórias')],
 'tempo':[('festivais-concursos','Festivais e concursos')],
 'comecando':[('mochila-atalhos','Mochila e atalhos'),('partidas-salvas','Partidas salvas e recuperação'),('jornada-inicial','Primeira jornada e passagem da Vila')],
 'horta':[('irrigacao-automatica','Planejador de aspersores')],
 'maquinas':[('automacao-producao','Produção contínua')],
 'evolucao-ferramentas':[('oficina-ferramentas','Reparação e custos')],
 'bestiario':[('combate-expedicoes','Progressão nas expedições'),('armas-expedicoes','Armas e melhorias')],
 'catalogo':[('mochila-atalhos','Mochila e equipamentos')]
}.items(): related.setdefault(id,[]).extend(entries)
for id,links in related.items():
  html_links='<div class="guide-related">'+''.join(f'<a href="#{target}">{E(title)} ›</a>' for target,title in links)+'</div>'
  tpl=re.sub(r'(<section id="'+re.escape(id)+r'"[^>]*>)(.*?)(</section>)',lambda m:m[1]+m[2]+html_links+m[3],tpl,count=1,flags=re.S)

topic_titles=dict(re.findall(r'<section id="([^"]+)"[^>]*data-title="([^"]+)"',tpl))
topic_titles['atlas']='Atlas do Vale'
def topic_ids(patterns):
  return list(dict.fromkeys(id for p in patterns for id in (list(k for k in topic_titles if k.startswith(p[:-1])) if p.endswith('*') else [p])))
def topic_art(id,fallback):
  if id.startswith('regiao-'):return f'<img class="topic-thumb" src="sprites/region-{id[7:]}.webp" alt="" loading="lazy">'
  if id=='atlas':return portal_art('@map')
  if id.startswith('peixe-'):return catch_art('fish',id[6:])
  if id.startswith('chefe-') and (dest/('boss-'+id[6:]+'.png')).exists():return f'<img class="topic-thumb" src="sprites/boss-{id[6:]}.png" alt="" loading="lazy">'
  if id=='fauna':return '<img class="topic-thumb" src="sprites/animal-goat.png" alt="" loading="lazy">'
  if id=='abrigos':return portal_art('@house')
  distinct={'jornada-inicial':'seeds','quadro-pedidos':'@journal','ciclos-animais':'egg','visitas-propriedade':'honey','transporte-agua':'oldMap','construir-manter':'hammer','lan-entrada':'@controls','lan-mundo':'oldMap','lan-sono':'@house','lan-conexao':'@controls','partidas-salvas':'@journal','atributos-permanentes':'sword','fichas-companheiros':'@house','equipamentos-exploracao':'boots','resgate-mina':'bandage','progresso-resgates':'@journal','atlas-interiores':'@map','interior-casa':'@house','interior-animais':'egg','interior-estufa':'turnip','interiores-historicos':'lantern','viagens-montaria':'oldMap','fichas-moradores':'npc-rosa','presentes-amizade':'honey','historias-moradores':'@journal','conversas-memorias':'npc-bento','saidas-moradores':'oldMap','festivais-concursos':'daisy','mochila-atalhos':'backpack','oficina-ferramentas':'hammer','irrigacao-automatica':'waterPump','automacao-producao':'forge','combate-expedicoes':'sword','armas-expedicoes':'sword','pesca-progresso':'fishingRod','mina-expedicoes':'lantern','alimentos-efeitos':'heartyBreakfast','cultivo-avancado':'fertilizer','ecologia':'oakSeed','reciclagem':'gear','casinha-companheiros':'@house','sobreviventes':'@house','trilha-missoes':'@journal','controles':'@controls','tempo':'@journal','vigor':'herbalTonic','exaustao':'homemadeBread','estufa':'strawberry','evolucao-ferramentas':'hammer','rotinas-moradores':'@journal','servicos-detalhados':'goldIngot','bestiario':'lantern','recursos-detalhados':'stone','versoes':'@journal'}
  return portal_art(distinct.get(id,fallback))
category_pages=[]
for key,name,desc,art,patterns in portal_entries:
  ids=topic_ids(patterns)
  for id in ids:
    if id not in topic_titles:raise ValueError(f'Tópico ausente na categoria {key}: {id}')
  links=''.join(f'<a href="#{id}">{topic_art(id,art)}<span><strong>{topic_titles[id]}</strong></span><span class="topic-arrow" aria-hidden="true">›</span></a>' for id in ids)
  category_pages.append(f'<div class="frame category-page" id="categoria-{key}" data-title="{E(name)}" hidden><div class="panel-title">{portal_art(art)}<h2>{E(name)}</h2></div><p class="category-description">{E(desc)}</p><div class="category-topics">{links}</div></div>')
calc_links=[('tempo','Calendário interativo do vale','@journal'),('horta','Simulador de lucro agrícola','turnip'),('animais','Planejador de alimentação e produção','egg'),('maquinas','Planejador de processamento','cheesePress')]
category_pages.append('<div class="frame category-page" id="calculadoras" data-title="Calculadoras" hidden><div class="panel-title">'+portal_art('@work')+'<h2>Calculadoras</h2></div><div class="category-topics">'+''.join(f'<a href="#{id}" data-calculator="true">{portal_art(art)}<span><strong>{name}</strong></span><span class="topic-arrow" aria-hidden="true">›</span></a>' for id,name,art in calc_links)+'</div></div>')
tpl=tpl.replace('{{CATEGORYPAGES}}',''.join(category_pages))
Path(sys.argv[3]).write_text(tpl,encoding='utf-8')
style=tpl.split('<style>',1)[1].split('</style>',1)[0].replace("url('sprites/", "url('../sprites/")
for k,v in it.items():
  commerce=[]
  for m in D['merchants'].values():
    for side,label in [('buy','Comprar de'),('sell','Vender para')]:
      if k in (m.get(side) or {}):commerce.append(f'{label} {E(m["name"])}: {m[side][k]} C')
  crops=[]
  for crop in D['crops']:
    if k in (crop['seed'],crop['harvest']):
      crops.append(f'{page_link(crop["seed"])} → {page_link(crop["harvest"])} · '+', '.join(SEAS[s] for s in crop['seasons'])+f' · {crop["days"]} dias regados · semente {crop["seedPrice"]} C · venda {crop["salePrice"]} C'+(f' · rebrota {crop["regrow"]} dias' if crop.get('regrow') else ''))
  recipes=[]
  for recipe in D['recipes']:
    if k in (recipe.get('cost') or {}) or recipe.get('id')==k or recipe.get('output')==k:
      recipes.append(E(recipe.get('name', 'Receita'))+': '+ingredients(recipe.get('cost') or {}))
  for dish in D['dishes']:
    if k==dish['id'] or k in dish['ingredients']:
      recipes.append(page_link(dish['id'])+': '+ingredients(dish['ingredients'])+f' · {dish["price"]} C · +{dish["vigor"]} vigor')
  machines=[]
  for rec in D['machineRecipes']:
    ins=rec.get('ingredients',{rec['input']:rec['amount']}).copy()
    ins.update(rec.get('extra') or {})
    if k in ins or k in (rec['output'],rec['machine']):
      machines.append(page_link(rec['machine'])+': '+(ingredients(ins) or 'Sem carga')+' → '+page_link(rec['output'])+f' × {rec["quantity"]} · {rec["minutes"]} min')
  if k in D['machines']:
    m=D['machines'][k]
    machines.insert(0,('Obtida por enxame dos ipês' if k=='beehive' else f'Aprender com {E(npcN.get(m["npc"],m["npc"]))}: {m["learnFee"]} C · Materiais: '+ingredients(m['cost']))+f' · Largura: {m["width"]}')
  projects=[E(p['name'])+': '+ingredients(p['items']) for p in D['projects'] if k in p['items']]
  buildings=[E(b['name'])+': '+ingredients(b['cost']) for b in D['farm'].values() if k in b['cost']]
  forage=[E(str(f['area']))+' · recurso coletável' for f in D['forage'] if f['item']==k]
  sections=block('Comércio — preços base',commerce)+block('Cultivo',crops)+block('Receitas relacionadas',recipes)+block('Produção e máquinas',machines)+block('Obras e construções',projects+buildings)+block('Coleta',list(dict.fromkeys(forage)))
  pic=sprite(k).replace('src="sprites/','src="../sprites/')
  body='<header class="item-hero">'+(pic or '<i class="hud-icon icon-bag" aria-hidden="true"></i>')+'<div><div class="eyebrow">After Rain · Enciclopédia</div><h1>'+E(v['name'])+'</h1><p>'+E(v.get('desc') or '')+'</p><p class="item-meta">Identificador: <code>'+E(k)+'</code></p></div></header>'
  body+='<section><p>Dados extraídos dos catálogos do jogo. Ofertas e acesso podem variar com o progresso.</p></section>'
  if commerce:body+='<section><a href="../almanaque.html#ofertas-diarias">Consultar ofertas diárias e estoque ›</a> · <a href="../almanaque.html#servicos-condicionais">Ofertas especiais ›</a></section>'
  body+=sections or '<section><p>Não há relações adicionais nos catálogos exportados.</p></section>'
  (pages/(k+'.html')).write_text('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>'+E(v['name'])+' | After Rain</title><style>'+style+'</style><main class="item-page"><a class="back-link" href="../almanaque.html#catalogo">← Voltar à enciclopédia</a>'+body+'</main></html>',encoding='utf-8')
