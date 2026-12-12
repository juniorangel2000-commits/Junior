# After Rain Native — V0.01 (experimental)

Base: experimento/godot, Godot 4.4 Standard, Windows x64, renderizador Compatibility.
Não é a V51: não usa seus saves nem contém todos os sistemas de jogo. A cena e as artes originais permanecem intactas.

## Abrir e testar
Importe godot-teste/project.godot no Godot 4.4. F5 inicia a propriedade; WASD/setas movem o personagem. F3 mostra FPS, memória estática reportada pelo Godot e disponibilidade do backend C++. Essa memória não é o consumo total do processo.

Sem DLL, a movimentação segue em GDScript. Para ativar C++, copie o conteúdo do artefato native-extension-windows-x64 (quando o CI estiver verde) para godot-teste, mantendo bin/ e after_rain.gdextension na raiz do projeto. Reinicie o editor e pressione F5.

## Compilação local opcional
Em um terminal PowerShell com Python, Git e Visual Studio C++ Build Tools x64: instale SCons com python -m pip install scons. Execute godot-teste/native/build-windows.ps1. O script baixa a tag godot-4.4-stable, compila em C++20 e só instala o descritor após gerar a DLL. O build inicial é apenas de depuração Windows x64.

O módulo AfterRainMovement calcula a velocidade normalizada; colisões, animações, câmera e entrada continuam no Godot/GDScript. Não se espera ganho relevante de desempenho desse cálculo isolado: a finalidade é validar a integração. Para retirar a extensão, feche o editor e apague after_rain.gdextension e a pasta bin.

## Validação
Após importar o projeto com DLL, execute Godot 4.4 em modo headless com --path godot-teste --script res://tests/native_smoke.gd. O teste exige carregamento da classe e paridade de movimento. Validação visual e exportação do jogo completo ainda são etapas futuras.

## Executável portátil
O workflow também exporta a cena para Windows x64 usando o template debug oficial 4.4. Após validar o executável em modo headless, publica o artefato After-Rain-Native-V0.01-Windows-x64. Extraia o ZIP interno e execute o EXE mantendo PCK e DLL junto dele. Não exige Godot instalado. A versão ainda é experimental e não assinada.

## V0.02
Colisões geradas em runtime pela base dos sprites, limites, pontes, zoom e câmera suave. F4 mostra as formas em vermelho e áreas de ponte em azul. O CI verifica contagem de obstáculos, pontes, limites e presença física da colisão do poço. Não é validação visual completa. A V0.01 continua acessível no commit 17f31618fb01f35ba65cdb38cd3afc75d256cefc. O C++ continua calculando a velocidade; física e câmera usam Godot. Os sistemas de simulação C++ e iluminação ficam para a próxima etapa.

## V0.03 — núcleo do mundo
AfterRainWorld (C++20) replica src/systems/clock.ts, src/systems/calendar.ts, src/weather-model.ts e os parâmetros externos de cor de src/lighting-model.ts no commit V51 ac9e6336930dc050e4448c0cbda818fcdb2b159c. 1 minuto por segundo; dia 1 às 08:00; 28 dias por estação; 112 dias por ano; chuva determinística. Novo sinal novo_dia(dia, chuva) para integrar agricultura posteriormente. HUD, chuva visual e sombras aproximadas no Godot, sem modificar sprites. F6 avança 1 hora, F7 próximo dia às 08:00. Não são sombras de silhueta completas nem simulação agrícola ainda. Sem DLL, prévia estática de dia. Testes verificam viradas de dia/estação/ano, clima, iluminação e limite de calendário; o smoke exportado exige ambos os módulos C++.

## V0.03.1 — revisão visual
Substitui as elipses por projeções alpha das texturas originais, ancoradas na última linha opaca, incluindo o personagem. Shader com amostragem suave e gradiente de densidade. A projeção é recalculada com o sol e limitada à região visível. F8 percorre 9 horários e F9 alterna sombras. Iluminação em C++ usa 18 chaves cromáticas interpoladas e contraste moderado; chuva difunde as sombras. A arte original não foi alterada. Testes de direção, comprimento, cor de pôr do sol, crepúsculo e chuva, além da contagem de objetos no export. Testes headless não garantem aparência ou FPS; precisam de avaliação no Windows.

## V0.04 — horta experimental
19 cultivos com catálogo e sprites originais V51; crescimento, rega por chuva e murcha em C++; preparo, plantio, rega, colheita e rebrota; estoque transacional inicial de 30 tipos; save próprio com backup. Kit provisório, sem animações de ferramentas, adubo, qualidade, economia, coleta, construção ou animais. Ainda não é a entrega da Propriedade completa. CI e revisão visual necessários.

## V0.05 — mochila e regador
Mochila visual de 30 espaços por tipo, barra de 9 referências editáveis e persistentes, ícones e artes originais V51; regador de oito cargas, abastecimento e impacto único no quadro de contato, animação original de nove quadros. Rega repetida não consome carga. Saves anteriores começam vazios e recebem barra padrão. Coleta, ferramentas individuais, animações completas do corpo, qualidade agrícola e fabricação ainda pendentes. Compilação e revisão visual necessárias.

