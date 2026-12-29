# East Sussex Plastering website

A fast static website: 36 pages covering 8 services, 13 areas and 8 guides.

## Before it goes live
Fill in `site.config.json`: `url`, `phone` and `email`. Then check every figure in `src/prices.json` (they are starting figures from published UK guides, not your prices) and set `pricesApproved` to `true`. Until all four are done, the site shows a "Draft" bar and tells Google to stay away. Optional: `formEndpoint` (a form service address, so enquiries arrive without the customer's email app), `googleBusinessProfile` and `socialLinks`. `town`, `postcode` and `openingHours` are read by Google and should match your Google Business Profile. Hours look like `[{"days":["Monday","Tuesday"],"opens":"08:00","closes":"17:00"}]`.

## Commands
- `npm run build` makes the site in `dist/` (nothing to install)
- `npm run check` looks for broken links, bad titles, copied area pages and search-data mistakes

- `npm run tell-bing` tells Bing about every page (run it after each upload to the live site; Google reads `sitemap.xml` through Search Console)

## Where things are
- `src/services.mjs`, `src/areas.mjs`, `src/guides.mjs`: the words on each page
- `src/extras.mjs`: the numbered steps on service pages and guides, and the outside sources they link to
- `src/prices.json`: every rate and size behind the price guide
- `src/costs.mjs`: turns those rates into the price tables on service pages and guides
- `src/quote.mjs`, `src/quote.js`: the price guide form
- `src/style.css`, `src/site.js`: look and behaviour
- `build.mjs`: page layouts, search data (JSON-LD), `sitemap.xml`, `robots.txt`, `llms.txt`
- `tools/film/`: Blender scripts that make the scrolling house film, and `pack.py`, which shrinks the frames for the web.
- `tools/photos.py`, `tools/before.py`: crop the stock photos and make the two "before" pictures. The numbers in them are the photo numbers on pexels.com (Pexels licence). Replace these with photos of real jobs when there are some.
- `tools/artex.py`: makes the half-skimmed Artex ceiling. The Artex photo is CC BY-SA 3.0, so the credit in the footer has to stay while that picture is used. The plasterer photo is public domain.

Font: Trowel Sans, a cut-down copy of Mona Sans made by `tools/font.py`, SIL Open Font License (`static/fonts/LICENSE.txt`).
