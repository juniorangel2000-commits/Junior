"""Index inventory relationships from gameplay catalogs. All links refer to generated pages."""
from collections import defaultdict
from html import escape as E
import json

GROUPS = [('obtencao','Onde conseguir'),('comercio','Comércio'),('usos','Receitas e processamento'),('obras','Obras e equipamentos'),('missoes','Missões e relações'),('efeitos','Uso direto')]
SEAS={'spring':'Primavera','summer':'Verão','autumn':'Outono','winter':'Inverno'}
NPC={'damiao':'Wener','amelia':'Amélia','icaro':'Ícaro','lucia':'Lúcia'}
BUILD={'fence':'Cerca','gate':'Porteira','bench':'Banco','workbench':'Bancada de trabalho','constructionBench':'Bancada de construção','wall':'Parede','door':'Porta','window':'Janela','floor':'Piso','roof':'Telhado'}

def time_label(minutes):
    d,m=divmod(minutes,1440);h,m=divmod(m,60)
    return ' · '.join([f'{n} {unit}' for n,unit in [(d,'dia' if d==1 else 'dias'),(h,'h'),(m,'min')] if n])+' de jogo'

def index_items(D):
    items=D['items']; I={k:{g:[] for g,_ in GROUPS} for k in items}
    def add(keys,group,title,topic,detail='',inputs=None,outputs=None):
        row=dict(title=title,topic=topic,detail=detail,inputs=inputs or {},outputs=outputs or {})
        for k in dict.fromkeys(keys):
            if k not in I: raise ValueError('Item desconhecido: '+k)
            if row not in I[k][group]: I[k][group].append(row)
    def transform(title,topic,ins,outs,detail='',tool=None):
        add(outs,'obtencao',title,topic,detail,ins,outs)
        add(ins,'usos',title,topic,detail,ins,outs)
        if tool: add([tool],'usos',title,topic,detail,ins,outs)
    def construction(title,topic,ins,detail='',out=None):
        add(ins,'obras',title,topic,detail,ins,out)
    def npc(x):return NPC.get(x,x.capitalize())
    for r in D['recipes']:
        ins=r['cost'];outs=r['output'];up=r.get('upgrade')
        detail=r.get('description','')+(' · Requer bancada.' if r.get('requiresWorkbench') else '')
        if up:
            add([up['tool']],'obras',r['name'],'evolucao-ferramentas',detail,ins)
            construction(r['name'],'evolucao-ferramentas',ins,detail)
        else:transform(r['name'],'fabricacao',ins,outs,detail)
    for r in D['dishes']:
        station={'campfire':'Fogueira','oven':'Forno de barro ou fogão da cozinha nova'}.get(r.get('station'),'Fogão')
        src={'campfire':'Conhecida inicialmente','mine':'Anotação na Mina','survivors':'Sobreviventes do acampamento','oldMap':'Mapa antigo','helena':'Helena ensina'}.get(r.get('source') or 'helena','')
        transform(r['name'],'cozinha',r['ingredients'],{r['id']:1},f'{station} · {src} · {r["price"]} C (valor de referência) · +{r["vigor"]} vigor')
    for r in D['machineRecipes']:
        ins=dict(r['ingredients']) if 'ingredients' in r else {r['input']:r['amount']}
        for k,v in r.get('extra',{}).items():ins[k]=ins.get(k,0)+v
        m=r['machine'];transform(D['machines'][m]['name'],'maquinas',ins,{r['output']:r['quantity']},time_label(r['minutes']),m)
    for k,m in D['machines'].items():
        if k=='beehive':continue
        detail=f'Aprender com {npc(m["npc"])} por {m["learnFee"]} C · largura: {m["width"]}'
        add([k],'obtencao','Montar '+m['name'],'maquinas',detail,m['cost'],{k:1})
        construction('Montar '+m['name'],'maquinas',m['cost'],detail,{k:1})
    for c in D['crops']:
        ins={c['seed']:1};out={c['harvest']:c['yieldCount']}
        detail=' · '.join([', '.join(SEAS[s] for s in c['seasons']),f'{c["days"]} dias regados',f'Semente {c["seedPrice"]} C; venda {c["salePrice"]} C',f'Retorno de sementes: {c.get("seedReturn",0)}']+([f'Rebrota: {c["regrow"]} dias'] if c.get('regrow') else []))
        transform('Cultivar '+c['name'],'horta',ins,out,detail)
        if c.get('seedReturn',0):add([c['seed']],'obtencao','Semente devolvida na colheita','horta',detail,ins,{c['seed']:c.get('seedReturn',0)})
    for key,m in D['merchants'].items():
        for side,label in [('buy','Comprar de'),('sell','Vender para')]:
            for k,v in (m.get(side) or {}).items():
                # Augusto's catalog is a rotation; special mineral stock also has rules.
                detail=f'{v} C · preço base'+(' · Oferta diária rotativa' if key=='general' and side=='buy' else '')
                if k in D['economy']['stock']:detail+=' · consulte condições e reposição'
                add([k],'comercio',label+' '+m['name'],'ofertas-diarias',detail)
    add(['emptyHive'],'comercio','Comprar de Augusto','animais','120 C · serviço de compra da colmeia vazia')
    for p in D['systems40']['lucia']['items']:
        add([p['id']],'comercio','Vender para Lúcia','servicos-condicionais',f'{p["base"]} C base · {p["premium"]} C premium · após reforma da casa leste')
    for k,v in D['systems40']['lucia']['sells'].items():add([k],'comercio','Comprar de Lúcia','servicos-condicionais',f'{v} C · após reforma da casa leste')
    for k,v in D['systems40']['before'].items():add([k],'comercio','Primeira compra com Bento','servicos-condicionais',f'{v} C · condição especial da primeira ferramenta')
    daydishes=set(r['dish'] for r in D['systems40']['daily'])
    for k in sorted(daydishes):add([k],'comercio','Prato do dia de Helena','ofertas-diarias','Oferta variável conforme dia e qualidade')
    for p in D['projects']:
        construction(p['name'],'rotas-obras',p['items'],f'{npc(p["npc"])} · {p["coins"]:,} C · {p["days"]} dias'.replace(',','.'))
    for b in D['farm'].values():construction(b['name'],'abrigos',b['cost'],b['description'])
    for k,c in D['build'].items():construction(BUILD[k],'construir-manter',c)
    construction('Reparar cerca desgastada','construir-manter',{'wood':D['systems39']['building']['fenceRepairWood']},'Uma cerca nova não consome material.')
    for title,topic,steps in [('Casa comunitária','sobreviventes',D['guides']['community']),('Casinha dos companheiros','casinha-companheiros',D['systems']['shelter']['steps'])]:
        for n,p in enumerate(steps,1):construction(f'{title} · etapa {n}: {p["name"]}',topic,p['cost'],p['description'])
    for u in D['systems34']['tools']['upgrades']:
        construction('Aprimoramento de '+items[u['tool']]['name']+' com Bento','oficina-ferramentas',u['cost'],f'Nível {u["tier"]} · {u["fee"]} C · {u["days"]} dias')
    S=D['systems41']; points=defaultdict(list)
    for p in S['harvest']+S['fruit']+S['meadow']:points[p['item'],p['area'],p['regrow'],tuple(p.get('seasons',[]))].append(p)
    for (k,area,days,seasons),ps in points.items():
        detail=f'{len(ps)} pontos · até {sum(p["amount"] for p in ps)} unidades por ciclo · renova em {days} dias'
        if seasons:detail+=' · '+', '.join(SEAS[v] for v in seasons)
        add([k],'obtencao',D['areas'][area],'regiao-'+area,detail)
    add(['hardwood'],'obtencao','Ipês dos Campos Abertos','coleta-regional',f'{len(S["ipes"]["points"])} ipês · {S["ipes"]["hits"]} golpes · renova em {S["ipes"]["regrow"]} dias · machado de ferro ou superior')
    direct={
      'branch':('Galhos no chão','coleta'),'stone':('Pedras no chão e mineração','coleta'),'wood':('Madeira reaproveitada','coleta'),'log':('Árvores, troncos caídos e tocos com machadinha','ecologia'),'fiber':('Vegetação e fibras no solo','coleta'),'scrap':('Oeste da propriedade e resíduos de pesca','reciclagem'),
      'herb':('Ervas da propriedade e floresta','ecologia'),'mushroom':('Cogumelos da propriedade e floresta','ecologia'),'oakSeed':('Árvores frondosas','ecologia'),'pineSeed':('Pinheiros','ecologia'),
      'egg':('Galinhas alimentadas e ninho livre','ciclos-animais'),'duckEgg':('Patos alimentados e ninho livre','ciclos-animais'),'milk':('Ordenha de vacas','ciclos-animais'),'goatMilk':('Ordenha de cabras','ciclos-animais'),'wool':('Tosquia de ovelhas','ciclos-animais'),'manure':('Esterco dos porcos','ciclos-animais'),'feather':('Penas de patos','ciclos-animais'),
      'fish':('Pesca comum com vara ou rede','pesca'),'rareFish':('Lago da Cachoeira; costa noturna com farol aceso','pesca'),'crab':('Rede de pesca na costa','pesca-progresso'),'ruinSeal':('Porão das Ruínas','descobertas-vale'),'oldMap':('Pistas e comércio do Vale','descobertas-vale'),
      'fishingRod':('Apresentação com Wener no lago','regiao-fishingLake')}
    for k,(title,topic) in direct.items():add([k],'obtencao',title,topic)
    for k in ['iron','gold','blackMetal']:
        shard,ore,ingot=k+'Shard',k+'Ore',k+'Ingot'
        for raw in [shard,ore]:add([raw],'obtencao','Mineração e depósitos minerais','mina-expedicoes','Disponibilidade varia por região e profundidade')
        fee=D['economy']['smeltFee'][k];mins=D['economy']['smeltMinutes'][k]
        for raw,n in [(shard,D['economy']['fragmentsPerIngot']),(ore,1)]:
            transform('Fundição de '+items[ingot]['name'],'evolucao-ferramentas',{raw:n},{ingot:1},f'Alternativas de material · Bento {fee} C; forja própria sem taxa · {mins} min por lingote')
    transform('Preparar cesta com Helena','viagens-montaria',D['itemServices']['basket']['cost'],{'harvestBasket':1},str(D['itemServices']['basket']['fee'])+' C por cesta')
    transform('Preparar palha no silo','ciclos-animais',{'fiber':D['systems39']['animal']['fibers']},{'hay':1})
    add(['fenceKit'],'obtencao','Item legado, não fabricável no sistema atual','construir-manter','Saves anteriores recebem 3 madeiras por módulo de cerca.')
    for title,ins,out,fee in [
      ('Preparar peças com Tobias',{'log':2,'wood':6},{'board':6,'peg':6},30),
      ('Preparar tecidos com Celina',{'fiber':8},{'cloth':4,'cord':2},20),
      ('Preparar fixadores com Ícaro',{'scrap':4},{'metalPart':2},12),
    ]:transform(title,'casinha-companheiros',ins,out,f'{fee} C por serviço')
    eco=D['systems']['agriculture']['ecology']['infusion']
    transform('Encomendar infusão com Amélia','ecologia',eco['cost'],eco['output'],f'{eco["serviceFee"]} C')
    for raw,out in [('wheat','flour'),('corn','cornmeal'),('oat','oatFlakes')]:
        transform('Moer no moinho restaurado da Vila','servicos-condicionais',{raw:1},{out:1},f'{D["itemServices"]["millFee"]} C · obra do moinho concluída')
    for c in D['economy']['contracts']:
        add([c['item']],'missoes','Pedido de '+npc(c['npc']),'quadro-pedidos',f'Entregar {c["quantity"]} · recompensa {c["reward"]} C · renova a cada {c["interval"]} dias')
    add(['turnip'],'missoes','Contrato de colheita da Rosa','quadro-pedidos','10 nabos em até 3 dias · 220 C')
    add(['rareFish'],'missoes','Pesquisa de Wener','pesca-progresso','Primeira entrega de peixe raro: 180 C; uma única vez')
    for rid in D['systems']['fishing']['rods']:
        if rid['upgrade']:
            u=rid['upgrade'];construction(rid['name'],'pesca-progresso',u['materials'],f'{u["coins"]} C com Wener')
    glass=S['glass'];transform('Fundir vidro com Bento','servicos-detalhados',{'sand':glass['sand']},{'glass':glass['glass']},f'{glass["fee"]} C por lote')
    transform('Capturar enxame nos ipês','animais',{'emptyHive':1},{'beehive':1},'Armadilha próxima de ipê; captura probabilística')
    for k,detail in [('honey','A cada quatro dias, exceto inverno'),('daisyHoney','Margaridas maduras próximas da colmeia'),('sunflowerHoney','Girassóis maduros próximos da colmeia'),('beeswax','A cada três coletas de mel')]:
        add([k],'obtencao','Colmeia povoada','animais',detail);add(['beehive'],'usos','Produzir '+items[k]['name'],'animais',detail,outputs={k:1})
    for k,p in D['systems']['scrap']['chances']:
        add([k],'obtencao','Separar sucata com Ícaro','reciclagem',f'Chance por tentativa: {p*100:g}%',{'scrap':1})
        add(['scrap'],'usos','Separar '+items[k]['name']+' com Ícaro','reciclagem',f'Chance por tentativa: {p*100:g}%',{'scrap':1})
    for p in D['fishingTrash']:add([p['item']],'obtencao','Resíduo de pesca: '+p['name'],'pesca',p['description'])
    for m in D['itemMissions']:
        add([m['item']],'missoes',m['chapter'],'trilha-missoes',m['mission']+' · item relacionado; consulte o objetivo completo.')
    for m in D['systems']['mine']['missions']:
        if m.get('delivery'):
            d=m['delivery'];add([d['item']],'missoes',m['title'],'mina-expedicoes',f'Entregar {d["quantity"]} · recompensa {m["reward"]} C')
    for n,story in D['socialGuide']['stories'].items():
        for p in story['parts']:
            add(p['need'],'missoes','História de '+npc(n),'historias-moradores',f'Amizade mínima {p["affinity"]} · {p["title"]}',p['need'])
            gift=p['reward'].get('items',{});add(gift,'obtencao','Recompensa da história de '+npc(n),'historias-moradores',f'Amizade mínima {p["affinity"]}',outputs=gift)
    for n,rewards in D['friendship']['rewards'].items():
        for lvl,r in zip(D['friendship']['rewardLevels'],rewards):add(r['items'],'obtencao','Recompensa de amizade: '+npc(n),'presentes-amizade',f'Afinidade {lvl}',outputs=r['items'])
    for n,t in D['friendship']['tastes'].items():
        for side,label in [('loved','Adora'),('liked','Gosta'),('disliked','Não gosta')]:
            add(t[side],'missoes','Presente para '+npc(n),'presentes-amizade',label)
    for r in D['systems']['food']['recovery']:add([r['id']],'efeitos','Recuperação de vigor','alimentos-efeitos',f'+{r["vigor"]} vigor')
    for k,r in D['systems']['food']['effects'].items():add([k],'efeitos',r['name'],'alimentos-efeitos',f'{r["description"]} · {r["minutes"]} min')
    # Items sold only by merchants still receive a direct acquisition entry.
    for k,groups in I.items():
        if not groups['obtencao']:
            for row in groups['comercio']:
                if row['title'].startswith(('Comprar','Primeira compra')):
                    groups['obtencao'].append(row.copy())
    return I