## V0.06 — coleta inicial
Recursos da propriedade reconhecidos pelas artes originais, regras de golpes/drops V51 (ferro inicial fixado pela arte do depósito), machado/picareta/enxada com arco rígido de 9 quadros a 18 fps, contato único C++ para contagem, árvore vira toco, estoque transacional, colisões e sombras sincronizadas, persistência de golpes e remoções. Sem regeneração, replantio, drops no chão, níveis de ferramentas, durabilidade ou animação completa do corpo. Testes e revisão visual necessários.

## V0.07 — fabricação e construção inicial
15 receitas locais da V51, transações, restrições de bancada e ferramenta, tempos para serrar/tábuas/banco. Cinco tipos de construção com custos da V51, prévia, rotação, colisões, porteiras novas interativas, recuperação de materiais e persistência. Arte original de três objetos copiada. Rotação plana provisória; porteira do cenário original, paredes/pisos/telhados, projetos, máquinas, durabilidade, iluminação de construções e UX ainda precisam refinamento. CI e validação visual pendentes.

## V0.08 — interior inicial
Interior 12×10 com recortes e móveis originais V51, circulação delimitada, entrada e saída, luz interna sem chuva, sono ligado ao relógio C++, baú com transferência por quantidade, saves compatíveis com versões anteriores e posição interna. Fogão visual; culinária, edição de móveis, expansão da casa, efeitos sonoros, transições refinadas e revisão visual pendentes. CI necessário.

## V0.09 — criação inicial
Seis abrigos com capacidade/custo V51 e 7 espécies com atlas originais, área de passeio e ciclos de caminhada. Produção diária 06h, cocho, ovos/pato/penas/leite/lã/esterco, carinho, silo, persistência e testes. Alojamento local provisório com corda substitui recrutamento externo apenas nesta fase. Custos de madeira nobre mantidos, mas ainda sem fonte na propriedade (não é jogabilidade completa). Sem montaria, construção por fases, interior individual, portões, qualidade, durabilidade ou ferramentas de ferro completas. Revisão CI e visual pendentes.

## V0.09.1 — correções do CI
Corrige direções constantes (sem chamadas normalized), variável duplicada no smoke, carrega texturas de casa/construção/ferramentas após a importação do Godot, sem modificar os PNGs. CI passa a exigir marcadores de cada sistema e rejeitar erros de script/runtime nos smokes, inclusive do executável. Aguardando nova execução; não certifica visual nem jogabilidade.

## V0.09.2 — ciclo de vida da criação
CI 45535603251: compilação C++ e todos os marcadores de smoke passaram, mas o encerramento acusou dois CanvasItems, texturas e fonte não liberados. A criação de Node2D e Label antes da existência da cena deixava objetos sem pai no teste isolado. Instancia ambos apenas durante setup, com propriedade pela árvore de cena; mantém rejeição de erros e acrescenta log verbose para diagnóstico residual. Nova validação pendente.

## V0.09.3 — compatibilidade do shader exportado
CI 45542084269 aprovou compilação, smoke interno e exportação, mas rejeitou erro shader_compiler.cpp:1274 (custom_samplers) no executável. Remove passagem do sampler integrado TEXTURE a função auxiliar, mantendo nove amostras, pesos e limites UV. Validação exportada e visual pendentes.

## V0.10 — pesca na propriedade
Sessão GDScript baseada nas regras V51 (habitat other, 24% materiais, quatro espécies comuns/incomuns, espera 10–20s, fisgada 3s, disputa até 45s, faixa e progresso); lançamento 1,9s, vara original, linha e boia, água real do mapa, isca consumida, coleta transacional, recordes persistidos. Receitas locais provisórias para vara/isca; sem rede, poses completas, durabilidade, vigor, aprendizagem com NPC, pesca rara em áreas externas, caderno visual ou áudio. Testes CI e aparência pendentes.

## V0.10.1 — correção de compilação da pesca
CI 45823061954 falhou em pesca.gd:192: GDScript não conseguiu inferir o tipo de `t` a partir da propriedade dinâmica `session.age`. Conversão explícita para float; regras e recursos originais mantidos. Nova validação obrigatória antes de avançar para máquinas.

## V0.11 — máquinas
Nove máquinas fabricáveis da V51 e forja própria, 21 receitas (13 processamentos, 6 fornadas, 2 alternativas de fundição de ferro). Custos e durações V51, sem desbloqueios NPC neste protótipo. Jobs por tile, paralelos, calendário absoluto, validação e persistência, transação de ingredientes e coleta, impedimento de remover máquina carregada, sprites originais e animação dos atlas quando disponíveis. Ainda faltam colmeia, cera/mel/capim fresco/maçã e componentes metálicos com fontes completas, serraria dedicada (serrote já presente), interiores de abrigos, qualidade, proteção de corredores por flood fill e revisão visual. CI necessário.

## V0.11.1 — correção de compilação
CI 45832733338 detectou inferência inválida de busy/ready em maquinas.gd:119–120. Tipos bool explícitos e conversão de ready para float. Animação considera linhas e colunas do atlas; indicador recriado ao substituir sprite no mesmo tile. Mantém receitas, artes e testes existentes. Nova validação obrigatória.

