"""Optional journey roadmap, a local checklist and a source-driven first-year planting calendar."""
from html import escape as E
import json

STAGES=[
 ('inicio','Primeiros dias','Suprimentos, horta e ferramentas básicas'),
 ('vila','Abrir a Vila','Wener, comércio, alimentação e renda'),
 ('fazenda','Desenvolver a propriedade','Abrigos, máquinas e produção constante'),
 ('vale','Expandir pelo Vale','Mineração, projetos e novas regiões')
]
# Editorial recommendations, not mandatory objectives or fixed dates.
TASKS=[
 ('suprimentos','inicio','base','seeds','Recolher suprimentos da casa','jornada-inicial','Recolha o pacote de sementes e o regador; são entregas únicas.'),
 ('agua','inicio','base','waterPump','Encher o regador','jornada-inicial','Use o poço ou a água antes de ir para a horta.'),
 ('plantar','inicio','agricultura','turnip','Plantar os primeiros nabos','horta','Use os canteiros disponíveis; regue a cada dia seco.'),
 ('coletar','inicio','base','branch','Juntar galhos, fibras e pedras','coleta','Guarde insumos para fabricar componentes em vez de vender tudo.'),
 ('ferramentas','inicio','base','hatchet','Fabricar machadinha, picareta e martelo','fabricacao','Cabos, pedras lascadas e corda são componentes iniciais.'),
 ('bancada','inicio','base','board','Fazer tábuas e instalar bancada','construir-manter','Corte árvores, prepare tábuas e monte a bancada; depois fabrique o serrote.'),
 ('descanso','inicio','base','meal','Dormir e manter o vigor','vigor','Planeje retorno à casa antes de esgotar o vigor.'),
 ('colher','inicio','agricultura','turnip','Fazer a primeira colheita','horta','Nabo devolve semente; reserve parte para replantar ou entregar.'),
 ('wener','vila','exploracao','fishingRod','Conversar com Wener no lago','regiao-fishingLake','A apresentação concede a primeira vara e desbloqueia a Vila.'),
 ('vila','vila','exploracao','oldMap','Conhecer os moradores e lojas','fichas-moradores','Atravesse a estrada leste após a apresentação de Wener.'),
 ('sementes','vila','agricultura','carrotSeeds','Escolher sementes da estação','planejar-ano','Consulte a data da primeira colheita antes de comprar.'),
 ('pesca','vila','economia','fish','Pescar e registrar espécies','pesca-progresso','Compare a venda de capturas e guarde peixe para pedidos ou cozinha.'),
 ('pedidos','vila','economia','wood','Cumprir pedidos do quadro','quadro-pedidos','Compare quantidade, prazo e pagamento antes de entregar.'),
 ('comida','vila','base','campfire','Preparar comida e recuperar vigor','cozinha','Use receitas conhecidas; Helena ensina outras.'),
 ('venda','vila','economia','goldIngot','Separar estoque para venda e reserva','ofertas-diarias','Confira a oferta do dia, compradores e qualidade.'),
 ('enxada','fazenda','agricultura','hoe','Ampliar horta gradualmente','cultivo-avancado','Aumente a área apenas quando puder regá-la e colher.'),
 ('corda','fazenda','animais','cord','Fabricar corda e trazer animais','fauna','Planeje o trajeto e prepare um abrigo adequado.'),
 ('galinheiro','fazenda','animais','egg','Concluir galinheiro e abastecer cocho','abrigos','Reserve materiais da base e da obra, e alimento para o ciclo diário.'),
 ('silo','fazenda','animais','hay','Construir silo e guardar palha','ciclos-animais','Armazene alimento antes de expandir o rebanho.'),
 ('curral','fazenda','animais','milk','Preparar curral ou aprisco','abrigos','Escolha animais e ferramentas de coleta adequadas.'),
 ('maquina','fazenda','economia','cheesePress','Aprender uma máquina ligada à sua produção','maquinas','Queijeira, moinho ou outra máquina conforme os insumos que já consegue obter.'),
 ('processar','fazenda','economia','cheese','Comparar vender matéria-prima ou processar','valor-processamento','Considere o rendimento do lote, tempo e custo de instalação.'),
 ('reciclar','fazenda','economia','scrap','Separar sucata com Ícaro','reciclagem','Peças têm rendimento aleatório; reserve materiais para projetos.'),
 ('luz','vale','exploracao','lantern','Preparar luz, comida e acesso à Mina','mina-expedicoes','Explore com cautela e use o guia de perigos e pedidos.'),
 ('ferro','vale','exploracao','ironIngot','Fundir ferro e aprimorar ferramentas','oficina-ferramentas','Priorize ferramenta usada na atividade principal; encomendas têm materiais e prazo.'),
 ('regioes','vale','exploracao','oldMap','Explorar novas regiões e passagens','atlas','Confira bloqueios, custos do trem e recursos de cada região.'),
 ('ipes','vale','base','hardwood','Coletar madeira nobre nos Campos','coleta-regional','Use machado de ferro ou melhor; respeite renovação dos ipês.'),
 ('casa','vale','base','furniture','Planejar a ampliação da casa','rotas-obras','A sala maior precede o quarto e a cozinha nova.'),
 ('estufa','vale','agricultura','glass','Planejar estufa para cultivo fora de estação','rotas-obras','Considere custo da primeira estufa e sua ampliação.'),
 ('comunidade','vale','exploracao','cloth','Restaurar casa comunitária e abrir acampamento','sobreviventes','As três etapas têm entregas próprias; não confunda com obra da casa.'),
 ('vale-obras','vale','exploracao','gear','Escolher obras do Vale pela ordem de desbloqueio','rotas-obras','Moinho, ponte, farol e estação formam uma cadeia.'),
]
FOCUS={'base':'Base e sobrevivência','agricultura':'Agricultura','animais':'Animais','economia':'Economia','exploracao':'Exploração'}

