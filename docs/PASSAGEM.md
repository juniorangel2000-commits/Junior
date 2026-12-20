# Passagem de trabalho — After Rain 3D, animais e chão 0.8.1

- **Continuar a partir de:** `experiment/after-rain-3d-0.1`, projeto público em `prototype-3d/`. Cópia local da vila atualizada em `/workspace/After-Rain-Vila-3D/project.godot`.
- **Pedido do Junior:** melhorar os animais e o chão da edição Vila.
- **Entrega:** vaca e cavalo da Quaternius com silhuetas arredondadas e pelagem pintada por vértice, com os clipes do esqueleto original. O pasto ganhou relevo com platôs nos lotes e margens em declive. Pernas e pés acompanham o terreno. Trilhas ganham marcas de roda, cascalho e uma transição mais suave com a grama.
- **Distribuição:** as malhas CC0 remodeladas entram no repositório. O cenário licenciado pela Fab permanece na cópia local. Regere o chão a partir das texturas do Handpainted Farm Starter Kit com `art/paint_village_ground.py`.
- **Validação:** 32 verificações passaram na edição Vila com Godot 4.4.1 e 4.7.2. A base pública passou em 27. Os testes cobrem pelagem e skin, clipes, relevo, fundações niveladas e o contato com o chão. O checkout parcial continua sem os arquivos necessários para o check e os testes npm. Desempenho em iPhone físico pendente.
- **Próxima etapa:** implementar o ciclo de um dia jogável com mochila, vigor, calendário e salvamento, usando a propriedade já montada.

---

# Passagem de trabalho — After Rain 3D, edição Vila 0.8

- **Continuar a partir de:** `experiment/after-rain-3d-0.1`, projeto público em `prototype-3d/`. Cópia local jogável com os modelos licenciados em `/workspace/After-Rain-Vila-3D/project.godot`.
- **Pedido do Junior:** refazer todo o cenário jogável com os modelos novos.
- **Entrega:** casa reconstruída no lote original com fundação de pedra, porta central, duas janelas, chaminé e telhado dourado. Cercados, poço, abrigo, mercado, lanternas, passarela, vegetação e recursos usam o FANTASTIC Village. Regador, carrinho, terra e cultivos usam o Handpainted Farm Starter Kit. A fazendeira e os animais são tratados como atores. O mercado compõe a arte da nova área.
- **Distribuição:** a licença Fab Standard restringe os arquivos-fonte ao uso local ou privado. O branch fornece os scripts de composição e importação. O catálogo fica em `packs/fantastic-local/` e é ignorado pelo Git.
- **Validação:** 29 testes aprovados com o catálogo local na Godot 4.4.1 e 4.7.2, incluindo procedência das malhas, acesso ao mercado, cultivo e coleta. O checkout público passou nas 26 verificações da edição 0.7. A suíte npm depende da parte 2D, ausente no checkout parcial. Desempenho em iPhone físico ainda pendente.
- **Próxima etapa:** usar a nova propriedade para o ciclo completo de um dia jogável, com vigor, calendário, mochila e salvamento.

---

# Passagem de trabalho — After Rain 3D 0.7

- **Continuar a partir de:** `experiment/after-rain-3d-0.1`, projeto em `prototype-3d/`.
- **Pedido do Junior:** aplicar modelos menos quadrados e buscar o download oficial do FANTASTIC Village.
- **Entrega pública:** 10 modelos do Handpainted 3D Farm Starter Kit, de SerensonLu, para cerca, horta e objetos. Canteiros de terra seca e úmida, cenouras e abóboras, e abrigo original curvo de madeira e palha. Modelo da casa, posições das interações, portões e animais preservados.
- **FANTASTIC Village:** obtido no download oficial da Fab com aceite autorizado. A licença Standard restringe a redistribuição dos arquivos-fonte em repositório público. Arquivo .blend e ensaio separados da árvore Git; a versão pública carrega com seus próprios modelos.
- **Validação:** 25 testes na base e 26 na 0.7 na Godot 4.4.1 e 4.7.2. Exportação glTF e render offline verificados. Check e testes npm da linha 2D continuam bloqueados porque faltam seus arquivos no checkout parcial. Sem medição em iPhone físico.
- **Próxima etapa:** escolher a composição da vila a partir do ensaio e continuar a migração de inventário, vigor, calendário e produção.

---

# Passagem de trabalho — After Rain 3D 0.6

- **Continuar a partir de:** `experiment/after-rain-3d-0.1`, projeto em `prototype-3d/`.
- **Pedido do Junior:** incorporar os cinco pacotes 3D avaliados ou usar equivalentes melhores para elevar a qualidade do After Rain.
- **Entrega:** Stylized Nature permanece na vegetação e pedras. Medieval Village dá forma à cerca e ao abrigo do novo cercado. Fantasy Props entra no poço, cenário e canteiros maduros. Vaca e cavalo animados da Quaternius, obtidos via Poly Pizza, caminham e pastam no cercado. É possível acariciá-los. Três movimentos do KayKit Adventurers 2.0 Free foram adaptados aos oito pivôs da fazendeira original. A casa original foi mantida.
- **Validação:** 19 verificações na base com Godot 4.7.2 e 25 na 0.6 com Godot 4.4.1 e 4.7.2. Os testes cobrem regressões da casa, coleta, plantio, a cerca e sua entrada, locomoção, afago e o movimento do joelho da personagem. Exportação glTF aprovada. O check e os testes npm da versão 2D foram tentados, mas o checkout parcial não contém os arquivos necessários. Sem medição em iPhone físico.
- **Próxima etapa:** migrar inventário, vigor, calendário e produção com testes de equivalência à versão 2D. Ligar o cercado a alimentação e produção quando o estado dos animais for persistente, antes de estender os kits aos demais mapas.

---

# Passagem de trabalho — After Rain 3D 0.5

- **Continuar a partir de:** `experiment/after-rain-3d-0.1`, projeto em `prototype-3d/`.
- **Objetivo confirmado:** reconstruir o After Rain inteiro em 3D e atingir paridade com os sistemas da linha 2D. Usar Zelda como referência de acabamento visual. Produzir a arte a partir de modelos originais e bibliotecas com licença compatível.
- **Nesta rodada:** 11 modelos glTF do Stylized Nature MegaKit (Quaternius, CC0) na propriedade. Árvores, arbustos, flores, samambaias, tufos e pedras são malhas 3D. Modelos fixos são agrupados por malha. Pedras coletáveis continuam independentes e somem após a coleta. Casa, terreno e posição dos pontos de interação foram preservados. As árvores procedurais periféricas ganharam nova distribuição.
- **Validação:** 17/17 verificações da Godot na base e 19/19 ao final, usando Godot 4.7.2. Exportação glTF confirmada com instâncias da vegetação. O checkout parcial inclui a Godot, mas o check e os testes npm da linha 2D ficaram bloqueados pela ausência dos arquivos de código e do plugin local do Vite. Desempenho no iPhone físico pendente.
- **Próximo passo:** migrar as regras existentes de calendário, vigor, mochila e cultivo para a Godot com testes de equivalência. Depois conectar save versionado, ferramentas, animais e NPCs antes de ampliar a migração para os outros mapas e o cooperativo. O `prototype-3d/README.md` registra as etapas de paridade.

