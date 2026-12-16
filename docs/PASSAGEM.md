# Passagem de trabalho

<!-- Reescreva este arquivo inteiro ao fim de cada rodada, mantendo as seções. -->

- **Atualizado em:** 2026-12-13
- **Por:** Codex
- **Continuar a partir de:** `release/v0.10.0-preview.54` (em andamento; base `a5db491`).
- **Última versão publicada:** `v0.10.0-preview.53` (workflow Windows concluído com sucesso). Depois, Junior autorizou o instalador para testar o Wi-Fi. O pacote local usa `0.10.0-preview.53`; nenhuma release/tag será publicada por esta autorização. Ao publicar futuramente, a versão já estará ajustada.
- **Base conferida no remoto:** o ponto informado, `7c7c335` da preview.47, é ancestral da preview.52 (`89cd293`). A integração das artes dos festivais já entrou em `0698ba2`, depois do ponto informado. A preview.53 preserva todas as mudanças seguintes do outro agente.
- **Estado:** Wener e os quatro festivais concluídos e validados. Depois, Junior pediu cooperativo no mesmo Wi-Fi para dois computadores Windows, com personagens, mochilas e dinheiro separados. A primeira versão de rede foi implementada e validada em duas instâncias reais do Electron. Código final em `f243b59`; suíte final com 2.364 testes passando. Instalador Windows x64 autorizado depois pelo Junior e gerado; nenhuma release/tag criada.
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

- **Cooperativo LAN (pedido posterior):** menu “Jogar em rede”, hospedagem por endereço IPv4/código e entrada de um convidado. Cada pessoa tem personagem, mochila, dinheiro e progresso próprios. A horta, construções e recursos selecionados do mundo são compartilhados. O relógio segue o anfitrião.
- **Autoridade/persistência da rede:** serviço no processo principal do Electron (`desktop/lan-{state,server,service}.cjs`), gravação atômica e ponte limitada no preload. Cada alteração do mundo é confirmada junto com os custos/recompensas do autor. Mensagens repetidas não repetem pagamento; a mesma colheita só é entregue uma vez. Canteiros e recursos diferentes podem ser alterados em paralelo. O cliente mantém separadas a versão recebida e a versão já aplicada na cena, evitando restaurar plantas colhidas durante o atraso visual.
- **Retomada e proteção:** o cooperativo usa outra vaga na biblioteca; originais solo ficam preservados. O convidado retoma pelo identificador do mundo mesmo se o endereço/porta mudar. Uma cópia “Em rede” abre a conexão ao continuar, evitando ramificar o mundo em silêncio. Dados de rede ficam na pasta `lan` dentro dos dados do aplicativo, fora do formato `SaveData` v4.
- **Escopo desta primeira versão:** histórias, expedições, mineração, inimigos e rotinas dos moradores continuam individuais. Uma atualização da fazenda não reinicia expedições/mineração. Fauna e NPCs mantêm simulação local. Não anunciar combate em grupo como implementado.
- **Instruções:** [Como jogar em rede](COMO-JOGAR-EM-REDE.md). Plano técnico e expansão futura em [Cooperativo LAN](planejamento/COOPERATIVO-LAN.md).

## Rodadas anteriores (resumo)

- **preview.52:** Almanaque do Vale em `docs/wiki/almanaque.html`, gerado por `npm run almanaque`; painel rápido de Companheiros à esquerda das barras de vida/vigor.
- **preview.51:** painel de missões redesenha ao recriar o HUD ou trocar de cenário.
- **preview.50:** passagem inicial fechada sem cercas/placa; capítulo “Terra nova”, com canteiros preparados pelo jogador, regador e evento `restore-soil`. Total: 47 capítulos e 269 missões.
- **preview.49:** missões e conquistas persistentes em `missions`, migração do progresso de saves antigos, painéis de fabricação com busca e múltiplas unidades; refeição por 60 C. Simulação e jornada de cinco anos em `docs/economia/RELATORIO-CINCO-ANOS.md` e `scripts/qa-conquistas/`.
- **preview.48:** direção da mineração e iluminação da mina, vigor nas ferramentas, chuva regando, animais de criação obtidos com corda/sorteio diário, HUD de vida/vigor, expansão de casa, estufa, obras do Vale, trem e moradores novos. Documentação em `docs/planejamento/GASTOS-GRANDES.md`, `PEDIDO-ARTE-OBRAS.md` e relatórios de economia.
- **preview.47:** festivais, saídas dos moradores, Pomar, atividades da Costa/Pântano, histórias da Amélia/Nilo, fauna e aves animadas, divisas contínuas, mapa do Vale e balanço da economia. As artes de festival foram integradas em `0698ba2`; a referência antiga a desenhos provisórios estava desatualizada.

## Em andamento e próximo passo exato

- **Próximo passo:** se Junior pedir um instalador, preparar o pacote Windows e conferir o cooperativo nos dois PCs físicos do mesmo Wi-Fi. A validação desta rodada usou duas instâncias reais do Electron em Linux com conexão local; não substitui a conferência do firewall e da rede Wi-Fi do Junior. Não criar tag, release nem atualizar `main` sem pedido de publicação.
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