def render_systems43(D,N,sprite,link,cost):
 S=D['systems43'];I=S['initial'];pages=[]
 def guide(id,title,intro,body,sources):
  pages.append(f'<section id="{id}" data-title="{E(title)}" class="system-guide"><h2>{E(title)}</h2><p>{intro}</p>{body}<details class="guide-source"><summary>Fonte e versão dos dados</summary><ul>'+''.join(f'<li><code>{E(s)}</code></li>' for s in sources)+'</ul></details></section>')
 def related(*pairs):return '<div class="guide-related">'+''.join(f'<a href="#{i}">{E(t)} ›</a>' for i,t in pairs)+'</div>'
 def fmt(n):return f'{n:,}'.replace(',','.')
 stageopts=''.join(f'<option value="{id}">{E(name)}</option>' for id,name,_ in STAGES)
 focusopts=''.join(f'<option value="{id}">{E(name)}</option>' for id,name in FOCUS.items())
 body=f'<div class="journey-start"><strong>Partida nova</strong><div class="journey-stats"><span><b>{I["coins"]} C</b>Coroas iniciais</span><span><b>{I["seeds"]}</b>Sementes na casa</span><span><b>{I["waterCapacity"]}</b>Regas por carga</span></div></div>'
 body+='<div class="journey-control"><h3>Meu roteiro de evolução</h3><p>As sugestões não são exigências do jogo. Marque no seu ritmo; o progresso fica neste navegador e não altera a trilha oficial de missões nem seu save.</p><div class="journey-filters"><label>Etapa<select id="journey-stage"><option value="all">Todas</option>'+stageopts+'</select></label><label>Interesse<select id="journey-focus"><option value="all">Todos</option>'+focusopts+'</select></label></div><label class="journey-hide"><input type="checkbox" id="journey-hide"> Mostrar apenas pendências</label><div class="journey-summary"><strong id="journey-count" aria-live="polite">0 de '+str(len(TASKS))+' tarefas</strong><progress id="journey-progress" max="'+str(len(TASKS))+'" value="0"></progress><button type="button" id="journey-reset">Limpar roteiro</button></div><p id="journey-visible" aria-live="polite"></p></div>'
 for st,title,desc in STAGES:
  body+=f'<div class="journey-group" data-journey-group="{st}"><h3>{E(title)}</h3><p>{E(desc)}</p><div class="journey-grid">'
  for id,stage,focus,art,name,topic,detail in TASKS:
   if stage!=st:continue
   body+=f'<article class="journey-task" data-stage="{stage}" data-focus="{focus}"><label>{sprite(art)}<span><strong>{E(name)}</strong><small>{E(FOCUS[focus])}</small></span><input type="checkbox" data-journey-task="{id}" aria-label="{E(name)}"></label><p>{E(detail)}</p><a href="#{topic}">Consultar guia ›</a></article>'
  body+='</div></div>'
 body+=related(('planejar-ano','Planejar o primeiro ano'),('trilha-missoes','Trilha oficial de conquistas'),('rotas-obras','Custos e pré-requisitos das obras'))
 guide('plano-jornada','Meu plano de jornada','Um roteiro prático para sair da propriedade abandonada e construir uma rotina sustentável no Vale.',body,['src/systems/save.ts','src/systems/home-supplies.ts','src/data/watering-can.ts','src/data/missions.ts','src/data/projects.ts','src/systems/village-introduction.ts','src/systems/farming.ts'])
 # Seasonal goals and actual festival data
 priorities={
  'spring':('Estabelecer a horta e conhecer a Vila. Replantar nabos, guardar ingredientes para pedidos e começar a coletar materiais.'),
  'summer':('Rever a área de plantio e ampliar produção conforme sua capacidade de rega. Aproveitar pesca e explorar a Costa.'),
  'autumn':('Acumular materiais, palha, alimento e recursos de fabricação. Investir em processamento que já tenha fornecimento de insumos.'),
  'winter':('Usar os cultivos de inverno, mineração, pesca, máquinas e obras. Planejar a próxima primavera; colmeias descansam no inverno.')
 }
 body='<div class="year-seasons">'
 for i,s in enumerate(S['seasons']):
  f=next(x for x in D['systems35']['festivals'] if x['seasonIndex']==i)
  contest=f.get('contest')
  requirement=(str(contest['amount'])+' × '+' ou '.join(link(k) for k in contest['options'])) if contest else 'Consulte as regras do evento'
  body+=f'<article class="year-season" data-season="{s["id"]}"><h3>{E(s["name"])}</h3><small>Dias {i*S["daysPerSeason"]+1}–{(i+1)*S["daysPerSeason"]}</small><p>{E(priorities[s["id"]])}</p><div class="year-event"><b>{E(f["name"])} · dia {f["dayOfSeason"]}</b><p>{requirement}</p><a href="#festivais-concursos">Detalhes do evento ›</a></div><button type="button" data-year-season="{i}">Planejar plantio nesta estação</button></article>'
 body+='</div><div class="journey-control" id="year-forecast"><h3>Quando plantar e colher?</h3><p>Selecione um dia do primeiro ano. Projeção ideal para um canteiro externo novo, regado todos os dias, sem adubo. Uma planta que murcharia na virada de estação é identificada mesmo se a última rega completar seu crescimento.</p><div class="journey-filters"><label>Estação<select id="year-season">'+''.join(f'<option value="{i}">{E(s["name"])}</option>' for i,s in enumerate(S["seasons"]))+'</select></label><label>Dia da estação<select id="year-day">'+''.join(f'<option value="{d}">{d}</option>' for d in range(1,S['daysPerSeason']+1))+'</select></label></div><label class="journey-hide"><input type="checkbox" id="year-only-ready" checked> Mostrar apenas plantios viáveis</label><p id="year-summary" aria-live="polite"></p><div class="year-crops">'
 for c in D['crops']:
  body+=f'<article class="year-crop" data-year-crop="{c["id"]}" data-seasons="{E(",".join(c["seasons"]))}"><div>{sprite(c["harvest"])}<div><b>{link(c["harvest"])}</b><small>{link(c["seed"])} · {c["days"]} dias regados</small></div></div><p class="year-harvest"></p><p>Semente: {c["seedPrice"]} C · Venda base: {c["salePrice"]} C/unidade'+(f' · Rebrota: {c["regrow"]} dias' if c.get('regrow') else '')+'</p></article>'
 body+='</div></div>'
 body+='<h3>Prioridades de renda</h3><div class="journey-grid">'
 for art,title,detail,topic in [
  ('turnip','Cultivo','Venda excedentes e mantenha estoque de sementes e entregas. Compare lucro por lote e tempo de cultivo.','horta'),
  ('fish','Pesca','Após a apresentação de Wener, use a vara gratuita. Preço depende da espécie e das ofertas.','pesca-progresso'),
  ('wood','Pedidos','Pedidos recorrentes têm recompensas e intervalos; não entregue materiais necessários à obra atual sem conferir o estoque.','quadro-pedidos'),
  ('cheese','Processamento','Compare valor dos ingredientes, resultado e duração. O lucro real depende de oferta, qualidade e custo de instalação.','valor-processamento')]:
  body+=f'<article class="journey-task"><h4>{sprite(art)}{E(title)}</h4><p>{E(detail)}</p><a href="#{topic}">Comparar opções ›</a></article>'
 body+='</div><h3>Metas de construção e economia</h3><p>Não há obrigação de concluir todas as obras até o fim do ano. Escolha uma meta, prepare os materiais e use o orçamento de referência da cadeia de obras, sem presumir renda diária garantida.</p><div class="journey-grid">'
 for id in ['home-1','home-3','greenhouse','vale-ponte','vale-estacao','casa-leste']:
  p=next(p for p in D['projects'] if p['id']==id);chain=next(c for c in D['systems40']['projects'] if c['id']==id)
  amount=sum(q['coins'] for q in D['projects'] if q['id'] in chain['chain'])
  body+=f'<article class="journey-task"><h4>{E(p["name"])}</h4><p><b>{fmt(amount)} C</b> desde o início da cadeia · {chain["days"]} dias de obra após financiamento.</p><p>{E(p["description"])}</p><a href="#rotas-obras">Ver todos os materiais e pré-requisitos ›</a></article>'
 body+='</div>'+related(('plano-jornada','Voltar ao meu roteiro'),('tempo','Calendário e estações'),('ofertas-diarias','Ofertas e estoque'))
 body+='<script type="application/json" id="year-data">'+json.dumps({'seasons':S['seasons'],'days':S['daysPerSeason'],'year':S['daysPerYear'],'harvests':S['harvests']},ensure_ascii=False).replace('<','\\u003c')+'</script>'
 guide('planejar-ano','Planejador do primeiro ano','Organize as estações, cultivos, eventos, renda e obras de acordo com seu ritmo.',body,['src/systems/calendar.ts','src/data/crops.ts','src/systems/farming.ts','src/systems/festivals.ts','src/data/projects.ts','src/data/economy-balance.ts'])
 return ''.join(pages)
