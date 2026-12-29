# East Sussex Plastering website

A fast static website: 32 pages covering 8 services, 13 areas and 4 guides.

## Before it goes live
Fill in `site.config.json`: `url`, `phone` and `email`. Until all three are set, the site shows a "Draft" bar and tells Google to stay away. Optional: `formEndpoint` (a form service address, so enquiries arrive without the customer's email app), `googleBusinessProfile` and `socialLinks`.

## Commands
- `npm run build` makes the site in `dist/` (nothing to install)
- `npm run check` looks for broken links, bad titles, copied area pages and search-data mistakes

## Where things are
- `src/services.mjs`, `src/areas.mjs`, `src/guides.mjs`: the words on each page
- `src/style.css`, `src/site.js`: look and behaviour
- `build.mjs`: page layouts, search data (JSON-LD), `sitemap.xml`, `robots.txt`, `llms.txt`
- `tools/textures.py`: generates the wall textures. They are illustrations, not photos of finished jobs.

Fonts: Young Serif and Hanken Grotesk, SIL Open Font License (`static/fonts/LICENSE.txt`).
