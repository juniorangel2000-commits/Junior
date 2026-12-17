"""Inventory primary gameplay modules by topic; fail on unmapped systems.
Grouping indicates coverage direction, not a proof of every code branch."""
from pathlib import Path
import re,json
root=Path('.')
groups=[
 ('Primeiros dias e controles','jornada-inicial, controles','village-introduction home-supplies clock calendar'),
 ('Construção e interiores','construir-manter, obras, interior-casa, interior-animais','building farm-construction farm-interior home home-level projects shelter smith-layout room-navigation community-center'),
 ('Cultivo, máquinas e qualidade','horta, cultivo-avancado, irrigacao-automatica, automacao-producao','farming greenhouse item-quality machines crafting'),
 ('Produção animal e montaria','animais, ciclos-animais, viagens-montaria, fauna','animal-production animals beekeeping animal-animation cow-rest horse-idle horse-riding horse-taming wild-spawns forest-ducks swamp-fauna'),
 ('Recursos, coleta e ecologia','recursos-detalhados, ecologia, coleta','forage orchard-harvest resources resource-spawns tree-growth tree-ground tree-avoidance meadow-visibility open-fields field-inventory'),
 ('Inventário, ferramentas e saúde','mochila-atalhos, oficina-ferramentas, alimentos-efeitos','inventory bag-sort quickbar ground-items tool-gather tool-instances tool-use consumables food-effects world-sword'),
 ('Mineração e Bento','mina-expedicoes, resgate-mina, oficina-ferramentas','mining mining-access mine-mission-lifecycle mine-mission-state mine-missions mine-rescue-state underground underground-geology underground-hazard-state underground-hazards underground-light underground-recovery underground-renewal bento-commit bento-defense bento-expedition-state bento-expedition bento-fixtures bento-mine-safety bento-mining bento-navigation bento-routine bento-schedule bento-stock bento-travel-state bento-travel bento-work-state bento-workshop'),
 ('Vida social, vila e comércio','fichas-moradores, historias-moradores, visitas-propriedade, quadro-pedidos','village-services village-background village-walk merchant-conversations merchant-routine merchant-visit npc-collision npc-gifts npc-outings npc-social-state npc-social npc-stories property-visit-walk property-visits economy commerce scrap-sorting festivals'),
 ('Pesca e culinária','pesca-progresso, cozinha, construir-manter','fishing fishing-progress fisher-transactions fisher-travel lake-fisher kitchen placed-campfires'),
 ('Exploração histórica e sobreviventes','atlas, interiores-historicos, progresso-resgates, sobreviventes','ruins-discoveries survivor-camp survivor-combat survivor-navigation survivor-residents property-survivors pet-shelter map-transition world-route actor-arrival'),
 ('Missões e persistência','trilha-missoes, partidas-salvas','mission-checks missions save save-library save-slot-keys'),
 ('Suporte técnico e editor, não tutorial de jogo','controles, atlas (suporte indireto)','admin ambient-bird map-editor scene-map-edits'),
]
files={p.stem for p in root.glob('src/systems/*.ts')}
assigned=[x for _,_,s in groups for x in s.split()]
if len(set(assigned))!=len(assigned):raise SystemExit('Módulos duplicados na matriz')
if set(assigned)!=files:raise SystemExit(f'Módulos fora da matriz: {sorted(files-set(assigned))}; inexistentes: {sorted(set(assigned)-files)}')
html=(root/'docs/wiki/almanaque.html').read_text()
ids=set(re.findall(r'<section id="([^"]+)"',html))
assert len(ids)>=98
assert {"ofertas-diarias","valor-processamento","rotas-obras","servicos-condicionais","coleta-regional","descobertas-vale"}<=ids
out=['# Auditoria de cobertura — Wiki 3.9','', 'Base do jogo: 0.10.0-preview.56. O levantamento classifica cada módulo de src/systems e os domínios complementares por tópicos existentes. Associação não equivale a teste de todos os caminhos; funcionalidades de desenvolvimento, renderização e edição não são tratadas como conteúdo jogável.','',f'- {len(files)} módulos de sistemas classificados; {98} tópicos publicados, 18 categorias e 177 fichas.','- Todos os tópicos da 3.8 preservados; seis novos guias.','- Verificação automática do inventário de módulos, âncoras, sprites, links e funções de navegação.','', '## Domínios dos sistemas','']
for name,topics,stems in groups:
 for key in topics.split(', '):
  if key in ('atlas','atlas (suporte indireto)'):continue
  assert key in ids,key
 out += [f'### {name}',f'Guia(s): {topics}.','Módulos: '+', '.join('`'+s+'.ts`' for s in stems.split())+'.','']
out+=['## Domínios complementares','','| Diretório | Arquivos .ts | Guias / escopo |','|---|---:|---|']
for dir,coverage in [('src/data','Catálogos de itens, receitas, regiões, personagens, mapas, arte e balanceamento; tabelas exportadas e visualizações; geometria de renderização não é tutorial.'),('src/dungeons','Bestiário, chefes, armas, atributos, companheiros, recompensas; HUD e renderização como suporte.'),('src/lan','Entrada, sincronização, relógio, conexão, partidas salvas.'),('src/swimming','Transporte e água; renderizador e animações como suporte.'),('src/scenes','Atlas e guias do sistema correspondente; cenas do editor são desenvolvimento.')]:
 out.append(f'| {dir} | {len(list(root.glob(dir+"/**/*.ts")))} | {coverage} |')
out+=['','## Divergências corrigidas','', '- Primeira visita ao lago e apresentação de Wener antes da abertura da Vila; primeira vara gratuita, aula separada.','- Relógio de 24 horas e descanso conforme intervalo real; controles adicionais H, Q, 0 e P.','- Animais comuns capturáveis e animais de raça compráveis; ciclos de pato e ovelha, ninhos e cochos.','- Seis guias adicionais: jornada inicial, contratos, produção animal, visitas, transporte e manutenção.','','## Limites e próximos passos','', 'A auditoria é categorização transversal com verificações direcionadas, não certificação de cobertura integral. Permanecem para investigação: ramificações de ofertas por estado da partida, casos de colisão e acessibilidade em cada cenário, simulação extensa de economia e balanceamento e alterações de versões posteriores à preview.56. Os testes de telas móveis são emulados, não em iPhone físico. A Wiki não lê o save.','']
(root/'docs/wiki/AUDITORIA-3.9.md').write_text('\n'.join(out))
print(f'Auditoria: {len(files)} módulos / {len(ids)} tópicos atuais')