## V0.12 — culinária e vigor
25 receitas extraídas da V51, 16 fogão, 6 forno e 3 fogueira (lenha 1, 1,5s fogão/fogueira; forno 720 min via máquinas). Caderno aberto provisoriamente, sem NPC. Vigor 100, recuperação por prato e sono, gasto 3 na pesca e 1 provisório por ação de ferramenta, exaustão 0,7, café +30 vigor/8h, peixe assado +0,07 faixa/6h, suco +15% velocidade/4h; efeito do tropeiro registrado, sem perigos da mina nesta área. Persistência e expiração por calendário. Fogueira fabricável, sem luz final. Quatro pratos sem ícone localizado no diretório original. Ingredientes externos, qualidade e progressão NPC pendentes. CI e revisão visual pendentes.


## V0.13 — qualidade dos produtos animais (base V51)
A amizade (0–30) determina a qualidade dos ovos, ovos de pato, leite e lã: comum abaixo de 10, boa a partir de 10 e excelente a partir de 25, conforme `src/systems/item-quality.ts` no commit V51 `ac9e6336930dc050e4448c0cbda818fcdb2b159c`. A qualidade é atribuída no momento da produção, preservada no abrigo e transferida para o registro de qualidade da mochila ao recolher; transações posteriores reconciliam quantidades sem transformar itens comuns em qualidade superior. A UI do abrigo mostra a qualidade atual da mochila. Saves anteriores recebem qualidade comum por padrão. Smoke testa limiares, produção de galinha/pato, coleta e round-trip do save. A qualidade de animais de raça e o uso de qualidade em venda/cozinha/máquinas ainda não estão integrados ao protótipo nativo. CI headless não valida apresentação visual.


## V0.13.1 — correção do smoke de persistência animal
A execução CI 45931184770 confirmou compilação C++ e importação, mas o smoke falhou por uma expectativa incompatível com a própria coleta: após `collect`, os ovos são corretamente retirados do abrigo e `eggs` passa a zero. Corrigida a asserção para validar abrigo vazio e `duckCollected` persistido, preservando teste de round-trip. A produção e coleta de qualidade da V0.13 não foram alteradas. CI novo necessário.


## V0.14 — qualidade por tamanho na pesca
Capturas de peixes comuns da propriedade recebem qualidade conforme o comprimento relativo à faixa da espécie: comum abaixo de 66%, boa a partir de 66%, excelente a partir de 90%. Materiais recuperados não recebem qualidade. A classificação só é aplicada quando a captura é recolhida com sucesso, entra no ledger de qualidade da mochila e usa a persistência já existente. Smoke cobre limiares, espécie desconhecida, coleta e registro. Esta classificação por tamanho é uma extensão de protótipo local, não uma regra atribuída à V51. CI headless não valida apresentação visual nem balanceamento por playtest.


## V0.14.1 — qualidade preservada no processamento
Jobs de máquinas registram a qualidade conservadora de entrada (a menor qualidade entre as unidades consumidas; ingredientes sem qualidade contam como comum), e transferem essa qualidade ao produto ao recolher. Assim o processamento não transforma ingrediente comum em produto superior nem apaga a qualidade de ingredientes classificados. Jobs de saves anteriores usam qualidade comum. Smoke testa matéria-prima boa, round-trip de job e produto processado; esta regra é uma extensão do protótipo, não uma mecânica atribuída à V51. CI headless não substitui playtest visual.


## V0.14.2 — qualidade preservada na culinária
Pratos preparados herdam a menor qualidade entre os ingredientes alimentares consumidos; ingrediente comum torna o prato comum, e lenha usada como combustível não interfere na classificação. A qualidade é atribuída somente após a transação de cozinha ter sucesso, mantém compatibilidade com saves antigos e round-trip no save da mochila. Smoke cobre peixe bom → peixe assado bom, consumo de ingredientes e persistência. Regra de protótipo coerente com o ledger nativo; não representa venda/efeito de qualidade balanceados. CI headless não valida a apresentação visual nem o balanceamento por playtest.


## V0.14.3 — smoke corrigido e testes no Linux
As execuções CI 45957774531 e 45965051749 (V0.14.2 e V0.14.2.1) falharam em "Nutrition persistence or expiration failed". A cópia do save usada para conferir o vigor e o efeito "Mão firme" era feita antes de comer o peixe assado, então não podia ter vigor 70 nem o efeito; a V0.14.2.1 passou a esperar vigor 100, o que escondia a regra. Agora a qualidade do prato é conferida numa cópia feita antes de comer, e o vigor 70, o efeito até 840 min e o consumo do prato numa cópia nova feita depois. Nenhuma regra do jogo mudou.

A extensão agora compila também no Linux x64 (`native/build-linux.sh`), e `native/test-linux.sh` roda os mesmos testes do CI (smoke interno com os marcadores exigidos pelo workflow, smoke do jogo e ausência de erros nos logs) com a Godot 4.4 para Linux. Serve para testar antes de enviar; o executável publicado continua sendo o de Windows. Os dois smokes passaram no Linux com o C++ carregado. CI de Windows e revisão visual pendentes.


