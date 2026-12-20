# After Rain 3D — Protótipo 0.4

Experimento independente, preservando a linha 2D e a identidade visual original.
Não é uma conversão completa nem uma versão publicada para iPhone.

![Prévia da propriedade 0.4](previa-geometria.jpg)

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

## Direção artística 0.4

Refinamento estilizado, inspirado no acabamento de jogos de aventura em 3D
sem copiar modelos de terceiros. Ainda é um protótipo, não arte final.

- Dezessete materiais ambientais novos e originais de 256×256, pintados
  proceduralmente com fibras, grãos, pinceladas e níveis de cor; paleta
  baseada nos sprites ativos. Filtragem linear com mipmaps, sem ampliação
  dos antigos recortes de pixel art. Ícone original da mochila preservado.
- Terreno contínuo de 1536×1536, com transições suaves ao longo da trilha,
  floresta e margem do lago, seguindo as equações e coordenadas de jogo.
- Casa reconstruída por meio de malhas chanfradas de pedra e madeira,
  casementos com reflexos, telhado curvo com cursos e pontas de palha,
  chaminé com abertura e hera volumétrica. Baseada em
  `public/assets/visual/architecture/authored-cottage.png`. As laterais
  são uma interpretação. 26 grupos de material no GLB.
- Copas assimétricas e suaves, grama modelada em lâminas triangulares
  agrupadas, paleta de vegetação recalibrada, materiais de madeira,
  solo, água e pedra substituídos.
- Modelo feminino articulado da 0.3 permanece funcional; HUD e animações
  completas ainda provisórios. A geometria de cercas, poço e recursos
  ainda requer uma segunda rodada de acabamento.

### Reproduzir os materiais e a casa

```sh
python prototype-3d/art/paint_materials.py  # Pillow + NumPy
blender -b -P prototype-3d/art/build_cottage.py
godot --headless --path prototype-3d --editor --import --quit
```

`rebuild-textures.sh` mantém o processo histórico da 0.3; não executá-lo
sobre a 0.4 sem regerar a arte nova. As imagens de inspeção são renders
offline da cena exportada, não gameplay.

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

17 testes smoke aprovados: casa atual e grupos de material, textura contínua, superfícies do terreno, grama em malha, textura de água, membros, pivôs,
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
