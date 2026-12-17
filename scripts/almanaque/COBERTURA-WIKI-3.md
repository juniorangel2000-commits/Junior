# Wiki 3.0 — matriz de cobertura

Auditoria inicial de 16/12/2026. Base: HTML gerado em docs/wiki/almanaque.html e arquivos de implementação abaixo. Ausência de termo no HTML principal não prova ausência nas páginas individuais. Não confundir presença com cobertura integral.

| Sistema | Fonte | Cobertura | Lacuna / critério de aceite |
|---|---|---|---|
| Apicultura | src/systems/beekeeping.ts | Parcial | 40% a cada 5 dias, máximo 6 armadilhas, uma por ipê, alcance 64 px, produção sazonal e cera |
| Cavalos | src/systems/horse-taming.ts | Parcial | 7 dias consecutivos, perda de confiança, fases de distância, estábulo e condução |
| Qualidade | src/systems/item-quality.ts | Parcial | multiplicadores 1/1.25/1.5, vínculo 0/10/25, qualidade dos ingredientes |
| Centro comunitário | src/systems/community-center.ts | Guia não localizado | três etapas, custos, martelo, desbloqueio do recrutamento |
| Casa | src/systems/home-level.ts | Parcial | níveis 0–3, quarto e cozinha |
| Combate permanente | src/dungeons/permanent-effects.ts | Parcial | efeitos por nível adquirido e condições de compra |
| Mina | src/systems/mining-access.ts | Guia de galerias não localizado | recepção separada da expedição, renovação e navegação; investigar underground-renewal |
| Histórias NPC | src/data/npc-stories.ts | Parcial | conferir gatilhos e consequências, com proteção contra spoilers |

## Fila de auditoria adicional

- Agricultura, fertilizantes, irrigação, estufa, árvores e pomar.
- Ferramentas, desgaste, reparo, inventário, consumíveis e vigor.
- Construção, interiores, abrigo de companheiros e sobreviventes.
- Pesca, progressão, comércio, rotinas e expedições de Bento.
- Masmorras, armas, companheiros, atributos, habilidades e resgate.
- Atlas, passagens, mapas internos e coordenadas reais.
- Missões, conquistas, salvamento e cooperativo.

## Método

Verificar implementação e HTML de cada tópico e páginas individuais; registrar fonte, lacuna e critério de aceite. Exportar constantes do jogo em vez de duplicar valores sempre que possível. Validar links, sprites e interações antes de publicar. Esta matriz é inicial, não certifica cobertura integral.

## Revisão 3.3 — guias de sistemas

A série 3.1 resolveu a navegação regional e a 3.2 organizou as categorias. Nesta rodada, a auditoria comparou os tópicos existentes (55) com as funções de jogo e exportou novos catálogos em `sistemas-dados.ts`. Os valores de recuperação dos consumíveis e preços das espécies foram obtidos executando as funções do jogo sobre dados de exemplo, sem alterar saves reais.

| Módulo | Nova documentação | Evidência/limite |
|---|---|---|
| Fishing progress | Diário e evolução da pesca | iscas, três níveis, venda por espécime, seis encomendas rotativas; não é simulador do minijogo |
| Food / consumables | Alimentos, vigor e efeitos | 30 itens de recuperação e 4 efeitos, extraídos das funções reais |
| Farming / greenhouse | Qualidade, adubo e estufas | 3 distribuições de qualidade, dimensões, custos, regras de rega |
| Ecology / tree growth | Árvores e recursos renováveis | quatro estágios, espaçamento, limite, ervas e infusão |
| Scrap sorting | Sucata e reciclagem | quatro resultados mais ferrugem, valor e limite do lote |
| Underground hazards / renewal | Expedições e perigos da Mina | escuridão, dano, resgate, regeneração por material; valores marcados provisórios |
| Mine missions | Sete pedidos da Mina | recompensas, pistas recolhíveis, repetição |
| Pet shelter | Casinha dos companheiros | três etapas, lista agregada, fontes de materiais |
| Survivor camp / residents | Sobreviventes e tarefas | recrutamento, limite, três tarefas e rotina Marina/Rui |
| Missions | Trilha de progresso | dependências, 47 capítulos, 269 objetivos; checklist local não lê o save |