## V0.15 a V0.19 — visual, mapa e sistemas (Claude, 27/11/2026)
- **V0.15 — HUD da V51:** tema em `scripts/tema_ui.gd` (moldura de madeira de `public/assets/ui/cozy-frame.svg`, papel creme, tinta marrom) aplicado a todos os painéis; relógio com hora grande; cartão de vigor com barra; aviso curto acima da barra (`scripts/hud.gd`); barra rápida e mochila com ícones grandes e quantidade no canto; F1 abre os controles. 42 ícones da V51 em `arte/itens`.
- **V0.16 — fazenda refeita (pedido do Junior):** `ferramentas/refazer_fazenda.py` gera `dados/propriedade.json` a partir de `dados/propriedade-v51.json` (o mapa original, preservado). Casa no centro da margem oeste, horta (com os canteiros iniciais 21–29 × 20–24 no mesmo lugar), pomar, pasto com piquete, oficina, lago e pedreira; mata nas bordas; margem leste, rio, pontes e saídas como antes. Pontos fixos em `scripts/mapa_fazenda.gd`. Depois de rodar o script: `godot --headless --path godot-teste --script res://ferramentas/montar_propriedade.gd`.
- **Piso:** `shaders/terreno.gdshader` refeito: ladrilhamento hexagonal (sem padrão repetido), fronteiras orgânicas com esmaecimento largo entre materiais e água desenhada como curva lisa (B-spline 4×4) com chão molhado, raso e espuma. Faixa contínua de areia nas margens do rio.
- **Pontes:** `scripts/ponte.gd` desenha o tabuleiro de tábuas (porte de `src/bridge-art.ts`) sob os corrimãos.
- **Animais:** vaca e cavalo recortados pela célula da V51 (192 px); antes a vaca aparecia em dobro. Área de passeio dentro do cercado.
- **V0.17 — qualidade da V51:** melhores unidades primeiro, produto com a média (para baixo) dos ingredientes com qualidade, fator 1 / 1,25 / 1,5 no vigor dos pratos e no valor (`sale_value`, pronto para quando houver venda).
- **V0.18 — colmeia, pomar e capim:** colmeia como máquina (mel a cada 4 dias, cera a cada 3 coletas, descansa no Inverno; fabricada na bancada, provisório porque o enxame da V51 vem dos ipês dos Campos). Árvores do pomar da V51; frutas por estação, voltam em 3 dias (`orchard` no save). Capim alto (juncos) dá capim fresco.
- **V0.19 — ferramentas e madeira nobre:** níveis 0–3 com eficiência 1 / 1,5 / 2,2 / 3,2 e durabilidade 100 / 250 / 450 / 800 da V51; gasta 1 por golpe; melhoria com lingotes e reparo na bancada de trabalho (sem coroas: provisório). Ipê-amarelo exige machadinha de ferro, 6 golpes, dá madeira nobre igual ao nível e rebrota em 7 dias (`ipes` no save). **C++:** `tool_strike` (golpe e desgaste) e `resource_strike` (dano no recurso) em `AfterRainWorld`, com paridade testada contra o GDScript.
- Saves: campos novos (`orchard`, `tools`, `ipes`) são opcionais; saves antigos carregam.
- Testes: `NATIVE_HIVE_ORCHARD_SMOKE_OK` e `NATIVE_TOOLS_HARDWOOD_SMOKE_OK` entraram no CI. Fotos de conferência: `ferramentas/fotos_sistemas.gd` (precisa de tela; no Linux, `xvfb-run`).


## V0.20 — os outros cenários do vale
Pedido do Junior: "coloque os outros cenários e melhore todos".
- **Um vale só** (`scripts/vale.gd`): cada cenário fica na posição real do vale (`VALLEY_LAYOUT` de `src/data/valley-seams.ts` na V51, com a Propriedade em 0,0). O cenário é carregado quando o jogador chega a 900 px dele e descarregado a 1700 px. Andar até a divisa leva ao vizinho sem tela de carregamento; a câmera se estende para os lados com vizinho carregado; o nome do lugar aparece ao entrar.
- **Cenários do jogo publicado**, extraídos com o próprio jogo rodando no navegador (`ferramentas/extrair_cenarios/extrair.cjs`, Playwright): chão desenhado (blocos de 1024 px), cada objeto com a arte original, posição e profundidade, e grades de 16 px de bloqueio (`movementBlockedPoint`/`blockedPoint` da cena) e de água (`swimmingPoint`). `ferramentas/importar_cenarios.py` grava em `cenarios/<área>/` (chão em WebP q90; artes reduzidas a 2,5× o maior tamanho mostrado).
- **Melhorias aplicadas a todos:** água animada por cima do chão na forma real de lagos e rios, com raso na margem; sombras do sol nas árvores e construções; objetos ordenados com o jogador pela profundidade original. Na Floresta Antiga, as clareiras em "escada" viram curvas (`smooth_clearings`).
- **Colisão:** bloqueio da V51 + toda a água. A água vem da cor do chão desenhado (`water_from_ground`): na V51 o raso perto da margem é andável (vau), então rios estreitos não tinham água na grade original. O protótipo ainda não tem natação.
- **Passagens a pé:** a faixa de 2 blocos na borda de cada cenário repete o que há logo para dentro (`open_edges`), então estradas e trilhas continuam até o vizinho. Conferido: Propriedade → Floresta (oeste), Vila (leste), Campos (sul) e Lago (norte).
- **Os 12 cenários:** Vila, Floresta Antiga, Lago da Cachoeira, Estrada da Cidade, Ruínas, Estação Ferroviária, Pomar Abandonado, Costa das Marés, Campos Abertos, Acampamento dos Sobreviventes, Pântano e Platô da Nascente. Total ~58 MB (chão em WebP, artes em WebP sem perdas a 2× o tamanho mostrado).
- **Ainda não vieram:** moradores, animais, interiores (lojas, casas, mina), trem, pesca fora da Propriedade e coleta nos outros cenários. Os objetos dos cenários são cenário (não dão recursos).
- Export: `cenarios/*/cenario.json` entrou no `include_filter`; o smoke do executável confere que o vale foi junto.
- Para extrair de novo: na `main`, `npm ci` e `npx vite --host 127.0.0.1 --port 5190 --strictPort`; depois `node godot-teste/ferramentas/extrair_cenarios/extrair.cjs <área> <pasta>` e `python3 -I godot-teste/ferramentas/importar_cenarios.py <pasta> [área ...]`.


