# Auditoria da fauna — preview.58 em andamento

## Pântano

Sapos saltavam por temporizador e jacarés patrulhavam sem notar o jogador. Agora o sapo foge, testa alternativas e encurta o salto quando o caminho é estreito; o jacaré persegue na água dentro do território, pausa antes do bote e não ataca através de obstáculos ou margens. O bote custa provisoriamente 8 vigor e respeita a recarga. A arte do jacaré, aprovada por Junior, não foi alterada. Nenhuma mudança no formato do save. Falta QA do Pântano em partida e LAN.

## Revisão dos três atlas — quatro direções

| Animal | Revisão |
| --- | --- |
| Cabra | Pernas e apoios alternados, mesmos chifres, barba e paleta. |
| Cervo/veado | Silhueta menos infantil, pernas alongadas, olhos menores, passada mais definida. |
| Coelho | Poses distintas de antecipação, extensão aérea, aterrissagem e recuperação. |

A pedido de Junior, cada atlas usa apenas quatro direções: frente, esquerda, direita e costas. Cada direção tem repouso e quatro poses. As diagonais de deslocamento usam a vista lateral, sem mudar a IA nem as coordenadas. Pivôs, escala, recortes compactados e corda verificados; as fontes anteriores existem no commit anterior.

### Método de arte e importação

Pranchas geradas com a ferramenta integrada de geração de imagens a partir das fontes do próprio jogo. Direção do pedido de edição: manter paleta e contorno pixel art, câmera 3/4, transparência, sem sombras; cabra com anatomia e apoios naturais; cervo mais adulto com pescoço fino e pernas longas; coelho com antecipação, extensão, aterrissagem e recuperação. As pranchas inicialmente tinham oito linhas; apenas as quatro cardeais foram selecionadas por solicitação posterior. A ferramenta de importação encontra faixas de alfa livre e preserva pixels com alfa >= 200, como o fluxo anterior. Reempacotamento verifica identidade dos pixels da arte em cada célula. Arquivos ativos: `public/assets/animals/{goat,deer,rabbit}/{source.png,atlas.png,atlas.json,atlas-packed.png,atlas-packed.json}`. As outras espécies ficam intactas.

### Validação automática

Base: 2.417 aprovados e 2 pulados. Final: check TypeScript e 2.421 aprovados (2 pulados); 45 verificações específicas aprovadas, incluindo atlas, animação, âncoras de corda, terreno, salto e temporização do bote.

### QA visual

Chromium real, nova partida e cenário da propriedade: 10 animais renderizados em escala real, 24 quadros de movimento, zero erros JavaScript. [Captura da propriedade](qa-fauna58/escala-parados.png) e [tamanhos](qa-fauna58/tamanhos.json). As quatro linhas de cada novo atlas também foram conferidas visualmente.

## Escopo restante

- QA real do Pântano: fuga do sapo, patrulha, bote e retorno do jacaré.
- Fauna compartilhada em LAN: autoridade, estados/posições e aplicação do dano para cada jogador. Ainda não implementada.
- Animações independentes de corrida/pastagem e revisão das demais espécies: criar somente após necessidade confirmada. Não publicar sem autorização.
