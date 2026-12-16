"""Wiki 3.5 — focused social guides, portraits from game's original/refined frames."""
from html import escape as E
from pathlib import Path
from PIL import Image
import json

def resident_art(dest,root,npcs,icons):
 for npc in npcs:
  folder=root/'assets/visual/village'/npc
  # Use the same idle south repair frame as the game when a repair exists.
  repair_path=folder/'personagem.json'
  repair=json.loads(repair_path.read_text()).get('southRepair') if repair_path.is_file() else None
  if repair:
   f=repair['frames'][0]
   with Image.open(folder/repair['file']) as source:
    im=source.convert('RGBA').crop((f['x'],f['y'],f['x']+f['width'],f['y']+f['height']))
    im.putalpha(im.getchannel('A').point(lambda a:255 if a>=160 else 0))
  else:
   with Image.open(folder/'Idle/rotations/south.png') as source:im=source.convert('RGBA')
  bounds=im.getbbox()
  if not bounds:raise ValueError('Empty resident art '+npc)
  im=im.crop(bounds)
  key='npc-'+npc; target=dest/(key+'.png');im.save(target);icons[key]=target.name

def render_systems35(D,N,sprite,link,cost,names):
 S=D['systems35']; F=D['friendship']; G=D['socialGuide']; pages=[]
 def npc(k):return E(names.get(k,k))
 def clock(m):return f'{m//60:02d}:{m%60:02d}'
 def row(k,title,detail):return f'<div class="atlas-record">{sprite(k)}<div><strong>{title}</strong><small>{detail}</small></div></div>'
 def records(rows):return '<div class="atlas-records">'+''.join(rows)+'</div>'
 def guide(id,title,intro,body,sources):
  pages.append(f'<section id="{id}" data-title="{E(title)}" class="system-guide"><h2>{E(title)}</h2><p>{intro}</p>{body}<details class="guide-source"><summary>Fonte e versão dos dados</summary><ul>'+''.join(f'<li><code>{E(s)}</code></li>' for s in sources)+'</ul></details></section>')
 def related(*links):return '<div class="guide-related">'+''.join(f'<a href="#{id}">{E(title)} ›</a>' for id,title in links)+'</div>'
 def tbl(headers,rows):return '<div class="tbl guide-table"><table><thead><tr>'+''.join(f'<th scope="col">{E(h)}</th>' for h in headers)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td data-label="{E(h)}">{v}</td>' for h,v in zip(headers,r))+'</tr>' for r in rows)+'</tbody></table></div>'
 o_by={o['id']:o for o in S['outings']}; season=['Primavera','Verão','Outono','Inverno']
 regions={'orchard':('Pomar Abandonado','orchard'),'swamp':('Pântano','swamp'),'ruins':('Ruínas','ruins'),'railway':('Estação Ferroviária','railway'),'coast':('Costa das Marés','coast'),'openFields':('Campos Abertos','openFields')}
 body='<div class="resident-directory">'
 for p in D['residents']:
  k=p['id']; title=npc(k); role=E(p['role']); social=k in S['npcs']
  body+=f'<article class="resident-card">{sprite("npc-"+k) if social else ""}<div><h3>{title}</h3><p>{role}</p>'
  if social:
   body+='<p><b>Adora:</b> '+', '.join(link(i) for i in F['tastes'][k]['loved'][:3])+'</p>'
   if S['rests'][k]:body+='<p><b>Folgas:</b> '+', '.join(map(str,S['rests'][k]))+' de cada estação.</p>'
   if k in o_by:body+='<p><b>Saída:</b> '+E(regions[o_by[k]['area']][0])+'</p>'
   body+=f'<button type="button" class="resident-gift-link" data-resident="{k}">Consultar presentes ›</button>'
  else:body+='<p>Não consta no catálogo de afinidade dos dez moradores sociais.</p>'
  body+='</div></article>'
 body+='</div>'+related(('rotinas-moradores','Rotinas e localização'),('servicos-detalhados','Comércio e serviços'),('historias-moradores','Histórias pessoais'))
 guide('fichas-moradores','Fichas dos moradores','Encontre a atividade, os gostos e as rotinas de cada morador. As imagens dos dez moradores sociais são recortes dos próprios sprites do jogo.',body,['src/data/village.ts','src/data/npc-gifts.ts','src/data/village-schedule.ts','src/systems/npc-outings.ts','public/assets/visual/village'])
 taste_labels={'loved':'Adora','liked':'Gosta','neutral':'Neutro','disliked':'Não gosta'}
 ids=sorted(next(iter(S['tastes'].values())),key=lambda k:N(k).casefold())
 opts=''.join(f'<option value="{E(k)}">{npc(k)}</option>' for k in S['npcs'])
 items=''.join(f'<option value="{E(k)}">{E(N(k))}</option>' for k in ids)
 data=json.dumps({'tastes':S['tastes'],'affinity':F['affinity'],'labels':taste_labels,'rewards':F['rewardLevels'],'answer':G['answerAffinity']},ensure_ascii=False).replace('<','\\u003c')
 body='<h3>Consulte antes de presentear</h3><p>Contém as preferências reais, inclusive itens neutros e pratos preparados. O resultado não altera o seu save.</p>'
 body+=f'<div id="gift-planner" class="social-planner"><label for="gift-npc">Morador</label><select id="gift-npc">{opts}</select><label for="gift-item">Presente</label><select id="gift-item">{items}</select><output id="gift-result" aria-live="polite"></output><h3>Planejar afinidade</h3><label for="gift-current">Afinidade atual</label><input id="gift-current" type="number" min="-100" max="100" value="0"><label for="gift-target">Objetivo</label><select id="gift-target"><option value="3">3 — À vontade</option><option value="8">8 — Amizade</option><option value="15">15 — Grande amizade</option><option value="25" selected>25 — Melhores amigos</option></select><label for="gift-conversation">Resposta diária adicional</label><select id="gift-conversation"><option value="0">Nenhuma</option><option value="2">Agradável (+2)</option><option value="1">Neutra (+1)</option><option value="-2">Desagradável (−2)</option><option value="-1">Distante (−1)</option></select><output id="gift-days" aria-live="polite"></output></div><script type="application/json" id="gift-data">{data}</script>'
 body+='<h3>Regras diárias</h3><p>Um presente e uma resposta por dia para cada morador social. A reação descoberta fica registrada (até '+str(S['knownLimit'])+' itens conhecidos por morador). O presente consome uma unidade. A afinidade varia de −100 a 100; comida preparada agrada quando não existe preferência explícita. A consulta não inclui os itens bloqueados pelo jogo.</p>'+tbl(['Reação','Afinidade'],[[taste_labels[k],f'{v:+d}'] for k,v in F['affinity'].items()])
 body+='<h3>Recompensas de amizade</h3><p>Nos níveis 8, 15 e 25, cada morador entrega um presente uma única vez. Se faltar espaço, a recompensa fica pendente e pode ser recolhida ao conversar novamente. O planejamento assume a mesma ação todos os dias e ignora histórias, saídas e festivais.</p>'+records([row('npc-'+k,npc(k),'<br>'.join(f'{level}: {cost(r["items"])}' for level,r in zip(F['rewardLevels'],F['rewards'][k]))) for k in S['npcs']])
 body+=related(('fichas-moradores','Fichas dos moradores'),('conversas-memorias','Conversas e memórias'),('servicos-detalhados','Preferências completas e itens bloqueados'))
 guide('presentes-amizade','Presentes e planejamento de amizade','Descubra o efeito de um presente e quantos dias de ações repetidas faltam para o objetivo escolhido.',body,['src/systems/npc-gifts.ts','src/data/npc-gifts.ts','src/data/npc-answers.ts','src/systems/npc-social-state.ts'])
 body='<p>As histórias são sequenciais: os capítulos exigem afinidade mínima e itens na mochila. A entrega avança uma parte e concede +'+str(G['storyAffinity'])+' de amizade. Recompensas com itens exigem espaço; moedas e receitas são adicionadas após sucesso. Abra a ficha para ver requisitos e prêmios (spoilers).</p>'
 for k,story in G['stories'].items():
  body+=f'<details class="social-story"><summary>{sprite("npc-"+k)}<span>{npc(k)} — {E(story["title"])}</span></summary>'
  for i,p in enumerate(story['parts'],1):
   r=p['reward']; reward=[]
   if r.get('items'):reward.append(cost(r['items']))
   if r.get('coins'):reward.append(str(r['coins'])+' C')
   if r.get('recipe'):reward.append('Receita: '+E(N(r['recipe'])))
   body+=f'<h4>Parte {i} — {E(p["title"])}</h4><p><b>Afinidade:</b> {p["affinity"]} · <b>Entregar:</b> {cost(p["need"])}<br><b>Receber:</b> {", ".join(reward)}</p>'
  body+='</details>'
 body+=related(('presentes-amizade','Planejar afinidade'),('servicos-detalhados','Diálogos completos das histórias'))
 guide('historias-moradores','Histórias pessoais e entregas','Acompanhe os dez arcos narrativos, com três partes cada, sem revelar a conclusão por padrão.',body,['src/data/npc-stories.ts','src/systems/npc-stories.ts'])
 body='<h3>Conversas e respostas</h3><p>A apresentação aparece na primeira visita; depois, a conversa é sorteada sem repetir a anterior. Uma resposta por dia; as respostas de conversa detalhada e social simples consomem a mesma oportunidade diária.</p>'+tbl(['Tipo de resposta','Afinidade'],[[n,f'{v:+d}'] for n,v in [('Agradável',G['answerAffinity']['good']),('Neutra',G['answerAffinity']['neutral']),('Desagradável',G['answerAffinity']['bad']),('Calorosa (simples)',1),('Distante (simples)',-1)]])
 body+='<h3>O que muda com a amizade?</h3>'+tbl(['Afinidade mínima','Estado'],[['−100 a −4','Um pouco distantes'],['−3 a 2','Conhecendo melhor']]+[[str(x['affinity']),E(x['label'])] for x in S['labels'] if x['affinity'] in (3,8,15,25)])
 body+='<p>Cumprimentos, escolhas, histórias e presentes mudam com a afinidade; o sistema consultado não modifica preços, horários ou comércio por amizade. Não há mecânica de namoro ou casamento documentada no código social atual.</p><h3>Memórias de Bento</h3><p>As lembranças podem ser mencionadas no máximo uma vez por dia por morador e cada lembrança tem intervalo de '+str(G['social']['memoryCooldownDays'])+' dias. Registros antigos podem preencher memórias, sem conceder afinidade retroativa.</p>'
 memory={'first-trip':'Primeira viagem à mina','gallery':'Galerias e passagens descobertas','fled-zombies':'Recuo dos zumbis','request-interrupted':'Pedido interrompido','request-completed':'Pedido concluído','rescue':'Resgate na mina','productive-trip':'Viagem produtiva'}
 body+=records([row('npc-bento',memory[k],'Evento registrado no progresso da mina.') for k in S['memories']])
 body+='<h3>Conversa entre moradores</h3><p>As relações dos pares são independentes da afinidade com o jogador. O encontro completo acrescenta +1 ou retira 1 quando há divergência. Um par não inicia duas conversas no mesmo dia; pares em afinidade negativa têm encontros menos frequentes. Bento também pode compartilhar memórias da mina.</p>'+related(('servicos-detalhados','Ver alternativas de diálogo (spoilers)'),('mina-expedicoes','Expedições da mina'))
 guide('conversas-memorias','Conversas, relações e memórias','Entenda o efeito das escolhas e dos encontros sociais do vale.',body,['src/data/npc-conversations.ts','src/data/npc-answers.ts','src/systems/npc-social.ts','src/data/npc-social.ts'])
 body='<h3>Saídas de trabalho</h3><p>As datas abaixo se repetem a cada estação de '+str(S['seasonDays'])+' dias. A saída normal não acontece com chuva, na folga ou enquanto um festival tem prioridade. No cenário indicado, fale com o morador para receber o presente daquela saída: uma vez por dia e +1 de amizade, se houver espaço na mochila.</p>'
 body+=records([row('npc-'+o['id'],npc(o['id'])+' — '+E(o['activity']),E(regions[o['area']][0])+' · '+clock(o['start'])+'–'+clock(o['end'])+'<br>Dias da estação: '+', '.join(map(str,o['days']))+'<br>Presente: '+cost(o['gift']['items'])) for o in S['outings']])
 body+='<h3>Folgas e pousada</h3><p>Na folga, o morador passeia entre '+clock(S['stroll']['start'])+' e '+clock(S['stroll']['end'])+' se o tempo estiver aberto; com chuva pode ir à pousada. Três hóspedes por noite em rodízio, depois do fechamento da loja até '+clock(S['inn']['end'])+'. Os grupos abaixo se repetem por dia absoluto.</p>'+tbl(['Dia no ciclo','Hóspedes'],[[str(x['day']),', '.join(npc(k) for k in x['guests'])] for x in S['inn']['rotation']])+related(('rotinas-moradores','Horários e localização'),('festivais-concursos','Festivais'))
 guide('saidas-moradores','Saídas, folgas e encontros','Planeje onde encontrar os moradores quando não estiverem na loja.',body,['src/systems/npc-outings.ts','src/data/village-schedule.ts','src/systems/calendar.ts'])
 body='<h3>Datas e concursos</h3><p>Um festival por estação, sempre na mesma data. Durante a festa, os moradores sociais se reúnem no local indicado. Entregue ao anfitrião a quantidade de um único item válido; os itens são consumidos. Cada concurso pode ser concluído uma vez por ano de '+str(S['yearDays'])+' dias.</p>'
 for f in S['festivals']:
  r=f['reward']; body+=f'<article class="social-festival"><h3>{E(f["name"])}</h3>'+row('npc-'+f['host'],npc(f['host'])+' · '+season[f['seasonIndex']]+' '+str(f['dayOfSeason']),clock(f['start'])+'–'+clock(f['end'])+' · '+('Praça da Vila' if f['place']=='village' else 'Costa das Marés'))+f'<p><b>{E(f["contest"]["name"])}:</b> {f["contest"]["amount"]} de um dos itens aceitos.</p><details><summary>Itens aceitos</summary><div class="festival-items">'+''.join('<span>'+sprite(k)+link(k)+'</span>' for k in f['contest']['options'])+'</div></details><p><b>Prêmio:</b> {r["coins"]} C'+(', '+cost(r['items']) if r.get('items') else '')+' · +2 de afinidade com o anfitrião'+(' e +'+str(r['affinityAll'])+' com cada morador social (incluindo o anfitrião)' if r.get('affinityAll') else '')+'.</p></article>'
 body+='<p>Reserve espaço antes de entregar. Não é necessário comparar qualidade ou competir contra pontuações: a rotina atual valida a quantidade e a disponibilidade do concurso.</p>'+related(('tempo','Calendário interativo'),('saidas-moradores','Saídas dos moradores'))
 guide('festivais-concursos','Festivais e concursos do vale','Prepare os itens certos antes de viajar para a festa. Consulte anfitriões, horários e recompensas.',body,['src/systems/festivals.ts','src/systems/calendar.ts'])
 return ''.join(pages)