---

# Passagem de trabalho — experimento 3D 0.4

- **Atualizado em:** 2026-12-19
- **Continuar a partir de:** `experiment/after-rain-3d-0.1`, projeto Godot em `prototype-3d/`, versão 0.4.
- **Pedido de Junior:** substituir o acabamento amador por arte 3D estilizada profissional, com jogos como Zelda como referência de qualidade, preservando a identidade original sem copiar modelos de terceiros.
- **Estado:** casa reconstruída com 26 grupos de material, madeira chanfrada, alvenaria individual, telhado de palha curvo, chaminé, portas/janelas detalhadas e hera, com base na sprite ativa. 17 materiais ambientais novos de 256×256 procedurais, terreno pintado contínuo de 1536×1536, grama em geometria, copas irregulares e iluminação recalibrada. O ícone original e personagem articulado 0.3 foram preservados. Ainda não é acabamento final de produção: cercas/poço/recursos, personagens, animações, animais e demais mapas precisam de novas etapas.
- **Validação:** 17 smoke tests Godot 4.8, importação e exportação GLTF; comparação de render offline 0.3/0.4. O checkout parcial do 2D não tem os arquivos de execução necessários para npm ci/check/test. Main e arquivos 2D preservados. Não houve teste físico iPhone, benchmark de GPU nem release.
- **Próximo passo:** aprovar a direção artística; refinar elementos secundários, diversidade de vegetação, sombras e água no motor real, depois personagem/animais, rig, animações e performance. Não anunciar acabamento profissional completo nem publicação sem validação.

---

# Passagem de trabalho — experimento 3D 0.3

- **Atualizado em:** 2026-12-19
- **Continuar a partir de:** `experiment/after-rain-3d-0.1`, `prototype-3d/` 0.3.
- **Correção solicitada por Junior:** a casa da 0.2 usava uma arte antiga. A casa ativa em `src/house-sprites.ts` usa `authored-cottage.png`; reconstruída com palha dourada, madeira escura, porta central, duas janelas, degraus e chaminé de pedra. Texturas recortadas da sprite ativa. Laterais/traseira interpretadas em 3D.
- **Personagem:** malha original 3D construída com script Blender, exportada em GLB e integrada ao protótipo. Macacão, botas, camisa creme, olhos estilizados, franja e coque. Pivôs articulados para braços e pernas, joelhos e cotovelos preparados; caminhada provisória. Etapas visuais em `prototype-3d/character/etapas.jpg`.
- **Validação:** Godot 4.8 importação, 14/14 smoke tests, exportação GLTF aprovada. Prévias são renders offline, não captura de gameplay. Sem teste físico iPhone/janela nem suíte npm 2D (checkout parcial). Main e arquivos existentes do 2D intactos; nenhuma release pública.
- **Próximo passo:** solicitar aprovação visual de casa e personagem, com atenção às proporções e leitura na câmera; animar personagem, depois modelar outros objetos com as sprites em uso. Validar Web e desempenho móvel.

---

# Passagem de trabalho — experimento 3D 0.2

- **Atualizado em:** 2026-12-19
- **Por:** Codex
- **Continuar a partir de:** `experiment/after-rain-3d-0.1`, projeto Godot em `prototype-3d/`, agora versão 0.2.
- **Base desta rodada:** `4fab9bda33fba3ca6fd53fe626b4494408d2102f` (protótipo 0.1).
- **Estado:** refinamento visual estilizado, sem fotorrealismo. Materiais recortados dos atlas originais, casa com telhado terracota e detalhes da sprite, copas e troncos agrupados, lago orgânico texturizado, personagem de macacão inspirado na sprite feminina, HUD verde/madeira com ícone original. Mantidas as interações da 0.1. Sem alterações na linha 2D, sem tag, sem release e sem atualização de main.
- **Validação:** baseline 9/9 e final 12/12 smoke tests Godot 4.8 aprovados; importação e exportação GLTF aprovadas. Inspeção de dois enquadramentos Blender, comparados com a 0.1 e a arte original; corrigida face da água, telhas, borda da trilha e aro do poço. O render não é gravação da execução do jogo. Sem teste em janela real ou iPhone. Checkout parcial do 2D segue incompleto; não foi possível repetir npm ci/check/test, nenhum arquivo de execução 2D tocado.
- **Próximo passo:** Junior deseja acompanhar a criação dos modelos por etapas com prévias frequentes. Validar janela real, refinar modelo sem textura → aplicação de material → composição no cenário, começar animais/ferramentas, rig e exportação Web. Não migrar saves ou anunciar publicação sem autorização.

---

## Histórico do protótipo 0.1

# Passagem de trabalho — experimento 3D

- **Atualizado em:** 2026-12-19
- **Por:** Codex
- **Continuar a partir de:** `experiment/after-rain-3d-0.1`, projeto Godot em `prototype-3d/`.
- **Base:** `86ae3f052b20ea399c453c3c5356c5cc56e54c0a` (2D publicado).
- **Estado:** protótipo 3D isolado da propriedade inicial. Nenhuma mudança no código, assets, testes ou distribuição do 2D. Sem tag, release ou atualização de main.
- **Validação:** Godot 4.8 headless, importação e 9 testes aprovados. Comparação com a captura histórica da propriedade e inspeção da geometria GLTF via render Blender. Sem validação visual interativa ou iPhone; servidor gráfico indisponível. Checkout completo do 2D permaneceu pendente; não foi possível repetir a suíte npm nessa rodada.
- **Próximo passo:** abrir projeto Godot e validar visual/controles; evoluir os modelos e migrar as regras puras do 2D progressivamente, sem conectar saves até haver migração testada. Para retomar o 2D, continue no branch `release/v0.10.0-preview.59` e leia a passagem específica dele, que permanece inalterada.

---

## Histórico da linha 2D (base desta experiência)

# Passagem de trabalho

<!-- Reescreva este arquivo inteiro ao fim de cada rodada, mantendo as seções. -->

- **Atualizado em:** 2026-12-18
- **Por:** Codex
- **Continuar a partir de:** `release/v0.10.0-preview.59` — edição web para iPhone; validar a correção de carregamento no Safari físico e retomar QA da fauna em LAN.
- **Última versão nativa com tag:** `v0.10.0-preview.58`, commit `03a10a5`.
- **Base desta rodada:** `f5cf9cc`.
- **Estado:** edição web do jogo com controles por toque, mantendo o executável Windows publicado. Não criar tag nativa sem autorização.
- **Publicação:** URL pública `https://juniorangel2000-commits.github.io/Junior/jogo/`. A Wiki continua em `/Junior/wiki/almanaque.html`. A execução de Pages confirma a publicação; não anunciar como disponível antes de verificar.