- **Final com LAN:** `npm run check` passou; `npm test` passou com **2.364 testes em 296 arquivos**, com 2 testes de economia pulados (298 arquivos ao todo). A compilação da distribuição passou; a recompilação final do Vite reutilizou as artes já preparadas, sem nova conversão dos originais. Nenhum executável foi gerado.
- **Rede, 18 testes focados:** dinheiro/mochilas separados; recompensa única na disputa; canteiros diferentes em paralelo; confirmação repetida; falha de gravação sem efeitos parciais; entrada por código; isolamento de domínios; envio contínuo do estado; retomada do mesmo personagem após reinício/troca de endereço; notificação recebida antes de redesenhar a cena sem restaurar colheita; quedas de conexão; expedição/mineração preservadas durante alterações da fazenda.
- **Duas instâncias Electron:** hospedagem/entrada, perfis diferentes, moedas e madeira diferentes, presença dos dois personagens, movimento do convidado replicado e colheita refletida na horta do anfitrião. Zero erros de execução. Script `scripts/qa-lan.cjs` (usa Vite em `QA_URL`); resultados em `/workspace/afterrain-preview53-qa/lan-full/`.
- **Distribuição pelo protocolo `chuva://`:** dados da sala/endereço/código, explicação das expedições individuais, encerrar e voltar ao menu, continuar uma cópia em rede abrindo a conexão; zero erros. Script `scripts/qa-lan-room.cjs` (precisa de `dist` preparado); resultados em `/workspace/afterrain-preview53-qa/lan-room/`.
- **Arte/QA anterior:** Wener em `/workspace/afterrain-preview53-qa/wener/`; festivais da praça em `festivals/`, praia em `beach-final/`. As capturas antigas não são instaladores nem releases.

## Pacote Windows solicitado depois

- Junior respondeu “sim” à geração do instalador, sem pedir publicação de release.
- Versão de `package.json` e lock atualizada para `0.10.0-preview.53`; sem tag e sem alteração na `main`.
- Pacote NSIS: `After-Rain-0.10.0-preview.53-Setup-Windows-x64.exe`. Destino de entrega: `/workspace/afterrain-preview53-download/`, com guia e SHA256.
- `npm run check` passou. Conteúdo `app.asar` conferido: módulos LAN, preload, versão, bundle atual e arte da fogueira presentes. A suíte de código já passou com 2.364 testes; esta rodada muda somente versão e documentação.
- A execução do instalador em dois Windows físicos fica para o teste do Junior; não há Wine instalado neste ambiente.

- **Pacote concluído:** instalador NSIS de aproximadamente 436 MiB, cabeçalho PE/NSIS conferido, `app.asar` validado e SHA256 em `/workspace/afterrain-preview53-download/SHA256SUMS.txt`. A extração nativa `UninstallerReader` do electron-builder foi habilitada no `node_modules` local para gerar o desinstalador sem Wine; não modifica os arquivos do jogo nem é uma dependência de execução.

## Publicação autorizada

- Junior pediu “pode publicar” depois de receber o instalador. Publicar `v0.10.0-preview.53`, com notas e LEIA em `docs/cenarios/`.
- Publicada com sucesso: tag anotada `v0.10.0-preview.53` no commit `4971086`, execução `49702398835` concluída, instalador e portátil disponíveis na Release. `main` avançada para o commit da tag. Próximas alterações devem seguir na preview.54.

## Preview.54 — relógio e travamento no cooperativo (em andamento)

- Junior relatou que ambos os jogos ficam congelados, sem crash, quando o convidado entra; a faixa “Em rede · dados da sala” aparece. Pediu também que o tempo continue sempre que o servidor estiver aberto, inclusive durante pausas e trocas de cenário.
- `88799e4`: relógio monotônico no processo servidor, transmissão periódica independente de movimento, checkpoints e gravação ao encerrar; clientes seguem esse relógio. O sono que adianta o tempo foi bloqueado no LAN para não surpreender o outro jogador. Pausa do menu de conexão é removida antes da carga e o Electron não reduz atividade em segundo plano.
- `3f0c22d`: reproduzido no QA de duas instâncias o erro `Cannot read properties of undefined (reading 'cutWidth')` nos dois lados após entrada. `drawRemotes` recriava e removia a textura do personagem remoto a cada quadro; agora a textura existente é reutilizada. Reteste com duas instâncias confirmou entrada dos dois, personagens visíveis, movimento do convidado, colheita compartilhada e nenhum erro de execução. Falta confirmar o movimento de ambos e as trocas de cenário nos PCs Windows do Junior.
- Base antes das mudanças: `npm ci`, check e **2.364 testes passaram** (2 pulados). Check depois das mudanças passou; testes focados de LAN passaram (incluem relógio sem movimentos, meia-noite, restauração, rejeição de relógio adulterado). Suíte completa final passou: 2.367 testes em 297 arquivos, 2 pulados. Logs: `/tmp/lan-clock-final.log`, `/tmp/lan-clock-focused2.log`; QA anterior `/workspace/afterrain-preview54-lan.log`.
- Não publicar nem gerar instalador sem pedido de Junior. Próximo passo: validar nos dois PCs Windows reais, especialmente movimentos de ambos, troca de cenário, pausas e relógio; a simulação local parou temporariamente a renderização do anfitrião para caber na memória durante o carregamento do convidado.

- **Reteste preview.54:** `npm run check`, 21 testes focados de rede e suíte completa (2.367 passaram; 2 pulados). QA Electron `/workspace/afterrain-preview54-qa/reteste/resultado.json`: duas instâncias entraram, exibiram os dois personagens, movimento do convidado replicado, colheita sincronizada e zero erros. Tempo contínuo, troca de dia e transmissão sem presença do anfitrião cobertos por testes de servidor; a transição real entre cenários ainda não foi exercitada no reteste.
