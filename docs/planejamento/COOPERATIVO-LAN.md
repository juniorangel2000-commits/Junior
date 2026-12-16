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

Escopo confirmado com Junior. Planejamento iniciado após Wener e os festivais. O jogo ainda não oferece multiplayer; implementar e validar todos os itens antes de anunciar que está pronto para jogar. Release ou instalador somente quando Junior pedir.