Ainda não certificamos cobertura integral de todos os módulos. Próxima auditoria: inventário/atalhos, ferramentas individuais e reparos, energia e irrigação automatizada, estados completos de Bento, sistema de diálogo e eventos, mapas internos e mecânicas de combate/atributos e modos de rede. A documentação já existente desses sistemas é mantida; a fila indica investigação adicional, não ausência absoluta.

## Revisão 3.4 — Mecânicas práticas

| Módulo | Guia e fonte |
|---|---|
| Inventário, atalhos e chão | capacidade e pilhas, cópias individuais, ordenação e expiração |
| Ferramentas e Bento | desgaste, quatro materiais, reparação e custos de melhoria, encomendas e aprendizado |
| Aspersor | raio circular, instalação, regador, planejador de 28 canteiros possíveis |
| Máquinas e forja | dimensões, receitas de construção, trabalho por máquina, fundição própria |
| Expedições | dois modos, parâmetros, curva de XP, arsenal e progresso permanente |
| Armas | parâmetros base e descrições, evoluções e melhorias elegíveis |

Fontes vinculadas em cada guia. Valores exportados em `sistemas34-dados.ts`; sem mudança de balanceamento. Permanecem para auditoria: diálogos e eventos, mapas internos, casos específicos de resgate, detalhes de atributos permanentes, cooperativo e estados de sincronização. Não é certificação de cobertura integral.

## Revisão 3.5 — Diário social

| Módulo | Cobertura adicional |
|---|---|
| Moradores | fichas, papéis, gostos, folgas e saídas; dez sprites do jogo |
| Presentes | consulta por morador/item, reação real, projeção diária de afinidade, recompensas 8/15/25 |
| Histórias | 10 histórias, 30 partes sequenciais com entregas e recompensas; spoilers recolhidos |
| Conversas e relações | sorteio, resposta diária, sete tipos de memória e relações entre pares |
| Saídas | sete rotinas, dias de estação, presentes, clima, folga, pousada |
| Festivais | quatro datas, horários, anfitriões, todas as opções de concurso, recompensa e afinidade |

Exportação: `sistemas35-dados.ts`, consulta real de `giftTaste` e `giftable`, sem mudança de balanceamento. O planejador estima ações repetidas, não lê o save e não prevê presença por clima; a Wiki não afirma que exista romance ou casamento. Permanecem para auditoria detalhada mapas internos, resgates e atributos permanentes, sincronização/cooperativo e eventos de outros sistemas.

## Revisão 3.6 — Atlas de interiores e viagens

| Módulo | Cobertura adicional |
|---|---|
| Casa | planta inicial, quatro dimensões, móveis e limites de decoração |
| Vila | planta da ferraria atual (smith-layout), nove lojas com posição-base, centro comunitário |
| Animais | quatro interiores com instalações fixas |
| Estufa | dois níveis, 24/48 canteiros, porta e barril |
| Ruínas/estação/mina | plantas fixas, pontos de inspeção e acessos; arte original do salão da mina |
| Viagens | passagem direcional, doma, montaria, restrições de água e entrada |

As plantas são esquemáticas amostradas a partir do código, não substituem a colisão por pixel nem o estado de uma partida. Galerias procedurais e configurações do editor variam. Restam auditorias aprofundadas de resgates, atributos permanentes, cooperação e sincronização.

## Revisão 3.7 — Personagens e progressão

- Atributos permanentes: custo por nível e saldo de XP, seis atributos do personagem e cinco de cada companheiro, recuperação em vida/s corrigida na tabela anterior.
- Companheiros: quatro fichas com quadros originais dos atlas, bônus comuns/raros, habilidade, recuperação e condição de adoção.
- Equipamentos: capacidade, velocidade, pesca, roupas e desgaste, sem confundir com o arsenal temporário.
- Derrota na mina: lista exata dos 15 itens preservados; demais itens da mochila, cesta de pesca, objetos de missão, passagem do tempo e retorno.
- Recompensas e sobreviventes: ganho de XP e aprendizado, resultados e recrutamento.

O simulador não lê o save. Próxima auditoria: cooperativo, sincronização, salvamento e recuperação de sessão; não é certificação de cobertura integral.

