import { parseBrands, type Brands } from '../core/brands.ts';
import { NETWORK } from '../core/config.ts';

let once: Promise<Brands> | null = null;
/** The brands listed for the chain this page reads, fetched once per page. Empty if the file cannot be read. */
export const loadBrands = (): Promise<Brands> =>
  (once ??= fetch('/data/brands.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => parseBrands(j, NETWORK.id), () => new Map()));