## V0.21 — cachoeira e fazenda original
- **Cachoeira do Lago:** a serra (`lake-ridge`) e outras peças com profundidade negativa na V51 (encostas, píer, piso da ferraria, fundos do coreto e da loja do Tobias) ficavam de fora da extração. Agora entram como "decalques" (`decal` no `cenario.json`): ficam no chão, abaixo de tudo que se ordena com o jogador. A queda d'água é desenhada por código na V51 (`CascadeFlow`); o extrator grava 32 quadros de um ciclo (~2,7 s) numa tira e `vale.gd` toca em loop (`frames`/`fps`).
- **Propriedade de volta ao mapa original** (pedido do Junior: a fazenda refeita "ficou muito ruim"). `dados/propriedade.json` voltou a ser a cópia de `dados/propriedade-v51.json`; pontos fixos em `scripts/mapa_fazenda.gd`. `ferramentas/refazer_fazenda.py` continua no projeto, mas não é usado. Com isso saíram os ipês e as frutíferas que só existiam na fazenda refeita: a madeira nobre e as frutas ficam sem fonte na Propriedade até a coleta chegar aos Campos e ao Pomar (ou o Junior pedir para pôr algumas árvores na Propriedade original).


## V0.22 — a história da Propriedade (Diário do primeiro colono)
Pedido do Junior: "melhorar essa fazenda pra fazer parte da história do jogo". Escolhas dele: a Propriedade foi **a primeira fazenda do vale**, contada por **páginas de diário**.
- **História** (`scripts/diario.gd`, `PAGES`): Aurélio Matos chegou no ano um do vale, a cadela Faísca achou o lugar do poço, a água vem da Nascente do Platô, os primeiros nabos foram trocados no Posto de Descanso (as Ruínas), a ponte boa foi feita de ipê-amarelo dos Campos, ele combinou o sino das cheias com o Posto — é o "Na cheia, aguarde o sino antes de seguir" do marco das Ruínas na V51 — e a última página é a Grande Chuva ("a terra lembra de quem cuidou dela. Plante. O resto volta.").
- **Onde e quando:** I na porta de casa e II na casinha do cachorro desde o início; III no poço depois de encher o regador; IV na horta depois da primeira colheita; V no toco velho perto da saída oeste depois de derrubar 3 árvores; VI na cabeceira da ponte norte depois de achar 4 páginas; VII na trilha perto da ponte sul, só em dia de chuva.
- **Jogo:** folha brilhando no chão, ordenada com o cenário; E ou clique pega e abre o diário na página; J abre e fecha; o diário mostra "???" nas páginas que faltam e dá a pista das condições.
- **Save:** campo opcional `diary` = {pages, flags}; saves antigos começam sem páginas. Teste `NATIVE_DIARY_SMOKE_OK`; fotos em `ferramentas/fotos_diario.gd`.


## V0.22.1 — Propriedade mais natural (mesmo mapa)
Pedido do Junior: "bem feia e sem naturalidade". O mapa original continua (casa, rio, estradas, árvores e colisão nos mesmos lugares); mudou como o chão e as árvores são desenhados.
- **Contorno das manchas** (`ferramentas/contorno_natural.py`): o chão de mata era um retângulo enorme; a pintura entre grama, campo e mata ganhou bordas curvas com recortes (campo de distância + ruído). Só a pintura: água, areia, caminhos, horta e objetos iguais. O script lê `dados/propriedade-v51.json` e grava `dados/propriedade.json`.
- **Shader do chão:** as bordas são lidas num ponto deslocado por ruído grande (curvas suaves, sem degrau); caminhos e areia com deslocamento pequeno (sem virar serpentina); a horta não se desloca (canteiros batem com o jogo). Grama com grama esmaece numa faixa larga. Vegetação menos saturada e menos amarelo-limão; chão de mata mais claro (sombra, não tapete escuro); variação de tom em duas escalas.
- **Árvores:** tamanho ±12% e tom de folha levemente diferentes por árvore (hash da posição, em `montar_propriedade.gd`).


