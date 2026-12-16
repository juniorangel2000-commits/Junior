# Passagem de trabalho

<!-- Reescreva este arquivo inteiro ao fim de cada rodada, mantendo as seções. -->

- **Atualizado em:** 2026-12-13
- **Por:** Codex
- **Continuar a partir de:** `release/v0.10.0-preview.53`.
- **Última versão publicada:** preview.52, conforme passagem anterior. Esta rodada não cria release, tag nem instalador; `package.json` continua em `0.10.0-preview.52`.
- **Base conferida no remoto:** o ponto informado, `7c7c335` da preview.47, é ancestral da preview.52 (`89cd293`). A integração das artes dos festivais já entrou em `0698ba2`, depois do ponto informado. A preview.53 preserva todas as mudanças seguintes do outro agente.
- **Estado:** implementação concluída e enviada nos commits `edd477c` (Wener) e `450c5d2` (festivais). Wener e os quatro festivais validados no navegador; suíte completa passou. Junior pediu depois cooperativo LAN para dois computadores Windows, com mochila e dinheiro separados; essa funcionalidade está em implementação.
- **Atenção ao publicar futuramente:** só quando Junior pedir. Preparar `NOTAS-<versão>.md` e `LEIA-<versão>.md`; o workflow Windows depende de ambos. Usar destino explícito `HEAD:refs/heads/<branch>` no push, pois há tags antigas com nomes semelhantes a branches.

## Feito nesta rodada (preview.53, sem publicação)

- **Pescador primeiro:** o nome exibido agora é **Wener** em conversa, HUD, placas/cabana, comércio, descrições de itens, diário e resultado da pesca, pedidos, histórias, missões e eventos que consultam os dados do morador. Catálogo de desenvolvimento e Almanaque do Vale também atualizados; os dicionários do gerador do almanaque foram corrigidos para não trazer o nome antigo de volta.
- **Primeira vara:** `DAMIAO_INTRODUCTION`, em `src/systems/village-introduction.ts`, inclui a linha exata **“Quer pegar na minha vara?”**, antes da fala que oferece a vara. A entrega continua no botão da última fala; fechar a conversa antes não entrega nada.
- **Compatibilidade:** identificador `damiao`, `damiaoIntroduction`, chaves sociais, histórias, encomendas, missões, texturas e todos os campos de save permanecem iguais. Nenhuma migração nova. A transação original continua gravando presente e desbloqueio juntos, apenas uma vez. Saves antigos sem marcador conservam seu acesso; saves com marcador verdadeiro não repetem o presente, mesmo sem a vara na mochila.
- **Artes dos quatro festivais:** os três caminhos antigos em `/workspace/generated_images/exec-*.png` não existem neste ambiente, mas as três pranchas já estavam preservadas em `referencias/cenarios/festivais/{barracas,enfeites,fogueira-da-praia}.png`, com recortes em `public/assets/visual/festivals`. Foram reaproveitadas, sem regenerar nem reduzir as fontes.
  - Feira das Sementes: barracas de sementes/mudas, flores e vasos; caixotes floridos.
  - Festa da Colheita: barracas de abóboras, frutas e grãos; fardos de palha.
  - Noite das Lanternas: lanternas de papel e metal com luz quente, barracas de lanternas, presentes e chá.
  - Festa da Praia: fogueira de quatro quadros (folha 1792×477, células 448×477, 8 fps), caixote de conchas e cesto de praia.
- **Integração corrigida:** `loadFestivalArt` espera todas as texturas, mesmo com a fogueira em cache, e remove listeners ao encerrar a cena. `FestivalDecor` invalida callbacks antigos: entrar/sair de um interior durante o carregamento não duplica decoração, e destruir o componente não permite recriação tardia.
- **Costa:** `NpcOutingVisit` cria a fogueira somente quando a Festa da Praia está ativa. Moradores reaproveitados atualizam posição, profundidade, atividade e diálogo quando alternam entre rotina e festival; posição/profundidade só são reaplicadas se mudarem, evitando reordenar a cena a cada frame. Horários, concursos, prêmios, posições dos enfeites e acessos foram preservados.

## Rodadas anteriores (resumo)

