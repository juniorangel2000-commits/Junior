# Jogar com um amigo no mesmo Wi-Fi

O modo de rede local permite duas pessoas na mesma fazenda, cada uma com seu personagem, mochila, dinheiro e progresso pessoal. Está disponível no aplicativo para computador que contém o botão **Jogar em rede**. Instaladores antigos não ganham o recurso automaticamente.

## No computador anfitrião

1. Selecione a partida que deseja compartilhar. Se ela estiver aberta, volte ao menu principal.
2. Clique em **Jogar em rede**, informe seu nome e escolha **Abrir minha fazenda**.
3. Clique na faixa de rede no alto da tela para ver os **dados da sala**.
4. Passe para seu amigo o endereço e o código mostrados ali. Se aparecerem vários endereços, use o da conexão Wi-Fi.

A partida original fica guardada em **Partidas salvas**. O cooperativo usa uma cópia própria e guarda o mundo e os dois personagens no computador anfitrião.

## No computador do amigo

1. Conecte-se ao mesmo Wi-Fi e abra a mesma versão do jogo.
2. Clique em **Jogar em rede**.
3. Informe seu nome e escolha o personagem na primeira entrada.
4. Digite o endereço completo do anfitrião, por exemplo `192.168.1.20:28765`, e o código de entrada.
5. Clique em **Entrar na fazenda**.

Ao entrar novamente na mesma fazenda pelo mesmo computador, seu personagem anterior é retomado, com sua mochila e dinheiro. O código muda quando o anfitrião abre outra sessão; o progresso continua guardado.

## Durante a partida

- Os dois personagens aparecem quando estão no mesmo cenário comum. Horta, construções e recursos do mundo são compartilhados.
- Mochilas e dinheiro são individuais. Os itens de um jogador não são copiados para o outro.
- Ações em canteiros diferentes podem acontecer em paralelo. Se os dois tentarem recolher o mesmo recurso, somente uma entrega é confirmada.
- O relógio continua passando enquanto o servidor estiver aberto, inclusive durante menus e mudanças de cenário.
- A partir da preview.55, os dois podem dormir se estiverem dentro da casa. Um dos jogadores usa a cama à noite e confirma o descanso. Os dois acordam às 08:00 com o vigor recuperado.
- Com o vigor zerado, ainda dá para caminhar e trocar de cenário. Coma um alimento que recupere vigor ou descanse na cama para voltar a correr, trabalhar e usar ferramentas.
- O anfitrião precisa manter o jogo aberto. Se a conexão cair, novas alterações ficam interrompidas até entrar novamente.
- Para sair, clique na faixa de rede e escolha **Sair da fazenda** ou **Encerrar a partida em rede**.
- **Continuar minha história** numa cópia marcada como “Em rede” abre a conexão, para não criar sem querer outra versão do mundo compartilhado. As partidas solo continuam disponíveis na biblioteca.

Histórias, expedições, mineração e combates são individuais. Uma alteração na fazenda não reinicia a expedição do amigo.

No código da preview.56, a rotina dos moradores da Vila e o percurso do Wener entre Vila, Estrada da Cidade e Lago são transmitidos pelo anfitrião, mesmo com os jogadores em cenários diferentes. A conversa de apresentação, a primeira vara de pesca e os serviços pessoais dos moradores seguem o progresso de cada personagem.

## Se não conectar

- Confira o endereço e o código nos dados da sala do anfitrião.
- Use a rede Wi-Fi normal; redes de convidados podem impedir a comunicação entre os computadores.
- Quando o Windows solicitar, permita o After Rain na **rede privada**. Não é necessário abrir portas no roteador nem criar conta num serviço externo.

## Validação

O fluxo foi exercitado com duas instâncias reais do Electron: entrada por código, personagens visíveis, movimento replicado, mochilas e dinheiro separados e colheita atualizada nos dois lados. Os testes de autoridade também conferem disputa pela mesma colheita, canteiros diferentes, falha de gravação e reconexão ao mesmo personagem depois de reiniciar o anfitrião.

O instalador 0.10.0-preview.53 foi solicitado pelo Junior para a conferência em dois computadores Windows físicos, no Wi-Fi dele. A geração desse arquivo não publica uma release.