## V0.23 — Propriedade igual à do jogo publicado
Pedido do Junior: "melhor imitar a fazenda do jogo original". A Propriedade do Godot vinha de uma extração antiga (branch experimento/godot); o jogo publicado mudou depois (serras no alto, horta dentro do cercado, trilha em curva até a ponte, lagoa no nordeste, sem a estrada reta leste–oeste).
- `ferramentas/importar_propriedade.py` lê a extração da área `property` (`extrair.cjs`, agora também com cercas, porteira e poço, que são Sprites na V51) e grava o chão do jogo em `cenarios/property/`, os objetos e o material de cada bloco em `dados/propriedade.json` (e `propriedade-v51.json`).
- O montador põe o chão do jogo na cena ("Chao do jogo") e esconde o Terreno, que continua só para as regras (`material_em`). Água animada por cima do rio e das lagoas (`vale.gd`, `_add_water`).
- **Horta:** canteiros iniciais como na V51, `START_PLOTS = (13,11) 6×5`, dentro do cercado; saves antigos guardam os canteiros que já têm. Os canteiros usam a arte da V51 (`arte/cultivos/canteiros.png`: 16 formatos × 4 variações, seco e molhado; mesmo cálculo de formato e variação de `farming-art.ts`).
- Desfeito o que a V0.22.1 fazia na Propriedade (contorno, variação de árvores): agora vale o desenho do jogo. `contorno_natural.py` fica no projeto, sem uso.
- Diário: página IV junto à cerca da horta nova; página V no toco perto da saída oeste.


## V0.24 — sombras mais bonitas
Pedido do Junior: "melhorar esse sistema de sombras". A projeção continua a mesma (silhueta real de cada sprite deitada no chão, oposta ao sol); mudou como ela é pintada.
- **Máscara única** (`shaders/sombra_mascara.gdshader`, num SubViewport que acompanha a câmera): todas as silhuetas e as sombras de contato são somadas e limitadas a 1, então sombras cruzadas não escurecem em dobro (antes cada sprite era pintado por cima do outro).
- **Composição** (`shaders/sombra_composicao.gdshader`, multiplica o chão): penumbra que cresce com a distância ao pé (nítida no tronco, macia na ponta); frestas de luz que se mexem devagar nas copas; cor da sombra que acompanha o sol (azulada de dia, arroxeada na hora dourada).
- **Sombra de contato** (oclusão no pé): elipse macia sob árvores (só o tronco), construções, pedras e o personagem, presente até à noite e na chuva, mais leve.
- O antigo `shaders/sombra_projetada.gdshader` ficou sem uso. F9 continua ligando e desligando as sombras. Fotos de conferência: `ferramentas/fotos_sombras.gd`.


## V0.25 — moradores da Vila (etapa 1 de "fazer tudo")
- `scripts/moradores.gd` com os dados exportados da V51 (`dados/moradores.json`, `ferramentas/exportar_moradores/`) e os atlas de cada morador (`arte/moradores/*.webp`, 8 direções + caminhada, tamanho e âncora iguais ao jogo).
- Rotina: trabalho das 8h ao fechamento de cada um, no ponto da loja; almoço na praça (chuva: pousada); folga semanal passeando pela praça 9h–18h (chuva: pousada); depois de fechar, 3 hóspedes por noite na pousada até 21h. Sem interiores ainda: casa e pousada = some da rua. Caminham entre os pontos.
- Conversa (E): apresentação na primeira vez, depois conversas sorteadas sem repetir; respostas 1×/dia (+2/+1/−2); presente 1×/dia (adora +4, gosta +2, tanto faz +1, não gosta −2; pratos agradam todos); reação fica conhecida; presentes de amizade aos 8/15/25; histórias em 3 partes (entrega itens, recompensa, +3).
- Save: `social`, `stories`, `coins` (começa com 100, como a V51) e `recipes`; saves antigos carregam. Teste `NATIVE_PEOPLE_SMOKE_OK`.


## V0.26 — coroas e lojas (etapa 2, parte 1)
- `scripts/loja.gd`: regras de `src/systems/commerce.ts` e `src/data/village-commerce.ts` da V51 com os preços exportados (`dados/moradores.json`, `merchants`). Armazém do Augusto com 4 ofertas sorteadas pelo dia (mesmo sorteio da V51); Bento só foice e pá antes do dia 31 (foice/pá pedem 3 lingotes + 2 madeiras), depois minérios com estoque por ciclo; itens de coleta não se vendem; ferramenta só uma de cada.
- Venda com qualidade (melhores unidades primeiro, fator 1/1,25/1,5); saldo máximo da V51.
- Loja abre pela conversa, só com o morador no horário de trabalho. Saldo de coroas no HUD.
- Save aceita todos os itens da V51 (`v51_items`) e guarda `shop_stock`. Teste `NATIVE_SHOP_SMOKE_OK`.
- Serviços vieram na V0.27.


