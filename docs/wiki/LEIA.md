# Almanaque do Vale

`almanaque.html` é o guia para jogadores: horta, pratos, máquinas, fabricação, pesca, vila, obras, criação, festas, cenários, mina, expedições, companheiros e as missões com as conquistas. Abra o arquivo no navegador.

As tabelas saem direto dos dados do jogo. Depois de mudar plantas, receitas, preços, obras ou missões, gere de novo com:

```
npm run almanaque
```

- `scripts/almanaque/exportar.ts` lê os dados do jogo e grava `scripts/almanaque/dados.json`.
- `scripts/almanaque/gerar.py` monta as tabelas no `scripts/almanaque/modelo.html`.
- Os textos que não são tabela, como as dicas, os atalhos e as explicações, ficam escritos no modelo.

## Wiki 3.0

A interface usa a moldura original do HUD, o atlas de ícones da barra e a arte de abertura em tamanho web. O atlas é a página inicial; a barra superior permite pesquisar em qualquer tópico e o diário lateral pode ser recolhido. A enciclopédia apresenta os itens em slots ilustrados e mantém a tabela original em uma vista detalhada.

Para verificar a interface gerada, use `python3 scripts/almanaque/validar.py` e `node scripts/almanaque/qa-wiki.cjs` com Playwright instalado (ou `PLAYWRIGHT_MODULE` apontando para a instalação). O teste cobre desktop, celular de 390 px e celular de 375 px.

## Wiki 3.1 — Atlas regional

Uma ficha por cenário externo (13), com recortes históricos do mapa oficial, passagens, pontos de coleta e locais provenientes dos catálogos do jogo. Os marcadores são aproximados e não representam o estado do save. Recursos gerados dinamicamente e fauna variável não recebem coordenadas inventadas. Os filtros selecionam regiões únicas; o planejador usa o menor número de passagens documentadas, com aviso de acesso ao acampamento. Os dados geográficos são exportados por `scripts/almanaque/atlas-dados.ts`.

## Wiki 3.2 — Portal de categorias

A página inicial é o catálogo de 18 categorias, mantendo duas colunas em celular e ícones do jogo. O Atlas passa a ter endereço próprio, `#atlas`, e opção independente no diário. As 55 fichas e tópicos existentes continuam com seus endereços originais e podem ser encontrados nos centros de categoria; a pesquisa é filtrável pelas novas categorias. As quatro calculadoras têm acesso direto em `#calculadoras`. O link de retorno nas fichas regionais retorna ao Atlas, não ao início.

## Wiki 3.3 — Guias de sistemas e progressão

Nove guias novos derivados dos catálogos e funções do jogo (pesca, alimentos, cultivo avançado, ecologia, reciclagem, expedições na mina, casinha de companheiros, sobreviventes e trilha de missões). A trilha usa as dependências de capítulos e tem marcações locais ao navegador, sem integração com o save. Os guias incluem fontes e referências cruzadas; a matriz de cobertura registra o escopo verificado e a fila ainda não auditada.

## Wiki 3.4 — Inventário, oficina, irrigação e combate

Seis novos guias de mecânicas: mochila/atalhos, condição e reparação de ferramentas, irrigação e aspersores, oficina e produção, progressão das expedições e arsenal. O planejador de irrigação permite marcar canteiros num grid de 7 × 7 e verificar o alcance circular. Simulação local, sem alterar o save do jogo. Os 70 tópicos mantêm as 18 categorias, 177 fichas, quatro calculadoras e o Atlas de 13 regiões.

## Wiki 3.5 — Diário social

Seis tópicos sociais organizados em Moradores: fichas ilustradas, consulta de presentes e planejador de afinidade, histórias pessoais, conversas e memórias, saídas e encontros, festivais e concursos. A ferramenta de presentes usa as reações obtidas executando as funções de jogo sobre todos os itens presenteáveis, sem alterar o save. Dez retratos de sprites reais (quadros south corrigidos quando disponíveis). Os guias anteriores permanecem. Sem romance ou casamento documentados na implementação social atual.

## Wiki 3.6 — Atlas de interiores e viagens

Seis novos tópicos, 21 plantas esquemáticas interativas com pontos de referência, casa inicial e melhorias, ferraria atual, nove lojas, centro comunitário, quatro abrigos, dois níveis de estufa, porão, estação e salão da Mina. Diagramas derivados do estado padrão, amostrando a geometria nos centros dos blocos; não representam o save nem um mapa exato de colisão. A estufa usa a posição dos canteiros e o limite da sala. As galerias variáveis não recebem planta fixa. Guia de montaria e passagem entre cenários. Mantém 82 tópicos, 177 fichas, 18 categorias e quatro calculadoras anteriores.

## Wiki 3.7 — Personagens, equipamentos e progressão

Cinco novos guias: evolução permanente com planejador de XP por atributo, quatro fichas de companheiros com sprites do jogo, equipamentos do vale, perdas no resgate na Mina Antiga e recompensas/recrutamento. A calculadora de XP usa a tabela exportada do jogo; não lê saves nem modifica atributos. A regeneração permanente é vida por segundo, não porcentagem.

## Wiki 3.8 — Cooperativo, sincronização e partidas salvas

Cinco guias adicionais: hospedar/entrar, domínios compartilhados, sono cooperativo, biblioteca e recuperação, diagnóstico interativo de conexão. Os domínios técnicos vêm de `desktop/lan-state.cjs`. A Wiki não abre conexões de jogo nem lê saves. O cooperativo implementado é LAN desktop para duas pessoas.

## Wiki 3.9 — Auditoria geral

A revisão identifica correções de início de jogo, relógio, teclas e produção animal; inclui guias de jornada inicial, quadro de pedidos, ciclos animais, visitas, transporte e manutenção. A matriz [AUDITORIA-3.9.md](AUDITORIA-3.9.md) classifica os módulos de sistemas por tema; auditar39.py verifica a cobertura estrutural. Não é certificação de todos os caminhos de jogo.

## Wiki 4.0 — Fidelidade ao comércio e à progressão

Quatro guias: ofertas reais por dia (dez primeiros anos), comparação do valor de lotes de máquinas, rotas de desbloqueio das 11 obras e serviços condicionais. Veja [AUDITORIA-4.0.md](AUDITORIA-4.0.md). O site não lê o save nem simula integralmente a economia: preços e estoque são referências de catálogo; o resultado depende do inventário, rotina e progresso.

## Wiki 4.1 — Exploração e acesso ao Vale

O planejador do Atlas considera a apresentação de Wener, o centro comunitário, a ponte e a estação restaurada. As passagens têm direções e instruções, o trem tem tarifa e duração por embarque. Dois novos guias detalham coleta regional e descobertas (solução das Ruínas recolhida). Veja [AUDITORIA-4.1.md](AUDITORIA-4.1.md).

## Wiki 4.2 — Enciclopédia interligada

As 177 fichas exibem obtenção, compras e vendas, receitas, máquinas, obras e objetivos relacionados, com links ilustrados entre os itens e pesquisa direta. Consulte [AUDITORIA-4.2.md](AUDITORIA-4.2.md).

## Wiki 4.3 — Jornada e planejamento anual

O plano de jornada contém 31 tarefas opcionais em quatro etapas, com filtro por área de interesse e marcações locais independentes das conquistas. O planejador do primeiro ano consulta os 19 cultivos e 112 dias do calendário, com previsões ideais de primeira colheita e alertas de murchamento. Inclui festas, sugestões de renda e metas de obras. Veja [AUDITORIA-4.3.md](AUDITORIA-4.3.md).
