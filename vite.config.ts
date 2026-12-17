import { defineConfig } from 'vite';
import { almanaquePlugin } from './scripts/almanaque/empacotar.mjs';

export default defineConfig({
  // O mesmo build funciona por HTTP e nos arquivos locais do aplicativo desktop.
  base: './',
  plugins: [almanaquePlugin()],
});