## V0.27 — serviços dos moradores (etapa 2, parte 2)
- `scripts/servicos.gd`: serviços de `src/systems/village-services.ts` e `economy.ts` da V51 com os valores exportados (`dados/moradores.json`, `services_data`). Botão "Serviços" na conversa.
- Amélia: preparados medicinais (1 erva rara), infusão de cogumelos (aprender e encomendar por 8 C). Rosa: adubo (20 C + 4 fibras) e contrato de 10 nabos em 3 dias (220 C, entregas parciais). Celina: costura (30 C + 6 fibras) e tecidos (20 C + 8 fibras → 4 tecidos, 2 cordas). Tobias: peças de carpintaria (30 C + 2 troncos + 6 madeiras → 6 tábuas, 6 cavilhas). Ícaro: luminária, aspersor, fixadores e separação de sucata (até 10/dia, 5 C cada, peças na manhã seguinte com o mesmo sorteio da V51). Augusto: colmeia vazia (120 C). Helena: hospedagem até 8h (40 C, vigor cheio), prato do dia (paga o dobro, 1×/dia, mesma tabela de 336 dias), receitas uma por vez na ordem da V51, cesta de colheita. Damião: duas aulas de pesca (30 C; 60 C + 3 peixes).
- Projetos das máquinas: aprendidos com quem ensina na V51 (Bento, Tobias, Ícaro, Helena) pelo preço da V51; a bancada só monta o que foi aprendido. Pratos da Helena no fogão só depois de aprender com ela.
- Bento: fundição por encomenda (9 fragmentos ou 1 minério; ferro 25 C/30 min, ouro 90 C/90 min, metal negro 500 C/240 min), reparo (20 C) e melhoria de ferramentas (lingotes + 2 madeiras/tábuas, metal negro 9 + 4 de ouro; mão de obra da V51; 1/2/4 dias). Depois de retirar, a bancada também faz aquele nível. O custo da bancada passou a ser o da V51 (com madeira/tábua).
- Quadro de pedidos: Tobias 20 madeiras → 90 C (3 dias), Helena 10 nabos → 100 C (3 dias), Amélia 12 ervas → 80 C (4 dias), Bento 15 sucatas → 120 C (4 dias).
- Save: campo opcional `services` (contrato, encomendas, sucata, pedidos, prato do dia, aulas de pesca); saves antigos carregam. Teste `NATIVE_SERVICES_SMOKE_OK`.
- Ainda não: serviços que dependem de sistemas que faltam (obras, mina, sobreviventes, trem, Lúcia/Jonas, moinho da Vila, registro do Damião). A técnica de pesca fica salva, mas a pesca ainda não usa.


## V0.28 — missões e conquistas (etapa 3)
- `dados/missoes.json`: os 47 capítulos e 269 missões da V51 (`src/data/missions.ts`), exportados por `ferramentas/exportar_missoes/` (textos, conquista, ordem, paralelos).
- `scripts/missoes.gd`: o registro da V51 (`mission-checks.ts`/`missions.ts`): cenários visitados, itens que já passaram pela mochila, itens excelentes, maior saldo, eventos (`plant`, `water`, `fill`, `harvest`, `restore-soil`, `shop:buy:<item>`, `service:<id>`), missões cumpridas e conquistas com o dia. Só cresce. Cada missão tem seu teste com o mesmo id da V51; as que dependem de sistemas que ainda faltam (mina, expedições, festas, obras, cavalo, estufa, Ruínas, sobreviventes...) aparecem com "em breve no nativo".
- Trilha principal: cada capítulo abre quando o anterior termina; "Anos no vale", "Festas" e "Economias" correm em paralelo; "O Vale Renasceu" fecha tudo.
- `scripts/missoes_ui.gd`: painel no canto superior esquerdo (N), abas Missões e Conquistas, redesenho só quando muda (2×/s). Conquista: aviso dourado com a medalha e efeito no personagem (anel, luz, estrelas e medalha subindo), como `achievement-fx.ts`.
- Helena ganhou "Ouvir os rumores" (V51: `inn-rumor`).
- Save: campo opcional `missions`; saves antigos carregam e recebem na hora as conquistas do que já tinham. Teste `NATIVE_MISSIONS_SMOKE_OK` (inclui conferir que as 269 missões têm teste). Fotos: `ferramentas/fotos_missoes.gd`.

## V0.29 — coleta no vale e animais com corda (etapa 4, partes 1 e 2)
- `dados/coleta.json`, exportado da V51 por `ferramentas/exportar_coleta/`: 24 pontos de coleta (`src/data/forage.ts`), 27 frutas do Pomar (`orchard.ts`), 1110 moitas dos Campos e os 6 ipês (`open-fields.ts`), grupos e pontos dos animais soltos (`wild-animals.ts`).
- `scripts/recursos_mundo.gd` liga cada cenário quando ele carrega (`register_area`, sinais `area_loaded`/`area_unloaded` do `vale.gd`):
  - Costa: conchas (voltam em 2 dias) e areia (2 por coleta, volta no dia seguinte). Pântano: íris azul (volta em 7 dias).
  - Pomar: 1 fruta por colheita, só na estação (laranja no Inverno e Primavera, pera no Verão, maçã no Outono), volta em 3 dias.
  - Campos: capim alto balançando ao vento (12 quadros da V51, só os que a câmera vê); a foice corta 2 capins frescos e a moita cresce de novo em 3 dias; ervas e cogumelos voltam em 4. Ipês: machadinha de ferro, 6 golpes, rebrotam em 7 dias (o registro fica guardado mesmo com o cenário fechado).
  - Bosque: ervas, cogumelos, arbustos, tocos, troncos caídos e veios (ferro; ouro pede picareta de ferro) voltam em 3 dias (veios no dia seguinte).
