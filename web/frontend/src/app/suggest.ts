import { matchTokens, type Row } from '../core/overview.ts';
import type { Brands } from '../core/brands.ts';
import { esc, pct } from './format.ts';
import { shortRealm, tokenUrl } from './links.ts';
import type { Money } from './money.ts';
import { tone } from './spectrum.ts';

/**
 * A list under the search box with the tokens that match what is typed, so the right one is picked with a
 * click (or the arrows and Enter) instead of guessed from a path. `rows` gives the tokens to search; it may
 * wait for them the first time.
 */
export function suggest(q: HTMLInputElement, rows: () => Promise<readonly Row[]>, money: Money, brands: Promise<Brands>) {
  const list = document.createElement('ul');
  list.id = 'q-list'; list.className = 'q-list'; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Matching tokens'); list.hidden = true;
  q.after(list);
  q.setAttribute('role', 'combobox'); q.setAttribute('aria-controls', list.id); q.setAttribute('aria-expanded', 'false'); q.setAttribute('aria-autocomplete', 'list');
  let found: Row[] = [], at = -1, logos: Brands = new Map(), asked = 0;
  void brands.then((b) => { logos = b; if (!list.hidden) paint(); });

  const close = () => { list.hidden = true; at = -1; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); };
  function paint() {
    if (!found.length) { close(); return; }
    list.innerHTML = found.map((r, i) => {
      const logo = logos.get(r.token.path)?.logo, sym = esc(r.token.symbol);
      return `<li role="option" id="q-opt-${i}" aria-selected="${i === at}"><a href="${esc(tokenUrl(r.token.path))}" tabindex="-1">`
        + (logo ? `<img src="${esc(logo)}" alt="" width="26" height="26" decoding="async" />` : `<i aria-hidden="true">${esc(r.token.symbol.slice(0, 1))}</i>`)
        + `<span class="q-name"><b>${sym}</b><small>${esc(shortRealm(r.token.realm))} · ${esc(r.venue)}</small></span>`
        + `<span class="q-num"><b>${esc(money.text(r.price, 'price'))}</b>${r.change === null ? '' : `<small class="${tone(r.change)}">${pct(r.change)}</small>`}</span></a></li>`;
    }).join('');
    list.hidden = false; q.setAttribute('aria-expanded', 'true');
    if (at >= 0) q.setAttribute('aria-activedescendant', `q-opt-${at}`); else q.removeAttribute('aria-activedescendant');
  }
  async function update() {
    const want = q.value, n = ++asked;
    if (!want.trim()) { found = []; close(); return; }
    const all = await rows();
    if (n !== asked) return; // a newer keystroke already answered
    found = matchTokens(all, want); at = -1; paint();
  }
  const move = (by: number) => { if (!found.length) return; at = (at + by + found.length) % found.length; paint(); list.children[at]?.scrollIntoView({ block: 'nearest' }); };

  q.addEventListener('input', () => void update());
  q.addEventListener('focus', () => { if (q.value.trim()) void update(); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) void update(); else move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') close();
  });
  // pointerdown keeps the input from losing focus before the click lands
  list.addEventListener('pointerdown', (e) => e.preventDefault());
  document.addEventListener('pointerdown', (e) => { if (!list.hidden && e.target !== q && !list.contains(e.target as Node)) close(); });
  money.watch(() => { if (!list.hidden) paint(); });

  return {
    /** The token Enter should open: the one picked with the arrows, else the best match. */
    chosen: (): Row | null => found[at >= 0 ? at : 0] ?? null,
    close,
  };
}
