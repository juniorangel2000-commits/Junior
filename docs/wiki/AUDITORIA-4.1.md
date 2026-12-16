# Auditoria direcionada — Wiki 4.1

Base: 0.10.0-preview.56. Mantidos os 102 tópicos anteriores, quatro calculadoras, 18 categorias e 177 fichas. Acrescentados dois guias (104 tópicos).

| Escopo | Fonte principal | Resultado |
|---|---|---|
| 13 passagens físicas | defaultMap, constantes *_EXIT das cenas | 26 direções e coordenadas locais de referência |
| Entrada na Vila | villageAccessUnlocked, CityForestScene e ValleyScene | Dois acessos com a condição de Wener |
| Acampamento | communityReady, ForestScene | Entrada norte exige três etapas |
| Ponte | VillageScene.enterCityForest | Atalho Vila → Ruínas, não presumir atalho inverso |
| Trem | TRAIN_STOPS, TRAIN_FARE, TRAIN_MINUTES, projectDone | Seis direções entre três paradas; custo e duração por embarque |
| Coleta fixa | FORAGE_SPOTS, orchardFruitReady, MEADOW_PATCHES, harvestMeadow | Conchas, areia, íris, frutos, capim, ervas e cogumelos; quantidade/renovação |
| Madeira nobre | chopIpe, hardwoodYield | Seis golpes, sete dias, ferramenta de ferro ou superior |
| Ruínas | RUINS_LANDMARKS, inspectRuins, TrailScene | Pistas, mapa encontrado, porão, selo e identificação |
| Mina e cidade | HighlandScene, CityForestScene, mining-access | Acessos especiais separados do grafo de mapas externos |

## Validação

Os testes de exportação validam o grafo, os limites de coordenadas, os dois portões da Vila, o acampamento, a ponte em um sentido, o trem e as estações do Pomar. Os testes existentes de transição, regiões, centro comunitário, Ruínas, Estação, Campos, ipês e outros cenários continuam ativos. A suíte web percorre as rotas bloqueadas e liberadas, os filtros de coleta e a solução recolhida das Ruínas.

## Limites

O atlas é uma representação histórica dos mapas de autoria, não uma leitura do save. O planejador minimiza transições, não tempo, preço ou distância; não avalia colisões, clima, modificações de editor, fadiga, montaria ou animais conduzidos. Os desbloqueios são informados pelo leitor. Os totais de coleta fixa são máximos teóricos, não garantia de estoque disponível. A duração do trem refere-se ao modo solo. A validação de telas usa emulação, não iPhone físico. Não é uma auditoria exaustiva de todos os trajetos caminháveis ou segredos futuros.
