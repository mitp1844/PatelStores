const DEFAULT_HERO_PHOTO = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&q=70';
const LEAD_HERO_PHOTO = 'a7903072-de79-47fa-a321-0b25d263fefd';
const HOME_ROWS = 8;        // category rows shown on the home page; every category stays in the grid above them
const PAGE_SIZE = 48;       // products shown before "Show more"

// ═══════════════════════════════════════════
// HOME
// ═══════════════════════════════════════════
let _resultList = [];
let _resultShown = PAGE_SIZE;
let _resultSort = 'default';

/** Categories that have products, in the order set in Admin → Categories. */
function _activeCategories() {
    const counts = {};
    Store.getProducts().forEach(p => { counts[p.category] = (counts[p.category] || 0) + 1; });
    return Store.getCategories()
        .filter(c => c.id !== 'all' && counts[c.id])
        .sort((a, b) => ((a.sort_order || 0) - (b.sort_order || 0)) || (counts[b.id] - counts[a.id]));
}

function _images(p) {
    return Array.isArray(p.images) && p.images.length ? p.images : (p.image ? [p.image] : []);
}

/** Home page category cards, by the tidy names above. Any category not listed still appears, in "More to shop". */
const CATEGORY_GROUPS = [
    ['Fresh food', ['Fruits & Vegetables', 'Dairy & Eggs', 'Meat & Fish', 'Bakery']],
    ['Indian kitchen', ['Indian Spices', 'Lentils & Rice', 'Indian Beans & Pulses', 'Flour & Atta']],
    ['Drinks', ['Juices', 'Beverages', 'Tea & Coffee', 'Beer & Spirits']],
    ['Home and care', ['Cleaning & Toiletries', 'Personal Care', 'Household', 'Pooja & Festival']],
    ['Snacks and breakfast', ['Snacks', 'Sweets & Chocolate', 'Dry Fruits & Nuts', 'Grains & Cereals']]
];

function _categoryGroups(cats) {
    const left = [...cats];
    const groups = CATEGORY_GROUPS.map(([title, names]) => [title, names.map(n => {
        const i = left.findIndex(c => categoryLabel(c).toLowerCase() === n.toLowerCase());
        return i < 0 ? null : left.splice(i, 1)[0];
    }).filter(Boolean)]).filter(g => g[1].length);
    while (left.length) groups.push(['More to shop', left.splice(0, 4)]);
    return groups;
}

// ═══════════════════════════════════════════
// BANNER — swipeable slides that move on by themselves until touched
// ═══════════════════════════════════════════
let _bannerTimer = null;

function _bannerSlides(photos, cats, count) {
    // One available product photo per search word, so the pictures match the headline
    const pics = (...words) => {
        const used = [];
        words.forEach(w => {
            const p = Store.getProducts().find(pr => w.test(pr.name) && _images(pr).length && _isAvailable(pr) && !used.includes(pr));
            if (p) used.push(p);
        });
        return used.slice(0, 3).map(p => _images(p)[0]);
    };
    const catLink = name => {
        const c = cats.find(x => categoryLabel(x) === name);
        return c ? `homeBrowseCategory('${escJs(c.id)}')` : 'homeBrowseAll()';
    };
    return [
        { tone: 'green', title: 'Groceries delivered across Kigali', text: `Shop ${count.toLocaleString()} products from our own stores.`, btn: 'Shop all products', go: 'homeBrowseAll()', photo: photos[0] },
        { tone: 'amber', title: 'Everything for an Indian kitchen', text: 'Spices, lentils, rice, beans and flour.', btn: 'Shop Indian spices', go: catLink('Indian Spices'), items: pics(/masala/i, /basmati|\batta\b/i, /\bdal\b|turmeric/i) },
        { tone: 'sky', title: 'Keep your home clean and stocked', text: 'Cleaning, toiletries, personal care and household items.', btn: 'Shop cleaning', go: catLink('Cleaning & Toiletries'), items: pics(/^(?!.*\b(pet|dog|cat)).*shampoo/i, /detergent|washing powder|bleach|dish ?wash/i, /tooth ?paste/i, /bathing soap|beauty soap/i) },
        { tone: 'red', title: 'Three shops in Kigali, open since 2004', text: 'Come in, or order here and pay with MTN MoMo or cash.', btn: 'See our shops', go: "document.querySelector('.shops').scrollIntoView({behavior:'smooth',block:'center'})", photo: photos[1] || photos[0] }
    ];
}

