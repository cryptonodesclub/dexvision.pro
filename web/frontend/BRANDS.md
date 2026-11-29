# Token branding on DexVision

A token team can have its logo, a header image and its links shown on DexVision. This is a listing on
our website only: nothing is written to gno.land, and other apps do not see it. (The `tokeninfo` realm is
the free, on-chain profile; this is separate.)

Where it shows:

- **Token page:** at the top of the summary card, the logo and the name, then the pair and its market, the header image and the links. The first two links are buttons; when there are more than three, the rest open from an arrow beside them.
- **Home page:** the logo next to the symbol in the token list and in the "24H top gainers" strip.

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