## iPhone — controles compactos e abertura pela Tela de Início

- Controles principais com ícones do jogo e rótulos: Mochila, Mapa, Correr e Ação. Espada, Montar, Girar, Soltar, Pets e Pausa ficam em Mais; o painel fecha ao perder foco, abrir modal ou girar a tela. Alvos de toque de pelo menos 44px; layout para retrato/paisagem e áreas seguras, usando altura dinâmica da janela.
- Manifesto standalone e ícones PNG 180/192/512 derivados do favicon original. Botão Tela cheia solicita a API quando disponível e oferece instruções de Adicionar à Tela de Início no Safari quando indisponível. Nenhum service worker ou promessa de offline. A instalação depende de ação do usuário no dispositivo; o comportamento e armazenamento do Safari físico continuam pendentes de validação.
- Build web e check aprovados. QA no pacote real com prefixo /Junior/jogo/ cobre limites da tela em 390×844 e 844×390, expansão/recolhimento de Mais, manifesto, nova partida, mochila, coleção de pets e retomada. Corrigidos ícones inicialmente invisíveis durante inspeção da captura.
- Trabalho enviado no branch release/v0.10.0-preview.59; esta rodada não atualiza main nem cria tag. Publicar após pedido explícito do Junior, conforme AGENTS.md. Próximo passo: publicação web e validação da abertura pela Tela de Início no iPhone físico.

## Web iPhone — proteção contra recarregamento durante a preparação

- O iPhone físico continuou voltando ao menu durante a carga mesmo depois de corrigir URLs e PNGs. Não há reload explícito nesse fluxo; a hipótese é pressão de memória, ainda não comprovada no dispositivo físico.
- Em navegador com toque, Canvas 2D substitui WebGL; limita transferências concorrentes a duas. Terreno e detalhes da propriedade têm metade da resolução em cada eixo (75% menos pixels por superfície), mantendo posições e colisões no mundo. O efeito de corrente/máscara da água fica desativado neste perfil. O ciclo de iluminação usa o fallback Canvas já existente.
- Quadros de personagens reaproveitam a prévia e descartam texturas-fonte duplicadas, mantendo a mesma escala lógica; os atlas de quatro pets e variantes usam PNGs móveis derivados de metade das dimensões e coordenadas compensadas. As fontes e a qualidade do desktop permanecem intactas. O build web gera as variantes separadas e valida divisibilidade dos quadros.
- Um marcador temporário em sessionStorage identifica a etapa interrompida (recursos, sprites ou mapa); não altera nem limpa partidas. QA local no pacote público em Chromium, perfil iPhone 13, confirmou nova partida, imagem do mapa, mochila e retomada; PNGs e quatro atlas móveis confirmados. A QA do CI inclui WebKit e a coleção de pets. O resultado físico ainda deve ser conferido pelo Junior.
- Próximo passo: acompanhar Pages, abrir com URL versionada no Safari físico, retestar a retomada e, se ainda houver interrupção, solicitar a etapa exibida no menu. Sem tag ou mudança no launcher Windows.

## Correção de inicialização no Safari (iPhone)

- Junior enviou captura do iPhone físico com erro de preparação após a introdução. O arquivo publicado era WebP com nome e Content-Type PNG; isso foi verificado diretamente pela assinatura RIFF e cabeçalho HTTP. A QA com o prefixo real /Junior/jogo/ reproduziu a rejeição: cinco arquivos de `preloadPetShelter` usavam /assets/ absolutos e retornavam HTTP 404 fora da pasta do jogo. Corrigidos para URLs relativas, com teste de regressão. A incompatibilidade PNG/WebP também foi eliminada.
- `npm run build:web` preserva PNGs originais e aplica a mesma poda de referências. O build desktop continua com a compressão anterior. Em navegador com toque, o Phaser carrega imagens diretamente e limita a quatro transferências simultâneas. A introdução mantém o vídeo, mas só prepara o mundo depois de liberar o vídeo; Pular fica disponível imediatamente. Erros incluem a mensagem diagnóstica e o carregamento mostra percentual.
- Baseline: check e 2.422 testes aprovados, 2 pulados. Build web aprovado. O workflow inclui QA do pacote final no caminho /Junior/jogo/ em Chromium e WebKit, incluindo partida nova, mochila e retomada. A validação em iPhone físico continua necessária; sem tag ou alteração do launcher Windows.
- WebKit não pôde ser instalado no ambiente local devido ao bloqueio do CDN; o CI tenta a instalação na infraestrutura GitHub. Não confundir WebKit emulado com Safari físico.

## Edição web para iPhone

- `src/mobile-controls.ts` e CSS: direcional em oito ângulos (movimento, não alteração de sprites), botões de ação, corrida, montar, espada, mapa, mochila, girar, soltar, pets e pausa; libera teclas ao cancelar, perder foco, abrir modal e mudar orientação. O teclado e mouse continuam disponíveis. A HUD móvel usa a barra rápida de nove slots, menu superior visível, missões recolhíveis e vida/vigor compactos. Em computador, sem mudança de controle salvo se ativado por toque ou `?touch=1`.
- `scripts/qa/iphone-web.cjs` testa partida nova, toque, liberação de movimento, mochila, mapa e rotação em viewport de iPhone, com verificação de sobreposição da HUD. QA real em Chromium emulado, não Safari físico. O LAN depende do bridge Electron e não está disponível no navegador. Saves do navegador são locais ao dispositivo e separados dos saves Windows.
- Suíte completa: 2.422 testes aprovados e 2 pulados, sem falhas. Check TypeScript aprovado. O workflow de Pages gera o build web, executa QA e mantém a Wiki no mesmo artefato. A edição web não exige reinstalar o launcher e não cria tag Windows.
- **Próximo passo:** verificar a execução Pages e testar Safari real; avaliar controles de ações avançadas e consumo de memória. Não anunciar LAN ou funcionamento offline para a edição web.

## Preview.58 — fauna e quatro direções (release candidata)

