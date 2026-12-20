# After Rain 3D — Protótipo 0.1

Experimento independente, sem alterar o jogo 2D, a Wiki, o launcher ou seus saves.
A câmera é ortográfica inclinada; casa, árvores, personagem, horta, poço, pedras e
lago são malhas 3D, não sprites dispostos em planos.

## Abrir

1. Instale Godot 4.4 ou superior (o teste headless foi feito com 4.8).
2. Importe `prototype-3d/project.godot` no Gerenciador de Projetos do Godot.
3. Abra o projeto e pressione F6 na cena principal ou F5.

| Tecla | Ação |
| --- | --- |
| WASD ou setas | Caminhar |
| Shift | Correr |
| E | Interagir com o alvo próximo |
| T | Alternar manhã/noite |
| Q / R | Aproximar/afastar câmera |

Também há direcionais e botões de ação na HUD provisória. Não é ainda um
aplicativo iPhone; os controles por toque não foram validados em dispositivo.

## Escopo e origem

- Recorte de tiles X=7–44, Y=5–38 da propriedade atual, em unidades X/Z de Godot.
- `layout.json` mantém as intervenções de terreno e objetos originais desse recorte,
  as coordenadas da casa, horta, porteira e lago, extraídas dos catálogos
  `src/data/maps/property.json`, `src/data/property-homestead.ts` e
  `src/data/property-water.ts` da base 86ae3f0.
- A distribuição da vegetação periférica, trilhas, materiais, poço, recursos de
  coleta, alturas e forma exata dos modelos são adaptações artísticas do protótipo,
  não uma conversão 1:1 do mapa. A fachada foi aproximada da captura histórica
  `docs/capturas/terreno-propriedade.png`: telhas terracota, reboco claro, venezianas
  verdes e floreiras.
- Teste de coleta, porteira, cultivo acelerado para demonstrar a interação,
  colisões horizontais e iluminação variável. Não usa o inventário, calendário,
  receitas, sistema multiplayer ou saves reais do jogo 2D.
- O perfil GL Compatibility evita exigir Vulkan. O desempenho real em iPhone
  ainda precisa de exportação web, orçamento de memória e teste físico.

## Validação

```sh
godot --headless --path prototype-3d --editor --import --quit
godot --headless --path prototype-3d -- --smoke-test
```

Nove testes smoke aprovados (30 canteiros, spawn, casa, lago, porta fechada,
abertura, coleta, ciclo plantar/regar/colher, movimento). Inspeção da geometria
exportada para GLTF e renderizada offline em Blender; não equivale a captura
do jogo em execução. Xorg não iniciou no ambiente, portanto o visual interativo
em Godot permanece pendente. A suíte npm do 2D não foi repetida nesta rodada:
checkout esparso dos assets permaneceu pendente; os arquivos 2D não foram alterados.

## Próxima etapa

Testar o enquadramento e jogabilidade em janela real. Refinar os modelos e
materiais da propriedade, portar regras puras gradualmente (com testes de
equivalência de cada sistema), depois exportar para desktop e avaliar web/iPhone.
Sem vincular saves ou publicar uma nova release antes de autorização.
