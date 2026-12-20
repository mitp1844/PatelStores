/* ═══════════════════════════════════════════
   PATEL STORES — Web addresses and search details
   Used by the shop in the browser and by /api on the server,
   so both always agree on links, titles and descriptions.
   ═══════════════════════════════════════════ */
const SEO = (() => {
    const SITE = 'https://www.patelstoresrw.com';

    /** Short, tidy category names. Stored names are not changed, so admin is unaffected. */
    const CATEGORY_LABELS = {
        'TEA,COFFEE,DRINKING CHOCOLATE,COCOA POWDER,CREAMS': 'Tea & Coffee',
        'INDIAN BEANS AND PULSE,PROTIN BEANS': 'Indian Beans & Pulses',
        'CLEANING & TOILETRY ITEMS': 'Cleaning & Toiletries',
        "WINE 'S & CHAMPAGNES": 'Wine & Champagne',
        'POOJA,PRAYER ,SPIRITUAL,FASTIVAL ,DECORATION ITEMS': 'Pooja & Festival',
        'RANGOLI & HOLI FASTIVALS COLOURS': 'Rangoli & Holi Colours',
        'BEER,RUM,WHISKEY,VODKA,GIN & ALCOHOLIC FLAVOUR BEVERAGES': 'Beer & Spirits',
        'INDIAN DRY FRUITS, NUTS AND SEEDS': 'Dry Fruits & Nuts',
        'INDIAN FLOUR, ATTA (WHOLE WHEAT, BAKING,CAKE FLOUR,MAIZE,CASAVA, ETC....)': 'Flour & Atta',
        'INDIAN LENTILS AND RICE': 'Lentils & Rice',
        'SWEETS, CHOCOLATE & CANDY': 'Sweets & Chocolate',
        'SAUCE,SEASONING,KETCHUP,MAYONISE,VINEGAR,FLAVORED WATER,JAM,CHILLI SAUCE': 'Sauces & Jams',
        'OIL,COOKING OIL,SUNFLOWER,OLIVE,AVOCODO,PUMPKIN,PALMOLIVE ,COCONUT ETC....': 'Cooking Oil'
    };
    function categoryLabel(cat) {
        if (!cat) return '';
        const raw = String(cat.name ?? '').replace(/\s+/g, ' ').trim();
        const mapped = CATEGORY_LABELS[raw.toUpperCase()];
        if (mapped) return mapped;
        return raw === raw.toUpperCase() ? raw.toLowerCase().replace(/(^|[\s&,(])([a-z])/g, (m, a, b) => a + b.toUpperCase()) : raw;
    }

    /**
     * Pages for things people search for. Add a line to add a page:
     * address, title, other names (shown on the page), words to match in product names,
     * and optionally the categories to look in (tidy names).
     */
    const TOPICS = [
        { slug: 'turmeric-powder', name: 'Turmeric Powder', aka: 'haldi', match: /turmeric.*powder|haldi powder/i },
        { slug: 'chilli-powder', name: 'Chilli Powder', aka: 'mirch', match: /chill?i powder|mirch/i },
        { slug: 'cumin', name: 'Cumin', aka: 'jeera', match: /cumin|jeera/i, only: ['Indian Spices'] },
        { slug: 'coriander', name: 'Coriander', aka: 'dhaniya', match: /cori[ae]nder|dhaniya/i, only: ['Indian Spices'] },
        { slug: 'cinnamon', name: 'Cinnamon', aka: 'dalchini', match: /cinnamon/i, only: ['Indian Spices'] },
        { slug: 'black-pepper', name: 'Black Pepper', aka: 'kali mirch', match: /black pepper/i, only: ['Indian Spices'] },
        { slug: 'masala', name: 'Masala and Spice Mixes', aka: '', match: /masala/i, only: ['Indian Spices'] },
        { slug: 'atta-flour', name: 'Atta and Indian Flour', aka: '', match: /\batta\b|besan|gram flour/i },
        { slug: 'dal-lentils', name: 'Dal and Lentils', aka: '', match: /\b(dal|daal|lentils?)\b/i, only: ['Lentils & Rice', 'Indian Beans & Pulses'] },
        { slug: 'ghee', name: 'Ghee', aka: '', match: /\bghee\b/i },
        { slug: 'olive-oil', name: 'Olive Oil', aka: '', match: /olive oil/i, only: ['Cooking Oil'] },
        { slug: 'coconut-milk', name: 'Coconut Milk and Cream', aka: '', match: /coconut (milk|cream)/i },
        { slug: 'noodles', name: 'Instant Noodles', aka: '', match: /noodles?/i },
        { slug: 'coffee', name: 'Coffee', aka: '', match: /coffee/i, only: ['Tea & Coffee'] },
        { slug: 'tea', name: 'Tea', aka: '', match: /\btea\b/i, only: ['Tea & Coffee'] },
        { slug: 'cheese', name: 'Cheese', aka: '', match: /cheese/i, only: ['Dairy & Eggs'] },
        { slug: 'yoghurt', name: 'Yoghurt', aka: '', match: /yog(h)?urt/i, only: ['Dairy & Eggs'] },
        { slug: 'baby-diapers', name: 'Baby Diapers', aka: '', match: /diaper/i }
    ];
    function topicProducts(topic, products, categories) {
        const ok = topic.only && categories.filter(c => topic.only.includes(categoryLabel(c))).map(c => c.id);
        return products.filter(p => topic.match.test(p.name) && (!ok || ok.includes(p.category)));
    }

    /** "MADHOOR TURMERIC POWDER 500GM" → "Madhoor Turmeric Powder 500g" */
    function tidyName(name) {
        let s = String(name ?? '').replace(/\s+/g, ' ').trim();
        if (!/[a-z]/.test(s)) s = s.toLowerCase().replace(/(^|[\s&(\/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
        return s.replace(/(\d)\s?(?:gms?|grams?|g)\b/gi, '$1g').replace(/(\d)\s?kgs?\b/gi, '$1kg').replace(/(\d)\s?ml\b/gi, '$1ml')
            .replace(/(\d)\s?(?:ltrs?|litres?|l)\b/gi, '$1L').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/([^\s])\(/g, '$1 (');
    }

    const slugify = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');
    const productPath = p => `/product/${slugify(tidyName(p.name)) || 'item'}-${String(p.id).slice(0, 8)}`;
    const categorySlug = c => slugify(categoryLabel(c));
    const categoryPath = c => `/category/${categorySlug(c)}`;
    const topicPath = t => `/shop/${t.slug}`;

    /** What an address points to: { type, key } or null. */
    function parsePath(path) {
        if (path === '/products') return { type: 'all' };
        const m = /^\/(product|category|shop)\/([a-z0-9-]+)\/?$/.exec(path);
        if (!m) return null;
        if (m[1] === 'product') {
            const id = /([0-9a-f]{8})$/.exec(m[2]);
            return id ? { type: 'product', key: id[1] } : null;
        }
        return { type: m[1] === 'shop' ? 'topic' : 'category', key: m[2] };
    }

    const rwf = n => 'RWF ' + (Number(n) || 0).toLocaleString('en-US');
    const inStock = p => p.available !== false && p.stock !== 0;
    const images = p => (Array.isArray(p.images) && p.images.length ? p.images : p.image ? [p.image] : []);

    const HOME = {
        title: 'Patel Stores | Online Groceries and Indian Spices in Kigali, Rwanda',
        description: 'Order groceries, Indian spices, drinks and household items online from Patel Stores in Kigali. Three shops, open since 2004. Pay with MTN MoMo or cash.',
        path: '/'
    };
    function productMeta(p) {
        const name = tidyName(p.name);
        return {
            title: `${name} – Price in Rwanda | Patel Stores`,
            description: inStock(p)
                ? `Buy ${name} in Kigali for ${rwf(p.price)}. Order online from Patel Stores for delivery in Kigali. Pay with MTN MoMo or cash.`
                : `${name} at Patel Stores, Kigali. Price ${rwf(p.price)}. Out of stock right now; see similar products in our shop.`,
            path: productPath(p), image: images(p)[0]
        };
    }
    function listMeta(label, list, path, aka) {
        const prices = list.filter(inStock).map(p => Number(p.price)).filter(Boolean);
        const from = prices.length ? ` Prices from ${rwf(Math.min(...prices))}.` : '';
        return {
            title: `${label}${aka ? ` (${aka[0].toUpperCase() + aka.slice(1)})` : ''} in Kigali, Rwanda | Patel Stores`,
            description: `Shop ${list.length} ${label} product${list.length === 1 ? '' : 's'} online at Patel Stores, Kigali.${from} Delivery in Kigali. Pay with MTN MoMo or cash.`,
            path, image: (list.map(p => images(p)[0]).find(Boolean))
        };
    }
    const ALL = { title: 'All Products | Patel Stores Kigali, Rwanda', description: 'Browse every category at Patel Stores: Indian spices, lentils, rice, dairy, drinks, snacks, cleaning and personal care. Delivery in Kigali.', path: '/products' };

    return { SITE, TOPICS, topicProducts, categoryLabel, tidyName, slugify, productPath, categorySlug, categoryPath, topicPath, parsePath, productMeta, listMeta, HOME, ALL, rwf, inStock, images };
})();
if (typeof module !== 'undefined') module.exports = SEO;