- Junior pediu expressamente quatro direções para cabra, cervo (veado) e coelho. Novas pranchas em `public/assets/animals/{goat,deer,rabbit}/source.png` com 20 quadros por espécie: frente, esquerda, direita, costas, com repouso e quatro poses de locomoção. O cervo tem pernas/rosto mais adultos, a cabra apoios alternados e o coelho antecipação, salto e aterrissagem. Os sprites antigos continuam no histórico Git.
- `scripts/pack-fauna-four.cjs` recorta por separadores transparentes, preserva a escala de arte, pivô, altura relativa e recalcula âncoras da corda em cada quadro; `scripts/pack_animal_atlases.py goat deer rabbit` recompõe e verifica os pixels. Os atlas de distribuição são menores; os empacotadores legados foram ajustados para não sobrescrever as novas quatro direções. A movimentação em oito direções permanece; diagonais exibem a vista lateral correspondente. Sem alteração dos demais animais, colisões, saves ou produção.
- `src/systems/swamp-fauna.ts`, `src/swamp-world.ts`: saltos menores de fuga quando a rota está apertada, verificação do caminho em saltos e botes, respeito ao território do jacaré e preparação separada do intervalo. Arte, cores, sombras e efeitos originais do jacaré preservados; o bote mantém o custo provisório de 8 vigor. Ainda falta validar o comportamento no cenário real e na rede.
- Checkout integral, `npm ci`, check da base e suíte base: 2.417 aprovados, 2 pulados. Check final, 45 testes focados e suíte completa final: **2.421 aprovados, 2 pulados**, nenhuma falha. Logs locais: `/tmp/ar58-base-tests.log`, `/tmp/ar58-final-check.log`, `/tmp/ar58-focused.log`, `/tmp/ar58-final-tests.log`.
- QA em Chromium com o jogo real: `scripts/capture-new-animals.cjs` abriu uma nova partida, renderizou 10 animais na propriedade e registrou 24 passos de animação (direita e diagonal correspondente), sem erros de JavaScript. Captura e tamanhos em `docs/planejamento/qa-fauna58/`; GIF local em `/tmp/ar58-visual/escala-andando.gif`.
- Revalidação para publicação: checkout do commit `4d4ecfb`, `npm ci`, check e suíte com **2.421 aprovados e 2 pulados**, sem falhas. O release workflow repete check, suíte, build e QA do instalador antes da tag.
- **Próximo passo:** QA de movimentação/ataque no Pântano e sincronização compartilhada da fauna em LAN. Não anunciar a fauna de rede como implementada. Publicação da preview.58 autorizada; não confundir com autorização para versões posteriores.

## Preview.57 — launcher permanente

- A instalação inicial permanece necessária. Atualizações posteriores usam o mesmo atalho: o launcher baixa, valida SHA-256 e tamanho, inicia o atualizador silencioso NSIS e reabre o aplicativo. A edição portátil avulsa precisa migrar para a instalação uma vez. O pacote continua sendo integral.
- Impede cliques duplicados, conserva o instalador verificado para tentativa posterior em caso de erro e mantém saves. Corrigida também a enumeração LAN quando o sistema não fornece interfaces de rede; nesse caso apenas loopback é anunciado.
- `npm run check` e `npm test`: 2.414 testes aprovados, 2 pulados, nenhuma falha. Workflow exige build Windows, atualização silenciosa a partir da preview.53, preservação de save e Almanaque offline no Electron instalado antes da release. O resultado do workflow é a fonte de verdade para a publicação.

## Almanaque 5.0 — dentro do jogo

- Menu superior: **Almanaque**, com moldura original, controles Voltar, Início e fechar (Esc). O painel contém a Wiki local no próprio renderer; não abre navegador, janela externa nem endereço remoto. A consulta usa a pausa padrão do jogo solo e respeita a autoridade existente em LAN (não pausa o mundo compartilhado para os outros jogadores).
- `scripts/almanaque/empacotar.mjs` é chamado pelo Vite em desenvolvimento e build. Copia o catálogo gerado de `docs/wiki` (106 tópicos, 177 fichas, 281 imagens únicas verificadas, quatro calculadoras) e o mapa original. Inclui cópias locais de referências auxiliares e histórico de notas; não consulta releases em tempo real. A Wiki pública 4.4 mantém seus arquivos e links originais. Depois de novas alterações de dados, gerar `npm run almanaque` antes de criar o próximo pacote; reiniciar o servidor de desenvolvimento para ler a nova cópia.
- `src/wiki-link.ts` centraliza painel, histórico de navegação e limpeza de eventos. As marcações pessoais continuam no armazenamento local, separado do save. A janela Electron volta a negar popups. Sem mudança nas permissões do renderer.
- Comparação em Chromium real: entrou em uma partida, abriu a HUD, pesquisou, consultou atlas/rota/zoom, calculadoras, ficha Madeira, mapa completo, notas locais, checklist persistente, Esc e retorno à mesma posição/inventário. 1280×800 e 390×844 simulados. Todas as requisições externas foram bloqueadas; a captura inicial revelou sobreposição de HUD/toast, corrigida no CSS. QA `scripts/almanaque/qa-integrado50.cjs` incorporado ao workflow do almanaque.
- `npm ci` e `npm run check` passaram. Suíte antes: 2.406 aprovados, 2 pulados, 1 falha de ambiente (`uv_interface_addresses`, LAN). Final: 2.408 aprovados, 2 pulados, mesma falha; testes novos de empacotamento, navegação e isolamento passaram. Os testes de atalho externo obsoleto foram substituídos pelos do painel local; o teste do reparo continua. `npm run build` concluiu e empacotou Wiki, mapa e fichas; compressão preservou pixels e nomes. Logs locais `/tmp/wiki50-*.log`.
- **Próximo passo:** validar o pacote Electron no Windows por CI e publicar a preview.57, conforme autorização de Junior. A consulta ao vivo de releases depende de conexão no launcher, como antes.


## Wiki 3.6 — Atlas de interiores e viagens
- Seis tópicos novos, 21 plantas interativas de interiores fixos, atlas conectado às fichas, guia de viagem e montaria. 82 tópicos e 177 fichas.
- Planta da ferraria atual, nove lojas e centro comunitário. Amostragem por bloco, não representa o save.
- Sem alteração no jogo; testes preservados e estendidos.

## Wiki 3.5 — Diário social
- Seis novos tópicos de moradores, presentes, histórias, conversas, saídas e festivais; 76 tópicos, 177 fichas de itens, quatro calculadoras anteriores e 18 categorias.
- Consulta de presentes derivada da função real de gosto do jogo; previsão de afinidade local. Dez sprites de moradores extraídos de quadros originais e corrigidos.
- Guias anteriores preservados. Alterações exclusivamente documentais e testes, sem modificação no jogo.

## Wiki 3.4 — Mecânicas práticas
- Seis guias: inventário, oficina, aspersores, produção, progressão de combate e arsenal; valores derivados de catálogos e funções do código.
- Planejador interativo de irrigação, 28 canteiros no alcance de um aspersor livre. 70 tópicos, 177 fichas, quatro calculadoras anteriores e 18 categorias.
- Sem alteração no jogo ou save; testes automatizados estendidos para os novos guias e o planejador.

## Wiki 3.3 — Guias de sistemas e progressão

- Nove tópicos novos, exportação de constantes/funções reais de pesca, recuperação de vigor, agricultura, ecologia, sucata, mina, casinha e sobreviventes. Trilha de progressão com dependências dos 47 capítulos, 269 objetivos e checklist local no navegador.
- 64 tópicos, 177 fichas, os mesmos 4 calculadores e os 13 mapas regionais. As 18 categorias e as dimensões aprovadas na Wiki 3.2 foram mantidas.
- Matriz de auditoria em `scripts/almanaque/COBERTURA-WIKI-3.md`; não é declaração de cobertura integral. Alterações apenas documentais e de testes.

