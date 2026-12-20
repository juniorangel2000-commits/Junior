# After Rain 3D — Propriedade e edição Vila

Primeira propriedade jogável do projeto de reconstrução do After Rain em 3D.
O objetivo é migrar os mapas e sistemas da edição 2D mantendo a identidade visual original.

![Render histórico da propriedade 0.4](previa-geometria.jpg)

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

## Vegetação e pedras 0.5

Onze modelos texturizados em glTF substituem as árvores, os arbustos, as
flores e as pedras provisórias. Samambaias e tufos detalhados complementam
a malha leve do gramado. As peças fixas compartilham a geometria por modelo
via `MultiMesh`. As pedras coletáveis têm instâncias próprias para sumirem
separadamente após a coleta. Os mapas procedurais de borda foram redistribuídos
e a casa da 0.4 continua sendo usada.

Os modelos vêm da edição Standard do **Stylized Nature MegaKit**, da
Quaternius, sob **CC0 1.0**. As texturas compartilhadas foram redimensionadas
para até 512 pixels por lado. [Biblioteca original](https://quaternius.com/packs/stylizednaturemegakit.html) · [Licença CC0](https://creativecommons.org/publicdomain/zero/1.0/)

## Cercado, objetos e animações 0.6

- O **Medieval Village MegaKit** fornece a nova cerca do canteiro e os
  módulos do abrigo do cercado a leste da casa. O portão do canteiro
  conserva a interação original. A entrada sul do cercado de animais é
  aberta. [Biblioteca original](https://quaternius.com/packs/medievalvillagemegakit.html)
- O **Fantasy Props MegaKit** fornece banco, barril, balde, caixa de cultivo,
  lanterna e cenouras visíveis no canteiro maduro. A lanterna ilumina o abrigo
  ao anoitecer. [Biblioteca original](https://quaternius.com/packs/fantasypropsmegakit.html)
- Vaca e cavalo da Quaternius ficam no novo cercado. Eles alternam entre
  caminhar, pastar e repousar. Pressione E ou o botão de ação estando ao lado
  de um animal para acariciá-lo. Os modelos com os clipes originais foram
  obtidos no Poly Pizza após falha no link direto da biblioteca.
  [Ultimate Animated Animal Pack](https://quaternius.com/packs/ultimateanimatedanimals.html) ·
  [Vaca](https://poly.pizza/m/26zM1outCr) · [Cavalo](https://poly.pizza/m/qvTrSG9pZF)
- O **KayKit Adventurers 2.0 Free**, de Kay Lousberg, fornece a base dos
  movimentos de repouso, caminhada e corrida adaptados aos braços, cotovelos,
  pernas e joelhos da fazendeira original. `character/adapt_kaykit_motion.py`
  gera as curvas a partir da pasta `Animations/gltf/Rig_Medium` do pacote.
  [Biblioteca original](https://kaylousberg.itch.io/kaykit-adventurers)

Todos os assets de terceiros usados na 0.6 são CC0. A seleção inclui
malhas glTF texturizadas, atlas de até 512 pixels por lado para arquitetura e
objetos, cercas agrupadas por malha e três clipes ativos por animal.

## Horta pintada à mão e abrigo de palha 0.7

- As cercas de madeira da horta e do cercado, os sulcos de terra, os
  cultivos e os objetos de jardinagem vêm do **Handpainted 3D Farm Starter
  Kit**, de **SerensonLu**. Dez modelos foram adaptados para GLB com as
  texturas do autor. A licença do kit permite uso e modificações em jogos
  gratuitos e comerciais e pede o crédito ao autor. [Kit e licença](https://serensonlu.itch.io/handpainted-farm)
- A terra escurece depois da rega e volta ao aspecto seco após a colheita.
  Os canteiros a leste têm abóboras maduras. Os demais têm cenouras maduras.
  A interação de cultivo mantém o contador de colheita do protótipo.
- O abrigo original do cercado tem beirais curvos, cumeeira arredondada,
  pilares de madeira e sapatas de pedra. A casa principal usa a mesma
  geometria e materiais da 0.6.

Os scripts abaixo reproduzem os modelos a partir de `prototype-3d/`.

```sh
blender -b --python art/import_handpainted.py -- /caminho/FarmKit1_Free
blender -b --python art/build_paddock_shelter.py
```

O modo `--export-scene --preview-crops` coloca cultivos demonstrativos na
exportação glTF para a inspeção da arte. Na partida, a horta começa vazia.

## Edição Vila 0.8

A edição Vila remonta a propriedade inteira com malhas do **FANTASTIC Village
Pack**, de Tidal Flask Studios, e do **Handpainted 3D Farm Starter Kit**, de
SerensonLu. A casa é montada no lote original com fundação de pedra, porta
central, duas janelas, chaminé e telhado dourado. O novo cenário inclui
cercas e porteira, abrigo, poço, mercado, lanternas, passarela, mata, margens e
objetos coletáveis. Os canteiros continuam usando os modelos pintados à mão.
O terreno e a água usam as formas do mapa e materiais da edição Vila.

O teste de procedência confere todas as malhas do cenário em execução.
Ele cobre as superfícies do terreno e da água separadamente e trata a
fazendeira e os animais como atores. O mercado é um ponto do cenário.

### Animais e chão na Vila 0.8.1

A vaca e o cavalo têm malhas arredondadas, pelagem fosca pintada e os clipes
de caminhar, pastar e repousar da Quaternius. Cada animal usa uma malha com um
material. A vaca tem manchas castanhas e o cavalo tem uma estrela clara.
O script `art/refine_animals.py` regenera as versões `CowRounded.glb` e
`HorseRounded.glb` a partir dos GLB CC0 de origem do mesmo pacote.

O pasto tem elevações suaves e o banco da margem desce em direção à água.
As fundações, o cercado e os canteiros têm platôs. A personagem acompanha a
altura do terreno e os animais continuam seguindo seus trajetos dentro da
cerca. As texturas do Handpainted Farm Starter Kit são usadas para compor a
grama e as trilhas com terra compactada, cascalho e bordas irregulares.

### Montagem local na Godot

A Fab Standard License permite trabalhar com os modelos-fonte em um projeto
privado. Os arquivos locais ficam em `packs/fantastic-local/`, pasta ignorada
pelo Git. Use uma cópia do projeto com o arquivo Blender baixado pelo titular
da licença. [Pacote na Fab](https://www.fab.com/listings/52529a12-e88e-41a0-8834-b87306f20c24) · [Licença](https://www.fab.com/eula)

Execute na pasta do projeto, com Blender 4.3 ou superior e Python com Pillow e NumPy.

```sh
blender -b --disable-autoexec /caminho/fantastic_village_pack_blend.blend \
  --python-exit-code 1 --python art/export_village_assets.py -- "$PWD/packs/fantastic-local"
python3 art/paint_village_ground.py /caminho/FarmKit1_Free/Textures "$PWD/packs/fantastic-local"
godot --headless --editor --import --quit
godot --headless -- --smoke-test --require-village
```

Abra `project.godot` e execute com F5. A Godot usa a edição Vila quando o
catálogo local completo foi gerado. O checkout público abre a edição 0.7.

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

26 testes smoke aprovados na Godot 4.4.1 e na 4.7.2, incluindo a casa, colisões, coleta,
cultivo, abertura da porteira, entrada do cercado, passeio e carinho dos
animais, terra regada, abóboras e animação dos pivôs originais da fazendeira. A exportação glTF
permite inspecionar a geometria offline. A validação de desempenho em
iPhone físico está pendente. O check e os testes npm da edição 2D dependem
dos arquivos fora do checkout parcial.

Na edição Vila, `--require-village` também verifica a ativação do catálogo
local, a procedência das malhas e o acesso pela trilha ao mercado.

## Migração dos sistemas

1. Levar para a Godot as regras da edição 2D de calendário, vigor, mochila,
   ferramentas, lavoura e produção. Usar os mesmos cenários de teste nas
   duas versões para verificar as regras.
2. Conectar o salvamento versionado, validar a migração em cópias de partidas
   e completar animais, pesca, mina, combate e progressão.
3. Reconstruir interiores e regiões 3D, com NPCs, diálogos, comércio, pedidos,
   festivais, missões e Almanaque. Evoluir personagem e animais com rig e
   animações próprios.
4. Migrar o cooperativo e validar ações concorrentes, reconexão e retomada.
   Medir tempo de quadro, memória, carregamento e controles por toque em
   iPhone ao longo das etapas.
