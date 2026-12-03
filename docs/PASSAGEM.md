# Passagem de trabalho

<!-- Reescreva este arquivo inteiro ao fim de cada rodada, mantendo as seções. -->

> **Este arquivo é a passagem do projeto nativo (Godot 4.4 + C++20)**, no branch
> `native/cpp-foundation`. A passagem do jogo publicado (Phaser, previews 0.10.0) fica em
> `docs/PASSAGEM.md` da `main` e do branch `release/v0.10.0-preview.N` atual.

- **Atualizado em:** 2026-12-03
- **Por:** Claude Code
- **Continuar a partir de:** `native/cpp-foundation` (V0.31).
- **Última versão nativa:** V0.31. Não há tag nem Release: o executável sai como artefato do workflow `After Rain Native - Windows x64` (`.github/workflows/native-windows.yml`), que roda a cada push neste branch que mexa em `godot-teste/`.
- **Estado:** a Propriedade e os 12 cenários do vale na Godot, com os 10 moradores da Vila, lojas e serviços. Em C++: relógio, calendário, clima, luz, crescimento da horta, golpe nos recursos e desgaste das ferramentas. Em GDScript: o resto. Histórico em `godot-teste/NATIVE.md`. Não lê os saves do jogo publicado.

## Feito nesta rodada (V0.24 → V0.31)

Pedido do Junior: "vamos fazer tudo" — deixar o nativo igual ao jogo publicado, por etapas:
1. moradores ✅ (V0.25); 2. coroas, lojas e serviços ✅ (V0.26, V0.27); 3. missões e conquistas ✅ (V0.28); 4. coleta ✅ e animais com corda ✅ (V0.29), cavalo ✅ (V0.30), colmeia no ipê e plantio de árvores ✅ (V0.31); 5. interiores, mina, festivais, obras, trem, título e som.

- **V0.24:** sombras numa máscara única (sem escurecer em dobro), penumbra, frestas nas copas, cor pela hora.
- **V0.25:** os 10 moradores (`scripts/moradores.gd`, dados em `dados/moradores.json` exportados por `ferramentas/exportar_moradores/`).
- **V0.26:** coroas e lojas (`scripts/loja.gd`).
- **V0.27:** serviços dos moradores (`scripts/servicos.gd`), projetos das máquinas e receitas da Helena aprendidos na Vila, encomendas do Bento, quadro de pedidos.
- **V0.28:** missões e conquistas (`scripts/missoes.gd`, `scripts/missoes_ui.gd`, `dados/missoes.json`), tecla N. Detalhes em `godot-teste/NATIVE.md`.
- **V0.29:** coleta nos cenários do vale (`scripts/recursos_mundo.gd`, `dados/coleta.json`), foice e pá, animais soltos e corda (`scripts/animais_vale.gd`). Saves ganham `forage` e `wild` (opcionais).
- **V0.30:** cavalo dos Campos (`scripts/cavalo.gd`): cesta, confiança, nome, corda até o estábulo, montaria com V. Save ganha `horse` (opcional).
- **V0.31:** colmeias nos ipês (`scripts/colmeias_ipe.gd`) e árvores plantadas (`scripts/arvores.gd`). Saves ganham `bees` e `trees` (opcionais).

## Em andamento e próximo passo exato

1. Conferir o CI de Windows da V0.28 a V0.31 (marcadores novos `NATIVE_FORAGE_SMOKE_OK`, `NATIVE_WILD_SMOKE_OK`, `NATIVE_HORSE_SMOKE_OK`, `NATIVE_HIVES_TREES_SMOKE_OK`).
2. Etapa 4 está feita (falta só o coelho dos Campos, que na V51 é decorativo).
3. Etapa 5, nesta ordem: mina (lanterna, minérios, diário da mina, expedição do Bento); pesca completa (6 espécies, peixe raro, rede e caranguejo, aulas do Damião); interiores das casas da Vila; festas (4); obras (ampliação da casa, móveis, estufa, obras do vale, casas da Lúcia e do Jonas); trem e estação; mistério das Ruínas; acampamento e sobreviventes; expedições à cidade e pets; visitas e passeios dos moradores; roupas da Celina; lâmpada e bomba; vidro; tela de título, música e sons; nado. Ao fazer cada parte, tirar de `UNAVAILABLE` em `scripts/missoes.gd` as missões que ficarem possíveis.

## Como testar aqui (Linux, sem Windows)

```bash
python3 -m pip install scons
```

```bash
godot-teste/native/build-linux.sh
```

```bash
GODOT=/caminho/Godot_v4.4-stable_linux.x86_64 godot-teste/native/test-linux.sh
```

Fotos (precisa de Xvfb e do renderizador OpenGL, não do modo headless):

```bash
xvfb-run -a -s "-screen 0 1600x900x24" /caminho/Godot_v4.4-stable_linux.x86_64 --rendering-driver opengl3 --path godot-teste --resolution 1600x900 --script res://ferramentas/fotos_moradores.gd -- /pasta/de/saida --sem-save
```

A Godot 4.4 para Linux sai de `https://github.com/godotengine/godot/releases/download/4.4-stable/Godot_v4.4-stable_linux.x86_64.zip`. A importação gera arquivos `.import` e `.uid` em `godot-teste/`: não envie esses arquivos.

## Pendências e ideias para depois

- Provisórios: colmeia povoada fabricada na bancada (na V51 é a colmeia vazia do Augusto + enxame nos Campos); vara e isca de pesca; reparo de ferramentas também na bancada.
- Serviços que dependem de sistemas que faltam (obras, mina, sobreviventes, trem, Lúcia/Jonas, moinho da Vila) ficaram de fora. A técnica de pesca do Damião fica salva mas a pesca ainda não usa.
- Saves do protótipo são separados da V51; sem migração a partir do jogo publicado.

## Problemas conhecidos

- A importação headless da Godot imprime erros de `progress_dialog.cpp` (da própria Godot 4.4); o CI só checa os logs dos smokes.
- Sem interiores: moradores "em casa" ou "na pousada" somem da rua.

## Testes

- Linux x64, Godot 4.4, extensão C++ carregada: todos os marcadores do CI (incluindo `NATIVE_PEOPLE_SMOKE_OK`, `NATIVE_SHOP_SMOKE_OK`, `NATIVE_SERVICES_SMOKE_OK` e `NATIVE_MISSIONS_SMOKE_OK`) e `NATIVE_EXPORT_SMOKE_OK`: TESTES NATIVOS OK.
- Sorteio da sucata conferido contra o código da V51 (mesmos resultados para os mesmos dias).
- Este branch não altera o jogo em Phaser.
