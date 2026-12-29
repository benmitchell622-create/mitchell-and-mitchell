# East Sussex Plastering website

A fast static website: 32 pages covering 8 services, 13 areas and 4 guides.

## Before it goes live
Fill in `site.config.json`: `url`, `phone` and `email`. Then check every figure in `src/prices.json` (they are starting figures from published UK guides, not your prices) and set `pricesApproved` to `true`. Until all four are done, the site shows a "Draft" bar and tells Google to stay away. Optional: `formEndpoint` (a form service address, so enquiries arrive without the customer's email app), `googleBusinessProfile` and `socialLinks`.

## Commands
- `npm run build` makes the site in `dist/` (nothing to install)
- `npm run check` looks for broken links, bad titles, copied area pages and search-data mistakes

## Where things are
- `src/services.mjs`, `src/areas.mjs`, `src/guides.mjs`: the words on each page
- `src/prices.json`: every rate and size behind the price guide
- `src/quote.mjs`, `src/quote.js`: the price guide form
- `src/style.css`, `src/site.js`: look and behaviour
- `build.mjs`: page layouts, search data (JSON-LD), `sitemap.xml`, `robots.txt`, `llms.txt`
- `tools/film/`: Blender scripts that make the scrolling film and every picture (`house.py`, `room.py`), and `pack.py`, which shrinks them for the web. They are computer-made illustrations, not photos of finished jobs.

Fonts: Libre Caslon Condensed and Hanken Grotesk, SIL Open Font License (`static/fonts/LICENSE.txt`).
