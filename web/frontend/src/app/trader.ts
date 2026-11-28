import { WUGNOT } from '../core/config.ts';
import type { Engine } from '../core/engine.ts';
import type { MarketRow } from '../core/overview.ts';
import { outcome, pnlOf, ranking, tierRange, type Book, type Outcome, type Ranked, type Tier } from '../core/traders.ts';
import { age, amount, count, esc } from './format.ts';
import { explorer, shortAddress, symbolOf, txUrl } from './links.ts';
import type { createMoney } from './money.ts';
import { sortable, sortBy, type Keys } from './sort.ts';

type Money = ReturnType<typeof createMoney>;
const SHOWN = 200; // trades listed in the panel, newest first
const AGAIN = 15_000; // a market that keeps trading is read again at most this often
const TOP = 50; // leaderboard lines before "Show all"
const DAY = 86_400_000, SPANS: Record<string, number> = { '1d': DAY, '7d': 7 * DAY, '30d': 30 * DAY, all: 0 };
const CUT_AGAIN = 300_000; // where a period starts is looked up again after this long
type Line = Ranked & { rank: number };
const BY_LINE: Keys<Line> = { rank: (r) => r.rank, trader: (r) => r.address, bought: (r) => r.o.spentGnot, sold: (r) => r.o.gotGnot, pnl: (r) => pnlOf(r.o), held: (r) => r.o.leftGnot, trades: (r) => r.book.buys + r.book.sells };

