import type { APIRoute } from 'astro';
import { indexed } from '../data/indexed.ts';

/** The home page and every prerendered token page. */
export const GET: APIRoute = ({ site }) => {
  const at = (p: string) => new URL(p, site).href, day = new Date().toISOString().slice(0, 10);
  const urls = [{ loc: at('/'), pri: '1.0' }, ...indexed.map((t) => ({ loc: at(t.url), pri: t.net === 'mainnet' ? '0.8' : '0.5' }))];
  const body = urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${day}</lastmod><changefreq>hourly</changefreq><priority>${u.pri}</priority></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
};
