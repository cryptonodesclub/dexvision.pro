import list from './indexed.json';
import { parseBrands } from '../core/brands.ts';
import brands from '../../public/data/brands.json';

export interface Indexed { path: string; net: 'mainnet' | 'onyx'; symbol: string; name: string | null; url: string }
const ok = (p: string) => /^gno\.land\/r\/[\w/.-]+\.[\w-]+$/.test(p);
const named = { mainnet: parseBrands(brands, 'mainnet'), onyx: parseBrands(brands, 'onyx') };

/** Every token with its own page, mainnet first. A path on both chains belongs to mainnet. */
export const indexed: Indexed[] = (['mainnet', 'onyx'] as const).flatMap((net) =>
  list[net].filter(ok).filter((p) => net === 'mainnet' || !list.mainnet.includes(p)).map((path) => ({
    path, net, symbol: path.slice(path.lastIndexOf('.') + 1), name: named[net].get(path)?.name ?? null,
    url: '/token' + path.replace(/^gno\.land/, '') + '/',
  })));
