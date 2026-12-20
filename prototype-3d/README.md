# After Rain 3D — Protótipo 0.2

Experimento independente, preservando a linha 2D e a identidade visual original.
Não é uma conversão completa nem uma versão publicada para iPhone.

![Prévia da propriedade 0.2](previa-geometria.jpg)

A imagem é uma **renderização offline da geometria e texturas exportadas pelo
próprio projeto Godot**, em enquadramento de inspeção. A iluminação offline
não equivale ao shader e à HUD em execução. A versão 0.1 continua recuperável
pelo commit `4fab9bda33fba3ca6fd53fe626b4494408d2102f`.

## Abrir

1. Instale Godot 4.4 ou superior (validado em 4.8).
2. Importe `prototype-3d/project.godot` no Gerenciador de Projetos.
3. Pressione F5.

| Tecla | Ação |
| --- | --- |
| WASD ou setas | Caminhar |
| Shift | Correr |
| E | Interagir com o alvo próximo |
| T | Alternar manhã/noite |
| Q / R | Aproximar/afastar câmera |

Também há direcionais e botões de ação na HUD provisória.

## Direção artística 0.2

- Sem fotorrealismo: malhas estilizadas, câmera superior ortográfica e
  amostragem de textura pixelada com mipmaps para limitar cintilação.
- Texturas locais derivadas dos **atlas originais do After Rain**:
  `public/assets/visual/terrain/ground-materials.png`,
  `public/assets/visual/architecture/starter-cottage.png`,
  `public/assets/visual/nature/reference-trees.png` e
  `public/assets/ui/toolbar-icons.png`. O script `rebuild-textures.sh`
  permite refazer os recortes a partir da árvore original (ImageMagick).
  O mapa usa materiais de 96px/3 tiles, como o jogo 2D.
- Casa aproximada da sprite starter-cottage: reboco, telhas terracota, tábua
  da porta, venezianas verdes, floreiras, dormer, trepadeira, lanterna e
  fundação de pedra. A geometria 3D é nova, não uma projeção da fachada 2D.
- Troncos ramificados, raízes e copas assimétricas com amostras da própria
  vegetação original; a malha das árvores é agrupada por material.
- Solo arado, margem orgânica com superfície alinhada à colisão, água
  animada com a textura original e pequenos grupos de flores.
- Personagem feminino 3D baseado na sprite
  `public/assets/visual/characters/farmer-female/Idle/rotations/south.png`:
  macacão jeans, camiseta creme, botas e cabelo castanho. Quatro membros
  articulados, locomoção do protótipo anterior; ainda não é a rig final.
- HUD com a paleta verde/madeira e o ícone original da mochila; é uma
  adaptação experimental, não a migração do inventário e Almanaque 2D.

## Escopo e origem

- Recorte de tiles X=7–44, Y=5–38 da propriedade, em unidades X/Z de Godot.
- `layout.json` preserva as intervenções de terreno e objetos originais desse
  recorte, coordenadas da casa, horta, porteira e lago, extraídas de
  `src/data/maps/property.json`, `src/data/property-homestead.ts` e
  `src/data/property-water.ts` na base 86ae3f0.
- Vegetação periférica, trilhas, poço, recursos de coleta, alturas e forma
  dos modelos são adaptações artísticas; não uma conversão 1:1 do mapa.
- Coleta, porteira, 30 canteiros, cultivo acelerado, colisão e iluminação
  continuam independentes dos saves, calendário, receitas e multiplayer 2D.
- Os materiais são pequenos e as árvores agrupadas, mas o consumo de memória
  e FPS no iPhone ainda não foram medidos. Não houve exportação Web/iOS.

## Validação

```sh
godot --headless --path prototype-3d --editor --import --quit
godot --headless --path prototype-3d -- --smoke-test
```

12 testes smoke aprovados: materiais originais, textura de água, membros,
30 canteiros, spawn, casa, lago, porta fechada, abertura, coleta, ciclo
plantar/regar/colher, movimento. Exportação GLTF aprovada. Comparação visual
offline com 0.1 e arte 2D. Sem captura interativa ou teste físico de iPhone
nesta rodada: display local indisponível. O checkout parcial do 2D ainda
não contém os arquivos de execução necessários para npm ci/check/test.
Nenhum asset, teste ou código existente do 2D foi modificado.

## Próximo passo

Ajustar a densidade de textura e geometria após validação interativa;
animais e ferramentas 3D inspirados nos sprites, rig de personagem com
animações mais completas, testes de exportação web e orçamento móvel.
Migrar as regras puras progressivamente com testes de equivalência.
