# Passagem de trabalho

<!-- Reescreva este arquivo inteiro ao fim de cada rodada, mantendo as seções. -->

- **Atualizado em:** 2026-12-16
- **Por:** Codex
- **Continuar a partir de:** `release/v0.10.0-preview.54`.
- **Última versão publicada:** `v0.10.0-preview.53`, commit `4971086`. Workflow Windows `49702398835` concluído; instalador e portátil disponíveis na Release. `main` continua no commit da tag.
- **Base desta rodada:** `a5971d2`, conferido no remoto após `git fetch --all --tags`; árvore limpa. Lidos AGENTS.md e este arquivo inteiro antes de editar.
- **Estado:** Junior respondeu “faã isso” ao próximo passo de gerar/validar o instalador. Pacote preview.54 preparado em `83b244f`. Reteste Windows em andamento: `49716851540`, com instalação da preview.53 e atualização para .54, preservação de save/backup/dados LAN e abertura da partida. Conferir o resultado antes de entregar.
- **Publicação:** pedido atual autoriza gerar e testar o instalador, sem nova release. `package.json`/lock já estão em `0.10.0-preview.54` para identificar o pacote. Não criar tag nem avançar `main`; publicar somente mediante pedido posterior.
- **Atenção ao publicar:** preparar `NOTAS-<versão>.md` e `LEIA-<versão>.md` em `docs/cenarios/`. Usar destino explícito `HEAD:refs/heads/<branch>` no push, pois há tags antigas com nomes semelhantes a branches. Nunca mover tags publicadas.

## Feito nesta rodada — instalador Windows

- `83b244f`: versão .54, guia LEIA, workflow manual com opção `test_installer`, scripts de QA Windows e ajuste dos testes de caminhos para multiplataforma.
- Reteste `49716851540`: `https://github.com/juniorangel2000-commits/Junior/actions/runs/49716851540`. Branch de trabalho, sem tag; etapa de publicação deve ficar ignorada.
- Primeiro job `49713255528`: check, suíte e geração Windows passaram; preview.53 reconheceu a partida de QA, atualização instalou .54 e preservou arquivo LAN. A consulta pública retornou falha e interrompeu o restante do teste. `c986bd4` acrescenta diagnóstico e distingue limite comprovado da API (HTTP 403/429 com cota zero) de erro real; novo job precisa concluir o teste da partida.
- Segundo job `49714844935`: o diagnóstico revelou estado `checking` na asserção, e não uma falha final da consulta. `044df5d` passa a aguardar explicitamente estado terminal no controle Node e separa a geração do instalador do job de QA, permitindo repetir a validação sem recompilar. Primeiro aviso de falha de rede ainda não está confirmado; aguardar o novo resultado.
- Teste planejado: instalar .53 num runner descartável, criar partida v4 com nome/moedas/madeira/progresso do Wener conhecidos, backup e arquivo LAN; instalar .54 no mesmo local e verificar preservação/launcher/continuação. Resultado ainda pendente.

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
- `88799e4`: relógio monotônico no processo servidor, transmissão periódica independente de movimento, checkpoints e gravação ao encerrar. Clientes seguem esse relógio. O sono que adianta o tempo foi bloqueado no LAN; o menu de conexão fecha antes da carga e Electron não reduz atividade em segundo plano.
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

- Acompanhar a execução Windows `49716851540`, corrigir eventuais falhas e baixar o artefato do instalador após sucesso. Atualizar este arquivo e entregar o pacote. Conferência no Wi-Fi físico dos dois PCs continua pendente.
- Na próxima publicação, manter versão `0.10.0-preview.54`, preservar assets NSIS e `SHA256SUMS.txt`, completar notas e seguir o protocolo do AGENTS.md (LEIA já preparado). O instalador novo é necessário uma primeira vez para passar a ter o launcher.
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

- **Base para o instalador:** `npm ci`, check e suíte completa passaram: 2.379 testes, 2 pulados. Log `/tmp/installer54-baseline.log`. Check, 12 testes focados e geração da partida v4 de QA também passaram após ajustar caminhos Windows. Validação Windows final em andamento.

