# Token branding on DexVision

A token team can have its logo, a header image and its links shown on DexVision. This is a listing on
our website only: nothing is written to gno.land, and other apps do not see it. (The `tokeninfo` realm is
the free, on-chain profile; this is separate.)

Where it shows:

- **Token page:** at the top of the summary card, the logo and the name, then the pair and its market, the header image and the links. The first two links are buttons; when there are more than three, the rest open from an arrow beside them.
- **Home page:** the logo next to the symbol in the token list and in the "24H top gainers" strip.

## Price and payment (on the Onyx testnet, for now)

A listing costs **500 DXV**, paid on the Onyx testnet to the address that deployed DXV:
`g1zascal5l8qyq6a3nsxgh3mms8s39t74yy0fchh`. It includes:

- the logo, header image and links on DexVision (this page's steps), and
- publishing the token's on-chain `tokeninfo` profile (description, logo, website, X, Telegram, Discord, GitHub). For that, the token's owner first adds the address above as an editor: `AddEditor(<token path>, g1zascal…fchh)` in `gno.land/r/g1zascal5l8qyq6a3nsxgh3mms8s39t74yy0fchh/tokeninfo/v1`. They can take it back with `RemoveEditor`. `tokeninfo` is live on both Onyx and mainnet (`gnoland-1`), so the owner adds the editor on the chain where the token lives.

Teams can still publish their own `tokeninfo` profile for free, signing with Adena from the token page; the 500 DXV buys the DexVision listing and the service of doing both.

Token pages without a listing show this offer and a "Contact us on X" button (@dexvisionpro).

### Checking a payment by hand

1. Ask for the transaction hash.
2. Open it on gnoscan for Onyx: `https://gnoscan.io/transactions/details?txhash=<hash>&chainId=onyx-1` (the hash in base64 has to be URL-encoded: `+` as `%2B`, `/` as `%2F`, `=` as `%3D`).
3. Check that it is a `Transfer` of the DXV token (`gno.land/r/g1zascal5l8qyq6a3nsxgh3mms8s39t74yy0fchh/dxv`) **to** `g1zascal5l8qyq6a3nsxgh3mms8s39t74yy0fchh`, for at least **500 DXV** (500000000 in its smallest unit, DXV has 6 decimals), and that it succeeded.
4. Check that the same hash was not used for another listing before (keep a note of each hash and token).
5. Check the logo, image and links yourself (no phishing), then follow "Adding a token" below and, if they added you as an editor, publish their profile from the token page with Adena (account `dexvision-onyx`).

DXV can be claimed for free from its faucet (1,000 a day), so on the testnet this is a working demo of the flow rather than real income. Real payments would move to mainnet, for example in GNOT.

## Adding a token

1. Put the images in `web/frontend/public/brands/`, named after the token, for example `gns-logo.png` and `gns-banner.jpg`.
   - Logo: square, 256×256 to 512×512, PNG, JPG, WebP or SVG.
   - Header: 3:1, ideally 1500×500, JPG or WebP, under 300 KB. It is shown whole, cropped to 3:1 from the centre, with nothing drawn over it, so it can carry the team's own text.
2. Add the token to `web/frontend/public/data/brands.json`, under the chain it trades on (`mainnet` or `onyx`). The key is the token's full path, as in its page address with `gno.land` in front:

   ```json
   "gno.land/r/gnoswap/gns.GNS": {
     "name": "Gnoswap",
     "logo": "/brands/gns-logo.png",
     "banner": "/brands/gns-banner.jpg",
     "links": [
       { "label": "Website", "url": "https://gnoswap.io" },
       { "label": "X", "url": "https://x.com/gnoswap" }
     ]
   }
   ```

   Every field is optional. `name` is the token's name as the team writes it, up to 40 characters; without it the card shows the symbol. A name alone does not make a listing: it needs a logo, a header or a link. Links must be `https`, at most 8, with labels of up to 24 characters. Images can also be full `https` addresses, but a file in `public/brands/` cannot disappear or change behind our back.
3. Run `npm run build` in `web/frontend` and push `main`. The site deploys itself in under a minute.

Anything that does not fit these rules is left out without breaking the page, so check the token page after
deploying. To remove a listing, delete its entry and its images.

Check the links yourself before listing them: they appear on our site, so a phishing link would be on us.