## Wiki 3.2 — Portal de categorias

- A pedido de Junior, o portal ilustrado é a página inicial e o Atlas tem entrada independente no menu lateral. Mantidas duas colunas e dimensões dos cartões em iPhone.
- 18 centros de categoria, pesquisa com os mesmos grupos, acesso às quatro calculadoras e trilha de navegação. Todos os 55 tópicos e 177 fichas existentes são preservados; verificadas as mesmas fórmulas e textos dos capítulos.
- O QA automatizado conserva os testes 3.1 e verifica os novos centros, acesso a todos os tópicos, menu, retorno ao Atlas e proporções móveis. Publicação exclusiva da Wiki, sem tag nem alterações no jogo.

## Wiki 3.1 — Atlas regional

- Corrige duplicação de regiões por tipo de registro e tabela espremida no celular: 13 cartões únicos, mapas individuais recortados do mapa histórico e fichas com categorias organizadas, sprites, conexões, checklist e planejador de caminho.
- Exporta dados de coordenadas e recursos dos catálogos do jogo; posições são aproximadas e não refletem um save. Nenhuma alteração no código do jogo.
- Testes existentes mantidos; QA inclui todas as 13 fichas em desktop e duas larguras móveis, navegação, zoom, filtros, rotas e imagens.

## Wiki 3.0 — reformulação visual independente da versão do jogo

- Base pública da Wiki: `e49f3c9`. Preservadas as alterações da preview.56 em andamento; esta rodada publica apenas o almanaque do GitHub Pages, sem nova tag ou instalador.
- O modelo usa a moldura original em nove partes, os ícones reais do toolbar e a arte de abertura redimensionada. Atlas com mapa e painel regional, diário recolhível em desktop e celular, pesquisa integrada, grade de inventário e fichas individuais com sprites. Mantidas as tabelas, conteúdos e fórmulas.
- Comparação dos HTMLs gerados: 55 tópicos com texto idêntico, 4 cálculos com handlers idênticos, referências originais de 276 imagens idênticas; 177 fichas individuais; nenhum sprite anterior alterado.
- QA adicional em `scripts/almanaque/qa-wiki.cjs`: desktop 1440 × 900, iPhone simulado 390 × 844 e celular 375 × 667; navegação, busca, menu, zoom, filtros, fichas, quatro cálculos e 267 imagens únicas decodificadas. O workflow existente conserva suas verificações e roda também este teste.
- `npm run check` aprovado. Suíte do jogo: 2.389 aprovados, 2 pulados e 1 falha de ambiente em `lan-service.test.ts` (`uv_interface_addresses` não disponível); código do jogo não alterado. `npm run almanaque` e auditoria de 178 páginas aprovados.
- Próximo passo: conferir a publicação do workflow Almanaque do Vale e a aparência no Safari do iPhone físico.

## Wener na passagem para o Lago e moradores em rede

- Junior relatou que o anfitrião ficou preso na passagem do Acesso da Vila para o Lago. No código anterior, personagem e Wener podiam chegar no mesmo ponto e bloquear a saída um do outro. Em `198cc49`, a chegada e a recuperação de uma posição salva procuram espaço livre, e a colisão com Wener permite sair de uma sobreposição que ocorra depois.
- Em `c69d52e`, o anfitrião transmite a posição, direção, movimento e sala dos moradores da Vila e o deslocamento do Wener entre Vila, Estrada da Cidade e Lago. O convidado interpola as coordenadas e troca de mapa sem interpolar através da passagem. Os pacotes de NPC ficam fora da gravação da fazenda e da recarga de cenas. O anfitrião mantém a rotina em andamento durante pausas e menus.
- Cada jogador mantém as histórias, os serviços pessoais e a apresentação com a primeira vara de pesca. As rotinas sincronizadas não mudaram o identificador `damiao` nem o formato de gravação.
- Para a preview.55 instalada, a recuperação imediata é voltar ao menu e reabrir a mesma fazenda em rede. Se os controles não responderem, o convidado pode fechar o aplicativo primeiro e o anfitrião depois. Em caso de pedido repetido de download, confira a versão abaixo de **Jogar**. Ao atualizar a edição portátil, abra o atalho instalado pelo Windows.

## Publicação preview.55

