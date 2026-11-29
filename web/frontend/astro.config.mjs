// @ts-check
import { defineConfig } from 'astro/config';

import { readFileSync } from 'node:fs';

/** Tokens with a prerendered page of their own (src/data/indexed.json); the dev server serves those as they are. */
const listed = Object.values(JSON.parse(readFileSync(new URL('./src/data/indexed.json', import.meta.url), 'utf8'))).flat().filter((p) => typeof p === 'string').map((p) => p.replace(/^gno\.land/, ''));
/** For local servers: any other /token/r/… address is the catch-all token page, as the 404 page is on GitHub Pages. */
const rewrite = (/** @type {import('http').IncomingMessage} */ req, /** @type {unknown} */ _res, /** @type {() => void} */ next) => {
  const at = req.url?.split('?')[0]?.replace(/^\/token/, '').replace(/\/$/, '') ?? '';
  if (req.url?.startsWith('/token/r/') && !listed.includes(decodeURIComponent(at))) req.url = '/token/' + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '');
  next();
};
const tokenPages = {
  name: 'token-pages',
  configureServer: (/** @type {import('vite').ViteDevServer} */ s) => { s.middlewares.use(rewrite); },
  configurePreviewServer: (/** @type {import('vite').PreviewServer} */ s) => { s.middlewares.use(rewrite); },
};

export default defineConfig({ site: 'https://dexvision.pro', vite: { plugins: [tokenPages] }, outDir: "./../../wwwroot" });
