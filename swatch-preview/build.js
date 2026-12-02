// Renders sw-colour-stage.liquid (untouched) with sample Shopify data into dist/.
// Optional: node build.js path/to/export.json  (a swatch-cms export) to preview real CMS settings.
const { Liquid, Tag } = require('liquidjs');
const fs = require('fs');

const jackets = [
  { name: 'Tangerine', bg: '#f08a24', body: '#fde7d0', mid: '#f3c79a', deep: '#d9985f' },
  { name: 'Berry', bg: '#d9434e', body: '#f9d6d8', mid: '#eaa4aa', deep: '#c77077' },
  { name: 'Cobalt', bg: '#2f5bea', body: '#d9e2fb', mid: '#a9bcf2', deep: '#7189d0' },
  { name: 'Plum', bg: '#7a3e9d', body: '#ead9f3', mid: '#c4a0d7', deep: '#9a73b3' },
  { name: 'Butter', bg: '#f0dfa8', body: '#fffbee', mid: '#efe0b0', deep: '#cdbb84', dark: true },
];

// Cut-out puffer jacket on a transparent square, shaded, front and back.
function jacketSvg(c, back) {
  const rows = [330, 430, 530, 630, 730, 830, 930, 1020];
  const baffles = rows.map((y) =>
    `<path d="M366 ${y} Q600 ${y + 44} 834 ${y}" fill="none" stroke="url(#sh)" stroke-width="12" stroke-linecap="round"/>
     <path d="M366 ${y + 12} Q600 ${y + 56} 834 ${y + 12}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200">
<defs>
 <linearGradient id="b" x1="0" x2="1"><stop offset="0" stop-color="${c.mid}"/><stop offset=".35" stop-color="${c.body}"/><stop offset=".7" stop-color="${c.body}"/><stop offset="1" stop-color="${c.mid}"/></linearGradient>
 <linearGradient id="s" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${c.body}"/><stop offset="1" stop-color="${c.mid}"/></linearGradient>
 <linearGradient id="sh" x1="0" x2="1"><stop offset="0" stop-color="${c.deep}"/><stop offset=".5" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.deep}"/></linearGradient>
 <radialGradient id="h" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="${c.body}"/><stop offset="1" stop-color="${c.deep}"/></radialGradient>
</defs>
<path d="M372 262 L520 196 Q600 232 680 196 L828 262 L1088 790 Q1100 820 1072 832 L944 886 Q926 892 920 874 L842 600 L834 1058 Q600 1112 366 1058 L358 600 L280 874 Q274 892 256 886 L128 832 Q100 820 112 790 Z" fill="url(#b)" stroke="${c.deep}" stroke-opacity=".5" stroke-width="3"/>
<path d="M372 262 L128 810 L256 866 L358 620 Z" fill="url(#s)" opacity=".55"/>
<path d="M828 262 L1072 810 L944 866 L842 620 Z" fill="url(#s)" opacity=".55"/>
${baffles}
<path d="M112 792 L256 856 L270 900 L116 836 Z" fill="${c.deep}" opacity=".85"/><path d="M1088 792 L944 856 L930 900 L1084 836 Z" fill="${c.deep}" opacity=".85"/>
<path d="M512 196 Q600 330 688 196 L742 126 Q600 40 458 126 Z" fill="${back ? 'url(#h)' : 'url(#s)'}" stroke="${c.deep}" stroke-opacity=".5" stroke-width="3"/>
${back ? `<path d="M600 232 L600 1080" stroke="${c.deep}" stroke-opacity=".35" stroke-width="6"/>`
       : `<path d="M600 262 L600 1085" stroke="${c.deep}" stroke-width="10"/><rect x="580" y="262" width="40" height="64" rx="10" fill="#2a2a2a"/>
          <path d="M416 800 L504 806 L498 940 L412 930 Z" fill="none" stroke="${c.deep}" stroke-width="7"/><path d="M784 800 L696 806 L702 940 L788 930 Z" fill="none" stroke="${c.deep}" stroke-width="7"/>`}
</svg>`;
}

const engine = new Liquid({ strictVariables: false, strictFilters: false, globals: { blank: '' } });
const wrapTag = (name, wrap) => engine.registerTag(name, class extends Tag {
  constructor(token, remain, liquid) {
    super(token, remain, liquid); this.tpls = [];
    const s = liquid.parser.parseStream(remain);
    s.on('template', (t) => this.tpls.push(t)).on('tag:end' + name, () => s.stop()).on('end', () => { throw new Error(name + ' not closed'); });
    s.start();
  }
  *render(ctx, emitter) { emitter.write(wrap(yield this.liquid.renderer.renderTemplates(this.tpls, ctx))); }
});
wrapTag('style', (o) => `<style>${o}</style>`);
wrapTag('stylesheet', (o) => `<style>${o}</style>`);
wrapTag('javascript', (o) => `<script>${o}</script>`);
wrapTag('schema', () => '');
wrapTag('form', (o) => `<form method="post" action="/cart/add" class="sws-form">${o}</form>`);

const kw = (a) => Object.fromEntries(a.filter(Array.isArray));
engine.registerFilter('font_face', () => '');
engine.registerFilter('font_modify', (v) => v);
engine.registerFilter('image_url', (v) => v.src);
engine.registerFilter('image_tag', (src, ...a) => { const o = kw(a); return `<img src="${src}" class="${o.class || ''}" alt="${o.alt || ''}" loading="eager" draggable="false">`; });
engine.registerFilter('money', (c) => '$' + (c / 100).toFixed(2));
engine.registerFilter('placeholder_svg_tag', () => '');
engine.registerFilter('t', () => 'Sample product');

fs.mkdirSync('dist', { recursive: true });
jackets.forEach((c, i) => { fs.writeFileSync(`dist/jacket-${i}-front.svg`, jacketSvg(c, false)); fs.writeFileSync(`dist/jacket-${i}-back.svg`, jacketSvg(c, true)); });

const product = (c, i) => {
  const p = {
    title: `${c.name} Puffer Jacket`, url: '#', available: true, has_only_default_variant: false, options: ['Size'],
    featured_image: { src: `jacket-${i}-front.svg`, alt: `${c.name} puffer jacket, front` },
    images: [{ src: `jacket-${i}-front.svg` }, { src: `jacket-${i}-back.svg` }],
    variants: ['XS', 'S', 'M', 'L', 'XL'].map((s, k) => ({ id: 1000 * (i + 1) + k, title: s, price: 18900, compare_at_price: 23000, available: s !== 'XL' })),
  };
  p.selected_or_first_available_variant = p.variants[0];
  return p;
};

let settings = {
  heading: 'The colour drop', eyebrow: 'Five colours. One jacket.', height: 100, header_space: 0, autoplay: 5, word_speed: 30, lean: 10,
  after_add: 'stay', cart_count_selector: '', turn_label: 'Turn it around', add_label: 'Add to bag', added_label: 'Added',
  toast_text: 'Added to your bag', toast_link: 'View bag', sold_out: 'Sold out', pick_label: 'Colours', prev_label: 'Previous colour',
  next_label: 'Next colour', qty_label: 'Quantity', less_label: 'One less', more_label: 'One more',
};
let blocks = jackets.map((c) => ({ color: c.bg, dark_text: !!c.dark, word: c.name, note: 'Recycled down fill' }));

if (process.argv[2]) { // a swatch-cms export
  const x = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  settings = { ...settings, ...Object.fromEntries(Object.entries(x.settings).filter(([, v]) => v !== '')) };
  blocks = x.block_order.map((id) => x.blocks[id].settings);
}
const fonts = { heading_font: { family: "'DM Sans'", fallback_families: 'sans-serif', weight: 500 }, body_font: { family: "'DM Sans'", fallback_families: 'sans-serif', weight: 400 } };

(async () => {
  const html = await engine.parseAndRender(fs.readFileSync('sw-colour-stage.liquid', 'utf8'), {
    section: { id: 'preview', settings: { ...settings, ...fonts }, blocks: blocks.map((b, i) => ({ shopify_attributes: '', settings: { ...b, product: product(jackets[i % jackets.length], i % jackets.length) } })) },
    shop: { money_format: '${{amount}}' }, routes: { cart_add_url: '/cart/add', cart_url: '/cart' },
  });
  // the page has no Shopify behind it, so a tiny in-memory cart answers the section's two calls
  const mockCart = `<script>(function(){var n=0,f=window.fetch;window.fetch=function(u,o){u=String(u);
    if(u.indexOf('/cart/add.js')>-1){n+=JSON.parse(o.body).items[0].quantity;return Promise.resolve(new Response('{"ok":true}',{status:200,headers:{'Content-Type':'application/json'}}))}
    if(u.indexOf('/cart.js')>-1)return Promise.resolve(new Response(JSON.stringify({item_count:n}),{status:200,headers:{'Content-Type':'application/json'}}));
    return f.apply(this,arguments)}})()</script>`;
  fs.writeFileSync('dist/index.html', `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SW Colour stage · preview</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet">
<style>body{margin:0;background:#111;font-family:'DM Sans',system-ui,sans-serif}.note{color:#9a9a9a;font-size:13px;padding:28px;text-align:center}</style>
<body>${mockCart}${html}<p class="note">Preview with sample products. The section above is <code>sw-colour-stage.liquid</code>, unmodified.</p></body></html>`);
  console.log('built dist/index.html');
})();