- Tag anotada `v0.10.0-preview.55`. Execução Windows [49727559460](https://github.com/juniorangel2000-commits/Junior/actions/runs/49727559460) concluída com sucesso. Check, compilação e 2.388 testes passaram no Windows, com 2 pulados. Na preparação local, check, a mesma suíte e build também passaram.
- [Release pública](https://github.com/juniorangel2000-commits/Junior/releases/tag/v0.10.0-preview.55), com o instalador Windows x64 (441.960.016 bytes), edição portátil, LEIA e SHA256SUMS. Versão e notas também registradas no README.
- O código do atualizador foi comparado com o conteúdo da preview.54 empacotada. Em teste executado no Linux com a versão instalada simulada como .54, ele consultou a API pública, selecionou a .55, baixou o instalador completo e chegou a `ready` com tamanho e SHA256 conferidos. Arquivo com cabeçalho PE; a execução do Setup .55 no Windows do Junior continua pendente.
- Logs `/tmp/afterrain55-base.log`, `/tmp/afterrain55-build.log`, `/workspace/afterrain-preview55-windows.log` e `/tmp/afterrain55-launcher.log`.

## Rodada anterior — ações em rede, sono e vigor

- Junior esclareceu que as ações de ambos travavam a partida. O envio de posições copiava toda a fazenda a cada mensagem. Agora a presença usa somente jogadores e relógio, o convidado mantém no máximo uma pose em trânsito e a mais recente em espera, e o movimento remoto é interpolado entre mensagens. Ações que mudam somente o personagem não retransmitem o mundo.
- O anfitrião grava a base inicializada quando abre a partida. As mudanças comuns de horta, capim, ipês, recursos, cuidados dos animais, fogueiras e itens no chão são aplicadas na cena existente. Mudanças estruturais e rollback ainda têm o caminho de recarga. Ações simultâneas que soltam itens comuns em pontos diferentes recebem IDs distintos, com a mesma proteção contra colher ou recolher o mesmo item duas vezes.
- Quando duas presenças recentes estão dentro da casa da propriedade, qualquer um dos jogadores pode usar a cama e confirmar o descanso à noite. O servidor grava a mudança de horário, a colheita em crescimento e a recuperação do vigor em uma transação. Os dois acordam às 08:00. Se alguém saiu ou a gravação falha, o relógio segue no horário corrente.
- Com vigor zerado e sem o vigor extra do café, o jogador caminha em ritmo reduzido e não corre, trabalha, fabrica, coleta, pesca ou ataca. Alimentos e itens de recuperação e o uso da cama continuam disponíveis. A expedição mantém a movimentação e suspende os ataques automáticos e a coleta do personagem exausto.
- Código enviado em `4437913`, `41f9fc9` e `7ce2306`. Guia atualizado em [Como jogar em rede](COMO-JOGAR-EM-REDE.md). As mudanças estão incluídas na preview.55.
- Em QA com dois Electron, colheita nos dois sentidos preservou a instância do jogador do outro lado. O jogo recusou o sono com o convidado fora e recuperou o vigor dos dois com ambos dentro. Na primeira passagem, a coordenada do roteiro dentro do móvel não permitia salvar. O roteiro passou a escolher uma posição válida ao lado da cama. O reteste automatizado confirmou 11 verificações, sem erros, em duas instâncias do Electron. Resultados e capturas em `/workspace/afterrain-preview54-qa/sono-lan-final/`.

## Instalador Windows (rodada anterior)

- `83b244f`: versão .54, guia LEIA, workflow manual `test_installer`, scripts Windows e caminhos multiplataforma nos testes. `044df5d`: espera explícita do resultado da consulta e jobs separados para geração/QA, permitindo repetir só a validação sem recompilar. `ca4e03f`: controles do teste restritos ao runner descartável, para não substituir uma partida pessoal por engano.
- Execução aprovada: `https://github.com/juniorangel2000-commits/Junior/actions/runs/49716851540`, fonte `044df5d`. Etapa de publicação ignorada; nenhuma tag ou release criada. Mudanças posteriores em scripts de teste/documentação não mudam o aplicativo empacotado.
- **Entrega do instalador (ZIP):** `https://github.com/juniorangel2000-commits/Junior/actions/runs/49716851540/artifacts/16962488503`. Contém `After-Rain-0.10.0-preview.54-Setup-Windows-x64.exe`, LEIA e SHA256SUMS. ZIP com 441.987.493 bytes, retenção de 30 dias. SHA256 do ZIP verificado no download pelo job Windows: `b9586c937efe6544dd1904a268f848926145b61e1f3931f792f57e5cfb76bdbd` (não é o hash do EXE).
- **Evidências Windows:** `https://github.com/juniorangel2000-commits/Junior/actions/runs/49716851540/artifacts/16961529027`, com resultados JSON, partida v4 e capturas. Log integral preservado em `/workspace/afterrain-preview54-windows-final.log`.
- Instalação da preview.53 em runner Windows descartável; partida com nome “Instalação QA”, 777 C, 17 madeiras e `damiaoIntroduction: true`, backup e arquivo LAN. Instalador .54 aplicado no mesmo local. Launcher abriu na versão correta, consulta retornou `current`, Jogar funcionou, origem `chuva://jogo` preservada, atualização bloqueada depois de entrar no jogo, save/backup idênticos e partida continuada na propriedade com progresso intacto. Zero erros de execução.
- Dois primeiros jobs (`49713255528`, `49714844935`) interromperam na asserção da consulta; o diagnóstico capturou o estado ainda `checking`. A espera foi corrigida no teste. O resultado final não mostrou falha da rede nem limite da API: a consulta real no Windows terminou com sucesso.
- Não foi possível copiar o ZIP para o Cloud: o proxy recusou a conexão com o armazenamento dos artifacts. A entrega usa o link do GitHub; o próprio runner baixou o mesmo ZIP, verificou o digest e executou seu instalador. Não apontar para um arquivo local .54 inexistente.

## Launcher (rodada anterior)

- O aplicativo desktop abre um launcher local com **Jogar**, **Procurar atualização**, **Baixar atualização** e **Instalar e fechar**. A versão web continua abrindo diretamente no jogo.
- Consulta automática ao abrir e consulta manual às 100 releases mais recentes da API pública de `juniorangel2000-commits/Junior`. Ordenação numérica; sem downgrade. Previews aceitam previews e versões finais novas; instalações finais aceitam somente finais. Rascunhos e releases sem instalador/SHA256 são ignorados.
- Usa os assets já publicados pelo workflow: `After-Rain-<versão>-Setup-Windows-x64.exe` e `SHA256SUMS.txt`. Nenhum serviço de atualização adicional ou dependência nova. Endereços/repositório e nomes dos assets são fixados pelo processo principal.
- Download em fluxo, progresso visível, limite de tamanho/tempo, arquivo temporário e conferência de tamanho/SHA256. Arquivo é conferido novamente antes de executar. Erros mantêm o launcher aberto; não é preciso internet para abrir o jogo. Cache de instaladores antigos é limpo depois de um download verificado, sem tocar nos saves.
- O Windows abre o instalador somente após clique explícito. O app fecha quando o sistema aceita essa abertura. A ponte bloqueia as operações de atualização em outros frames e depois de clicar em Jogar, evitando encerrar partidas em andamento.
- A edição portátil informa que a atualização instala a edição normal; depois é preciso usar o novo atalho. O portátil antigo permanece antigo. Na primeira versão com launcher será necessária uma instalação inicial: a preview.53 já publicada ainda não o contém.
- `appId`, origem `chuva://jogo`, caminho `%APPDATA%\Depois da Chuva`, saves v4 e dados LAN preservados. Módulos novos em `desktop/updater.cjs`, `desktop/launcher-service.cjs` e `desktop/launcher/`; preload e empacotamento ajustados.
- Guia em [Atualizações](ATUALIZACOES.md), README e scripts QA de LAN adaptados à tela inicial do launcher. `scripts/qa-launcher.cjs` verifica a interface, consulta real ao GitHub e passagem ao jogo sem executar instalador.

## Preview.54 — relógio e travamento no cooperativo (já enviados)

- Junior relatou que os dois jogos congelavam, sem crash, quando o convidado entrava, com a faixa “Em rede · dados da sala”. Pediu tempo contínuo enquanto o servidor estiver aberto, incluindo pausas e trocas de cenário.
- `88799e4`: relógio monotônico no processo servidor, transmissão periódica independente de movimento, checkpoints e gravação ao encerrar. Clientes seguem esse relógio. O sono que adianta o tempo foi bloqueado nessa etapa e voltou a funcionar em dupla na rodada mais recente; o menu de conexão fecha antes da carga e Electron não reduz atividade em segundo plano.
- `3f0c22d`: reproduzido o erro `Cannot read properties of undefined (reading 'cutWidth')` nos dois lados. `drawRemotes` removia/recriava a textura do personagem remoto a cada quadro; agora reutiliza a textura existente.
- Reteste com duas instâncias reais do Electron confirmou entrada dos dois, personagens visíveis, movimento do convidado, colheita compartilhada e zero erros. Resultado: `/workspace/afterrain-preview54-qa/reteste/resultado.json`.
- A renderização do anfitrião foi temporariamente pausada durante a carga do convidado para caber na memória do ambiente. Falta conferir movimento de ambos, transições reais, pausas e firewall nos dois Windows físicos do Junior. Relógio contínuo e virada de dia estão cobertos em testes do servidor.

## Rodadas anteriores (resumo)

- **preview.53 publicada:** Wener, artes dos quatro festivais e primeira versão do cooperativo LAN. Base informada originalmente `7c7c335` da preview.47 era ancestral da preview.52 (`89cd293`); artes já integradas em `0698ba2` foram preservadas.
- **Wener:** nome exibido substituído em diálogos, HUD, placas, comércio, itens, diário, pedidos, histórias, missões e eventos. Primeira conversa inclui exatamente **“Quer pegar na minha vara?”** antes da entrega. Identificador `damiao`, `damiaoIntroduction`, campos de save e progresso antigos preservados; presente somente uma vez, inclusive depois de recarregar. Almanaque e gerador atualizados.
- **Festivais:** pranchas originais preservadas em `referencias/cenarios/festivais/`, recortes em `public/assets/visual/festivals`. Feira com mudas/flores; Colheita com frutas/grãos; Lanternas com luz quente; Praia com fogo de quatro quadros a 8 fps e enfeites praianos. Carga parcial/cache, callbacks antigos e reposicionamento dos moradores corrigidos. Horários, acessos, concursos e prêmios preservados. QA em `/workspace/afterrain-preview53-qa/`.
- **LAN:** dois jogadores Windows, personagens/mochilas/dinheiro/progresso separados; fazenda e recursos selecionados compartilhados. Autoridade no Electron, gravação atômica, confirmação idempotente, disputa da mesma colheita sem duplicação e canteiros diferentes em paralelo. Cada mundo cooperativo usa uma cópia de vaga solo. Convidado retoma pelo ID do mundo; continuar cópia em rede pede conexão. Dados em `lan` fora do SaveData v4.
- **Escopo LAN:** histórias, expedições, mineração, inimigos e NPCs ainda individuais. Não anunciar combate em grupo como implementado. Guia [Como jogar em rede](COMO-JOGAR-EM-REDE.md); plano [Cooperativo LAN](planejamento/COOPERATIVO-LAN.md).
- **preview.52:** Almanaque do Vale (`npm run almanaque`) e painel rápido de Companheiros.
- **preview.51:** missões redesenham ao recriar HUD/trocar cenário.
- **preview.50:** passagem inicial sem cercas/placa; capítulo Terra nova com canteiros preparados pelo jogador; 47 capítulos e 269 missões.
- **preview.49:** missões/conquistas persistentes com migração, fabricação com busca/quantidades e refeição por 60 C. Economia em `docs/economia/RELATORIO-CINCO-ANOS.md`.
- **preview.48:** mineração/iluminação, vigor, chuva regando, animais, HUD, casa, estufa, obras e trem.
- **preview.47:** festivais, saídas dos moradores, Pomar, Costa/Pântano, histórias, fauna, divisas e mapa.

## Em andamento e próximo passo exato

- A preview.58 foi autorizada para publicação. Confirmar o workflow Windows e a Release pública; retomar depois o QA do Pântano e a fauna em LAN. Testar também a chegada ao Lago nos dois PCs usando a mesma versão no Wi-Fi físico.
- Em futuras releases, preservar os nomes do instalador e de `SHA256SUMS.txt`. A versão precisa ser superior a todas as compilações já entregues para aparecer no launcher.
- Servidores de QA usam Vite sem HMR/watch. `scripts/qa-lan.cjs` aceita `QA_URL`; `qa-launcher.cjs` e `qa-lan-room.cjs` precisam de `dist` compilado. Scripts lançam Electron real; não rodar vários pares simultâneos devido à memória.
- Depois de mudar dados do jogo, rodar `npm run almanaque`; launcher não muda catálogo/dados e não exige regeneração.

## Pendências e ideias para depois

- [Lista de pendências](planejamento/O-QUE-FALTA.md).
- Arte das obras grandes ainda provisória: [Pedido de arte](planejamento/PEDIDO-ARTE-OBRAS.md).
- Localizar o ponto específico da colisão da mina relatado pelo Junior.
- Economia ainda não cobre máquinas, cozinha, aspersores e mina.
- Peixes por estação, calendário, arte do chiqueiro e eventual iPhone para depois.
- Fauna sem conferência visual documentada: lagartixa, coruja, pombo, rato, borboleta, perdiz e raposa.

## Problemas conhecidos

- Desempenho dos Campos Abertos precisa ser medido com F3 no PC do Junior; SwiftShader é limitado.
- Interiores dos animais não guardam posição individual. Itens do chão voltam à qualidade comum.
- `qa-inventory.cjs` falha ao iniciar; `qa-animal-escort.cjs` desatualizado na volta; `qa-farm-interior.cjs` tem falha antiga na dica da porta.
- Preservar fontes de arte nativas. WebP somente na distribuição.
- API pública do GitHub pode impor limite de consultas; o launcher informa falha e mantém Jogar disponível. Não há download incremental nem retomada parcial; cada atualização baixa o instalador completo.

## Testes

- **Preview.56:** base com 2.388 testes passando e 2 pulados. O check final e 12 testes focados passaram. Na suíte completa, 2.389 testes passaram, 2 foram pulados e um teste do Platô da Nascente excedeu o tempo limite durante a execução em paralelo com duas instâncias do Electron. Os 13 testes desse cenário passaram no reteste isolado. Logs em `/tmp/wener56-base.log`, `/tmp/afterrain56-final-tests.log` e `/tmp/afterrain56-highland-retest.log`.
- **QA da passagem para o Lago:** duas janelas confirmaram o recebimento das rotinas, mas a renderização simultânea esgotou a memória do ambiente. O reteste em Electron no Linux com um cliente LAN leve passou em seis verificações. Confirmou Wener andando e atravessando com o anfitrião pausado, chegada do jogador fora dos pés do NPC, sprite carregada, movimento do jogador e ausência de erros. Evidências em `/tmp/afterrain56-host-retest.log` e `/tmp/afterrain56-host-result.json`. O teste no Wi-Fi físico dos dois PCs fica pendente.

- **Ações, sono e vigor:** base com 2.379 testes passando e 2 pulados. Check final passou. A suíte completa passou com **2.388 testes em 301 arquivos**, 2 pulados. Após os últimos ajustes, o check e 14 testes focados de rede passaram. O reteste automatizado com dois Electron também passou. Logs em `/tmp/lan-anim-base.log`, `/tmp/lan-sono-focused.log`, `/tmp/lan-sono-final.log` e `/workspace/afterrain-preview54-sono-lan-final.log`.

- **Base para o instalador:** `npm ci`, check e suíte completa passaram: 2.379 testes, 2 pulados. Log `/tmp/installer54-baseline.log`. Check, 12 testes focados e geração da partida v4 de QA também passaram após ajustar caminhos Windows. Validação Windows final passou; detalhes e links acima.

- **Base do launcher (rodada anterior):** `npm ci --cache /tmp/afterrain-npm-cache`, `npm run check` e `npm test` passaram: **2.367 testes**, 2 pulados, 297 arquivos passando e 2 pulados. Log `/tmp/launcher-baseline.log`.
- **Launcher focado:** check e 12 testes passaram. Cobrem previews numéricas, downgrade, rascunhos/URL externa/assets incompletos, download verificado sem execução automática, corrupção/truncamento, adulteração antes de instalar, falha de abertura no Windows, rede/API indisponível, concorrência, portátil/desenvolvimento, restrição de frames/partida e limpeza seletiva do cache. Log `/tmp/launcher-focused.log`.
- **Final do launcher (rodada anterior):** `npm run check`, `npm test` e `npm run build` passaram. **2.379 testes passaram**, 2 pulados; 298 arquivos passaram, 2 pulados (300 ao todo). Logs `/tmp/launcher-check.log`, `/tmp/launcher-final.log` e `/tmp/launcher-build.log`. Build comprimiu 1.931 de 1.932 imagens da distribuição, de 435,5 para 275,2 MiB, preservando originais; aviso habitual de bundle grande. Nenhum instalador foi gerado.
- **QA nativo do launcher:** nove verificações passaram e zero erros de execução: abertura, versão visível, instalação oculta antes de verificação, renderer sem Node, consulta real ao GitHub encontrando a preview.53 a partir da .52, Jogar disponível, menu do jogo com LAN pelo protocolo `chuva://`, bloqueio da atualização após Jogar. Resultado/capturas em `/workspace/afterrain-preview54-qa/launcher/`; log `/workspace/afterrain-launcher-qa.log`. A primeira consulta encontrou `ERR_CERT_AUTHORITY_INVALID` pelo proxy do ambiente; o reteste confiou somente na chave da CA desse proxy via `QA_TLS_CA_FILE` no script. O aplicativo distribuído não recebe essa exceção e mantém TLS normal. A instalação Windows foi validada nesta rodada, com TLS normal e consulta pública bem-sucedida.
- **Base LAN anterior:** 2.364 testes passaram na preview.53. Duas instâncias reais e protocolo `chuva://` conferidos; capturas em `/workspace/afterrain-preview53-qa/lan-full/` e `lan-room/`.
- **Relógio/travamento .54:** check, 21 focados LAN e suíte de 2.367 testes passaram. Relógio sem movimentos, meia-noite, restauração e rejeição de relógio adulterado cobertos. Logs antigos `/tmp/lan-clock-final.log` e `/tmp/lan-clock-focused2.log` podem não sobreviver a reinício.
- **Wener/festivais:** entrega anterior foi conferida no Chromium, com cancelamento/entrega única/recarregamento e progresso antigo; concursos, luz quente e quatro quadros da fogueira validados, zero erros. Capturas em `/workspace/afterrain-preview53-qa/`.

## Pacote Windows e publicação anteriores

- A preview.53 foi instalada/empacotada mediante autorização anterior e depois publicada quando Junior pediu “pode publicar”. Isso já foi concluído e não é autorização pendente para publicar a preview.54.
- Release: `https://github.com/juniorangel2000-commits/Junior/releases/tag/v0.10.0-preview.53`.
- Assets: instalador `After-Rain-0.10.0-preview.53-Setup-Windows-x64.exe`, portátil, `SHA256SUMS.txt` e `LEIA.md`. Windows CI nativo concluído com sucesso.
- Cópia local anterior em `/workspace/afterrain-preview53-download/`, com guia e SHA256. Conferidos PE/NSIS e `app.asar`. A extração `UninstallerReader` foi habilitada somente no `node_modules` local para gerar sem Wine; `npm ci` desfaz essa alteração. Não é dependência do jogo.
- Novo instalador solicitado depois por “faã isso”; preview.54 concluída e entregue pelo artifact indicado acima. Naquela rodada, a última release pública era .53. A publicação seguinte foi a .55.

## Wiki 3.7 — Personagens, equipamentos e progressão

A Wiki agora distingue evolução permanente, arsenal temporário, equipamentos do vale e resgate da mina. Novos tópicos em `scripts/almanaque/sistemas37.py`: atributos permanentes, fichas dos quatro companheiros, equipamentos, resgate na mina e recompensas/sobreviventes. O planejador usa os custos de `permanentUpgradeCost` extraídos pelo exportador existente. Nenhum código de gameplay alterado.

## Wiki 3.8 — Cooperativo e salvamento

Documentação dos fluxos de entrada, autoridade do anfitrião, relógio/sono, progresso pessoal e biblioteca de partidas. O diagnóstico orienta oito situações sem acessar a rede. Implementação em `scripts/almanaque/sistemas38.py`; somente Wiki e QA foram alterados.

## Wiki 3.9 — Auditoria transversal

Seis novos guias, correção de informações obsoletas e matriz em `docs/wiki/AUDITORIA-3.9.md`. As constantes de produção, relógio, viagens, visitas e objetos são extraídas de `sistemas39-dados.ts`. A suíte de navegação foi ampliada e o inventário de módulos é validado antes da publicação.

## Wiki 4.0 — Economia e desbloqueios

A exportação sistemas40-dados.ts chama diretamente getMerchant, dishOfDay, qualityPrice, stockInfo e projectStatus; o gerador inclui quatro tópicos e vínculos nas categorias existentes. A suíte tests/wiki40.test.ts cruza 1.120 dias e os ciclos de estoque; a publicação valida a economia, os projetos e a interface antes do deploy. Relatório: docs/wiki/AUDITORIA-4.0.md.

## Wiki 4.1 — Passagens e exploração

Dados exportados em sistemas41-dados.ts: 13 passagens físicas, 26 direções a pé, um atalho de ponte em sentido único e seis direções de trem. O atlas usa os pontos dos mapas de autoria e constantes de transição; o planejador distingue os requisitos de entrada. Incluídos dois guias, coleta por região e estação e descobertas do Vale. Testes wiki41.test.ts e casos existentes de mapas, coleta, exploração e desbloqueio fazem parte da publicação.

## Wiki 4.2 — Relações do inventário

`itens42.py` organiza as fichas a partir dos catálogos exportados; `itens42-dados.ts` mapeia referências explícitas dos objetivos de missão. Mantidas as 177 fichas, os 104 tópicos e as calculadoras. Novas verificações automáticas de cobertura, reciprocidade e navegação de fichas em desktop e celular.

## Wiki 4.3 — Plano de jornada

Dois novos tópicos (106 no total): plano com 31 tarefas editoriais e planejador dos 112 dias do primeiro ano. `sistemas43-dados.ts` deriva os suprimentos de uma partida nova e testa o avanço de cada cultivo com o próprio `advanceCrop` do jogo. O progresso local do roteiro não modifica o save nem as conquistas. Testes de calendário/cultivo e `qa-jornada43.cjs` acrescentados ao CI.
