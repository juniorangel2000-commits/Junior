"""Destination guides for the Vale, generated from fixed collection and passage data."""
import json
from collections import defaultdict
from html import escape as E
def render_systems41(D,N,sprite,link,cost):
    S=D['systems41']; pages=[]; areas=D['areas']
    def guide(id,title,intro,body,sources):
        pages.append(f'<section id="{id}" data-title="{E(title)}" class="system-guide"><h2>{E(title)}</h2><p>{intro}</p>{body}<details class="guide-source"><summary>Fonte e versão dos dados</summary><ul>'+''.join(f'<li><code>{E(s)}</code></li>' for s in sources)+'</ul></details></section>')
    def related(*args):return '<div class="guide-related">'+''.join(f'<a href="#{i}">{E(t)} ›</a>' for i,t in args)+'</div>'
    def card(title,body):return f'<article class="audit-card"><h3>{title}</h3>{body}</article>'
    def area(id):return f'<a href="#regiao-{id}">{E(areas[id])}</a>'
    groups=defaultdict(list)
    for p in S['harvest']+S['fruit']+S['meadow']:groups[(p['area'],p['item'])].append(p)
    seasons={'spring':'Primavera','summer':'Verão','autumn':'Outono','winter':'Inverno'}
    body='<div class="audit-card wiki40-controls"><label for="resource-region">Região<select id="resource-region"><option value="all">Todas</option>'+''.join(f'<option value="{k}">{E(areas[k])}</option>' for k in ('orchard','coast','swamp','openFields'))+'</select></label><label for="resource-season">Estação<select id="resource-season"><option value="all">Todas</option>'+''.join(f'<option value="{k}">{v}</option>' for k,v in seasons.items())+'</select></label><p>Totais teóricos se todos os pontos estiverem maduros e acessíveis. Os pontos colhidos precisam renovar; o Pomar também depende da estação.</p></div><div class="audit-cards" id="regional-harvest">'
    for (region,item),rows in groups.items():
        row=rows[0]; total=sum(p['amount'] for p in rows); ss=row.get('seasons',list(seasons))
        body+=f'<article class="audit-card regional-yield" data-area="{region}" data-seasons="{" ".join(ss)}"><h3>{sprite(item)}{link(item)}</h3><p>{area(region)}</p><p><strong>{len(rows)} pontos · até {total} unidades</strong><br>{row["amount"]} por ponto · renova em {row["regrow"]} dias</p>'
        if region=='orchard':body+='<p>Estação: '+', '.join(seasons[k] for k in ss)+'.</p>'
        elif region=='openFields':body+='<p>'+('Foice em boas condições.' if item=='freshGrass' else 'Recolha a moita madura.')+' O produto fica no chão; recolha-o.</p>'
        else:body+='<p>Recolha com E, perto do ponto, fora da água.</p>'
        body+='</article>'
    i=S['ipes'];body+=f'<article class="audit-card regional-yield" data-area="openFields" data-seasons="{" ".join(seasons)}"><h3>{sprite("hardwood")}{link("hardwood")}</h3><p>{area("openFields")}</p><p>{len(i["points"])} ipês · {i["hits"]} golpes · rebrota em {i["regrow"]} dias.</p><p>Machadinha de ferro: {i["yields"][0]} · ouro: {i["yields"][1]} · metal negro: {i["yields"][2]} madeiras nobres por árvore, mais 2 galhos. Recolha os itens no chão.</p></article>'
    body+='</div><p id="regional-count" role="status"></p><p class="note">A lista reúne os pontos fixos destes quatro cenários. Recursos dinâmicos da Propriedade e Floresta, captura de animais, pesca e coleta subterrânea têm regras próprias e não entram nos totais.</p>'+related(('recursos-detalhados','Recursos dinâmicos'),('ecologia','Renovação e árvores'),('pesca','Pesca e caranguejos'),('atlas','Ver mapa e passagens'))
    guide('coleta-regional','Coleta por região e estação','Planeje a visita aos cenários com recursos de coleta fixos e saiba o rendimento máximo de cada tipo.',body,['src/systems/forage.ts','src/data/orchard.ts','src/systems/orchard-harvest.ts','src/data/open-fields.ts','src/systems/open-fields.ts'])
    body='<div class="audit-cards">'
    clue_list=[]
    for p in S['clues']:
        if p.get('clue'):
            xy=p['id'].rsplit('-',2)[-2:]
            clue_list.append(f'<li>{E(p["name"])} — ladrilho ({xy[0]}, {xy[1]})</li>')
    body+=card('Ruínas: o segredo do posto','<p>Explore os marcos e leia as pistas. A descoberta é opcional ao atravessar o cenário.</p><details><summary>Mostrar solução e recompensas</summary><ol><li>Examine com E os três lugares:<ul>'+''.join(clue_list)+'</ul></li><li>Examine o Pedestal entalhado (52, 51). Com todas as pistas e espaço na mochila, recebe o '+link('oldMap')+'.</li><li>Volte à grade do Porão do armazém (65, 31) perto da cisterna e pressione E. Ter encontrado o mapa é o requisito; comprar um mapa do Nilo não substitui essa descoberta.</li><li>Examine a mesa dentro do porão e recolha o '+link('ruinSeal')+'. Leve o selo a Nilo para identificar.</li></ol></details><p>'+area('ruins')+' · <a href="#interiores-historicos">Planta do porão</a></p>')
    body+=card('Passagem do acampamento','<p>Conclua as três etapas do centro comunitário. Na Floresta Antiga, siga a trilha discreta e as pegadas rumo à saída norte (35, 2). Entre a pé, sem conduzir animal por corda.</p><p>'+area('forest')+' · '+area('survivorCamp')+'</p>')
    body+=card('Platô e Mina Antiga','<p>Suba a escadaria do Lago da Cachoeira (34, 18). No Platô siga ao nordeste, até a entrada da mina. Aproxime-se a pé e pressione E. O salão de recepção é separado das galerias: entrar nele não inicia a expedição.</p><p>'+area('highland')+' · <a href="#mina-expedicoes">Expedições da mina</a></p>')
    body+=card('Cidade e masmorras',f'<p>Na Estrada da Cidade, aproxime-se da saída norte ({S["city"]["x"]}, {S["city"]["y"]}) e confirme a viagem. Não é uma saída comum entre dois mapas do atlas. Desça do cavalo e solte a corda antes de viajar.</p><p>{area("cityForest")} · <a href="#combate-expedicoes">Expedições e combate</a></p>')
    body+=card('Estação Ferroviária','<p>A estrada chega por oeste, desde as Ruínas. A sala de espera é acessada ao examinar a entrada com E. Não é preciso restaurar o trem para visitar a estação a pé. A restauração libera as viagens ferroviárias.</p><p>'+area('railway')+' · <a href="#rotas-obras">Planejar restauração</a></p>')
    body+=card('Costa: pesca e vidro',f'<p>Entre a pé pelos Campos Abertos. Colete areia e conchas em terra firme. Com a rede na mochila, aproxime-se de um caranguejo e pressione E. Peixes raros na costa exigem farol restaurado e período noturno, das 19:00 até antes das 05:00.</p><p>Bento funde {S["glass"]["sand"]} areias + {S["glass"]["fee"]} C em {S["glass"]["glass"]} vidros.</p><p>{area("coast")}</p>')
    body+='</div>'+related(('atlas','Planejar caminho no atlas'),('rotas-obras','Obras e desbloqueios'),('servicos-condicionais','Serviços condicionais'))
    guide('descobertas-vale','Descobertas e passagens especiais','Encontre os acessos fora das rotas comuns. A solução das Ruínas fica recolhida para evitar spoilers.',body,['src/data/ruins-story.ts','src/systems/ruins-discoveries.ts','src/scenes/TrailScene.ts','src/scenes/CityForestScene.ts','src/scenes/ForestScene.ts','src/scenes/HighlandScene.ts','src/systems/mining-access.ts'])
    data={'edges':S['edges'],'gates':S['gates']}
    return ''.join(pages)+'<script type="application/json" id="wiki41-routes">'+json.dumps(data,ensure_ascii=False).replace('<','\\u003c')+'</script>'
