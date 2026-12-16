"""Atlas 3.1: one region per scene, from exported game catalogs."""
from html import escape as E
from collections import Counter
from PIL import Image

DESCRIPTIONS={
'property':'Sua base para restaurar, cultivar e construir.',
'village':'Comércio, serviços, moradores e centro comunitário.',
'orchard':'Árvores frutíferas, prensa antiga e galpão.',
'forest':'Coleta de materiais naturais e captura de animais.',
'fishingLake':'Pesca, cabana e passagem ao Platô da Nascente.',
'cityForest':'Caminho entre a Vila, o lago e as Ruínas.',
'ruins':'Vestígios do passado e caminho para a ferrovia.',
'railway':'Estação e estruturas ferroviárias.',
'highland':'Nascente e acesso à Mina Antiga.',
'survivorCamp':'Acampamento acessível pelo progresso comunitário.',
'swamp':'Íris azul, fauna e lagoa com jacaré.',
'openFields':'Pastagens, rio e ipês.',
'coast':'Praia, conchas, areia e pesca noturna.'}
CAT={'passagens':'Passagens','recursos':'Recursos','locais':'Locais','moradores':'Moradores','inimigos':'Perigos'}
def render_atlas(D,dest,areas,N,sprite,link,cost,animal_names,resident_tbl):
 a=D['atlas']; layout=a['layout']; cards=[]; sections=[]; nodes=[]
 im=Image.open('docs/cenarios/mapa-do-vale.jpg')
 def regionlink(k):return f'<a href="#regiao-{k}">{E(areas[k])}</a>'
 def block(heading,body):return f'<div class="region-block"><h3>{heading}</h3>{body}</div>'
 def itemrow(art,title,detail):return f'<div class="atlas-record">{art}<div><strong>{title}</strong><small>{detail}</small></div></div>'
 for key,bounds in layout.items():
  x,y,w,h=(bounds[k] for k in ('x','y','width','height')); name=areas[key]
  # The original atlas uses a 1:5 raster of scene coordinates with a decorative header.
  l,t=round((x+3648)*.2),round((y+3488)*.2+112)
  art=f'region-{key}.webp'; im.crop((l,t,l+round(w*.2),t+round(h*.2))).save(dest/art,quality=91)
  points=[]; connections=[]; categories={'passagens'}
  def point(cat,label,p,detail=''):
   px,py=p['x']/w*100,p['y']/h*100
   if 0<=px<=100 and 0<=py<=100:points.append((cat,label,max(4,min(96,px)),max(5,min(95,py)),detail))
  for p in a['passages']:
   if key not in (p['a'],p['b']):continue
   other=p['b'] if p['a']==key else p['a']; loc=p['from'] if p['a']==key else p['to']
   direction=p['forward'] if p['a']==key else p['back']
   gate=p.get('forwardGate') if p['a']==key else p.get('backGate')
   desc=direction+(' · '+D['systems41']['gates'][gate] if gate else ' · Passagem direta documentada.')
   connections.append(itemrow('',regionlink(other),E(desc)))
   point('passagens',areas[other],loc,desc)
  resources=[]; collectible=set()
  forage=[p for p in a['forage'] if p['area']==key]
  if key=='orchard':forage += [{**p,'regrow':a['orchard']['regrow']} for p in a['orchard']['fruit']]
  for k,c in Counter(p['item'] for p in forage).items():
   p=next(p for p in forage if p['item']==k); detail=f'{c} pontos · renovação em {p["regrow"]} dias'
   if key=='orchard':detail+=' · '+', '.join({'spring':'Primavera','summer':'Verão','autumn':'Outono','winter':'Inverno'}.get(v,v) for v in a['orchard']['seasons'].get(k,[]))
   resources.append(itemrow(sprite(k),link(k),detail));collectible.add(k)
  for p in forage:point('recursos',N(p['item']),p,f'Renovação em {p["regrow"]} dias; disponibilidade sujeita à estação quando aplicável.')
  if key in a['dynamic']['limits']:
   for r in a['dynamic']['types']:
    drops=r['drops']; collectible.update(drops)
    tool={'hand':'Mãos','pickaxe':'Picareta','hatchet':'Machado'}.get(r['tool'],r['tool'])
    delay=f'{r["minutes"]//1440} dias' if r['minutes']>=1440 else f'{r["minutes"]//60} h no jogo'
    resources.append(itemrow(sprite(next(iter(drops))),E(r['label']),f'{tool} · {r["hits"]} ação(ões) · {cost(drops)} · {delay}'))
  if key=='openFields':
   for k,c in Counter(p['item'] for p in D['systems41']['meadow']).items():
    patch=next(p for p in D['systems41']['meadow'] if p['item']==k);resources.append(itemrow(sprite(k),link(k),f'{c} pontos · {patch["amount"]} por ponto · {patch["regrow"]} dias'));collectible.add(k)
   resources.append(itemrow(sprite('hardwood'),link('hardwood'),'Ipês: machadinha de ferro ou melhor; 6 golpes, 7 dias para rebrotar.'));collectible.add('hardwood')
  if resources:categories.add('recursos')
  animals=[]
  for g in D['wild'].get(key,[]):
   k=g['kind']; path=f'animal-{k}.png'; icon=f'<img class="game-sprite" src="sprites/{path}" alt="">' if (dest/path).is_file() else ''
   animals.append(itemrow(icon,E(animal_names.get(k,k)),f'{g["min"]}–{g["max"]} por dia (aparecimento variável)'))
  if animals:categories.add('animais')
  landmarks=[]; enemies=[]
  for p in a['landmarks'].get(key,[]):
   danger=key=='swamp' and p['id']=='alligator'; cat='inimigos' if danger else 'locais'
   detail='Posição inicial registrada no mapa histórico; o animal pode se deslocar.' if danger else 'Ponto de referência do cenário.'
   (enemies if danger else landmarks).append(itemrow('',E(p['name']),detail));point(cat,p['name'],p,detail);categories.add(cat)
  residents=''
  if key=='village':
   categories.add('moradores')
   residents='<div class="atlas-records">'+''.join(itemrow('',E(p['name']),'Posição base; rotinas e horários alteram a presença.') for p in a['npcPositions'])+'</div><p><a href="#rotinas-moradores">Consultar horários e serviços dos moradores</a></p>'
   for p in a['npcPositions']:point('moradores',p['name'],p,'Posição base, não localização em tempo real.')
  elif key=='fishingLake':
   residents='<p>Wener visita o lago entre '+E(D['fisherHours']['label'])+'. A presença depende da introdução e do deslocamento.</p>';categories.add('moradores')
  fishing=''
  if key in ('fishingLake','coast'):
   categories.add('pesca');fishing=itemrow(sprite('fishingRod'),'Pesca de peixes raros','À noite (19h–5h), com farol aceso.' if key=='coast' else 'Possível no Lago da Cachoeira.')
  summary=f'{len(connections)} '+('passagem' if len(connections)==1 else 'passagens')
  if animals:summary+=f' · {len(animals)} tipos de fauna'
  elif resources:summary+=f' · {len(resources)} tipos de coleta'
  cards.append(f'<a class="poi-card region-card" data-neighbors="{",".join(p["b"] if p["a"]==key else p["a"] for p in a["passages"] if key in (p["a"],p["b"]))}" data-categories="{" ".join(sorted(categories))}" href="#regiao-{key}"><img class="region-thumb" src="sprites/{art}" loading="lazy" alt=""><div><strong>{E(name)}</strong><small>{E(DESCRIPTIONS[key])}</small><span class="region-meta">{summary}</span></div><span aria-hidden="true" class="region-arrow">›</span></a>')
  markers=''.join(f'<button type="button" class="region-pin pin-{cat}" data-kind="{cat}" data-label="{E(label,quote=True)}" data-info="{E(detail,quote=True)}" style="left:{px:.3f}%;top:{py:.3f}%" aria-label="{E(label,quote=True)}" title="{E(label,quote=True)}">{ {"passagens":"P","recursos":"R","locais":"L","moradores":"M","inimigos":"!"}[cat]}</button>' for cat,label,px,py,detail in points)
  filters=''.join(f'<button data-region-filter="{k}" aria-pressed="false">{v}</button>' for k,v in CAT.items() if any(p[0]==k for p in points))
  maphtml=f'<div class="region-map"><div class="atlas-toolbar region-map-tools"><button data-region-zoom="-50">−</button><button data-region-zoom="50">+</button><button data-region-zoom="0">Ajustar</button></div><div class="region-map-viewport"><div class="region-map-layer"><img class="region-map-image" src="sprites/{art}" width="{round(w*.2)}" height="{round(h*.2)}" alt="Recorte histórico de {E(name)}">{markers}</div></div><div class="atlas-toolbar region-map-filters"><button data-region-filter="todos" aria-pressed="true">Todos</button>{filters}</div><p class="region-map-detail" aria-live="polite">Toque em um marcador para ver os detalhes.</p><small class="region-map-note">Imagem do mapa de 22/11/2026; marcadores aproximados a partir das coordenadas do jogo. Não representa alterações durante a partida.</small></div>'
  body=block('Acesso e conexões','<div class="atlas-records">'+''.join(connections)+'</div>')
  extras=[e for e in D['systems41']['edges'] if e['from']==key and e['mode']!='walk']
  if extras:body+=block('Atalhos e transporte','<div class="atlas-records">'+''.join(itemrow('',regionlink(e['to']),E(e['instruction']+' · '+D['systems41']['gates'][e['gate']]+(f' {e["coins"]} C / {e["minutes"]} min.' if e['mode']=='train' else ''))) for e in extras)+'</div>')
  body+='<div class="guide-related"><a href="#coleta-regional">Coleta por região e estação ›</a><a href="#descobertas-vale">Descobertas e passagens especiais ›</a></div>'
  for heading,rows in [('Recursos e coleta',resources),('Fauna capturável',animals),('Locais de interesse',landmarks),('Perigos registrados',enemies)]:
   if rows:
    intro='<p>Os recursos naturais variam de posição. O limite do campo de geração é '+str(a['dynamic']['limits'][key])+' pontos; os valores abaixo são rendimentos-base.</p>' if heading=='Recursos e coleta' and key in a['dynamic']['limits'] else ''
    body+=block(heading,intro+'<div class="atlas-records">'+''.join(rows)+'</div>')
  if fishing:body+=block('Pesca',fishing+'<p><a href="#pesca">Consultar o guia de pesca</a></p>')
  if residents:body+=block('Moradores e rotinas',residents)
  if collectible:body+=block('Lista de coleta','<p>Marque os itens que pretende buscar nesta visita.</p><div class="atlas-checklist">'+''.join(f'<label><input type="checkbox">{sprite(k)} {link(k)}</label>' for k in sorted(collectible,key=N))+'</div>')
  body+=f'<details class="atlas-extra"><summary>Ficha geográfica e fontes</summary><p>Origem: ({x}, {y}) px. Dimensões: {w} × {h} px. {len(points)} pontos mapeados. Catálogos do jogo e mapa histórico; informações não registradas não implicam ausência no jogo.</p></details>'
  sections.append(f'<section id="regiao-{key}" class="region-page" data-title="{E(name)}"><a class="region-back" href="#atlas">← Voltar ao Atlas</a><h2>{E(name)}</h2><p>{E(DESCRIPTIONS[key])}</p>{maphtml}{body}</section>')
  nodes.append(f'<a href="#regiao-{key}" aria-label="{E(name)}"><rect x="{x+70}" y="{y+70}" width="{w-140}" height="{h-140}" rx="110"/><text x="{x+w/2}" y="{y+h/2}">{E(name)}</text></a>')
 return ''.join(cards),'<svg class="atlas-schematic" viewBox="-3600 -3450 16000 10500" xmlns="http://www.w3.org/2000/svg" aria-label="Mapa esquemático do vale">'+''.join(nodes)+'</svg>',sections
