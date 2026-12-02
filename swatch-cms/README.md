# Swatch CMS

Standalone, metadata-driven, multi-site CMS on SQLite for the SWATCH Shopify sections.
Not part of the Aurelia app in the parent folder; it has its own `package.json` and can be moved out.
Zero dependencies: Node >= 22.5 (built-in `node:sqlite`).

## Run
    npm start          # http://localhost:4000  (admin UI + JSON API)
    npm test
    ADMIN_TOKEN=secret npm start   # require "Authorization: Bearer secret" on writes

## How it is metadata-driven
`seeds/*.json` describe a section type: its settings and block fields (copied from the Liquid `{% schema %}`).
They load into the `section_types` table. The admin form, validation and defaults are all generated from
that metadata. To add Feature scroll, Colour split or Colour index, drop one more JSON file in `seeds/`.
No UI or API code changes.

## Tables
`section_types` (metadata) · `sites` (tenants) · `sections` (instances + settings JSON) · `section_blocks` (colourways)

## API
- `GET /api/section-types`, `GET|POST /api/sites`
- `GET|POST /api/sections`, `GET|PUT|DELETE /api/sections/:id`
- `GET /api/sections/:id/export`: the section in Shopify theme-JSON shape.

## Getting content into Shopify
A Liquid section cannot call an external API while rendering. Use the export output:
paste it into the section entry of `templates/index.json` (or any template JSON) and push with
`shopify theme push`. The `sw-colour-stage.liquid` file stays exactly as shipped. Only its settings change.
Product fields hold the Shopify product *handle*; map handle to product in the template if needed.
