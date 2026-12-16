"""Wiki 4.0: catalog availability, processing economics and project prerequisites."""
import json
from html import escape as E

def render_systems40(D,N,sprite,link,cost,npc):
    S=D['systems40']; pages=[]; merchants=D['merchants']
    def guide(id,title,intro,body,sources):
        pages.append(f'<section id="{id}" data-title="{E(title)}" class="system-guide"><h2>{E(title)}</h2><p>{intro}</p>{body}<details class="guide-source"><summary>Fonte e versão dos dados</summary><ul>'+''.join(f'<li><code>{E(s)}</code></li>' for s in sources)+'</ul></details></section>')
    def money(n): return f'{n:,}'.replace(',','.')+' C'
    def related(*args):return '<div class="guide-related">'+''.join(f'<a href="#{id}">{E(label)} ›</a>' for id,label in args)+'</div>'
    def card(title,body):return f'<article class="audit-card"><h3>{E(title)}</h3>{body}</article>'
    def select(id,label,opts):return f'<label for="{id}">{E(label)}<select id="{id}">'+''.join(f'<option value="{E(str(k))}">{E(str(v))}</option>' for k,v in opts)+'</select></label>'
    body='<div class="audit-card wiki40-controls"><label for="shop-day">Dia absoluto (1 a '+str(S['days'])+f')<input id="shop-day" type="number" min="1" max="{S["days"]}" value="1" inputmode="numeric"></label>'+select('shop-merchant','Morador',[(k,v['name']) for k,v in merchants.items()])+select('shop-side','Negociação',[('buy','Comprar do morador'),('sell','Vender ao morador')])+select('shop-quality','Qualidade da venda',[(0,'Normal'),(1,'Boa'),(2,'Excelente')])+'<p id="shop-day-status" role="status"></p></div><div id="shop-offers" class="audit-cards">'
    for mid,m in merchants.items():
        for side in ('buy','sell'):
            for item,price in m[side].items():
                body+=f'<article hidden class="audit-card shop-offer" data-merchant="{mid}" data-side="{side}" data-item="{item}" data-price="{price}"><h3>{sprite(item)}{link(item)}</h3><p><strong class="shop-price">{money(price)}</strong> / unidade</p><p class="shop-stock" hidden></p>'
                if mid=='blacksmith' and side=='buy' and item in S['before']:body+='<p>Primeira cópia: '+cost(S['firstToolMaterials'])+'. Ensina a receita.</p>'
                body+='</article>'
    body+='</div><p class="note">A seleção diária foi extraída do jogo para os dez primeiros anos (1.120 dias). O estoque mostrado é o máximo por ciclo, não a quantidade restante da sua partida. Horários, folgas, visitas e eventos podem impedir atendimento. A qualidade da venda é contabilizada por unidade; as melhores saem primeiro.</p>'+related(('rotinas-moradores','Horários e folgas'),('servicos-condicionais','Serviços e ofertas especiais'),('vila','Catálogo completo'))
    guide('ofertas-diarias','Ofertas diárias e estoque','Consulte o catálogo efetivamente oferecido por dia, não apenas a lista de preços possíveis.',body,['src/data/village-commerce.ts','src/systems/commerce.ts','src/systems/economy.ts','src/systems/item-quality.ts'])
    body='<div class="audit-card wiki40-controls">'+select('process-machine','Máquina',[('all','Todas')]+[(k,v['name']) for k,v in D['machines'].items()])+'<p>Valores por lote, qualidade normal, usando o maior preço base de venda entre as dez lojas originais. O ganho de processamento compara vender a matéria-prima com vender o produto — não é lucro líquido.</p></div><div class="audit-cards">'
    for r in S['processing']:
        diff=r['revenue']-r['cost']; comparable=bool(r['revenue'] and not r['unknown'] and r['machine']!='beehive')
        body+=f'<article class="audit-card process-card" data-machine="{r["machine"]}"><h3>{sprite(r["output"])}{link(r["output"])}</h3><p>{E(D["machines"][r["machine"]]["name"])} · {r["minutes"]//60:g} h de jogo</p><p>Entrada: {cost({k:v for k,v in r["input"].items() if v}) or "Sem carga"}</p><p>Saída: {r["quantity"]} × {link(r["output"])}</p>'
        if comparable:body+=f'<p>Venda dos insumos: {money(r["cost"])}<br>Venda da saída: {money(r["revenue"])}</p><p><strong>Diferença: {("+" if diff>=0 else "")+money(diff)}</strong></p>'
        else:body+='<p>Comparação não aplicável: '+('não é uma carga de processamento; o mel pode variar.' if r['machine']=='beehive' else 'há item sem preço de venda base.')+'</p>'
        body+='</article>'
    body+='</div><p class="note">Não inclui custo da máquina, tempo de trabalho do jogador, qualidade, estoque, compradores especiais ou frequência de produção. Não promete retorno em uma quantidade fixa de dias.</p>'+related(('maquinas','Máquinas e receitas'),('cultivo-avancado','Cultivo e qualidade'),('animais','Produção animal'))
    guide('valor-processamento','Valor do processamento','Compare os lotes reais de cada máquina e os valores que a transformação acrescenta.',body,['src/data/machines.ts','src/data/village-commerce.ts','tests/prices-balance.test.ts'])
    projects={p['id']:p for p in D['projects']}
    body='<div class="audit-card wiki40-controls">'+select('project-target','Objetivo',[(p['id'],p['name']) for p in D['projects']])+'<p>Suponha que nenhuma obra da cadeia esteja pronta e que todo o dinheiro e materiais sejam entregues de imediato em cada etapa.</p></div>'
    for p in S['projects']:
        chain=[projects[id] for id in p['chain']];items={}
        for step in chain:
            for k,n in step['items'].items():items[k]=items.get(k,0)+n
        body+=f'<div class="project-plan" data-project="{p["id"]}" hidden><div class="audit-card"><h3>Total da cadeia</h3><p><strong class="project-total">{money(sum(x["coins"] for x in chain))}</strong> · <strong>{p["days"]} dias de obra</strong></p><p>{cost(items)}</p></div><ol class="project-path">'
        for step in chain:
            info=f'<p>{E(npc.get(step["npc"],step["npc"]))} · {money(step["coins"])} · {step["days"]} dias</p><p>{cost(step["items"])}</p><p>{E(step["description"])}</p>'
            body+='<li>'+card(step['name'],info)+'</li>' 
        body+='</ol></div>'
    body+='<p class="note">As entregas podem ser parciais. A contagem de dias só começa depois que todos os itens e coroas da etapa foram entregues. A etapa seguinte exige a anterior concluída. Some o tempo de coleta e de atendimento. Este plano não lê sua partida.</p>'+related(('obras','Todas as obras'),('transporte-agua','Trem e natação'),('servicos-condicionais','Serviços desbloqueados'))
    guide('rotas-obras','Rotas de desbloqueio das obras','Escolha uma melhoria e descubra as etapas anteriores, o material total e o tempo mínimo de obra.',body,['src/data/projects.ts','src/systems/projects.ts','src/train-travel.ts','src/systems/greenhouse.ts'])
    l=S['lucia'];body='<div class="audit-card wiki40-controls"><label for="dish-day">Dia absoluto (1 a '+str(S['days'])+f')<input id="dish-day" type="number" min="1" max="{S["days"]}" value="1" inputmode="numeric"></label>'+select('dish-quality','Qualidade',[(0,'Normal'),(1,'Boa'),(2,'Excelente')])+'<h3>Prato do dia da Helena</h3><p id="dish-result" role="status"></p><p>Uma unidade por dia. O prato tem valor dobrado após o ajuste de qualidade.</p></div><div class="audit-cards">'
    body+=card('Lúcia — padaria','<p>Requer a obra da casa leste. Atende 08:00–18:00 (18:00 já fechada). Compra todas as unidades dos seis ingredientes abaixo de uma vez, pelo preço especial arredondado, sem ajuste de qualidade nesta operação.</p><ul>'+''.join(f'<li>{link(i["id"])}: {money(i["base"])} → <strong>{money(i["premium"])}</strong></li>' for i in l['items'])+'</ul><p>Vende: '+', '.join(f'{link(i)}: {money(v)}' for i,v in l['sells'].items())+'.</p>')
    body+=card('Jonas — consultório','<p>Requer a obra da casa sul; mesmo horário. O estoque depende dos animais de raça ainda não recrutados.</p><ul>'+''.join(f'<li>{E(b["name"])}: {money(b["price"])}</li>' for b in S['jonas'])+'</ul><p>São entregues na propriedade; conduza ao abrigo.</p>')
    body+=card('Bento — primeira foice e pá','<p>Foice e pá começam no ferro. Compra da primeira cópia ensina a receita; exige materiais, mão de obra e espaço. Melhorias seguintes precisam ser aprendidas ao retirar uma encomenda concluída.</p>')
    body+=card('Augusto — moinho','<p>Requer a obra do moinho. Moer no serviço transforma todo o trigo, milho e aveia da mochila por 3 C por unidade, sem espera.</p>')
    body+=card('Nilo — identificação do selo','<p>O serviço só aparece após encontrar o selo de bronze nas Ruínas. Traga-o na mochila. Uma identificação por partida.</p>')
    body+=card('Rosa e moradores — receitas','<p>O adubo, costura, preparados medicinais, máquinas e aspersor são ensinados pelos serviços dos moradores. Receitas já aprendidas não cobram novamente. A lista geral de serviços é uma referência, não uma promessa de disponibilidade imediata.</p>')
    body+='</div>'+related(('rotas-obras','Planejar obras'),('servicos-detalhados','Todos os serviços'),('quadro-pedidos','Contratos e quadros de pedidos'))
    guide('servicos-condicionais','Serviços e ofertas condicionais','Confira as condições que mudam com o dia, obras e progresso da partida.',body,['src/systems/village-services.ts','src/data/new-residents.ts','src/systems/kitchen.ts','src/systems/commerce.ts','src/systems/economy.ts'])
    data={'daily':S['daily'],'days':S['days'],'before':list(S['before']),'stock':S['stock'],'mineralDay':S['mineralDay'],'names':{d['id']:d['name'] for d in D['dishes']},'quality':D['guides']['quality']['factors']}
    return ''.join(pages)+'<script type="application/json" id="wiki40-data">'+json.dumps(data,ensure_ascii=False).replace('<','\\u003c')+'</script>'
