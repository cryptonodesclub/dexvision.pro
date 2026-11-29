/**
 * Token branding shown on DexVision only: a logo, a header image and links, listed by the DexVision team
 * in public/data/brands.json (see web/frontend/BRANDS.md). Nothing here is read from or written to the chain.
 *
 *   { "onyx": { "gno.land/r/…/dxv.DXV": { "name": "DexVision Demo", "logo": "/brands/dxv-logo.png", "banner": "/brands/dxv-banner.jpg",
 *               "links": [{ "label": "Website", "url": "https://…" }] } }, "mainnet": {} }
 */
export interface BrandLink { label: string; url: string }
export interface Brand { name: string | null; logo: string | null; banner: string | null; links: BrandLink[] }
export type Brands = ReadonlyMap<string, Brand>;

const MAX_LINKS = 8, MAX_LABEL = 24, MAX_NAME = 40;
/** Images are served by this site under /brands/, or come from an https address. */
const image = (v: unknown): string | null =>
  typeof v === 'string' && (/^\/brands\/[\w.-]+\.(png|jpe?g|webp|gif|svg)$/i.test(v) || isHttps(v)) ? v : null;
function isHttps(v: string): boolean {
  try { return new URL(v).protocol === 'https:'; } catch { return false; }
}

/** The brands listed for one chain. Entries or fields that do not fit are left out, never trusted half way. */
export function parseBrands(json: unknown, network: string): Brands {
  const out = new Map<string, Brand>();
  const all = json && typeof json === 'object' ? (json as Record<string, unknown>)[network] : null;
  if (!all || typeof all !== 'object') return out;
  for (const [path, raw] of Object.entries(all as Record<string, unknown>)) {
    if (!/^gno\.land\/r\/[\w/.-]+\.[\w-]+$/.test(path) || !raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const links = (Array.isArray(r['links']) ? r['links'] : []).flatMap((l: unknown): BrandLink[] => {
      const { label, url } = (l && typeof l === 'object' ? l : {}) as Record<string, unknown>;
      return typeof label === 'string' && label.trim() && label.length <= MAX_LABEL && typeof url === 'string' && isHttps(url) ? [{ label: label.trim(), url }] : [];
    }).slice(0, MAX_LINKS);
    const name = typeof r['name'] === 'string' && r['name'].trim() && r['name'].trim().length <= MAX_NAME ? r['name'].trim() : null;
    const b: Brand = { name, logo: image(r['logo']), banner: image(r['banner']), links };
    if (b.logo || b.banner || b.links.length) out.set(path, b);
  }
  return out;
}