- **Base desta rodada:** `npm ci --cache /tmp/afterrain-npm-cache`, `npm run check` e `npm test` passaram: **2.367 testes**, 2 pulados, 297 arquivos passando e 2 pulados. Log `/tmp/launcher-baseline.log`.
- **Launcher focado:** check e 12 testes passaram. Cobrem previews numéricas, downgrade, rascunhos/URL externa/assets incompletos, download verificado sem execução automática, corrupção/truncamento, adulteração antes de instalar, falha de abertura no Windows, rede/API indisponível, concorrência, portátil/desenvolvimento, restrição de frames/partida e limpeza seletiva do cache. Log `/tmp/launcher-focused.log`.
- **Final desta rodada:** `npm run check`, `npm test` e `npm run build` passaram. **2.379 testes passaram**, 2 pulados; 298 arquivos passaram, 2 pulados (300 ao todo). Logs `/tmp/launcher-check.log`, `/tmp/launcher-final.log` e `/tmp/launcher-build.log`. Build comprimiu 1.931 de 1.932 imagens da distribuição, de 435,5 para 275,2 MiB, preservando originais; aviso habitual de bundle grande. Nenhum instalador foi gerado.
- **QA nativo do launcher:** nove verificações passaram e zero erros de execução: abertura, versão visível, instalação oculta antes de verificação, renderer sem Node, consulta real ao GitHub encontrando a preview.53 a partir da .52, Jogar disponível, menu do jogo com LAN pelo protocolo `chuva://`, bloqueio da atualização após Jogar. Resultado/capturas em `/workspace/afterrain-preview54-qa/launcher/`; log `/workspace/afterrain-launcher-qa.log`. A primeira consulta encontrou `ERR_CERT_AUTHORITY_INVALID` pelo proxy do ambiente; o reteste confiou somente na chave da CA desse proxy via `QA_TLS_CA_FILE` no script. O aplicativo distribuído não recebe essa exceção e mantém TLS normal. A abertura efetiva do instalador continua pendente de Windows.
- **Base LAN anterior:** 2.364 testes passaram na preview.53. Duas instâncias reais e protocolo `chuva://` conferidos; capturas em `/workspace/afterrain-preview53-qa/lan-full/` e `lan-room/`.
- **Relógio/travamento .54:** check, 21 focados LAN e suíte de 2.367 testes passaram. Relógio sem movimentos, meia-noite, restauração e rejeição de relógio adulterado cobertos. Logs antigos `/tmp/lan-clock-final.log` e `/tmp/lan-clock-focused2.log` podem não sobreviver a reinício.
- **Wener/festivais:** entrega anterior foi conferida no Chromium, com cancelamento/entrega única/recarregamento e progresso antigo; concursos, luz quente e quatro quadros da fogueira validados, zero erros. Capturas em `/workspace/afterrain-preview53-qa/`.

## Pacote Windows e publicação anteriores

- A preview.53 foi instalada/empacotada mediante autorização anterior e depois publicada quando Junior pediu “pode publicar”. Isso já foi concluído e não é autorização pendente para publicar a preview.54.
- Release: `https://github.com/juniorangel2000-commits/Junior/releases/tag/v0.10.0-preview.53`.
- Assets: instalador `After-Rain-0.10.0-preview.53-Setup-Windows-x64.exe`, portátil, `SHA256SUMS.txt` e `LEIA.md`. Windows CI nativo concluído com sucesso.
- Cópia local anterior em `/workspace/afterrain-preview53-download/`, com guia e SHA256. Conferidos PE/NSIS e `app.asar`. A extração `UninstallerReader` foi habilitada somente no `node_modules` local para gerar sem Wine; `npm ci` desfaz essa alteração. Não é dependência do jogo.
- Novo instalador solicitado depois por “faã isso”; geração e teste Windows em andamento. Nenhuma tag ou release nova criada.
