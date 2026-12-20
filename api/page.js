// Product, category and popular-search pages.
// Sends the normal shop page with that page's title, details and content already filled in,
// so Google (and WhatsApp previews) can read it. The shop then takes over in the browser.
const SEO = require('../seo.js');
const { read, get, allProducts, FIELDS } = require('./_shop.js');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const safeImg = u => (/^https:\/\//i.test(String(u)) ? String(u) : '');

function head(meta, data) {
    const url = SEO.SITE + meta.path;
    const img = safeImg(meta.image) || `${SEO.SITE}/icons/icon-512x512.png`;
    return `<title>${esc(meta.title)}</title>
    <meta name="description" content="${esc(meta.description)}">
    <link rel="canonical" href="${esc(url)}">
    <meta property="og:type" content="website"><meta property="og:site_name" content="Patel Stores">
    <meta property="og:title" content="${esc(meta.title)}"><meta property="og:description" content="${esc(meta.description)}">
    <meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}">
    ${data.map(json).join('\n    ')}`;
}

const crumbs = list => ({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: list.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SEO.SITE + path }))
});
const crumbLinks = list => `<p class="crumbs">${list.map(([n, p]) => `<a href="${esc(p)}">${esc(n)}</a>`).join(' / ')}</p>`;

const card = (p, i) => {
    const img = safeImg(SEO.images(p)[0]);
    const name = SEO.tidyName(p.name);
    return `<article class="pc"><a class="pc-link" href="${esc(SEO.productPath(p))}"><span class="pc-img">${img && i < 24 ? `<img src="${esc(img)}" alt="${esc(name)}" loading="lazy">` : ''}</span><span class="pc-name">${esc(name)}</span></a><div class="pc-foot"><span class="pc-price">${esc(SEO.rwf(p.price))}</span></div></article>`;
};
const listHtml = (title, text, trail, items) => `<div class="wrap ssr">${crumbLinks(trail)}<h1>${esc(title)}</h1><p>${esc(text)}</p><div class="grid">${items.map(card).join('')}</div></div>`;

async function build(type, key) {
    if (type === 'product') {
        const id = SEO.parsePath(`/product/${key}`)?.key;
        if (!id) return null;
        const [p] = await get(`products?select=${FIELDS}&id=gte.${id}-0000-0000-0000-000000000000&id=lte.${id}-ffff-ffff-ffff-ffffffffffff&limit=1`);
        if (!p) return null;
        const [categories, similar] = await Promise.all([
            get('categories?select=*'),
            get(`products?select=${FIELDS}&category=eq.${encodeURIComponent(p.category)}&id=neq.${p.id}&available=is.true&order=created_at.desc&limit=12`)
        ]);
        const cat = categories.find(c => c.id === p.category);
        const meta = SEO.productMeta(p);
        const name = SEO.tidyName(p.name);
        const imgs = SEO.images(p).map(safeImg).filter(Boolean);
        const trail = [['Home', '/'], ...(cat ? [[SEO.categoryLabel(cat), SEO.categoryPath(cat)]] : []), [name, meta.path]];
        const product = {
            '@context': 'https://schema.org', '@type': 'Product', name, description: meta.description, sku: p.id,
            ...(imgs.length ? { image: imgs } : {}), ...(cat ? { category: SEO.categoryLabel(cat) } : {}),
            offers: {
                '@type': 'Offer', url: SEO.SITE + meta.path, price: String(Number(p.price) || 0), priceCurrency: 'RWF',
                availability: `https://schema.org/${SEO.inStock(p) ? 'InStock' : 'OutOfStock'}`,
                itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: 'Patel Stores' }
            }
        };
        return {
            meta, data: [product, crumbs(trail)],
            html: `<div class="wrap ssr">${crumbLinks(trail.slice(0, -1))}<div class="pd"><div class="pd-media"><div class="pd-main">${imgs[0] ? `<img src="${esc(imgs[0])}" alt="${esc(name)}">` : ''}</div></div>
                <div class="pd-info"><h1>${esc(name)}</h1><p class="pd-price">${esc(SEO.rwf(p.price))}</p><p class="stock stock-${SEO.inStock(p) ? 'in">In stock' : 'off">Out of stock'}</p><p>${esc(meta.description)}</p></div></div>
                ${similar.length ? `<h2>More in ${esc(SEO.categoryLabel(cat))}</h2><div class="grid">${similar.map(card).join('')}</div>` : ''}</div>`
        };
    }

    const categories = (await get('categories?select=*')).filter(c => c.id !== 'all');
    if (type === 'all') {
        const trail = [['Home', '/'], ['All products', '/products']];
        const link = (href, name) => `<li><a href="${esc(href)}">${esc(name)}</a></li>`;
        return { meta: SEO.ALL, data: [crumbs(trail)], html: `<div class="wrap ssr"><h1>All products</h1><p>${esc(SEO.ALL.description)}</p><ul>${categories.map(c => link(SEO.categoryPath(c), SEO.categoryLabel(c))).join('')}${SEO.TOPICS.map(t => link(SEO.topicPath(t), t.name)).join('')}</ul></div>` };
    }

    let label, items, path, aka = '';
    if (type === 'category') {
        const cat = categories.find(c => SEO.categorySlug(c) === key);
        if (!cat) return null;
        items = await allProducts(`&category=eq.${encodeURIComponent(cat.id)}`);
        label = SEO.categoryLabel(cat); path = SEO.categoryPath(cat);
    } else {
        const topic = SEO.TOPICS.find(t => t.slug === key);
        if (!topic) return null;
        items = SEO.topicProducts(topic, await allProducts(), categories);
        label = topic.name; path = SEO.topicPath(topic); aka = topic.aka;
    }
    if (!items.length) return null;
    const meta = SEO.listMeta(label, items, path, aka);
    const trail = [['Home', '/'], [label, path]];
    const list = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items.slice(0, 50).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SEO.SITE + SEO.productPath(p) })) };
    return { meta, data: [crumbs(trail), list], html: listHtml(`${label}${aka ? ` (${aka})` : ''} in Kigali`, meta.description, trail.slice(0, 1), items) };
}

module.exports = async (req, res) => {
    // Vercel passes type and key from vercel.json; fall back to reading the address itself
    const url = new URL(req.url, SEO.SITE);
    const hit = SEO.parsePath(url.pathname);
    const type = url.searchParams.get('type') || req.query?.type || hit?.type;
    const key = url.searchParams.get('key') || req.query?.key || (hit?.type === 'product' ? url.pathname.split('/')[2] : hit?.key) || '';
    let html = read('index.html');
    let page = null;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    try {
        page = type ? await build(String(type), String(key).toLowerCase()) : null;
    } catch (err) {
        // Product data unreachable: ask Google to come back later; shoppers still get the normal shop page
        console.error('page:', err);
        res.statusCode = 503;
        res.setHeader('Retry-After', '600');
        res.setHeader('Cache-Control', 'no-store');
        return res.end(html);
    }
    if (!page) {
        res.statusCode = 404;
        res.setHeader('Cache-Control', 'public, s-maxage=300');
        return res.end(html.replace('<!--seo-->', '<!--seo--><meta name="robots" content="noindex">'));
    }
    html = html
        .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, () => head(page.meta, page.data))
        .replace(/(<main id="page-container"[^>]*)>[\s\S]*?<\/main>/, (m, tag) => `${tag} data-ssr="1">${page.html}</main>`);
    res.statusCode = 200;
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.end(html);
};