def render_pages(D,icons,style,pages):
    items=D['items']; index=index_items(D)
    def art(k):
        return f'<img src="../sprites/{E(icons[k])}" alt="" loading="lazy" width="40" height="40">' if k in icons else ''
    def chips(vals,k):
        return ''.join(f'<a class="item-chip" href="{E(i)}.html">{art(i)}<span>{E(items[i]["name"])} <b>× {q}</b></span></a>' if i!=k else f'<span class="item-chip current">{art(i)}<span>{E(items[i]["name"])} <b>× {q}</b></span></span>' for i,q in vals.items())
    sorted_ids=sorted(items,key=lambda i:items[i]['name'].casefold())
    options=json.dumps([[i,items[i]['name']] for i in sorted_ids],ensure_ascii=False).replace('<','\\u003c')
    for n,k in enumerate(sorted_ids):
        v=items[k]; groups=index[k]
        visible=[(g,label,groups[g]) for g,label in GROUPS if groups[g] or g=='obtencao']
        nav=''.join(f'<a href="#{g}">{E(label)} <b>{len(rows)}</b></a>' for g,label,rows in visible)
        sections=[]
        for g,label,rows in visible:
            cards=[]
            for row in rows:
                card=f'<article class="relation-card"><a class="relation-title" href="../almanaque.html#{E(row["topic"])}">{E(row["title"])} <span aria-hidden="true">›</span></a>'
                if row['detail']:card+=f'<p>{E(row["detail"])}</p>'
                if row['inputs']:card+='<div class="relation-materials"><small>Materiais / entrada</small><div>'+chips(row['inputs'],k)+'</div></div>'
                if row['outputs']:card+='<div class="relation-materials"><small>Resultado / recompensa</small><div>'+chips(row['outputs'],k)+'</div></div>'
                cards.append(card+'</article>')
            empty=('<p>Este item pode ser adquirido por comércio. <a href="#comercio">Ver vendedores e preços.</a></p>' if any(r['title'].startswith(('Comprar','Primeira compra')) for r in groups['comercio']) else '<p>Nenhuma fonte direta identificada nos catálogos. Consulte a descrição do item.</p>') if not rows else ''
            sections.append(f'<section id="{g}" class="item-relations"><h2>{E(label)}</h2>{empty}<div class="relation-grid">'+''.join(cards)+'</div></section>')
        prev=sorted_ids[(n-1)%len(sorted_ids)];nxt=sorted_ids[(n+1)%len(sorted_ids)]
        body=f'<nav class="item-top" aria-label="Navegação da enciclopédia"><a class="back-link" href="../almanaque.html#catalogo"><span class="icon-slot"><i class="hud-icon icon-bag" aria-hidden="true"></i></span>Enciclopédia</a><a href="../almanaque.html#inicio"><span class="icon-slot"><i class="hud-icon icon-house" aria-hidden="true"></i></span>Início</a></nav><header class="item-hero">{art(k) or "<i class=\"hud-icon icon-bag\" aria-hidden=\"true\"></i>"}<div><div class="eyebrow">After Rain · Enciclopédia 4.4</div><h1>{E(v["name"])}</h1><p>{E(v.get("desc") or "")}</p></div></header>'
        body+='<section class="item-finder"><label for="item-search">Encontrar outro item</label><input id="item-search" type="search" placeholder="Digite o nome ou identificador…" autocomplete="off"><div id="item-matches" aria-live="polite"></div><div class="item-neighbors"><a href="'+prev+'.html">‹ '+E(items[prev]['name'])+'</a><a href="'+nxt+'.html">'+E(items[nxt]['name'])+' ›</a></div></section>'
        body+='<nav class="item-jump" aria-label="Seções da ficha">'+nav+'</nav>'+''.join(sections)
        body+='<section class="item-foot"><small>Preços e acesso dependem do progresso. Relações derivadas dos catálogos do jogo; não leem seu save.</small><small>Identificador: <code>'+E(k)+'</code></small><a href="../almanaque.html#catalogo">Voltar à enciclopédia</a></section>'
        script="""<script>const items=OPTIONS;const field=document.getElementById('item-search'),results=document.getElementById('item-matches');const norm=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();field.addEventListener('input',()=>{results.replaceChildren();const q=norm(field.value.trim());if(!q)return;const found=items.filter(([id,name])=>norm(name+' '+id).includes(q));for(const [id,name] of found.slice(0,8)){const a=document.createElement('a');a.href=id+'.html';a.textContent=name;results.append(a)}if(!found.length)results.textContent='Nenhum item encontrado.';});</script>""".replace('OPTIONS',options)
        (pages/(k+'.html')).write_text('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>'+E(v['name'])+' | After Rain</title><style>'+style+ITEM_CSS+'</style></head><body><main class="item-page">'+body+'</main>'+script+'</body></html>',encoding='utf-8')
    return index