- Foice e pá entram nas ferramentas (já nascem de ferro, como na V51) e no Bento (melhoria e reparo).
- `scripts/animais_vale.gd`: animais soltos sorteados a cada manhã por cenário, com o mesmo sorteio da V51 (`wild-spawns.ts`; teste compara com o jogo publicado). Com uma corda, mão + E prende o animal, que segue o jogador; perto de um abrigo certo na propriedade (galinheiro, curral, aprisco, chiqueiro) ele é alojado e a corda volta. Mão + E no animal da corda solta-o. O botão provisório "Alojar" do abrigo saiu.
- Save: campos opcionais `forage` e `wild` (`recruited`, `escort`), validados; saves antigos carregam. Testes `NATIVE_FORAGE_SMOKE_OK` e `NATIVE_WILD_SMOKE_OK`. Fotos: `ferramentas/fotos_coleta.gd`.

## V0.30 — cavalo dos Campos (etapa 4, parte 3)
- `scripts/cavalo.gd`, regras de `horse-taming.ts` da V51: use a cesta de colheita nos Campos e ela fica no chão; o cavalo vem comer quando você está longe o bastante (300 px nos dias 1–2, 170 nos dias 3–4, 56 depois) e foge se você chega perto. Um avanço por dia, 7 dias seguidos para domar; um dia inteiro sem cesta zera a confiança. Fora dos Campos ele come a cesta sozinho. Mão + E no cavalo mostra a confiança; na cesta, recolhe.
- Domado: mão + E abre "Como vai se chamar?" (até 16 letras, só letras, espaços, hífen e apóstrofo). Com nome, corda e um estábulo pronto, a corda leva o cavalo até o estábulo (mesma condução dos animais soltos).
- Montaria (V): perto do cavalo no estábulo; o desenho do cavaleiro sentado da V51 (8 direções) sobre o cavalo, subindo e descendo com o lombo (`dados/cavalo.json`, de `horse-rider-lift.json`); 1,9× mais rápido. Ao entrar em casa você desce e ele volta ao estábulo.
- Missões do capítulo "Cavalo selvagem" agora contam (`cesta`, confiança 4, domar, montar).
- Save: campo opcional `horse` (validado como na V51; montado só com o cavalo na propriedade). Teste `NATIVE_HORSE_SMOKE_OK`. Fotos: `ferramentas/fotos_cavalo.gd`.

## V0.31 — colmeia no ipê e árvores plantadas (etapa 4, parte 4)
- `scripts/colmeias_ipe.gd` (V51 `beekeeping.ts`): a colmeia vazia do Augusto vai a até 2 passos de um ipê em pé dos Campos (uma por ipê, até 6). A cada 5 dias, 40% de chance de enxame, com o mesmo sorteio da V51 (teste compara). Mão + E recolhe: com enxame vira colmeia povoada (abelhas voando em volta); vazia volta para a mochila. A receita provisória de colmeia povoada na bancada saiu.
- `scripts/arvores.gd` (V51 `tree-growth.ts`): bolota ou semente de pinheiro na Propriedade ou no Bosque; broto, muda (1 dia), jovem (3) e adulta (7), com a arte de `tree-stages-refined.png` da V51 (`arte/arvores/`). Muda nova sai com 1 golpe e devolve a semente; adulta dá 2 toras, 3 galhos e 1 semente e vira toco.
- Missões "Colocar a colmeia junto a um ipê" e "Plantar uma árvore" passam a contar.
- Save: campos opcionais `bees` e `trees`, validados. Teste `NATIVE_HIVES_TREES_SMOKE_OK`. Fotos: `ferramentas/fotos_colmeia_arvores.gd`.

## V0.32 — Mina Antiga (etapa 5, parte 1)
- `scripts/mina_geologia.gd`: cópia exata da geologia da V51 (`underground-layout.ts`, `underground-geology.ts`, `underground.ts`, `underground-light.ts`, `underground-renewal.ts`, `mine-room.ts`, `mine-wall-shape.ts`). Grade de 160×192 blocos, túnel principal com 8 salões e 8 galerias secundárias, veios de ferro, ouro e metal negro por profundidade, contorno orgânico das paredes, escuridão por faixa e rocha que renasce nas galerias secundárias ao começar outra expedição. O teste compara com números tirados do código da V51 (contagem de rochas e minérios, máscaras, colisão, escuridão, renovação).
- `scripts/mina.gd`: mão + E na boca da mina do Platô leva à sala de entrada (arte aprovada `first-gallery.png`, com o jogador passando atrás dos depósitos e das vigas). O túnel norte abre o aviso "Galerias da Mina". Nas galerias, a picareta escava: 5 golpes por bloco, pedra dá 4 pedras e os veios dão fragmento (raramente o minério inteiro); ouro pede picareta de ferro e metal negro, de ouro. Rachaduras mostram os golpes. Luz com raios que param na rocha (shader), lampiões fixos nos salões e lanterna da mochila aumentando o alcance. Trilhos, carrinhos e caixotes como na V51.
- O atlas das paredes (`arte/mina/mine-front-wall-tiles.webp` e os incrustados de minério) foi gerado rodando `createMineMineralAtlas` da V51 no Chromium, por isso é igual ao do jogo publicado.
- Missão "Entrar na mina" passa a contar. Save: campo opcional `mine` (estado do subsolo da V51) e `mine_position` no arquivo; saves antigos carregam. Testes `NATIVE_MINE_SMOKE_OK` e, no executável, entrada/escavação/saída. Fotos: `ferramentas/fotos_mina.gd`.
- Ainda não vieram da mina: perigos (zumbis, morcegos, gás e desabamento, com vida e espada), missões da mina e diário, Bento nas galerias, pets.