- **preview.52:** Almanaque do Vale em `docs/wiki/almanaque.html`, gerado por `npm run almanaque`; painel rápido de Companheiros à esquerda das barras de vida/vigor.
- **preview.51:** painel de missões redesenha ao recriar o HUD ou trocar de cenário.
- **preview.50:** passagem inicial fechada sem cercas/placa; capítulo “Terra nova”, com canteiros preparados pelo jogador, regador e evento `restore-soil`. Total: 47 capítulos e 269 missões.
- **preview.49:** missões e conquistas persistentes em `missions`, migração do progresso de saves antigos, painéis de fabricação com busca e múltiplas unidades; refeição por 60 C. Simulação e jornada de cinco anos em `docs/economia/RELATORIO-CINCO-ANOS.md` e `scripts/qa-conquistas/`.
- **preview.48:** direção da mineração e iluminação da mina, vigor nas ferramentas, chuva regando, animais de criação obtidos com corda/sorteio diário, HUD de vida/vigor, expansão de casa, estufa, obras do Vale, trem e moradores novos. Documentação em `docs/planejamento/GASTOS-GRANDES.md`, `PEDIDO-ARTE-OBRAS.md` e relatórios de economia.
- **preview.47:** festivais, saídas dos moradores, Pomar, atividades da Costa/Pântano, histórias da Amélia/Nilo, fauna e aves animadas, divisas contínuas, mapa do Vale e balanço da economia. As artes de festival foram integradas em `0698ba2`; a referência antiga a desenhos provisórios estava desatualizada.

## Em andamento e próximo passo exato

- **Cooperativo LAN solicitado depois:** dois PCs Windows, personagens, mochilas e dinheiro individuais, fazenda compartilhada. Plano em `docs/planejamento/COOPERATIVO-LAN.md`. Base de autoridade, transporte HTTP local, ponte isolada do Electron, menu e adaptador de sincronização implementados; a validação com duas instâncias está em andamento. Há 12 testes LAN focados passando, além do check. Revisar sincronização dos domínios do mundo, reconexão e retomada antes de anunciar pronto. Não anunciar multiplayer pronto nem gerar instalador antes da conclusão e do pedido do Junior.
- Servidores de QA usam Vite sem HMR/watch para edições paralelas não recarregarem o jogo durante o teste. Scripts aceitam `QA_URL`; capturas e logs desta rodada ficam em `/workspace/afterrain-preview53-qa/`.
- Depois de mudar dados do jogo, rodar `npm run almanaque` para manter a wiki sincronizada.

## Pendências e ideias para depois

- [Lista de pendências](planejamento/O-QUE-FALTA.md).
- Arte das obras grandes ainda provisória: seguir `docs/planejamento/PEDIDO-ARTE-OBRAS.md`.
- Falta localizar o ponto específico da colisão da mina relatado pelo Junior.
- Simulação econômica ainda não cobre máquinas, cozinha, aspersores e mina.
- Peixes por estação, tela do calendário, arte nova do chiqueiro e eventual versão para iPhone seguem para depois.
- Fauna ainda sem conferência visual documentada para lagartixa, coruja, pombo, rato, borboleta, perdiz e raposa.

## Problemas conhecidos

- Desempenho dos Campos Abertos ainda precisa ser medido com F3 no PC do Junior; Chromium com SwiftShader é limitado.
- Interiores dos animais não guardam posição individual. Itens recolhidos do chão voltam à qualidade comum.
- `qa-inventory.cjs` falha ao iniciar partida; `qa-animal-escort.cjs` está desatualizado na volta; `qa-farm-interior.cjs` tem falha antiga na dica da porta.
- Preserve fontes de arte em resolução nativa. A conversão WebP se aplica somente à distribuição.

## Testes

- **Base `89cd293`:** `npm ci`, `npm run check` e `npm test` passaram antes de editar: 2.337 testes, 290 arquivos, 2 testes de economia pulados por padrão. O cache do npm precisou ser direcionado para `/tmp` porque o diretório padrão era somente leitura.
- **Wener:** check e 87 testes focados em 9 arquivos passaram. `tests/village-introduction.test.ts` cobre entrega única, falha de gravação/mochila cheia e preservação de amizade, história, encomenda, festival e missões de saves antigos, com marcador ausente ou verdadeiro.
- **Festivais:** check e 15 testes focados em 3 arquivos passaram. `tests/festival-runtime.test.ts` cobre cache parcial, encerramento de cena, callback tardio, entrada/saída durante carregamento, criação/horário da fogueira e reposicionamento/conversa dos moradores.
- **Final de Wener/festivais:** `npm run check` passou; `npm test` passou com **2.346 testes em 291 arquivos**, 2 testes de economia pulados. No Chromium, a frase apareceu antes da vara; cancelar, receber, conversar novamente e recarregar preservaram a entrega única, sem erros. Os quatro concursos mantiveram seus prêmios (200/400/150/300 C) e recusaram repetição. Lanternas com luz quente; fogo com quatro quadros e animação em loop de 8 fps; início e encerramento da praia conferidos. Capturas e resultados JSON em `/workspace/afterrain-preview53-qa/`. O teste da fogueira avança os quatro quadros pelo controlador do Phaser para evitar alias de amostragem com SwiftShader a poucos FPS.