## Revisão 3.8 — Cooperativo, sincronização e salvamento

- Entrada LAN: duas pessoas, código, endereço local, cópia do mundo e convidado persistente.
- Sincronização: domínios extraídos do servidor, concorrência entre colheitas, posição dos avatares, rotinas NPC da preview.56 e espaços individuais.
- Descanso: autoridade do relógio, duas presenças no interior, horário e recuperação de vigor.
- Biblioteca: estados de leitura, ordem de recuperação e proteção do original, cópias da partida solo e da sessão em rede.
- Diagnóstico: oito situações de conexão, conflitos, gravação e recuperação de partidas.

A interface não executa comandos de rede nem lê ou altera saves. Próxima etapa: auditoria transversal de cobertura contra os sistemas e novas versões do jogo; não é certificação de cobertura completa.

## Revisão 3.9 — Auditoria de consolidação

A matriz explícita `docs/wiki/AUDITORIA-3.9.md` associa todos os módulos de `src/systems` a temas documentados ou suporte técnico, inventaria os domínios complementares e registra limites. Não comprova equivalência de todos os ramos. A Wiki acrescenta seis guias e corrige início, relógio, controles e ciclos de produção animal. `auditar39.py` bloqueia módulos não classificados e erros de referência na matriz.

## Revisão 4.0 — Economia e desbloqueios

Dados dinâmicos do comércio e pratos para 1.120 dias, estoque de Bento por ciclo, serviços condicionais, comparação de lotes e dependências das 11 obras. Os quatro novos guias preservam a estrutura anterior. A auditoria documental não implica verificação de todos os estados possíveis.

## Revisão 4.1 — Exploração

13 passagens físicas verificadas com dados de mapas e transições; rotas dirigidas e condicionais, incluindo ponte e trem. Coleta fixa em quatro regiões, sazonalidade do pomar, rendimento de ipês, pistas das Ruínas, acesso à cidade, Mina e acampamento. As referências não substituem a simulação de todos os estados e colisões de uma partida.

## Revisão 4.2 — Fichas interligadas

Todos os itens possuem origem documentada, comércio ou indicação de legado. Relações de obtenção, transformação, comércio, obras e objetivos conectam as fichas com o guia correspondente; ver auditoria de limites e validação.

## Revisão 4.3 — Roteiro de evolução e calendário

31 sugestões organizadas por etapa e interesse; previsão da primeira colheita em 2.128 combinações (19 plantas × 112 dias), usando o avanço real dos cultivos. Festas e cadeias de obras extraídas dos catálogos existentes; sem presumir renda ou prazo obrigatório. Mantidas as 177 fichas e quatro calculadoras.

## Revisão 4.4 — Identidade visual e entrada pelo jogo

Moldura única para os 21 atalhos do menu (sprites de itens e arte da HUD), 18 categorias da capa, cabeçalhos dos 106 tópicos e 177 fichas. Tabelas estreitas são empilhadas em telas pequenas, mantendo rolagem nas tabelas largas. A auditoria visual automatizada usa desktop 1440×900, celular 390×844 e 375×667. O custo real do reparo de cerca (duas madeiras) é extraído do jogo e exibido também na HUD; não altera o gameplay. A barra superior recebe uma entrada Wiki que abre o site oficial no navegador, sem permitir navegação arbitrária na janela Electron. A compilação do jogo instalado continua em uma etapa separada; não há promessa de equivalência de cada estado de gameplay ou teste físico em iPhone.


## Revisão 5.0 — Almanaque integrado (preview.57)

O catálogo gerado é empacotado pelo Vite junto com os sprites, fichas e mapa do Vale, sem baixar a Wiki pública. A HUD do jogo usa a mesma interface em um frame local, com retorno, início, fechamento por Esc e navegação restrita aos documentos do pacote. Os guias externos têm cópias locais; a lista de releases representa o histórico das notas existentes, não uma consulta ao vivo. A Wiki pública continua 4.4 enquanto a versão do jogo não for publicada. A auditoria de integração inicia uma partida real em Chromium, bloqueia requisições externas, verifica funcionalidades e marcações persistentes, e confere desktop e viewport compacto. Windows físico ainda pendente.
