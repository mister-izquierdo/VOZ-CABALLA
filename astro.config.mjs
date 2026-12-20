// @ts-check
import { defineConfig } from 'astro/config';

const SITE = 'https://vozcaballa.com';

// Web estática: la misma carpeta «dist» sirve para GitHub Pages y para Cloudflare.
// 'preserve' mantiene las direcciones de siempre (/testimonios, /testimonio/002, /expresate/).
// https://astro.build/config
export default defineConfig({
  site: SITE,
  build: { format: 'preserve' },
});