function _bannerGo(step, byHand) {
    const track = document.querySelector('.bn-track');
    if (!track) { clearInterval(_bannerTimer); return; }
    if (byHand) clearInterval(_bannerTimer);
    const n = track.children.length;
    const at = Math.round(track.scrollLeft / track.clientWidth);
    track.scrollTo({ left: ((at + step + n) % n) * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}

function _startBanner() {
    clearInterval(_bannerTimer);
    const track = document.querySelector('.bn-track');
    const dots = document.querySelectorAll('.bn-dots i');
    track.addEventListener('scroll', () => {
        const at = Math.round(track.scrollLeft / track.clientWidth);
        dots.forEach((d, i) => d.classList.toggle('on', i === at));
    }, { passive: true });
    ['pointerdown', 'focusin', 'wheel'].forEach(e => track.addEventListener(e, () => clearInterval(_bannerTimer), { passive: true }));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    _bannerTimer = setInterval(() => { if (!document.hidden) _bannerGo(1); }, 6500);
}

function renderHome() {
    if (routeParams.cat || routeParams.q || routeParams.all || routeParams.topic) return renderBrowse();

    const search = document.getElementById('home-search');
    if (search) { search.value = ''; document.getElementById('search-cat').value = ''; }

    const products = Store.getProducts();
    const cats = _activeCategories();
    const heroSet = Store.getActiveHeroPhotos().map(p => p.image);
    // Fruit photo first while it is in Admin → Hero Banner, then the first photo in admin order
    const lead = heroSet.find(u => u.includes(LEAD_HERO_PHOTO));
    const photos = lead ? [lead, ...heroSet.filter(u => u !== lead)] : heroSet.length ? heroSet : [DEFAULT_HERO_PHOTO];
    const width = window.innerWidth < 700 ? 800 : 1400;

    const byCat = {};
    products.forEach(p => { (byCat[p.category] = byCat[p.category] || []).push(p); });
    const featured = cats.map(c => byCat[c.id].find(p => _images(p).length && _isAvailable(p))).filter(Boolean).slice(0, 12);

    const row = (title, items, link) => `
        <section class="row">
            <div class="row-head"><h2>${esc(title)}</h2>${link || ''}</div>
            <div class="row-track">${items.map(shopCard).join('')}</div>
        </section>`;
    const catRow = c => row(categoryLabel(c), [...byCat[c.id]].sort((a, b) => _isAvailable(b) - _isAvailable(a)).slice(0, 12),
        `<a href="${categoryHref(c)}" onclick="homeBrowseCategory('${escJs(c.id)}');return false" aria-label="See all ${esc(categoryLabel(c))}">See all ${byCat[c.id].length}</a>`);
    const user = Store.getCurrentUser();
    const slides = _bannerSlides(photos, cats, products.length);
    // Festival look: its own first slide, a strip under the header and a row of matching products
    const fest = FEST.now()?.id;
    const look = fest && FEST.LOOKS[fest];
    const party = look && !look.quiet;
    if (party) {
        const c = cats.find(x => x.id === look.cats[0]);
        slides.unshift({ tone: 'fest', title: FEST.title(fest), text: look.text, btn: look.btn, go: c && look.btn !== 'Shop all products' ? `homeBrowseCategory('${escJs(c.id)}')` : 'homeBrowseAll()' });
    }
    const festItems = party && look.row ? FEST.products(fest) : [];

    document.getElementById('page-container').innerHTML = `
        ${look?.quiet ? `<p class="fest-quiet">${esc(look.quiet)}</p>` : ''}
        <section class="bn ${party ? 'fest' : ''}" aria-label="Highlights" ${party ? `style="--fb:${look.bg};--fi:${look.ink}"` : ''}>
            ${party ? `<div class="fest-strip" style="background-image:${esc(FEST.strip(fest))}"></div>` : ''}
            <div class="bn-track">${slides.map((s, i) => `
                <div class="bn-slide bn-${s.tone}">
                    <div class="bn-in">
                        <div class="bn-text"><${i ? 'h2' : 'h1'}>${esc(s.title)}</${i ? 'h2' : 'h1'}><p>${esc(s.text)}</p>
                            <button class="btn btn-lg" onclick="${s.go}">${esc(s.btn)}</button></div>
                        ${s.tone === 'fest' ? FEST.art(fest) : s.photo
                            ? `<div class="bn-photo"><img src="${escUrl(resizedImage(s.photo, width))}" data-original="${escUrl(s.photo)}" onerror="imageFallback(this)" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></div>`
                            : `<div class="bn-items">${s.items.map(u => `<img src="${escUrl(resizedImage(u, 500))}" data-original="${escUrl(u)}" onerror="imageFallback(this)" alt="" loading="lazy">`).join('')}</div>`}
                    </div>
                </div>`).join('')}
            </div>
            <button class="bn-arrow bn-prev" onclick="_bannerGo(-1,true)" aria-label="Previous banner">${icon('left', 26)}</button>
            <button class="bn-arrow bn-next" onclick="_bannerGo(1,true)" aria-label="Next banner">${icon('right', 26)}</button>
            <div class="bn-dots" aria-hidden="true">${slides.map((s, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
        </section>

        <div class="wrap home">
            <div class="quads">
                ${_categoryGroups(cats).map(([title, list]) => `
                    <section class="quad"><h2>${esc(title)}</h2><div>${list.map(_categoryTile).join('')}</div></section>`).join('')}
                <section class="quad quad-info">
                    <h2>Order today</h2>
                    <ul>
                        <li>${icon('truck', 24)}<span><b>${formatRWF(Store.getDeliveryFee())} delivery</b>on every order in Kigali</span></li>
                        <li>${icon('mobile', 24)}<span><b>MTN MoMo or cash</b>pay now or when it arrives</span></li>
                        <li>${icon('clock', 24)}<span><b>Open every day</b>from 8AM</span></li>
                    </ul>
                </section>
                <section class="quad quad-me">
                    ${user ? `<h2>Welcome back</h2><p>Check where your orders are, or order something new.</p><button class="btn btn-lg" onclick="navigate('my-orders')">My orders</button>`
                           : `<h2>Sign in to check out faster</h2><p>We’ll fill in your address and phone, and keep your orders in one place.</p><button class="btn btn-lg" onclick="navigate('login')">Sign in</button><a href="#" onclick="navigate('register');return false">Create an account</a>`}
                </section>
            </div>

            ${festItems.length ? row(look.row, festItems).replace('class="row"', 'class="row fest-row"') : ''}
            ${featured.length ? row('Featured picks', featured) : ''}
            ${cats.slice(0, 3).map(catRow).join('')}

            <section class="shops">
                <h2>Our three shops</h2>
                <div class="shops-list">
                    ${STORES.filter(s => s.id !== MAIN_STORE_ID).map(s => `
                        <div class="shop">
                            <h3>${esc(s.name)}</h3>
                            <p>${icon('pin', 18)}${esc(s.address.replace(', Rwanda', ''))}</p>
                            <p>${icon('clock', 18)}${esc(s.hours.replace(' - ', ' to ').replace('Daily', 'every day'))}</p>
                            <a href="tel:${esc(s.phone.replace(/\s/g, ''))}">${icon('phone', 18)}${esc(s.phone)}</a>
                        </div>`).join('')}
                </div>
            </section>

            ${cats.slice(3, HOME_ROWS).map(catRow).join('')}
            <section class="popular">
                <h2>Shop by product</h2>
                <div>${SEO.TOPICS.filter(t => SEO.topicProducts(t, products, cats).length).map(t => `<a href="${SEO.topicPath(t)}" onclick="homeBrowseTopic('${t.slug}');return false">${esc(t.name)}</a>`).join('')}</div>
            </section>
            <div class="home-end"><button class="btn btn-primary btn-lg" onclick="homeBrowseAll()">Browse all ${products.length.toLocaleString()} products</button></div>
        </div>
    `;
    _startBanner();
}

function _categoryTile(c) {
    const p = Store.getProducts().find(pr => pr.category === c.id && _images(pr).length);
    const src = p ? _images(p)[0] : null;
    return `
        <a class="cat" href="${categoryHref(c)}" onclick="homeBrowseCategory('${escJs(c.id)}');return false">
            <span class="cat-img">${src ? `<img loading="lazy" decoding="async" src="${escUrl(resizedImage(src, 300))}" data-original="${escUrl(src)}" onerror="imageFallback(this)" alt="">` : esc(c.emoji)}</span>
            <span class="cat-name">${esc(categoryLabel(c))}</span>
        </a>`;
}

// ═══════════════════════════════════════════
// BROWSE — category, search results and all products
// ═══════════════════════════════════════════
function homeBrowseCategory(catId) { navigate('home', { cat: catId }); }
function homeBrowseAll() { navigate('home', { all: 1 }); }
function homeBrowseTopic(slug) { navigate('home', { topic: slug }); }

/** Called as the customer types in the header search, on any page. */
function filterHomeProducts() {
    const q = document.getElementById('home-search').value.trim();
    const cat = document.getElementById('search-cat').value;
    const params = cat ? { q, cat } : { q };
    const searching = currentRoute === 'home' && routeParams.q;
    if (!q) { if (searching) navigate('home'); return; }
    if (!searching) return navigate('home', params);
    // Already on the results page: update in place so each letter doesn't add a Back step
    routeParams = params;
    history.replaceState({ ...history.state, route: 'home', params: routeParams }, '', routeUrl('home', routeParams));
    renderBrowse();
}

function _findProducts() {
    const all = Store.getProducts();
    const topic = SEO.TOPICS.find(t => t.slug === routeParams.topic);
    if (topic) return SEO.topicProducts(topic, all, Store.getCategories());
    const products = routeParams.cat ? all.filter(p => p.category === routeParams.cat) : all;
    if (routeParams.q) {
        const words = String(routeParams.q).toLowerCase().split(/\s+/);
        const labels = {};
        Store.getCategories().forEach(c => { labels[c.id] = categoryLabel(c).toLowerCase(); });
        return products.filter(p => {
            const text = p.name.toLowerCase() + ' ' + (labels[p.category] || '');
            return words.every(w => text.includes(w));
        });
    }
    return products;
}

function renderBrowse() {
    const cats = _activeCategories();
    const current = cats.find(c => c.id === routeParams.cat);
    const topic = SEO.TOPICS.find(t => t.slug === routeParams.topic);
    const title = topic ? `${topic.name}${topic.aka ? ` (${topic.aka})` : ''} in Kigali` : routeParams.q ? `“${routeParams.q}”${current ? ' in ' + categoryLabel(current) : ''}` : current ? categoryLabel(current) : 'All products';
    const search = document.getElementById('home-search');
    if (search && document.activeElement !== search) search.value = routeParams.q || '';
    const scope = document.getElementById('search-cat');
    if (scope) scope.value = routeParams.cat || '';

    _resultShown = PAGE_SIZE;
    _resultList = _findProducts();

    document.getElementById('page-container').innerHTML = `
        <div class="wrap browse">
            <nav class="browse-cats" aria-label="Categories">
                <a href="/products" class="${routeParams.all ? 'on' : ''}" onclick="homeBrowseAll();return false">All products</a>
                ${cats.map(c => `<a href="${categoryHref(c)}" class="${c === current ? 'on' : ''}" ${c === current ? 'aria-current="page"' : ''} onclick="homeBrowseCategory('${escJs(c.id)}');return false">${esc(categoryLabel(c))}</a>`).join('')}
            </nav>
            <div class="browse-main">
                <div class="browse-head">
                    <div><h1>${esc(title)}</h1><p id="product-count" aria-live="polite">${_resultList.length.toLocaleString()} product${_resultList.length === 1 ? '' : 's'}</p></div>
                    <label class="sort">Sort by
                        <select onchange="_resultSort=this.value;_resultShown=PAGE_SIZE;_drawResults()">
                            ${[['default', 'Newest'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['name', 'Name: A to Z']].map(([v, l]) => `<option value="${v}" ${_resultSort === v ? 'selected' : ''}>${l}</option>`).join('')}
                        </select>
                    </label>
                </div>
                <div id="results"></div>
            </div>
        </div>`;
    _drawResults();

    // Bring the selected category into view inside the sideways-scrolling list on phones
    const on = document.querySelector('.browse-cats .on');
    if (on) on.parentElement.scrollLeft = on.offsetLeft - 16;
}

function _drawResults() {
    const box = document.getElementById('results');
    if (!_resultList.length) {
        box.innerHTML = `
            <div class="blank">${icon('search', 36)}<h2>No products found</h2>
            <p>Check the spelling, or try a shorter word like “rice” or “soap”.</p>
            <button class="btn btn-primary" onclick="homeBrowseAll()">See all products</button></div>`;
        return;
    }
    const sorters = {
        low: (a, b) => a.price - b.price,
        high: (a, b) => b.price - a.price,
        name: (a, b) => a.name.localeCompare(b.name)
    };
    const list = sorters[_resultSort] ? [..._resultList].sort(sorters[_resultSort]) : _resultList;
    const shown = Math.min(_resultShown, list.length);
    box.innerHTML = `
        <div class="grid">${list.slice(0, shown).map(shopCard).join('')}</div>
        ${shown < list.length ? `<div class="more"><p>Showing ${shown} of ${list.length.toLocaleString()}</p><button class="btn btn-outline btn-lg" onclick="loadMoreProducts()">Show more</button></div>` : ''}`;
}

function loadMoreProducts() {
    _resultShown += PAGE_SIZE;
    _drawResults();
}

function renderStorePage() { renderHome(); }

// ═══════════════════════════════════════════
// PRODUCT CARD
// ═══════════════════════════════════════════
function _isAvailable(p) { return p.available !== false && p.stock !== 0; }
function _price(amount) { return `<span class="rwf">RWF</span> ${(Number(amount) || 0).toLocaleString()}`; }

function shopCard(p) {
    const img = _images(p)[0];
    const ok = _isAvailable(p);
    const open = `navigate('product',{id:'${escJs(p.id)}',storeId:'${MAIN_STORE_ID}'})`;
    return `
        <article class="pc ${ok ? '' : 'pc-off'}">
            <a class="pc-link" href="${productHref(p)}" onclick="${open};return false">
                <span class="pc-img">${img ? `<img loading="lazy" decoding="async" src="${escUrl(img)}" alt="${esc(p.name)}">` : `<span class="pc-emoji">${esc(p.emoji)}</span>`}</span>
                <span class="pc-name">${esc(SEO.tidyName(p.name))}</span>
            </a>
            <div class="pc-foot">
                <span class="pc-price">${_price(p.price)}</span>
                ${ok ? `<span class="pc-add" data-pid="${esc(p.id)}">${_addControl(p.id, p.name)}</span>`
                     : `<span class="pc-none">${p.available === false ? 'Unavailable' : 'Sold out'}</span>`}
            </div>
        </article>`;
}

/** "Add" button that turns into a − 1 + stepper once the product is in the cart. */
function _addControl(id, name) {
    const item = Store.getCart(MAIN_STORE_ID).find(c => c.productId === id);
    const js = escJs(id);
    if (!item) return `<button class="add" onclick="setCardQty('${js}',1)" aria-label="Add ${esc(name)} to cart">${icon('plus', 18)}Add</button>`;
    return `<span class="step">
        <button onclick="setCardQty('${js}',${Number(item.qty) - 1})" aria-label="Remove one">${icon('minus', 18)}</button>
        <b aria-live="polite">${Number(item.qty)}</b>
        <button class="step-plus" onclick="setCardQty('${js}',${Number(item.qty) + 1})" aria-label="Add one more">${icon('plus', 18)}</button>
    </span>`;
}

function setCardQty(id, qty) {
    const inCart = Store.getCart(MAIN_STORE_ID).some(c => c.productId === id);
    if (qty < 1) Store.removeFromCart(MAIN_STORE_ID, id);
    else if (inCart) Store.updateCartQty(MAIN_STORE_ID, id, qty);
    else Store.addToCart(MAIN_STORE_ID, id, qty);

    const p = Store.getProduct(id);
    document.querySelectorAll('.pc-add').forEach(el => {
        if (el.dataset.pid !== String(id)) return;
        const hadFocus = el.contains(document.activeElement);
        el.innerHTML = _addControl(id, p ? p.name : '');
        if (hadFocus) el.querySelector('.step-plus, .add').focus({ preventScroll: true });
    });
    renderFloatingCart();
}

// ═══════════════════════════════════════════
// PRODUCT DETAIL
// ═══════════════════════════════════════════
function renderProductDetail(productId, storeId) {
    const p = Store.getProduct(productId);
    if (!p) return navigate('home');
    const images = _images(p);
    const ok = _isAvailable(p);
    const cat = Store.getCategories().find(c => c.id === p.category);
    const more = Store.getProducts().filter(o => o.category === p.category && o.id !== p.id && _isAvailable(o)).slice(0, 12);
    const stock = p.available === false ? ['off', 'Unavailable right now']
        : p.stock === 0 ? ['off', 'Sold out']
        : p.stock != null && p.stock <= 5 ? ['low', `Only ${p.stock} left`] : ['in', 'In stock'];

    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('page-container').innerHTML = `
        <div class="wrap">
            <button class="back" onclick="navigateBack()">${icon('left', 18)}Back</button>
            <div class="pd">
                <div class="pd-media">
                    <div class="pd-main">${images.length ? `<img src="${escUrl(images[0])}" alt="${esc(p.name)}" id="main-photo-img">` : `<span class="pd-emoji">${esc(p.emoji)}</span>`}</div>
                    ${images.length > 1 ? `<div class="pd-thumbs">${images.map((img, i) => `
                        <button class="thumb ${i === 0 ? 'on' : ''}" onclick="showProductPhoto(this)" aria-label="Photo ${i + 1}"><img src="${escUrl(img)}" alt=""></button>`).join('')}</div>` : ''}
                </div>
                <div class="pd-info">
                    ${cat ? `<a class="pd-cat" href="${categoryHref(cat)}" onclick="homeBrowseCategory('${escJs(cat.id)}');return false">${esc(categoryLabel(cat))}</a>` : ''}
                    <h1>${esc(SEO.tidyName(p.name))}</h1>
                    <p class="pd-price">${_price(p.price)}</p>
                    <p class="stock stock-${stock[0]}">${esc(stock[1])}</p>
                    ${ok ? `
                    <div class="pd-buy">
                        <span class="step step-lg">
                            <button onclick="changeDetailQty(-1)" aria-label="One less">${icon('minus')}</button>
                            <b id="detail-qty" aria-live="polite">1</b>
                            <button onclick="changeDetailQty(1)" aria-label="One more">${icon('plus')}</button>
                        </span>
                        <button class="btn btn-primary btn-lg" onclick="addProductToCartQty('${escJs(storeId || MAIN_STORE_ID)}','${escJs(p.id)}')">Add to cart</button>
                    </div>` : ''}
                    <ul class="pd-facts">
                        <li>${icon('truck')}Delivered in Kigali for ${formatRWF(Store.getDeliveryFee())}</li>
                        <li>${icon('mobile')}Pay with MTN MoMo or cash on delivery</li>
                    </ul>
                </div>
            </div>
            ${more.length ? `<section class="pd-more"><div class="row-head"><h2>More in ${esc(categoryLabel(cat))}</h2></div><div class="row-track">${more.map(shopCard).join('')}</div></section>` : ''}
        </div>`;
}

function showProductPhoto(btn) {
    document.getElementById('main-photo-img').src = btn.querySelector('img').src;
    document.querySelectorAll('.thumb').forEach(t => t.classList.toggle('on', t === btn));
}

function changeDetailQty(delta) {
    const el = document.getElementById('detail-qty');
    el.textContent = Math.max(1, parseInt(el.textContent) + delta);
}

function addProductToCartQty(storeId, productId) {
    const qty = parseInt(document.getElementById('detail-qty').textContent) || 1;
    Store.addToCart(storeId, productId, qty);
    renderFloatingCart();
    showToast(`${qty} × ${Store.getProduct(productId).name} added to cart`);
}

// ═══════════════════════════════════════════
// CART
// ═══════════════════════════════════════════
/** Cart lines joined to live products. Drops products that no longer exist, which would otherwise block checkout. */
function _cartLines() {
    const products = Store.getProducts();
    const cart = Store.getCart(MAIN_STORE_ID);
    const lines = cart.map(ci => ({ ...ci, product: products.find(p => p.id === ci.productId) })).filter(l => l.product);
    if (products.length && lines.length < cart.length) {
        Store.setCart(MAIN_STORE_ID, lines.map(({ productId, qty }) => ({ productId, qty })));
    }
    return lines;
}

function _totals(lines) {
    const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
    const delivery = Store.getDeliveryFee();
    return { subtotal, delivery, total: subtotal + delivery };
}

function _sumLines(t) {
    return `<dl class="sum">
        <div><dt>Subtotal</dt><dd>${formatRWF(t.subtotal)}</dd></div>
        <div><dt>Delivery</dt><dd>${formatRWF(t.delivery)}</dd></div>
        <div class="sum-total"><dt>Total</dt><dd>${formatRWF(t.total)}</dd></div>
    </dl>`;
}

function _lineImg(p) {
    const img = _images(p)[0];
    return `<span class="li-img">${img ? `<img loading="lazy" src="${escUrl(img)}" alt="">` : esc(p.emoji || '')}</span>`;
}

function renderCart() {
    const container = document.getElementById('page-container');
    const lines = _cartLines();
    if (!lines.length) {
        container.innerHTML = `<div class="wrap"><div class="blank">${icon('cart', 40)}<h1>Your cart is empty</h1>
            <p>Add a few things and they’ll show up here.</p>
            <button class="btn btn-primary btn-lg" onclick="navigate('home')">Start shopping</button></div></div>`;
        return;
    }
    const t = _totals(lines);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    container.innerHTML = `
        <div class="wrap">
            <h1 class="page-title">Your cart <span>${count} item${count === 1 ? '' : 's'}</span></h1>
            <div class="split">
                <ul class="lines">${lines.map(({ product: p, qty }) => `
                    <li class="line">
                        ${_lineImg(p)}
                        <div class="line-info"><h2>${esc(p.name)}</h2><p>${formatRWF(p.price)} each</p></div>
                        <span class="step">
                            <button onclick="updateQty('${MAIN_STORE_ID}','${escJs(p.id)}',${qty - 1})" aria-label="Remove one">${icon(qty === 1 ? 'trash' : 'minus', 18)}</button>
                            <b>${qty}</b>
                            <button onclick="updateQty('${MAIN_STORE_ID}','${escJs(p.id)}',${qty + 1})" aria-label="Add one more">${icon('plus', 18)}</button>
                        </span>
                        <b class="line-total">${formatRWF(p.price * qty)}</b>
                    </li>`).join('')}
                </ul>
                <aside class="panel side">
                    <h2>Order summary</h2>
                    ${_sumLines(t)}
                    <button class="btn btn-primary btn-lg btn-full" onclick="navigate('checkout',{storeId:'${MAIN_STORE_ID}'})">Go to checkout</button>
                    <a class="quiet" href="#" onclick="navigate('home');return false">Keep shopping</a>
                </aside>
            </div>
        </div>`;
}

function updateQty(storeId, productId, qty) {
    if (qty < 1) return removeCartItem(storeId, productId);
    Store.updateCartQty(storeId, productId, qty);
    renderCart();
    updateNav();
}

function removeCartItem(storeId, productId) {
    Store.removeFromCart(storeId, productId);
    renderCart();
    updateNav();
    showToast('Item removed', 'info');
}

// ═══════════════════════════════════════════
// CHECKOUT
// ═══════════════════════════════════════════
function renderCheckout(storeId) {
    const user = Store.getCurrentUser();
    const isGuest = !user || user.role !== 'customer';
    if (!STORES.find(s => s.id === storeId)) return navigate('cart');
    const lines = _cartLines();
    if (!lines.length) return navigate('cart');
    const t = _totals(lines);
    const code = Store.getMomoCode();
    const u = isGuest ? {} : user;

    // The form always opens on MoMo with no screenshot, so clear any earlier choice
    selectedPayment = 'mtn';
    paymentProofData = null;

    const field = (id, label, input, hint) => `<div class="form-group"><label for="${id}">${label}</label>${input}${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;

    document.getElementById('page-container').innerHTML = `
        <div class="wrap">
            <button class="back" onclick="navigate('cart')">${icon('left', 18)}Back to cart</button>
            <h1 class="page-title">Checkout</h1>
            <div class="split">
                <div class="form-col">
                    <section class="panel">
                        <h2>Delivery details</h2>
                        ${isGuest ? `<p class="panel-note">Ordering as a guest. <a href="#" onclick="navigate('login');return false">Sign in</a> to fill this in faster.</p>
                            ${field('checkout-name', 'Full name', '<input type="text" class="form-input" id="checkout-name" autocomplete="name">')}` : ''}
                        ${field('checkout-address', 'Delivery address in Kigali', `<textarea class="form-input" id="checkout-address" rows="2" autocomplete="street-address" placeholder="Street, house number and a nearby landmark">${esc(u.address || '')}</textarea>`)}
                        <div class="form-row">
                            ${field('checkout-phone', 'Phone', `<input type="tel" class="form-input" id="checkout-phone" autocomplete="tel" placeholder="+250 7XX XXX XXX" value="${esc(u.phone || '')}">`)}
                            ${field('checkout-email', 'Email (optional)', `<input type="email" class="form-input" id="checkout-email" autocomplete="email" value="${esc(u.email || '')}">`)}
                        </div>
                        <label class="check"><input type="checkbox" id="business-toggle" onchange="toggleBusinessFields()"><span>This order is for a business and needs a TIN invoice</span></label>
                        <div id="business-fields" style="display:none">
                            <div class="form-row">
                                ${field('checkout-business-name', 'Business name', '<input type="text" class="form-input" id="checkout-business-name" autocomplete="organization">')}
                                ${field('checkout-tin', 'TIN number', '<input type="text" class="form-input" id="checkout-tin" inputmode="numeric">')}
                            </div>
                            <p class="hint">These will appear on your invoice.</p>
                        </div>
                    </section>

                    <section class="panel">
                        <h2>Payment</h2>
                        <div class="payment-options">
                            <label class="payment-option selected" onclick="selectPayment(this,'mtn')">
                                <input type="radio" name="payment" value="mtn" checked>${icon('mobile', 24)}
                                <span><b>MTN Mobile Money</b><small>Pay now and upload a screenshot</small></span>
                            </label>
                            <label class="payment-option" onclick="selectPayment(this,'cod')">
                                <input type="radio" name="payment" value="cod">${icon('cash', 24)}
                                <span><b>Cash on delivery</b><small>Pay when your order arrives</small></span>
                            </label>
                        </div>
                        <div id="momo-fields">
                            <ol class="momo">
                                <li><h3>Send ${formatRWF(t.total)}</h3>
                                    <p>Dial <b class="num">*182*8*1*${esc(code)}#</b> or pay this MoMo code:</p>
                                    <div class="momo-code"><span><b class="num">${esc(code)}</b><small>${esc(Store.getMomoAccountName())}</small></span>
                                        <button type="button" class="btn btn-outline" onclick="copyMomoCode('${escJs(code)}')">${icon('copy', 18)}Copy code</button></div>
                                </li>
                                <li><h3>Upload your payment screenshot</h3>
                                    ${field('momo-number', 'MoMo number you paid from', '<input type="tel" class="form-input" id="momo-number" placeholder="07X XXX XXXX">')}
                                    <button type="button" class="upload-zone" id="proof-upload-zone" onclick="document.getElementById('proof-file').click()">
                                        ${icon('upload', 24)}<b>Choose screenshot</b><small>JPG or PNG, up to 2MB</small>
                                    </button>
                                    <input type="file" id="proof-file" accept="image/*" style="display:none" onchange="previewPaymentProof(this)" aria-label="Payment screenshot">
                                    <div id="proof-preview" style="display:none">
                                        <img id="proof-preview-img" alt="Your payment screenshot">
                                        <button type="button" class="btn btn-outline" onclick="clearPaymentProof()">Choose another</button>
                                    </div>
                                </li>
                            </ol>
                        </div>
                    </section>
                </div>

                <aside class="panel side">
                    <h2>Order summary</h2>
                    <ul class="mini">${lines.map(l => `<li>${_lineImg(l.product)}<span>${esc(l.product.name)}<small>${l.qty} × ${formatRWF(l.product.price)}</small></span><b>${formatRWF(l.product.price * l.qty)}</b></li>`).join('')}</ul>
                    ${_sumLines(t)}
                    <button class="btn btn-primary btn-lg btn-full" onclick="submitOrder(this,'${escJs(storeId)}',${t.total})">Place order</button>
                </aside>
            </div>
        </div>`;
}

/** Stops a double tap from sending the same order twice. */
async function submitOrder(btn, storeId, total) {
    btn.disabled = true;
    btn.textContent = 'Placing order…';
    const before = Store.getOrders().length;
    await placeOrder(storeId, total);
    if (Store.getOrders().length === before) {
        btn.disabled = false;
        btn.textContent = 'Place order';
    }
}

async function copyMomoCode(code) {
    try { await navigator.clipboard.writeText(code); showToast('MoMo code copied'); }
    catch (e) { showToast('Could not copy. The code is ' + code, 'info'); }
}

let selectedPayment = 'mtn';
let paymentProofData = null;

function toggleBusinessFields() {
    const checked = document.getElementById('business-toggle').checked;
    document.getElementById('business-fields').style.display = checked ? 'block' : 'none';
}

function selectPayment(el, method) {
    selectedPayment = method;
    document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected'));
    el.classList.add('selected');
    document.getElementById('momo-fields').style.display = method === 'cod' ? 'none' : 'block';
}

function previewPaymentProof(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast('Screenshot must be under 2MB', 'error'); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
        paymentProofData = e.target.result;
        document.getElementById('proof-preview-img').src = e.target.result;
        document.getElementById('proof-preview').style.display = 'block';
        document.getElementById('proof-upload-zone').style.display = 'none';
    };
    reader.readAsDataURL(file);
}

function clearPaymentProof() {
    paymentProofData = null;
    document.getElementById('proof-preview').style.display = 'none';
    document.getElementById('proof-upload-zone').style.display = '';
    document.getElementById('proof-file').value = '';
}

async function placeOrder(storeId, total) {
    try {
        const user = Store.getCurrentUser();
        const isGuest = !user || user.role !== 'customer';
        const address = document.getElementById('checkout-address').value.trim();
        const phone = document.getElementById('checkout-phone').value.trim();
        const email = document.getElementById('checkout-email').value.trim();

        // ✅ VALIDATION
        if (isGuest) {
            const name = document.getElementById('checkout-name').value.trim();
            if (!name) return showToast('Please enter your name', 'error');
            if (!phone) return showToast('Please enter your phone number', 'error');
            if (!address) return showToast('Please enter a delivery address', 'error');
        } else {
            if (!phone) return showToast('Please enter your phone number', 'error');
            if (!address) return showToast('Please enter a delivery address', 'error');
        }
        
        if (selectedPayment !== 'cod' && !paymentProofData) {
            return showToast('Please upload your payment screenshot', 'error');
        }

        const cart = Store.getCart(storeId);
        if (!cart || cart.length === 0) return showToast('Your cart is empty', 'error');

        const products = Store.getProducts();
        const items = cart.map(ci => {
            const p = products.find(pr => pr.id === ci.productId);
            if (!p) throw new Error('Product not found: ' + ci.productId);
            return { productId: ci.productId, name: p.name, emoji: p.emoji, price: p.price, qty: ci.qty, image: p.image || (p.images && p.images[0]) || null };
        });
        
        const orderId = 'ORD-' + String(2000 + Math.floor(Math.random() * 8000));
        const store = STORES.find(s => s.id === storeId);
        if (!store) throw new Error('Store not found');
        
        const customerName = isGuest ? document.getElementById('checkout-name').value.trim() : user.name;

        // ✅ Business / TIN fields (optional)
        const businessToggle = document.getElementById('business-toggle');
        const isBusiness = businessToggle && businessToggle.checked;
        const businessName = isBusiness ? (document.getElementById('checkout-business-name').value.trim() || null) : null;
        const tinNumber = isBusiness ? (document.getElementById('checkout-tin').value.trim() || null) : null;

        const order = {
            id: orderId, 
            customerId: isGuest ? null : user.id, 
            customerName, 
            customerEmail: email,
            customerPhone: phone, 
            customerAddress: address, 
            businessName,
            tinNumber,
            storeId, 
            storeName: store.name,
            items, 
            total, 
            paymentMethod: selectedPayment,
            paymentProof: selectedPayment !== 'cod' ? paymentProofData : null,
            paymentVerified: selectedPayment === 'cod', 
            status: selectedPayment === 'cod' ? 'pending' : 'awaiting-payment',
            driverId: null,
            created_at: new Date().toISOString()
        };
        
        // ✅ ADD ORDER WITH ERROR HANDLING
        await Store.addOrder(order);
        if (!order) throw new Error('Failed to create order');
        
        Store.clearCart(storeId);
        paymentProofData = null;
        selectedPayment = 'mtn'; // Reset to default
        updateNav();
        setTimeout(() => navigate('order-success', { orderId }), 500);
    } catch (err) {
        console.error('Order error:', err);
        showToast('Failed to place order: ' + err.message, 'error');
    }
}

function renderOrderSuccess(orderId) {
    const order = Store.getOrders().find(o => o.id === orderId);
    const isMomo = order && order.payment_method !== 'cod';
    const signedIn = !!Store.getCurrentUser();
    document.getElementById('page-container').innerHTML = `
        <div class="wrap"><div class="blank done">
            <span class="done-mark">${icon('check', 40)}</span>
            <h1>Order placed</h1>
            <p>Your order number is <b class="num">${esc(orderId)}</b>. ${isMomo ? 'We’re checking your payment screenshot.' : 'You’ll pay cash when it arrives.'}</p>
            <div class="blank-actions">
                ${signedIn ? `<button class="btn btn-primary btn-lg" onclick="navigate('my-orders')">View my orders</button>` : ''}
                <button class="btn ${signedIn ? 'btn-outline' : 'btn-primary'} btn-lg" onclick="navigate('home')">Keep shopping</button>
            </div>
            ${order ? `<section class="panel receipt">
                <h2>Your order</h2>
                <ul class="mini">${order.items.map(it => `<li><span>${esc(it.name)}<small>Quantity ${esc(it.qty)}</small></span><b>${formatRWF(it.price * it.qty)}</b></li>`).join('')}</ul>
                <dl class="sum"><div class="sum-total"><dt>Total with delivery</dt><dd>${formatRWF(order.total)}</dd></div></dl>
                <p>Delivering to ${esc(order.customer_address || '')}</p>
            </section>` : ''}
        </div></div>`;
}

function renderMyOrders() {
    const user = Store.getCurrentUser();
    if (!user) return navigate('login');
    const orders = Store.getOrders().filter(o => o.customer_id === user.id);
    const steps = ['Placed', 'Confirmed', 'On the way', 'Delivered'];
    const reached = { 'awaiting-payment': 0, pending: 0, confirmed: 1, delivering: 2, delivered: 3 };
    document.getElementById('page-container').innerHTML = `
        <div class="wrap narrow">
            <h1 class="page-title">My orders <span>${orders.length}</span></h1>
            ${orders.length ? '' : `<div class="blank">${icon('box', 40)}<h2>No orders yet</h2><p>Your orders will show up here once you place one.</p><button class="btn btn-primary btn-lg" onclick="navigate('home')">Start shopping</button></div>`}
            ${orders.map(o => {
                const at = reached[o.status];
                return `
                <article class="panel order">
                    <header><div><h2 class="num">${esc(o.id)}</h2><p>${formatDate(o.created_at)}</p></div>
                        <div class="order-right">${statusTag(o.status)}<b>${formatRWF(o.total)}</b></div></header>
                    ${at === undefined ? '' : `<ol class="track">${steps.map((s, i) => `<li class="${i <= at ? 'on' : ''}" ${i === at ? 'aria-current="step"' : ''}>${s}</li>`).join('')}</ol>`}
                    <p class="order-items">${o.items.map(it => `${esc(it.name)} × ${esc(it.qty)}`).join(', ')}</p>
                </article>`;
            }).join('')}
            <button class="btn btn-ghost orders-out" onclick="doLogout()">Sign out</button>
        </div>`;
}

// ═══════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════
/** Sign-in page frame: form beside a photo of the shop. */
function _authPage(title, sub, form) {
    const photo = (Store.getActiveHeroPhotos()[0] || {}).image || DEFAULT_HERO_PHOTO;
    document.getElementById('page-container').innerHTML = `
        <div class="auth">
            <div class="auth-photo"><img src="${escUrl(resizedImage(photo, 1400))}" data-original="${escUrl(photo)}" onerror="imageFallback(this)" alt=""></div>
            <div class="auth-form"><h1>${title}</h1><p class="auth-sub">${sub}</p>${form}</div>
        </div>`;
}

function renderLogin() {
    _authPage('Sign in', 'See your orders and check out faster.', `
        <form onsubmit="doCustomerLogin();return false">
            <div class="form-group"><label for="login-email">Email</label><input type="email" class="form-input" id="login-email" autocomplete="email"></div>
            <div class="form-group"><label for="login-password">Password</label><input type="password" class="form-input" id="login-password" autocomplete="current-password"></div>
            <button class="btn btn-primary btn-lg btn-full">Sign in</button>
        </form>
        <p class="auth-alt">New here? <a href="#" onclick="navigate('register');return false">Create an account</a></p>`);
}

async function doCustomerLogin() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    if (!email || !password) return showToast('Please fill in all fields', 'error');
    
    try {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) return showToast(error.message, 'error');
        const customer = Store.getCustomers().find(c => c.id === data.user.id);
        if (!customer) return showToast('Customer record not found.', 'error');
        
        // ✅ ADMIN DETECTED (by database role) → redirect to staff portal
        if (customer.role === 'admin') {
            await sb.auth.signOut();
            showAdminRedirectMessage();
            return;
        }
        
        Store.setCurrentUser({ ...customer, role: 'customer' });
        await Store.loadMyOrders(customer.id);   // load this customer's orders
        showToast('Welcome back, ' + customer.name + '!');
        navigate('home');
    } catch (err) { showToast('Login failed: ' + err.message, 'error'); }
}

// ✅ NEW FUNCTION: SHOW ADMIN REDIRECT MESSAGE
function showAdminRedirectMessage() {
    _authPage('This is a staff account', 'Please sign in through the staff portal instead.', `
        <button class="btn btn-primary btn-lg btn-full" onclick="navigate('staff-login')">Go to staff portal</button>
        <p class="auth-alt"><a href="#" onclick="navigate('login');return false">Back to customer sign in</a></p>`);
}

function renderRegister() {
    _authPage('Create an account', 'Save your details and follow your orders.', `
        <form onsubmit="doRegister();return false">
            <div class="form-row">
                <div class="form-group"><label for="reg-first">First name</label><input type="text" class="form-input" id="reg-first" autocomplete="given-name"></div>
                <div class="form-group"><label for="reg-last">Last name</label><input type="text" class="form-input" id="reg-last" autocomplete="family-name"></div>
            </div>
            <div class="form-group"><label for="reg-email">Email</label><input type="email" class="form-input" id="reg-email" autocomplete="email"></div>
            <div class="form-group"><label for="reg-phone">Phone</label><input type="tel" class="form-input" id="reg-phone" autocomplete="tel" placeholder="+250 7XX XXX XXX"></div>
            <div class="form-group"><label for="reg-address">Delivery address (optional)</label><textarea class="form-input" id="reg-address" rows="2" autocomplete="street-address"></textarea></div>
            <div class="form-group"><label for="reg-password">Password</label><input type="password" class="form-input" id="reg-password" autocomplete="new-password"><p class="hint">At least 6 characters</p></div>
            <button class="btn btn-primary btn-lg btn-full">Create account</button>
        </form>
        <p class="auth-alt">Have an account? <a href="#" onclick="navigate('login');return false">Sign in</a></p>`);
}

async function doRegister() {
    const first = document.getElementById('reg-first').value.trim();
    const last = document.getElementById('reg-last').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const address = document.getElementById('reg-address').value.trim();
    const password = document.getElementById('reg-password').value;
    if (!first || !last || !email || !phone || !password) return showToast('Please fill in all fields', 'error');
    if (password.length < 6) return showToast('Password must be at least 6 characters', 'error');
    try {
        const { data: authData, error: authError } = await sb.auth.signUp({ email, password });
        if (authError) return showToast(authError.message, 'error');
        const customer = await Store.addCustomer({ id: authData.user.id, name: first + ' ' + last, email, phone, address });
        Store.setCurrentUser({ ...customer, role: 'customer' });
        showToast('Welcome, ' + customer.name + '!');
        navigate('home');
    } catch (err) { showToast('Registration failed: ' + err.message, 'error'); }
}

function renderStaffLogin() {
    const form = (role, email, pass, label) => `
        <form onsubmit="doStaffLogin('${role}');return false">
            <div class="form-group"><label for="${email}">Email</label><input type="email" class="form-input" id="${email}" autocomplete="email"></div>
            <div class="form-group"><label for="${pass}">Password</label><input type="password" class="form-input" id="${pass}" autocomplete="current-password"></div>
            <button class="btn btn-primary btn-lg btn-full">${label}</button>
        </form>`;
    _authPage('Staff portal', 'For Patel Stores admins and drivers.', `
        <div class="tabs">
            <button class="tab active" onclick="switchStaffTab('admin',this)">Admin</button>
            <button class="tab" onclick="switchStaffTab('driver',this)">Driver</button>
        </div>
        <div id="staff-form-admin">${form('admin', 'staff-email', 'staff-password', 'Sign in as admin')}</div>
        <div id="staff-form-driver" style="display:none">${form('driver', 'driver-email', 'driver-password', 'Sign in as driver')}</div>
        <p class="auth-alt"><a href="#" onclick="navigate('login');return false">Back to customer sign in</a></p>`);
}

function switchStaffTab(tab, el) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    document.getElementById('staff-form-admin').style.display = tab === 'admin' ? '' : 'none';
    document.getElementById('staff-form-driver').style.display = tab === 'driver' ? '' : 'none';
}

async function doStaffLogin(role) {
    if (role === 'admin') {
        const email = document.getElementById('staff-email').value.trim();
        const password = document.getElementById('staff-password').value;
        if (!email || !password) return showToast('Please fill in all fields', 'error');
        try {
            const { data, error } = await sb.auth.signInWithPassword({ email, password });
            if (error) return showToast('Invalid credentials', 'error');
            // Verify admin role from database (RLS lets a user read their own row)
            const { data: rows } = await sb.from('customers').select('*').eq('id', data.user.id).limit(1);
            const customer = rows && rows[0];
            if (!customer || customer.role !== 'admin') { await sb.auth.signOut(); return showToast('Access denied.', 'error'); }
            Store.setCurrentUser({ ...customer, role: 'admin' });
            await Store.loadSensitiveData('admin');   // load orders/customers/drivers now
            Store.subscribeToOrders(handleNewOrderAlert);
            showToast('Welcome, Admin!');
            navigate('admin');
        } catch (err) { showToast('Login failed: ' + err.message, 'error'); }
    } else {
        const email = document.getElementById('driver-email').value.trim();
        const password = document.getElementById('driver-password').value;
        if (!email || !password) return showToast('Please fill in all fields', 'error');
        try {
            // ✅ Drivers now authenticate via Supabase Auth (no plaintext password in browser)
            const { data, error } = await sb.auth.signInWithPassword({ email, password });
            if (error) return showToast('Invalid driver credentials', 'error');
            // Verify driver role from drivers table (RLS lets a driver read their own row)
            const { data: rows } = await sb.from('drivers').select('*').eq('id', data.user.id).limit(1);
            const driver = rows && rows[0];
            if (!driver) { await sb.auth.signOut(); return showToast('Access denied.', 'error'); }
            Store.setCurrentUser({ ...driver, role: 'driver' });
            await Store.loadSensitiveData('driver');   // load assigned orders now
            showToast(`Welcome, ${driver.name}!`);
            navigate('driver');
        } catch (err) { showToast('Login failed: ' + err.message, 'error'); }
    }
}
