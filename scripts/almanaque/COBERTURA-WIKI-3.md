# Wiki 3.0 — matriz de cobertura

Auditoria inicial de 16/12/2026. Base: HTML gerado em docs/wiki/almanaque.html e arquivos de implementação abaixo. Ausência de termo no HTML principal não prova ausência nas páginas individuais. Não confundir presença com cobertura integral.

| Sistema | Fonte | Cobertura | Lacuna / critério de aceite |
|---|---|---|---|
| Apicultura | src/systems/beekeeping.ts | Parcial | 40% a cada 5 dias, máximo 6 armadilhas, uma por ipê, alcance 64 px, produção sazonal e cera |
| Cavalos | src/systems/horse-taming.ts | Parcial | 7 dias consecutivos, perda de confiança, fases de distância, estábulo e condução |
| Qualidade | src/systems/item-quality.ts | Parcial | multiplicadores 1/1.25/1.5, vínculo 0/10/25, qualidade dos ingredientes |
| Centro comunitário | src/systems/community-center.ts | Guia não localizado | três etapas, custos, martelo, desbloqueio do recrutamento |
| Casa | src/systems/home-level.ts | Parcial | níveis 0–3, quarto e cozinha |
| Combate permanente | src/dungeons/permanent-effects.ts | Parcial | efeitos por nível adquirido e condições de compra |
| Mina | src/systems/mining-access.ts | Guia de galerias não localizado | recepção separada da expedição, renovação e navegação; investigar underground-renewal |
| Histórias NPC | src/data/npc-stories.ts | Parcial | conferir gatilhos e consequências, com proteção contra spoilers |

## Fila de auditoria adicional

- Agricultura, fertilizantes, irrigação, estufa, árvores e pomar.
- Ferramentas, desgaste, reparo, inventário, consumíveis e vigor.
- Construção, interiores, abrigo de companheiros e sobreviventes.
- Pesca, progressão, comércio, rotinas e expedições de Bento.
- Masmorras, armas, companheiros, atributos, habilidades e resgate.
- Atlas, passagens, mapas internos e coordenadas reais.
- Missões, conquistas, salvamento e cooperativo.

## Método

Verificar implementação e HTML de cada tópico e páginas individuais; registrar fonte, lacuna e critério de aceite. Exportar constantes do jogo em vez de duplicar valores sempre que possível. Validar links, sprites e interações antes de publicar. Esta matriz é inicial, não certifica cobertura integral.
