# Auditoria da fauna — etapa 1 (preview.58, em andamento)

## Pântano — prioridade funcional

O código anterior de `SwampFauna` não recebia o jogador: sapos saltavam por temporizador, jacarés patrulhavam em elipse. A alteração em andamento faz o sapo procurar um salto em direção oposta ao jogador e o jacaré perseguir apenas na água, dentro de um território. O bote tem uma pausa de preparação, intervalo e custo provisório de 8 vigor. Não é alteração do save. Por solicitação de Junior, manter integralmente o visual original do jacaré (sprites, cores, sombras e efeito aquático); qualquer revisão futura do jacaré será somente de comportamento. Falta testar em jogo real e ajustar alcance/ritmo.

## Revisão de arte (atlas original conferido visualmente, não substituído)

| Animal | Arte existente | Ação prioritária |
| --- | --- | --- |
| Cabra | 8 direções, repouso + 8 quadros por direção; pernas pouco diferenciadas nas vistas frontal/traseira | Refinar anatomia, apoio de patas, pastagem e corrida |
| Cervo | 8 direções, repouso + 4 quadros por direção | Silhueta mais adulta e distinta, trote e fuga com passada alongada |
| Coelho | 8 direções, repouso + 4 quadros por direção | Saltos com antecipação, extensão e aterrissagem; orelhas coerentes |

Os três usam o ciclo de caminhada por distância. Não há animação independente de corrida/pastagem para eles. Preservar pivôs, proporções no mapa, atlas compactados e âncoras de cabeça; comparar com originais em jogo antes de aprovar qualquer substituição.

## Escopo restante

- Criação: galinha, ovelha, vaca, porco, pato, cavalo e abelha; revisar estados de repouso, locomoção, fuga ou domesticação sem quebrar corda e produção.
- Fauna de ambientação: caranguejo, gaivota, tartaruga, esquilo, ouriço, garça, morcego, lagartixa, coruja, pombo, rato, borboleta, perdiz e raposa; revisar visual, horários, fuga, obstáculos e retorno. Aves ambientais também precisam de conferência.
- Jacaré e sapo: integrar teste visual, comportamento em água/margem e compatibilidade LAN. Predação entre espécies não foi implementada.
- Testes: três testes novos de decisões da fauna e sete testes existentes de animação passaram com configuração Vitest independente do empacotamento; checkout esparso não contém todos os assets, impedindo check e suíte padrão. Não publicar antes de check e suíte completos no checkout integral.
