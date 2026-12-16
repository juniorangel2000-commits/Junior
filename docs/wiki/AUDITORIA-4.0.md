# Auditoria direcionada — Wiki 4.0

Base do jogo: 0.10.0-preview.56. Sucessora da matriz estrutural 3.9, preservando 98 tópicos e acrescentando quatro. Total: 102 tópicos, 18 categorias, 177 fichas de itens.

| Regra | Evidência executável | Guia |
|---|---|---|
| Augusto: quatro ofertas determinísticas | getMerchant, dias 1–1120 | ofertas-diarias |
| Bento: primeira foice/pá antes do dia 31; estoque posterior por ciclo | getMerchant, stockInfo, trade | ofertas-diarias |
| Qualidade comum/boa/excelente é calculada por unidade e arredondada | qualityPrice, trade | ofertas-diarias |
| Prato do dia, uma unidade, fator aplicado depois de arredondar a qualidade | dishOfDay, sellDishOfDay | servicos-condicionais |
| Lúcia e Jonas dependem de obras e horário; venda de ingredientes em lote e animais de raça sujeitos ao recrutamento | residentOpen, listVillageServices, performVillageService | servicos-condicionais |
| Moinho, selo, receitas e melhorias têm pré-requisitos próprios | village-services, economy | servicos-condicionais |
| Valor de cada lote, incluindo ingredientes extras; não é lucro líquido | MACHINE_RECIPES, MERCHANTS, prices-balance | valor-processamento |
| 11 obras: ordem, custo e duração somados na cadeia até o objetivo | PROJECTS, projectStatus, projectReadyDay | rotas-obras |

## Ajustes de conteúdo

- Tabela de lojas identificada com preços em C por unidade; fichas apontam para ofertas diárias.
- Removidas previsões não comprovadas de renda animal ou tempo total para financiar obras.
- Descrições dos serviços não dependem de uma única partida de exemplo no dia 200. O serviço de identificação de selo é incluído e seu desbloqueio explicado.
- Lúcia: incluídos ovos de pata e esclarecido arredondamento, sem confundir com comércio de qualidade.

## Verificação automatizada

- tests/wiki40.test.ts cruza a seleção de Augusto e os pratos ao longo de dez anos, reposições de cinco minerais, cadeia do trem e entradas de máquinas.
- Testes existentes de comércio, economia, equilíbrio, projetos, serviços e qualidade preservados e incluídos na publicação.
- Testes em Chromium com viewport desktop, iPhone e iPhone SE; navegabilidade, links, formulários, sprites e filtros.
- Cálculos de estoque são máximos por reposição, não estoque restante; a consulta diária é limitada aos dez primeiros anos. Não são reproduzidos todos os estados de inventário, presença do morador, clima, colisões ou economia de uma partida completa. Não há leitura de save ou teste em aparelho físico.

## A aprofundar

Testar casos de deslocamento e colisão por cenário, ramificações de missões com saves reais e acompanhar alterações do jogo após a preview.56.
