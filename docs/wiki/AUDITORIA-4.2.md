# Wiki 4.2 — Enciclopédia interligada

O catálogo preserva os 177 itens e 104 tópicos, 18 categorias, sprites e quatro calculadoras anteriores. As fichas foram reconstruídas com navegação direta por assunto, pesquisa local sem acentos, itens vizinhos e chips ilustrados que levam aos materiais e resultados.

## Fontes e relações

- Obtenção e transformação: `src/data/crop-catalog.ts`, `recipes.ts`, `kitchen.ts`, `machines.ts`, `systems/forage.ts`, mapas de autoria e exportação da 4.1.
- Receitas de fabricação: leitura de todos os resultados do objeto output, inclusive múltiplos resultados, e aprimoramentos com output vazio tratados separadamente.
- Comércio: `village-commerce.ts`, `economy-balance.ts`, ofertas e condições exportadas na 4.0, e serviços especiais de `village-services.ts`.
- Construções: projetos, abrigos, reformas, bancadas, máquinas, etapas da casinha e centro comunitário; custo por obra, não um total global.
- Missões: objetivos relacionados por referências explícitas revisadas em `missions.ts`; entregas da mina, quadro de pedidos e histórias de moradores. Os links também aparecem dentro dos objetivos da trilha.
- Recompensas, preferências explícitas e efeitos: catálogos de amizade, histórias e recuperação de vigor.
- O módulo de cerca legado permanece documentado, sem sugerir uma nova receita.

## Limites

As referências de missão são um mapa editorial de objetivos específicos, não uma análise automática de todos os predicados de conquista. Relação não significa requisito obrigatório; alternativas e eventualidades dependem do texto completo. Preços de catálogo não garantem estoque, qualidade ou disponibilidade atual. A enciclopédia não lê saves nem simula todas as fontes aleatórias. As condições especiais são descritas em seus guias. Os testes móveis usam viewports emulados, não Safari/iPhone físico.

Validação: `testar_itens42.py` audita cobertura de origem ou comércio, insumos e resultados, projetos e missões; `qa-itens42.cjs` verifica links recíprocos, busca, sprites e layout em três viewports. Os testes anteriores permanecem em CI.
