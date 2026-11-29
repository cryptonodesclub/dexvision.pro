# Search engines

Google indexes the home page and one page per token. Both are listed in `/sitemap.xml`, and `/robots.txt` points to it.

## Token pages

Each token in [src/data/indexed.json](src/data/indexed.json) gets a page built ahead of time at `/token/r/…/` (with the trailing slash), with its own title, description and canonical address. A token listed under `mainnet` opens on mainnet for a first-time visitor; under `onyx`, on the testnet. A token on both chains goes under `mainnet`.

Any other token still opens, through the 404 page, but search engines do not index it: GitHub Pages answers it with status 404, and the page says `noindex`.

When new tokens start trading, add their full paths (`gno.land/r/…/name.SYMBOL`) to `indexed.json`, then run `npm run build` and push `main`. A token's name in `public/data/brands.json` (`"name"`) goes into its title.

## After deploying

- Google Search Console: submit `https://dexvision.pro/sitemap.xml` once; it is read again on its own.
- To check a page: Search Console → URL inspection → paste the address → "Test live URL".
