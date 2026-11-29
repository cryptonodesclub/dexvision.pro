import { pick, summarize, type Activity, type Fx, type Overview, type Snapshot } from '../core/overview.ts';
import type { Brands } from '../core/brands.ts';
import { esc, pct } from './format.ts';
import { tokenUrl } from './links.ts';
import type { Money } from './money.ts';
import { tone } from './spectrum.ts';

const DAY = 864e5, WEEK = 7 * DAY, TICKER = 10;

/**
 * The strip under the header, on every page: the tokens that rose most in the last 24 hours; if none did, in the
 * last 7 days; if none did either, the most traded of the day. The title says which. `week` asks the feed to read
 * a week of trades, once, when the day has no gainer.
 */
export function createTicker(money: Money, brands: () => Brands, week: () => void) {
  const head$ = document.getElementById('tk-head')!, list$ = document.getElementById('tk')!;
  let askedWeek = false;
  const logo = (path: string) => { const src = brands().get(path)?.logo; return src ? `<img class="tlogo" src="${esc(src)}" alt="" width="20" height="20" loading="lazy" decoding="async" />` : ''; };
  return function paint(snap: Snapshot, activity: Activity | null, now: number, day?: Overview, fx?: Fx) {
    day ??= summarize(snap, activity, DAY, now, fx);
    let head = '24H top gainers', list = pick(day.rows, 'gainers'), up = true;
    if (!list.length && activity && activity.span >= DAY) {
      if (activity.span < WEEK) { if (!askedWeek) { askedWeek = true; queueMicrotask(week); } } // read the week once, then look again
      else if ((list = pick(summarize(snap, activity, WEEK, now, fx).rows, 'gainers')).length) head = '7D top gainers';
      if (!list.length) { head = '24H most traded'; up = false; list = pick(day.rows, 'volume').filter((r) => (r.volume ?? 0) > 0); }
    }
    head$.textContent = head; list$.closest('nav')!.setAttribute('aria-label', head);
    list$.innerHTML = list.length ? list.slice(0, TICKER).map((r, i) => `<li><a href="${esc(tokenUrl(r.token.path))}"><span class="tk-n">#${i + 1}</span>${logo(r.token.path)}<b>${esc(r.token.symbol)}</b><span class="${up ? 'up' : tone(r.change)}">${pct(r.change)}</span><small${money.attrs(r.volume, 'amount')}>vol ${money.text(r.volume, 'amount')}${money.unit() === 'GNOT' ? ' GNOT' : ''}</small></a></li>`).join('')
      : `<li class="tk-wait">${!activity || activity.span < DAY ? 'Reading the last 24 hours of trades' : 'No token traded in the last 24 hours.'}</li>`;
  };
}