ITEM_CSS="""
.item-top{background:var(--wood);border:2px solid #694522;padding:4px 12px;box-shadow:inset 0 1px #dbac66,0 3px 0 #372a1b66}.item-top a{display:flex!important;align-items:center;gap:7px;text-decoration:none}.item-top .icon-slot{--slot:30px}.item-page .item-relations>h2{background:var(--wood);padding:8px 12px;color:#fff1d0;border:1px solid #6f4728;text-shadow:0 2px #4c311d}.item-page{max-width:1050px}.item-finder #item-matches:empty{display:none}.item-page .item-hero>img{width:100%;height:120px;object-fit:contain;image-rendering:pixelated;background:#fff0c9;border:2px solid #b98c52;border-radius:5px;padding:8px}.item-page .item-hero p{margin:5px 0}.item-top{display:flex;justify-content:space-between;align-items:center;gap:8px}.item-top>a{color:#fff1d0;padding:12px 5px;font-weight:bold}.item-finder label{font-weight:bold}.item-finder input{width:100%;font:inherit;font-size:16px;min-height:44px;padding:9px;border:1px solid #a77d48;background:#fff7dd;color:#4e3926}.item-neighbors{display:flex;justify-content:space-between;gap:12px}.item-neighbors a{flex:1;min-height:44px;display:flex;align-items:center}.item-neighbors a:last-child{justify-content:flex-end;text-align:right}#item-matches:not(:empty){display:grid;gap:3px}#item-matches a{display:block;padding:10px;background:#fae8bd;color:#426039;border:1px solid #c49e66}.item-jump{display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:7px;padding:8px 0}.item-jump a{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:46px;padding:8px 12px;background:#e8cd9e;border:2px solid #a97d45;color:#4c3925;text-decoration:none;font-weight:bold}.item-jump b{color:#fff5db;background:#596841;border-radius:3px;min-width:24px;text-align:center}.item-relations{scroll-margin-top:12px}.relation-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.relation-card{min-width:0;padding:12px;background:#fff3d6;border:1px solid #be9b67;box-shadow:0 2px 0 #dcc39b;overflow-wrap:anywhere}.relation-title{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:bold;font-size:1.05rem;min-height:36px}.relation-card p{margin:5px 0 10px;color:#604c34}.relation-materials small{display:block;font-weight:bold;color:#715a3c;margin:9px 0 4px}.relation-materials>div{display:flex;flex-wrap:wrap;gap:5px}.item-chip{display:flex;gap:6px;align-items:center;min-height:44px;max-width:100%;background:#edddb8;border:1px solid #b8925c;border-radius:3px;padding:4px 8px;color:#385734;text-decoration:none}.item-chip img{width:34px;height:34px;object-fit:contain;image-rendering:pixelated;flex-shrink:0}.item-chip.current{color:#56452e;background:#e4d0a4}.item-chip b{white-space:nowrap}.item-foot{color:#68553a}
@media(max-width:650px){.item-page{padding:8px 8px 25px}.item-page .item-hero>img{height:82px;padding:4px}.item-jump{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.item-jump a{font-size:14px;padding:7px}.relation-grid{grid-template-columns:minmax(0,1fr)}.relation-card{padding:10px}.item-chip{font-size:14px}.item-page>section{gap:8px}.item-neighbors a{font-size:14px}}
"""
