# Atualizar o After Rain no Windows

Ao abrir o aplicativo, o launcher oferece **Jogar** e **Procurar atualização**.
A consulta também acontece ao abrir o launcher. Sem internet, você pode entrar
normalmente no jogo instalado.

1. Se houver uma versão publicada mais nova, confira **O que mudou**.
2. A partir da preview.57 instalada, clique em **Atualizar e reabrir**. O launcher baixa e confere o tamanho e o SHA256 do pacote, inicia a atualização silenciosa e solicita a reabertura do aplicativo. Use sempre o mesmo atalho.
3. Se o launcher ainda for da preview.56 ou anterior, use o fluxo antigo **Baixar atualização → Instalar e fechar** uma última vez para receber a edição atualizável.
4. Em caso de falha, abra o atalho novamente e procure atualização. O botão Jogar funciona offline.

A instalação acontece antes de entrar no jogo. Não há instalação automática
durante uma partida nem download sem consentimento. Para jogar no mesmo Wi-Fi, mantenham os dois computadores
na mesma versão.

Os saves e os dados da sala continuam na pasta `%APPDATA%\Depois da Chuva`.
O launcher não altera o formato dos saves. Os instaladores são guardados na
subpasta `updates`; instaladores antigos desse cache são removidos após um novo
download verificado. Downloads interrompidos são removidos e devem ser iniciados
novamente por **Procurar atualização**.

Quem usa o executável **portátil** também pode baixar a atualização, mas ela
instala a edição normal no Windows. Depois, use o novo atalho After Rain; o
arquivo portátil antigo não muda de versão.

Versões preview procuram previews e versões finais mais novas; versões finais
recebem somente versões finais. O launcher nunca oferece uma versão anterior e
ignora releases em rascunho ou sem o instalador e seu arquivo de verificação.
A consulta usa as 100 releases publicadas mais recentes da API do GitHub. Se a
API estiver indisponível ou atingir o limite de consultas, tente novamente mais
tarde; o botão Jogar continua funcionando.

## Primeira instalação com launcher

Novas instalações: execute o Setup da preview.58 uma única vez. Quem já tem o launcher pode atualizar pela opção **Procurar atualização**. [Instalador Windows x64 da preview.58](https://github.com/juniorangel2000-commits/Junior/releases/download/v0.10.0-preview.58/After-Rain-0.10.0-preview.58-Setup-Windows-x64.exe)

## Manutenção

- Fonte fixa: `juniorangel2000-commits/Junior`, releases públicas do GitHub.
- O workflow Windows já publica `After-Rain-<versão>-Setup-Windows-x64.exe` e
  `SHA256SUMS.txt`. Ambos precisam continuar presentes nas novas releases.
- Não depende de um servidor de atualização separado nem de credenciais no app.
- A ponte do Electron permite atualização somente no frame principal do launcher;
  depois de clicar em Jogar, essas operações ficam bloqueadas.
- No desenvolvimento e fora do Windows, o launcher permite abrir o jogo e informa
  que a atualização está indisponível.
- Teste automatizado: `tests/updater.test.ts`. QA nativo, com `dist` compilado e
  Electron instalado: `node scripts/qa-launcher.cjs` (precisa de um display).
  Se o ambiente de QA usa uma CA própria de proxy, informe seu arquivo em
  `QA_TLS_CA_FILE`; o script confia somente na chave dessa CA. Essa opção não é
  usada pelo aplicativo distribuído, que mantém a validação TLS normal.
- A instalação da preview.53 e sua atualização para a .54 foram conferidas no
  Windows, com consulta pública funcionando, save/backup preservados e partida
  continuada. [Execução aprovada](https://github.com/juniorangel2000-commits/Junior/actions/runs/49716851540).
  A conferência do cooperativo no Wi-Fi dos dois PCs físicos continua pendente.