/** The size of every account that traded in the selected market, and a panel with one account's trades. */
export function createTraders(engine: Engine, money: Money, path: string, symbol: string, changed: () => void) {
  let key = '', at = 0, busy = false, data: { books: Map<string, Book>; partial: boolean } | null = null, market: MarketRow | null = null, open: string | null = null;
  const dialog = document.getElementById('trader') as HTMLDialogElement;
  const toGnot = (m: MarketRow) => (m.pairedWith === WUGNOT ? 1 : m.priceGnot !== null && m.price ? m.priceGnot / m.price : null);

  async function load(k: string) {
    busy = true;
    try { const got = await engine.traders(path, k); if (k === key) { data = got; at = Date.now(); changed(); if (open) void show(open); paint(); top(); } }
    catch (e) { console.warn('[DexVision] could not read the traders of', k, e); }
    finally { busy = false; }
  }
  const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + money.text(Math.abs(n), 'amount');
  const tone = (n: number | null) => (n === null || Math.abs(n) < 1e-9 ? 'flat' : n > 0 ? 'up' : 'down');
  function figures(address: string): Outcome | null {
    const b = data?.books.get(address), q = market && toGnot(market);
    return b && q !== null && q !== undefined ? outcome(b, q, market!.priceGnot) : null;
  }

  async function show(address: string) {
    open = address;
    const b = data?.books.get(address), o = figures(address), m = market!;
    const pair = `${esc(symbol)} / ${esc(symbolOf(m.pairedWith))}`, gnot = m.pairedWith === WUGNOT;
    const head = `<div class="tr-head"><p class="tr-tier">${o ? `<span aria-hidden="true">${o.tier.icon}</span> ${esc(o.tier.name)} <small>${esc(tierRange(o.tier))} bought and sold here</small>` : 'Trader'}</p>
      <button type="button" class="tr-x" data-close aria-label="Close">×</button></div>
      <p class="tr-who"><a href="${esc(explorer({ address }))}" target="_blank" rel="noopener">${esc(address)}</a></p>
      <p class="tr-where">${pair}, ${esc(m.venue)}. Only trades in this market.</p>`;
    if (!b || !o) {
      dialog.innerHTML = head + `<p class="tr-note">${data ? 'No trades by this account in this market yet.' : 'Reading every trade of this market'}</p>`;
      if (!dialog.open) dialog.showModal();
      return;
    }
    const facts = `<dl class="tr-facts">
      <div><dt>Bought</dt><dd><b>${money.text(o.spentGnot, 'amount')}</b> <span>${amount(b.bought)} ${esc(symbol)} in ${count(b.buys)} ${b.buys === 1 ? 'trade' : 'trades'}</span></dd></div>
      <div><dt>Sold</dt><dd><b>${money.text(o.gotGnot, 'amount')}</b> <span>${amount(b.sold)} ${esc(symbol)} in ${count(b.sells)} ${b.sells === 1 ? 'trade' : 'trades'}</span></dd></div>
      <div><dt>Sold minus bought</dt><dd><b class="${tone(o.net)}">${signed(o.net)}</b></dd></div>
      <div><dt>Still holds from these</dt><dd><b>${o.leftGnot === null ? 'n/a' : money.text(o.leftGnot, 'amount')}</b> <span>${amount(o.left)} ${esc(symbol)} at today’s price</span></dd></div>
      <div class="tr-total"><dt>Result</dt><dd><b class="${tone(o.total)}">${o.total === null ? 'n/a' : signed(o.total)}</b> <span>sold minus bought, plus what it still holds</span></dd></div>
    </dl>`;
    const list = b.trades.slice(0, SHOWN), times = await engine.indexer.blockTimes(list.map((t) => t.height)).catch(() => new Map<number, number>());
    if (open !== address) return; // another trader was opened meanwhile
    const q = toGnot(m) ?? 0, now = Date.now();
    const rows = list.map((t) => {
      const when = times.get(t.height), v = t.paid * q;
      return `<tr><td class="l">${when === undefined ? `block ${count(t.height)}` : esc(now - when < 6e4 ? 'now' : age(when, now) + ' ago')}</td><td class="l ${t.buy ? 'up' : 'down'}">${t.buy ? 'Buy' : 'Sell'}</td><td>${amount(t.amount)}</td>
        <td>${money.text(v, 'amount')}</td><td>${money.text(t.amount ? v / t.amount : null, 'price')}</td>
        <td class="l">${t.tx ? `<a href="${esc(txUrl(t.tx))}" target="_blank" rel="noopener" title="${esc(t.tx)}">${esc(t.tx.slice(0, 8))}…</a>` : 'n/a'}</td></tr>`;
    }).join('');
    const notes = [
      data!.partial ? 'The oldest trades of this market could not be read, so these totals may be low.' : '',
      gnot ? '' : `Amounts in ${esc(symbolOf(m.pairedWith))} are shown in ${money.unit()} at today’s rate.`,
      b.trades.length > SHOWN ? `Showing the latest ${SHOWN} of ${count(b.trades.length)} trades; the totals count them all.` : '',
    ].filter(Boolean).map((n) => `<p class="tr-note">${n}</p>`).join('');
    dialog.innerHTML = head + facts + `<div class="scroll"><table><thead><tr><th class="l">Time</th><th class="l">Side</th><th>Amount ${esc(symbol)}</th><th>Value <span class="unit">${money.unit()}</span></th><th>Price <span class="unit">${money.unit()}</span></th><th class="l">Tx</th></tr></thead><tbody>${rows}</tbody></table></div>` + notes;
    if (!dialog.open) dialog.showModal();
  }

  dialog.addEventListener('click', (e) => { if (e.target === dialog || (e.target as Element).closest('[data-close]')) dialog.close(); });
  dialog.addEventListener('close', () => { open = null; });
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-trader]');
    if (b && market) void show(b.dataset['trader']!);
  });

  /* ---- a summary of the account under the pointer; a click opens the panel ---- */
  const card = document.createElement('div');
  card.className = 'tr-card'; card.setAttribute('role', 'tooltip'); card.hidden = true; document.body.append(card);
  let over: HTMLElement | null = null, timer = 0;
  const firstSeen = new Map<string, number | null>(); // first trade here, by block time
  const asking = new Set<string>();
  function cardHtml(address: string): string {
    const b = data?.books.get(address), o = figures(address);
    if (!b || !o) return `<p class="tr-c-note">${data ? 'No trades by this account in this market yet.' : 'Reading every trade of this market'}</p>`;
    const kept = b.bought > 0 ? Math.min(1, o.left / b.bought) : 0, first = firstSeen.get(address), n = (k: number) => `${count(k)} ${k === 1 ? 'trade' : 'trades'}`;
    return `<dl>
      <div><dt>Bought</dt><dd class="down">${money.text(o.spentGnot, 'amount')}</dd><dd class="n">${amount(b.bought)} ${esc(symbol)} · ${n(b.buys)}</dd></div>
      <div><dt>Sold</dt><dd class="up">${money.text(o.gotGnot, 'amount')}</dd><dd class="n">${amount(b.sold)} ${esc(symbol)} · ${n(b.sells)}</dd></div>
      <div><dt>Sold − bought</dt><dd class="${tone(o.net)}">${signed(o.net)}</dd></div>
      <div><dt>Still holds</dt><dd>${o.leftGnot === null ? 'n/a' : money.text(o.leftGnot, 'amount')}</dd><dd class="n"><span class="tr-c-bar"><i style="width:${(kept * 100).toFixed(1)}%"></i></span>${amount(o.left)} of ${amount(b.bought)}</dd></div>
    </dl>
    <p class="tr-c-who"><span class="tr-c-icon" aria-hidden="true">${o.tier.icon}</span><span><b>${esc(shortAddress(address))}</b><br>${esc(o.tier.name)}: ${esc(tierRange(o.tier))} bought and sold<br>First trade here: ${first === undefined ? '…' : first === null ? 'n/a' : esc(age(first, Date.now())) + ' ago'}</span></p>
    <p class="tr-c-note">Values in ${money.unit()}. Click for every trade.</p>`;
  }
  function place() {
    if (!over) return;
    if (!over.isConnected) return hideCard(); // the table was painted again
    const r = (over.closest('td') ?? over).getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, vw = document.documentElement.clientWidth;
    const x = r.right + 12 + w <= vw - 8 ? r.right + 12 : Math.max(8, r.left - 12 - w), y = Math.max(8, Math.min(innerHeight - h - 8, r.top - 8));
    card.style.left = `${x.toFixed(0)}px`; card.style.top = `${y.toFixed(0)}px`;
  }
  function paint() {
    if (!over || card.hidden) return;
    const address = over.dataset['trader']!, b = data?.books.get(address);
    card.innerHTML = cardHtml(address); place();
    const oldest = b?.trades.at(-1)?.height;
    if (oldest !== undefined && !firstSeen.has(address) && !asking.has(address)) {
      asking.add(address);
      void engine.indexer.blockTimes([oldest]).then((t) => t.get(oldest) ?? null, () => null).then((ms) => {
        asking.delete(address); firstSeen.set(address, ms);
        if (over?.dataset['trader'] === address) paint();
      });
    }
  }
  function hideCard() { clearTimeout(timer); over = null; card.hidden = true; }
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = (e.target as Element).closest<HTMLElement>(':is(#trades, #leaders) [data-trader]');
    if (!t || t === over) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => { over = t; card.hidden = false; paint(); }, 120);
  });
  document.addEventListener('pointerout', (e) => {
    const t = (e.target as Element).closest(':is(#trades, #leaders) [data-trader]');
    if (t && !t.contains(e.relatedTarget as Node | null)) hideCard();
  });
  addEventListener('scroll', hideCard, { passive: true }); // the page moved under the pointer
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hideCard(); });
  document.addEventListener('click', hideCard, true);

  /* ---- Top traders: the accounts that made the most in this market, over a period ---- */
  const el = (id: string) => document.getElementById(id)!;
  const topBody = el('leaders'), topPanel = el('panel-top'), topNone = el('no-top'), topMore = el('top-more'), topSays = el('top-says');
  const spanButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-span]')];
  const topOrder = sortable(topBody.closest('table')!, () => top());
  const cuts = new Map<string, { height: number; at: number }>(), cutting = new Set<string>();
  let span = 'all', topAll = false;
  /** The first block of the period, or undefined while it is looked up. */
  function cutOf(s: string): number | undefined {
    const ms = SPANS[s]!;
    if (!ms) return 0;
    const c = cuts.get(s);
    if ((!c || Date.now() - c.at > CUT_AGAIN) && !cutting.has(s)) {
      cutting.add(s);
      void engine.indexer.latestHeight().then((latest) => engine.indexer.heightAt(Date.now() - ms, latest, ms * 0.01))
        .then((height) => { cuts.set(s, { height, at: Date.now() }); }, (e) => { console.warn('[DexVision] could not find where the period starts', e); })
        .finally(() => { cutting.delete(s); top(); });
    }
    return c?.height;
  }
  const nil = '<span class="nil">–</span>', n = (k: number) => `${count(k)} ${k === 1 ? 'trade' : 'trades'}`;
  function top() {
    if (topPanel.hidden) return;
    const q = market && toGnot(market), from = cutOf(span);
    const wait = (text: string) => { topBody.innerHTML = ''; topNone.hidden = false; topNone.textContent = text; topMore.hidden = true; topSays.textContent = ''; };
    if (!market || !data) return wait('Reading every trade of this market');
    if (q === null || q === undefined) return wait('This market has no price yet, so results cannot be compared.');
    if (from === undefined) return wait(cuts.has(span) ? 'Reading every trade of this market' : 'Finding where the period starts');
    const lines: Line[] = ranking(data.books, q, market.priceGnot, from).map((r, i) => ({ ...r, rank: i + 1 }));
    const sorted = sortBy(lines, topOrder, BY_LINE), shown = topAll ? sorted : sorted.slice(0, TOP);
    const won = lines.filter((r) => pnlOf(r.o) > 1e-9).length;
    topSays.textContent = lines.length ? `${count(lines.length)} ${lines.length === 1 ? 'trader' : 'traders'}, ${count(won)} in profit${data.partial ? '. The oldest trades could not be read.' : ''}` : '';
    topBody.innerHTML = shown.map((r) => {
      const b = r.book, o = r.o, t = figures(r.address)?.tier ?? o.tier, pnl = pnlOf(o);
      return `<tr><td class="l rank">#${r.rank}</td>
        <td class="l who"><span class="size" title="${esc(t.name)}: ${esc(tierRange(t))} bought and sold here">${t.icon}</span><button type="button" class="trader" data-trader="${esc(r.address)}" title="Trades of ${esc(r.address)}">${esc(shortAddress(r.address))}</button></td>
        <td>${b.buys ? `<b class="down">${money.text(o.spentGnot, 'amount')}</b><small>${amount(b.bought)} · ${n(b.buys)}</small>` : nil}</td>
        <td>${b.sells ? `<b class="up">${money.text(o.gotGnot, 'amount')}</b><small>${amount(b.sold)} · ${n(b.sells)}</small>` : nil}</td>
        <td class="pnl"><b class="${tone(pnl)}">${signed(pnl)}</b></td>
        <td>${o.left > 0 && o.leftGnot !== null ? `<b>${money.text(o.leftGnot, 'amount')}</b><small>${amount(o.left)} ${esc(symbol)}</small>` : nil}</td>
        <td>${count(b.buys + b.sells)}</td></tr>`;
    }).join('');
    topNone.hidden = lines.length > 0;
    topNone.textContent = span === 'all' ? 'No trades with a known signer in this market yet.' : 'No trades in this market in this period.';
    topMore.hidden = lines.length <= TOP; topMore.textContent = topAll ? 'Show fewer' : `Show all ${count(lines.length)}`;
  }
  for (const b of spanButtons) b.addEventListener('click', () => {
    span = b.dataset['span']!; topAll = false;
    for (const x of spanButtons) x.setAttribute('aria-pressed', String(x === b));
    top();
  });
  topMore.addEventListener('click', () => { topAll = !topAll; top(); });

  return {
    /** Follows the selected market. `moved`: it traded since the last look. */
    sync(m: MarketRow, moved: boolean) {
      market = m;
      queueMicrotask(() => { if (over && !over.isConnected) hideCard(); });
      if (m.key !== key) { key = m.key; data = null; topAll = false; void load(key); top(); }
      else if (moved && !busy && Date.now() - at > AGAIN) void load(key);
    },
    tier(address: string | undefined): Tier | null { return address ? figures(address)?.tier ?? null : null; },
    /** Paints the panel again, for a change of unit. */
    redraw() { if (open && dialog.open) void show(open); paint(); top(); },
    /** Paints the leaderboard, when its tab is opened. */
    top,
  };
}
