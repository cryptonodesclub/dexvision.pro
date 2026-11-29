import { gnotUsdHistory, usdAt, type UsdHistory } from '../core/usd.ts';
import type { Fx } from '../core/overview.ts';
import type { Money } from './money.ts';

const EVERY = 600_000;
let history: UsdHistory = [];
const watchers = new Set<() => void>();
async function load(): Promise<void> {
  try { history = await gnotUsdHistory(); watchers.forEach((f) => f()); } catch { /* keep the last one; changes stay in GNOT */ }
  setTimeout(() => void load(), EVERY);
}
let started = false;

/**
 * Price changes in the unit shown: in dollars, a token's change also carries GNOT's own move against the dollar
 * (as on DexScreener); in GNOT, or while the dollar history is unknown, it is the change in GNOT alone.
 */
export function changeFx(money: Money, onChange: () => void): () => Fx {
  watchers.add(onChange);
  if (!started) { started = true; void load(); }
  return () => {
    const now = money.rate();
    if (money.unit() !== 'USD' || now === null || !history.length) return () => 1;
    return (since: number) => { const then = usdAt(history, since); return then ? now / then : 1; };
  };
}
