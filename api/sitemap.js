// /sitemap.xml — every page Google should know about, always up to date.
const SEO = require('../seo.js');
const { get, allProducts } = require('./_shop.js');

const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

module.exports = async (req, res) => {
    try {
        const [products, categories] = await Promise.all([allProducts(), get('categories?select=*')]);
        const used = new Set(products.map(p => p.category));
        const url = (path, image) => `<url><loc>${x(SEO.SITE + path)}</loc>${image ? `<image:image><image:loc>${x(image)}</image:loc></image:image>` : ''}</url>`;
        const body = [
            url('/'), url('/products'),
            ...categories.filter(c => c.id !== 'all' && used.has(c.id)).map(c => url(SEO.categoryPath(c))),
            ...SEO.TOPICS.filter(t => SEO.topicProducts(t, products, categories).length).map(t => url(SEO.topicPath(t))),
            ...products.map(p => url(SEO.productPath(p), SEO.images(p)[0])),
            url('/privacy.html')
        ];
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
        res.statusCode = 200;
        res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body.join('\n')}\n</urlset>`);
    } catch (err) {
        console.error('sitemap:', err);
        res.statusCode = 503;
        res.setHeader('Retry-After', '600');
        res.end('Temporarily unavailable');
    }
};
