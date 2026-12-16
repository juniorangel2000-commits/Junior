# Wiki 4.3 — Guia de progressão

Mantidos 104 tópicos existentes, 18 categorias, 177 fichas de itens, 1.496 relações e quatro calculadoras. Dois novos guias, alcançáveis pelo início, categorias e pesquisa.

| Parte | Fonte / método |
|---|---|
| Partida nova | createNewSave e collectHomeSupply (mochila vazia, 100 C, 7 sementes, capacidade de 8 regas) |
| Roteiro | 31 sugestões editoriais conectadas às regras de jogo nos guias; filtros de etapa e interesse |
| Calendário | 4 estações de 28 dias; 112 dias |
| Plantios | 19 cultivos × 112 dias; usa advanceCrop, rega diária e teste de sobrevivência até o dia da colheita |
| Festas | FESTIVALS, com data e entrega para concurso quando aplicável |
| Obras | PROJECTS e cadeias verificadas em sistemas40-dados.ts; soma dos custos de cada etapa e dos dias de trabalho após financiamento |
| Renda | Sugestões qualitativas e links a ofertas, pedidos, cultivos, pesca e processamento |

## Testes

`wiki43.test.ts` compara as previsões em todas as combinações válidas, incluindo mudança de estação e o dia em que se pode colher. A suíte web verifica filtros, persistência, limpeza, calendário e ausência de overflow em desktop, iPhone e iPhone SE emulados. A publicação mantém os testes existentes de gameplay, links, sprites e enciclopédia.

## Limites

O roteiro é uma recomendação, não condição do código nem ordem obrigatória. As marcações são armazenadas localmente em chave separada da trilha de conquistas; não leem nem modificam saves. O calendário simula um canteiro externo novo, com rega diária, sem adubo, não a colheita real da partida nem uma previsão de lucro. Preços base e dias de obra não incluem tempo de coleta, financiamento, rotinas, qualidade, clima ou disponibilidade. O plano é de referência para o primeiro ano; uma colheita pode avançar para o ano seguinte se o cultivo sobreviver. Testes móveis emulados, não realizados em Safari físico.
