# Swatch preview

Renders `sw-colour-stage.liquid` (your file, unmodified) with sample products into a static page.

    npm start                      # serves dist/ at http://localhost:4300  (no install needed)
    npm install && npm run build   # rebuild dist/ from the .liquid file
    node build.js export.json      # preview real settings exported from ../swatch-cms

`dist/` is plain static HTML + SVG, so it can also be dropped on any static host (GitHub Pages, Vercel, Netlify).
It has no Shopify behind it: a tiny in-memory cart answers Add to bag, and the five jackets are drawn placeholders.
