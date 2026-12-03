# Exportar os moradores do jogo publicado

Gera `dados/moradores.json` e `arte/moradores/*.webp` a partir da V51 (branch `main`).

1. Na `main`: `npm ci` e `npx vite --host 127.0.0.1 --port 5190 --strictPort`.
2. Dados (falas, gostos, histórias, horários, lojas): troque `/home/user/v51` em `dados_v51.ts`
   pelo caminho da `main` e rode `npx esbuild dados_v51.ts --bundle --platform=node --format=cjs --outfile=dados.cjs --loader:.png=empty --external:phaser && node dados.cjs > v51.json`.
3. Arte (atlas de cada morador, como o jogo monta): `node npcs.cjs <pasta>` (usa `../extrair_cenarios/comum.cjs`).
4. O passo de conversão está no histórico do commit "Native V0.25" (lê `v51.json` e `npcs.json`).
