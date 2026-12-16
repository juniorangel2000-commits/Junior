# Cooperativo pela rede local

Pedido do Junior: dois computadores Windows no mesmo Wi-Fi, cada jogador com seu personagem, mochila e dinheiro, compartilhando a fazenda.

## Comportamento pretendido

- Menu “Jogar em rede”, com “Hospedar partida” e “Entrar na partida”. O anfitrião mostra seu endereço local e um código de entrada.
- O computador anfitrião mantém o mundo e precisa permanecer com o jogo aberto. Não exige conta nem serviço na internet.
- Mochila, ferramentas, dinheiro, posição e progresso pessoal separados. Horta, construções e recursos do mundo são compartilhados.
- Cada ação que altera o mundo é confirmada pelo anfitrião junto com seu custo e recompensa. Duas tentativas de colher o mesmo canteiro não podem gerar duas recompensas.
- Partida em rede usa uma cópia independente do save. Saves de um jogador e seus backups continuam preservados.
- Ao cair a conexão, interromper novas alterações e informar como reconectar. Não converter uma partida compartilhada em duas cópias divergentes silenciosamente.

## Implementação

1. Serviço local no processo principal do Electron, sem acesso Node no renderizador. Ponte de preload limitada a hospedar, entrar, confirmar ação, enviar presença e sair.
2. Autoridade e persistência no anfitrião: commits sequenciais, comparação do estado anterior de cada domínio compartilhado, confirmação única por comando e gravação atômica.
3. Adaptador do jogo: separar estado pessoal e compartilhado, aplicar confirmação antes de conceder itens, sincronizar relógio e mudanças do cenário, desenhar os dois personagens.
4. Interface: endereço/código, nome do convidado, estado da conexão e encerramento. Explicar a necessidade de permitir o jogo na rede privada do Windows quando o sistema solicitar.
5. Validação com duas instâncias: movimentos simultâneos, mochilas/dinheiro diferentes, mesma colheita disputada, construção compartilhada, troca de cenário, reconexão, encerramento e retomada dos saves.

## Situação

Primeira versão implementada no branch `release/v0.10.0-preview.53`, depois de Wener e dos festivais. Autoridade e armazenamento ficam no anfitrião; custos e recompensas são confirmados numa transação. Alterações em canteiros diferentes podem ser combinadas; uma remoção concorrente do mesmo canteiro é recusada. O cliente distingue o estado recebido daquele que sua cena já aplicou, para não restaurar uma planta recém-colhida pelo amigo.

O menu e a ponte isolada do Electron funcionaram em duas instâncias reais, com personagens, inventários e dinheiro separados, movimento replicado e uma colheita compartilhada. Reconexão, persistência e mudança de endereço são cobertas pelo teste de serviço.

Histórias, expedições, mineração, inimigos e rotinas dos moradores continuam individuais nesta primeira versão. Atualizações da fazenda não recriam cenas de expedição/mineração. Os próximos passos de expansão são combate conjunto, presença nos cenários de instância e sincronização das rotinas dos moradores.

Instruções para o Junior em [Como jogar em rede](../COMO-JOGAR-EM-REDE.md). Ainda é necessário conferir a experiência em dois PCs Windows físicos. Release ou instalador somente quando Junior pedir.
