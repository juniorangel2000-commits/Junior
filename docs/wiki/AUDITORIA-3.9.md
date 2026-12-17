# Auditoria de cobertura — Wiki 3.9

Base do jogo: 0.10.0-preview.56. O levantamento classifica cada módulo de src/systems e os domínios complementares por tópicos existentes. Associação não equivale a teste de todos os caminhos; funcionalidades de desenvolvimento, renderização e edição não são tratadas como conteúdo jogável.

- 122 módulos de sistemas classificados; 98 tópicos publicados, 18 categorias e 177 fichas.
- Todos os tópicos da 3.8 preservados; seis novos guias.
- Verificação automática do inventário de módulos, âncoras, sprites, links e funções de navegação.

## Domínios dos sistemas

### Primeiros dias e controles
Guia(s): jornada-inicial, controles.
Módulos: `village-introduction.ts`, `home-supplies.ts`, `clock.ts`, `calendar.ts`.

### Construção e interiores
Guia(s): construir-manter, obras, interior-casa, interior-animais.
Módulos: `building.ts`, `farm-construction.ts`, `farm-interior.ts`, `home.ts`, `home-level.ts`, `projects.ts`, `shelter.ts`, `smith-layout.ts`, `room-navigation.ts`, `community-center.ts`.

### Cultivo, máquinas e qualidade
Guia(s): horta, cultivo-avancado, irrigacao-automatica, automacao-producao.
Módulos: `farming.ts`, `greenhouse.ts`, `item-quality.ts`, `machines.ts`, `crafting.ts`.

### Produção animal e montaria
Guia(s): animais, ciclos-animais, viagens-montaria, fauna.
Módulos: `animal-production.ts`, `animals.ts`, `beekeeping.ts`, `animal-animation.ts`, `cow-rest.ts`, `horse-idle.ts`, `horse-riding.ts`, `horse-taming.ts`, `wild-spawns.ts`, `forest-ducks.ts`, `swamp-fauna.ts`.

### Recursos, coleta e ecologia
Guia(s): recursos-detalhados, ecologia, coleta.
Módulos: `forage.ts`, `orchard-harvest.ts`, `resources.ts`, `resource-spawns.ts`, `tree-growth.ts`, `tree-ground.ts`, `tree-avoidance.ts`, `meadow-visibility.ts`, `open-fields.ts`, `field-inventory.ts`.

### Inventário, ferramentas e saúde
Guia(s): mochila-atalhos, oficina-ferramentas, alimentos-efeitos.
Módulos: `inventory.ts`, `bag-sort.ts`, `quickbar.ts`, `ground-items.ts`, `tool-gather.ts`, `tool-instances.ts`, `tool-use.ts`, `consumables.ts`, `food-effects.ts`, `world-sword.ts`.

### Mineração e Bento
Guia(s): mina-expedicoes, resgate-mina, oficina-ferramentas.
Módulos: `mining.ts`, `mining-access.ts`, `mine-mission-lifecycle.ts`, `mine-mission-state.ts`, `mine-missions.ts`, `mine-rescue-state.ts`, `underground.ts`, `underground-geology.ts`, `underground-hazard-state.ts`, `underground-hazards.ts`, `underground-light.ts`, `underground-recovery.ts`, `underground-renewal.ts`, `bento-commit.ts`, `bento-defense.ts`, `bento-expedition-state.ts`, `bento-expedition.ts`, `bento-fixtures.ts`, `bento-mine-safety.ts`, `bento-mining.ts`, `bento-navigation.ts`, `bento-routine.ts`, `bento-schedule.ts`, `bento-stock.ts`, `bento-travel-state.ts`, `bento-travel.ts`, `bento-work-state.ts`, `bento-workshop.ts`.

### Vida social, vila e comércio
Guia(s): fichas-moradores, historias-moradores, visitas-propriedade, quadro-pedidos.
Módulos: `village-services.ts`, `village-background.ts`, `village-walk.ts`, `merchant-conversations.ts`, `merchant-routine.ts`, `merchant-visit.ts`, `npc-collision.ts`, `npc-gifts.ts`, `npc-outings.ts`, `npc-social-state.ts`, `npc-social.ts`, `npc-stories.ts`, `property-visit-walk.ts`, `property-visits.ts`, `economy.ts`, `commerce.ts`, `scrap-sorting.ts`, `festivals.ts`.

### Pesca e culinária
Guia(s): pesca-progresso, cozinha, construir-manter.
Módulos: `fishing.ts`, `fishing-progress.ts`, `fisher-transactions.ts`, `fisher-travel.ts`, `lake-fisher.ts`, `kitchen.ts`, `placed-campfires.ts`.

### Exploração histórica e sobreviventes
Guia(s): atlas, interiores-historicos, progresso-resgates, sobreviventes.
Módulos: `ruins-discoveries.ts`, `survivor-camp.ts`, `survivor-combat.ts`, `survivor-navigation.ts`, `survivor-residents.ts`, `property-survivors.ts`, `pet-shelter.ts`, `map-transition.ts`, `world-route.ts`, `actor-arrival.ts`.

### Missões e persistência
Guia(s): trilha-missoes, partidas-salvas.
Módulos: `mission-checks.ts`, `missions.ts`, `save.ts`, `save-library.ts`, `save-slot-keys.ts`.

### Suporte técnico e editor, não tutorial de jogo
Guia(s): controles, atlas (suporte indireto).
Módulos: `admin.ts`, `ambient-bird.ts`, `map-editor.ts`, `scene-map-edits.ts`.

## Domínios complementares

| Diretório | Arquivos .ts | Guias / escopo |
|---|---:|---|
| src/data | 151 | Catálogos de itens, receitas, regiões, personagens, mapas, arte e balanceamento; tabelas exportadas e visualizações; geometria de renderização não é tutorial. |
| src/dungeons | 43 | Bestiário, chefes, armas, atributos, companheiros, recompensas; HUD e renderização como suporte. |
| src/lan | 8 | Entrada, sincronização, relógio, conexão, partidas salvas. |
| src/swimming | 6 | Transporte e água; renderizador e animações como suporte. |
| src/scenes | 14 | Atlas e guias do sistema correspondente; cenas do editor são desenvolvimento. |

## Divergências corrigidas

- Primeira visita ao lago e apresentação de Wener antes da abertura da Vila; primeira vara gratuita, aula separada.
- Relógio de 24 horas e descanso conforme intervalo real; controles adicionais H, Q, 0 e P.
- Animais comuns capturáveis e animais de raça compráveis; ciclos de pato e ovelha, ninhos e cochos.
- Seis guias adicionais: jornada inicial, contratos, produção animal, visitas, transporte e manutenção.

## Limites e próximos passos

A auditoria é categorização transversal com verificações direcionadas, não certificação de cobertura integral. Permanecem para investigação: ramificações de ofertas por estado da partida, casos de colisão e acessibilidade em cada cenário, simulação extensa de economia e balanceamento e alterações de versões posteriores à preview.56. Os testes de telas móveis são emulados, não em iPhone físico. A Wiki não lê o save.
