function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, m => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
    ));
}

/**
 * Escape a value placed inside a quoted JS string in an inline handler,
 * e.g. onclick="fn('${escJs(id)}')". esc() is not enough there: the browser
 * decodes HTML entities before running the code.
 */
function escJs(s) {
    return String(s ?? '').replace(/[^\w .:\/@+-]/g, ch =>
        ch.split('').map(u => '\\u' + u.charCodeAt(0).toString(16).padStart(4, '0')).join('')
    );
}

/** Escape an image URL for src="", dropping schemes that can run code (javascript: etc). */
function escUrl(url) {
    const s = String(url ?? '').trim();
    const safe = /^(https?:|blob:|data:image\/)/i.test(s) || !/^[^\/?#]*:/.test(s);
    return safe ? esc(s) : '';
}

// ═══════════════════════════════════════════
// SHOP UI HELPERS (customer, login and driver pages)
// ═══════════════════════════════════════════
const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.5 12.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20.5 7H6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    truck: '<path d="M2 5h12v11H2zM14 9h4l4 4v3h-8z"/><circle cx="6.5" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.7a12 12 0 0 0 5.8 5.8L16 13l5 2v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3z"/>',
    mobile: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.7"/><path d="M6 9.5v5M18 9.5v5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>'
};
function icon(name, size = 20) {
    return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/**
 * Short, tidy category names for the shop. Stored names are not changed, so
 * admin is unaffected. Names not listed here are shown as typed, with
 * ALL-CAPS ones converted to normal capitals.
 */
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
 * Ask Supabase for a resized copy of an uploaded photo. Used for the home page
 * photos and category tiles only. Other URLs are returned unchanged.
 */
function resizedImage(url, width) {
    const s = String(url ?? '');
    const marker = '/storage/v1/object/public/';
    if (!s.includes(marker)) return s;
    return s.replace(marker, '/storage/v1/render/image/public/') + `${s.includes('?') ? '&' : '?'}width=${width}&quality=70&resize=contain`;
}

/** If a resized photo fails to load, fall back once to the original. */
function imageFallback(img) {
    const original = img.dataset.original;
    if (original && img.src !== original) { delete img.dataset.original; img.src = original; }
}

/** Header for customers, guests and drivers. Rebuilt only when the signed-in user changes, so typing in search is never interrupted. */
function renderShopHeader(user, isDriver) {
    const nav = document.getElementById('main-nav');
    const isCustomer = user && user.role === 'customer';
    const key = `${user ? user.role + ':' + user.id : 'guest'}`;
    if (nav.dataset.key === key && nav.firstElementChild) return;
    nav.dataset.key = key;

    const brand = (route) => `
        <a class="sh-brand" href="#" onclick="navigate('${route}');return false" aria-label="Patel Stores home">
            <span class="logo-mark">P</span><span class="sh-name">Patel Stores</span>
        </a>`;

    if (isDriver) {
        nav.innerHTML = `<div class="sh-bar sh-bar-driver">${brand('driver')}
            <div class="sh-actions"><span class="sh-who">${esc(user.name)}</span>
            <button class="sh-btn" onclick="doLogout()">Sign out</button></div></div>`;
        return;
    }
    const first = isCustomer ? String(user.name || '').split(' ')[0] : '';
    const cats = _activeCategories();
    nav.innerHTML = `
        <div class="sh-bar">
            ${brand('home')}
            <div class="sh-place">${icon('pin')}<span><small>Delivering in</small><b>Kigali</b></span></div>
            <form class="sh-search" role="search" onsubmit="filterHomeProducts();document.getElementById('home-search').blur();return false">
                <select id="search-cat" aria-label="Search in" onchange="filterHomeProducts()">
                    <option value="">All</option>
                    ${cats.map(c => `<option value="${esc(c.id)}">${esc(categoryLabel(c))}</option>`).join('')}
                </select>
                <input type="search" id="home-search" placeholder="Search Patel Stores" aria-label="Search products"
                    autocomplete="off" enterkeyhint="search" oninput="filterHomeProducts()">
                <button class="sh-go" aria-label="Search">${icon('search', 22)}</button>
            </form>
            <div class="sh-actions">
                ${isCustomer ? `
                    <button class="sh-btn" onclick="navigate('my-orders')">${icon('box')}<span><small>Hello, ${esc(first)}</small><b>My orders</b></span></button>
                    <button class="sh-btn sh-out" onclick="doLogout()">Sign out</button>
                ` : `<button class="sh-btn" onclick="navigate('login')">${icon('user')}<span><small>Hello</small><b>Sign in</b></span></button>`}
                <button class="sh-btn sh-cart nav-cart" onclick="navigate('cart')" aria-label="Cart">${icon('cart', 28)}<span><b>Cart</b></span></button>
            </div>
        </div>
        <div class="sh-sub"><div>
            <a href="#" onclick="homeBrowseAll();return false"><b>All products</b></a>
            ${cats.slice(0, 12).map(c => `<a href="#" onclick="homeBrowseCategory('${escJs(c.id)}');return false">${esc(categoryLabel(c))}</a>`).join('')}
        </div></div>`;
}

function updateCartBadges() {
    const count = Store.getTotalCartCount();

    const navCart = document.querySelector('#main-nav .nav-cart');
    if (navCart) {
        let badge = navCart.querySelector('.badge');
        if (count > 0) {
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'badge';
                navCart.appendChild(badge);
            }
            badge.textContent = count;
        } else if (badge) {
            badge.remove();
        }
    }
}

// ═══════════════════════════════════════════
// FLOATING CART BAR — persistent bottom pill shown while
// browsing (home/store/product) so the cart is always one tap away.
// ═══════════════════════════════════════════
function renderFloatingCart() {
    updateCartBadges();

    let bar = document.getElementById('mk-float-cart');

    const user = Store.getCurrentUser();
    const isStaff = user && (user.role === 'admin' || user.role === 'driver');
    // Not on the product page: on phones it would cover that page's own Add to cart button
    const showOnRoutes = ['home', 'store'];
    const storeId = MAIN_STORE_ID;
    const shouldShow = !isStaff && showOnRoutes.includes(currentRoute) && storeId;

    const cart = shouldShow ? Store.getCart(storeId) : [];
    const pageContainer = document.getElementById('page-container');

    if (!shouldShow || cart.length === 0) {
        if (bar) bar.remove();
        if (pageContainer) pageContainer.classList.remove('has-float-cart');
        return;
    }
    if (pageContainer) pageContainer.classList.add('has-float-cart');

    const products = Store.getProducts();
    let count = 0, total = 0;
    cart.forEach(ci => {
        const p = products.find(pr => pr.id === ci.productId);
        if (!p) return;
        count += ci.qty;
        total += p.price * ci.qty;
    });

    if (!bar) {
        bar = document.createElement('button');
        bar.id = 'mk-float-cart';
        bar.className = 'fc';
        bar.onclick = () => navigate('cart');
        document.body.appendChild(bar);
    }
    bar.innerHTML = `
        <span class="fc-count">${count}</span>
        <span class="fc-label">View cart</span>
        <span class="fc-total">${formatRWF(total)}</span>
    `;
}

function updateNav() {
    const user = Store.getCurrentUser();
    const isAdmin = !!user && user.role === 'admin';
    const isDriver = !!user && user.role === 'driver';
    const mainNav = document.getElementById('main-nav');
    const footer = document.getElementById('main-footer');

    // shop.css only applies under body.shop, so admin keeps its own look.
    document.body.classList.toggle('shop', !isAdmin);

    // Admin pages carry their own sidebar (brand, nav, user, sign-out).
    mainNav.style.display = isAdmin ? 'none' : '';
    footer.style.display = (isAdmin || isDriver) ? 'none' : '';
    if (isAdmin) return;

    renderShopHeader(user, isDriver);
    const search = document.getElementById('home-search');
    if (search && currentRoute !== 'home') { search.value = ''; search.blur(); document.getElementById('search-cat').value = ''; }
    updateCartBadges();
}

async function doLogout() {
    Store.unsubscribeFromOrders();
    await Store.logout();
    navigate('home');
    showToast('Signed out successfully', 'info');
}

/**
 * Show the admin-managed flyer popup(s) to a visitor, if any flyers are active.
 * Called once per app load for guest/customer sessions (not admin/driver).
 * Multiple flyers auto-advance as a slideshow; a single flyer with several
 * photos auto-advances its own photo slideshow.
 */
let _flyerState = null; // { flyers, flyerIdx, imgIdx, flyerTimer, imageTimer }

function maybeShowFlyerPopup() {
    const flyers = Store.getActiveFlyers();
    if (!flyers.length) return;

    _flyerState = { flyers, flyerIdx: 0, imgIdx: 0, flyerTimer: null, imageTimer: null };
    document.getElementById('flyer-modal').style.display = 'flex';
    _renderFlyerSlide();
    _restartFlyerTimers();
}

function _flyerCurrentImages() {
    const f = _flyerState.flyers[_flyerState.flyerIdx];
    return Array.isArray(f.images) && f.images.length ? f.images : (f.image ? [f.image] : []);
}

function _renderFlyerSlide() {
    if (!_flyerState) return;
    const { flyers, flyerIdx, imgIdx } = _flyerState;
    const f = flyers[flyerIdx];
    const images = _flyerCurrentImages();

    const imageHtml = images.length ? `
        <div style="position:relative;margin-bottom:12px">
            <img src="${esc(images[imgIdx])}" style="width:100%;border-radius:var(--radius-md);object-fit:cover;max-height:320px;display:block">
            ${images.length > 1 ? `
                <button onclick="_flyerImageStep(-1)" class="flyer-img-nav" style="left:8px">&#8249;</button>
                <button onclick="_flyerImageStep(1)" class="flyer-img-nav" style="right:8px">&#8250;</button>
                <div class="flyer-dots" style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%)">
                    ${images.map((_, i) => `<span class="flyer-dot ${i === imgIdx ? 'active' : ''}" onclick="_flyerImageGo(${i})"></span>`).join('')}
                </div>
            ` : ''}
        </div>
    ` : '';

    const flyerNavHtml = flyers.length > 1 ? `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:16px;padding-top:12px;border-top:1px solid var(--cream-dark)">
            <button class="btn btn-ghost btn-sm" style="padding:4px 10px;font-size:0.8rem" onclick="_flyerStep(-1)">&#8249; Prev</button>
            <div class="flyer-dots">
                ${flyers.map((_, i) => `<span class="flyer-dot ${i === flyerIdx ? 'active' : ''}" onclick="_flyerGo(${i})"></span>`).join('')}
            </div>
            <button class="btn btn-ghost btn-sm" style="padding:4px 10px;font-size:0.8rem" onclick="_flyerStep(1)">Next &#8250;</button>
        </div>
    ` : '';

    document.getElementById('flyer-modal-content').innerHTML = `
        ${imageHtml}
        ${f.title ? `<h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:6px">${esc(f.title)}</h3>` : ''}
        ${f.body ? `<p style="color:var(--slate);font-size:0.92rem;white-space:pre-wrap">${esc(f.body)}</p>` : ''}
        ${flyerNavHtml}
    `;
}

function _clearFlyerTimers() {
    if (!_flyerState) return;
    if (_flyerState.flyerTimer) clearInterval(_flyerState.flyerTimer);
    if (_flyerState.imageTimer) clearInterval(_flyerState.imageTimer);
    _flyerState.flyerTimer = null;
    _flyerState.imageTimer = null;
}

function _restartFlyerTimers() {
    if (!_flyerState) return;
    _clearFlyerTimers();
    if (_flyerState.flyers.length > 1) {
        _flyerState.flyerTimer = setInterval(() => _flyerStep(1), 6000);
    }
    if (_flyerCurrentImages().length > 1) {
        _flyerState.imageTimer = setInterval(() => _flyerImageStep(1), 3500);
    }
}

function _flyerStep(dir) {
    if (!_flyerState) return;
    const n = _flyerState.flyers.length;
    _flyerState.flyerIdx = (_flyerState.flyerIdx + dir + n) % n;
    _flyerState.imgIdx = 0;
    _renderFlyerSlide();
    _restartFlyerTimers();
}

function _flyerGo(i) {
    if (!_flyerState) return;
    _flyerState.flyerIdx = i;
    _flyerState.imgIdx = 0;
    _renderFlyerSlide();
    _restartFlyerTimers();
}

function _flyerImageStep(dir) {
    if (!_flyerState) return;
    const images = _flyerCurrentImages();
    if (!images.length) return;
    _flyerState.imgIdx = (_flyerState.imgIdx + dir + images.length) % images.length;
    _renderFlyerSlide();
    _restartFlyerTimers();
}

function _flyerImageGo(i) {
    if (!_flyerState) return;
    _flyerState.imgIdx = i;
    _renderFlyerSlide();
    _restartFlyerTimers();
}

function closeFlyerModal() {
    document.getElementById('flyer-modal').style.display = 'none';
    _clearFlyerTimers();
    _flyerState = null;
}

/** Two-tone chime for new-order alerts. Synthesized so no audio file is needed. */
function playAlertSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const now = ctx.currentTime;
        [880, 1175].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.frequency.value = freq;
            osc.connect(gain);
            gain.connect(ctx.destination);
            const start = now + i * 0.2;
            gain.gain.setValueAtTime(0.001, start);
            gain.gain.exponentialRampToValueAtTime(0.6, start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
            osc.start(start);
            osc.stop(start + 0.3);
        });
    } catch (e) { /* audio unsupported/blocked — toast still shows */ }
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

let otpEmail = '';
let otpType = 'signup';
let otpCallback = null;
let otpInterval = null;

function showOtpModal(email, type, callback) {
    otpEmail = email;
    otpType = type;
    otpCallback = callback;
    const modal = document.getElementById('otp-modal');
    modal.style.display = 'flex';
    document.querySelector('.otp-sub').textContent = 'Enter the 6-digit code sent to ' + email;
    const inputsDiv = document.getElementById('otp-inputs');
    inputsDiv.innerHTML = Array(6).fill(0).map((_, i) =>
        `<input type="text" maxlength="1" class="otp-digit" data-idx="${i}" oninput="onOtpInput(this)" onkeydown="onOtpKeydown(event, this)">`
    ).join('');
    setTimeout(() => inputsDiv.querySelector('input').focus(), 100);
    let seconds = 300;
    clearInterval(otpInterval);
    otpInterval = setInterval(() => {
        seconds--;
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        document.getElementById('otp-countdown').textContent = `${m}:${String(s).padStart(2, '0')}`;
        if (seconds <= 0) { clearInterval(otpInterval); showToast('OTP expired.', 'error'); }
    }, 1000);
}

function onOtpInput(el) {
    el.value = el.value.replace(/[^0-9]/g, '');
    if (el.value && el.dataset.idx < 5) { el.nextElementSibling && el.nextElementSibling.focus(); }
}
function onOtpKeydown(e, el) {
    if (e.key === 'Backspace' && !el.value && el.dataset.idx > 0) { el.previousElementSibling && el.previousElementSibling.focus(); }
}

async function verifyOtp() {
    const digits = Array.from(document.querySelectorAll('.otp-digit')).map(i => i.value).join('');
    if (digits.length !== 6) return showToast('Please enter all 6 digits', 'error');
    try {
        const { data, error } = await sb.auth.verifyOtp({ email: otpEmail, token: digits, type: otpType });
        if (error) return showToast(error.message, 'error');
        clearInterval(otpInterval);
        closeOtpModal();
        showToast('Verification successful!', 'success');
        if (otpCallback) otpCallback(data);
    } catch (err) {
        showToast('Verification failed: ' + err.message, 'error');
    }
}

async function resendOtp() {
    try {
        if (otpType === 'signup') { await sb.auth.resend({ type: 'signup', email: otpEmail }); }
        else { await sb.auth.signInWithOtp({ email: otpEmail }); }
        showToast('New code sent to ' + otpEmail, 'info');
    } catch (err) { showToast('Failed to resend: ' + err.message, 'error'); }
}

function closeOtpModal() {
    document.getElementById('otp-modal').style.display = 'none';
    clearInterval(otpInterval);
}

function showEmailPreview(type, data) {
    const store = STORES.find(s => s.id === data.storeId) || STORES[0];
    let content = '';
    if (type === 'order-confirmation') {
        const itemsHtml = data.items.map(it =>
            `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eee"><span>${esc(it.emoji)} ${esc(it.name)} x${esc(it.qty)}</span><span>${formatRWF(it.price * it.qty)}</span></div>`
        ).join('');
        content = `
            <div class="email-header">
                <div><b>From:</b> ${esc(store.email)}</div>
                <div><b>To:</b> ${esc(data.customerEmail)}</div>
                <div><b>Subject:</b> Order Confirmation - ${esc(data.orderId || data.id)}</div>
            </div>
            <h3>Order Confirmed! 🎉</h3>
            <p style="color:#64748B;margin-bottom:16px">Hi ${esc(data.customerName)}, your order has been received.</p>
            <div style="background:white;padding:16px;border-radius:8px;margin-bottom:16px">
                <div style="font-weight:600;margin-bottom:8px">Order #${esc(data.orderId || data.id)}</div>
                <div style="font-size:0.85rem;color:#64748B">Store: ${esc(store.name)}</div>
                <div style="font-size:0.85rem;color:#64748B">Delivery: ${esc(data.customerAddress)}</div>
            </div>
            <div style="background:white;padding:16px;border-radius:8px;margin-bottom:16px">
                ${itemsHtml}
                <div style="display:flex;justify-content:space-between;padding:12px 0 0;font-weight:700;font-size:1.1rem;color:#2D6A4F">
                    <span>Total</span><span>${formatRWF(data.total)}</span>
                </div>
            </div>
            <p style="font-size:0.85rem;color:#64748B;text-align:center">Questions? Contact us at ${esc(store.phone)}</p>
        `;
    } else if (type === 'status-update') {
        content = `
            <div class="email-header">
                <div><b>From:</b> ${esc(store.email)}</div>
                <div><b>To:</b> ${esc(data.customerEmail)}</div>
                <div><b>Subject:</b> Order Update - ${esc(data.orderId || data.id)}</div>
            </div>
            <h3>Order Status Update</h3>
            <p>Hi ${esc(data.customerName)},</p>
            <p>Your order <b>#${esc(data.orderId || data.id)}</b> is now: <span style="background:#DCFCE7;color:#16A34A;padding:4px 12px;border-radius:20px;font-weight:600">${esc(data.status)}</span></p>
        `;
    } else if (type === 'delivery-confirmation') {
        content = `
            <div class="email-header">
                <div><b>From:</b> ${esc(store.email)}</div>
                <div><b>To:</b> ${esc(data.customerEmail)}</div>
                <div><b>Subject:</b> Delivery Completed - ${esc(data.orderId || data.id)}</div>
            </div>
            <h3>Your order has been delivered! ✅</h3>
            <p>Hi ${esc(data.customerName)},</p>
            <p>Your order <b>#${esc(data.orderId || data.id)}</b> has been delivered to:</p>
            <p style="background:white;padding:12px;border-radius:8px;font-weight:500">📍 ${esc(data.customerAddress)}</p>
            <p style="margin-top:12px;color:#64748B">Thank you for choosing ${esc(store.name)}!</p>
        `;
    }
    document.getElementById('email-preview-content').innerHTML = content;
    document.getElementById('email-modal').style.display = 'flex';
}

function statusTag(status) {
    const labels = {
        'awaiting-payment': 'Awaiting Payment',
        'pending': 'Pending',
        'confirmed': 'Confirmed',
        'delivering': 'Delivering',
        'delivered': 'Delivered',
        'cancelled': 'Cancelled'
    };
    return `<span class="tag tag-${esc(status)}">${esc(labels[status] || status)}</span>`;
}

function paymentLabel(method) {
    const labels = { mtn: '📱 MTN MoMo', cod: '💵 Cash on Delivery' };
    return esc(labels[method] || method);
}

// ═══════════════════════════════════════════
// PDF INVOICE GENERATOR
// ═══════════════════════════════════════════

// Cache the logo as base64 so we only fetch it once
let _logoDataUrl = null;
async function _getLogoDataUrl() {
    if (_logoDataUrl) return _logoDataUrl;
    try {
        const res = await fetch('icons/icon-512x512.png');
        const blob = await res.blob();
        _logoDataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
        return _logoDataUrl;
    } catch (e) {
        console.warn('Logo load failed, using fallback', e);
        return null;
    }
}

async function viewInvoice(orderId) {
    const order = Store.getOrders().find(o => o.id === orderId);
    if (!order) { showToast('Order not found', 'error'); return; }
    if (!window.jspdf) { showToast('PDF library still loading, try again', 'error'); return; }

    const store = STORES.find(s => s.id === order.store_id) || STORES[0];
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = 210;
    const margin = 15;

    // ── Brand colors ──
    const forest = [45, 106, 79];
    const coffee = [61, 47, 38];
    const slate = [100, 116, 139];
    const cream = [247, 243, 237];

    // ── HEADER BAR ──
    doc.setFillColor(...forest);
    doc.rect(0, 0, pageW, 38, 'F');

    // Real logo (white rounded tile behind it for contrast)
    const logo = await _getLogoDataUrl();
    if (logo) {
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(margin, 8, 22, 22, 3, 3, 'F');
        try { doc.addImage(logo, 'PNG', margin + 2, 10, 18, 18); } catch (e) { /* ignore */ }
    } else {
        // Fallback: drawn "P" circle
        doc.setFillColor(255, 255, 255);
        doc.circle(margin + 8, 19, 8, 'F');
        doc.setTextColor(...forest);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(20);
        doc.text('P', margin + 8, 23, { align: 'center' });
    }

    // Store name + tagline
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('Patel Stores', margin + 26, 17);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Fresh groceries delivered in Kigali', margin + 26, 24);

    // INVOICE label (right)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('INVOICE', pageW - margin, 20, { align: 'right' });

    // ── STORE + INVOICE META ──
    let y = 50;
    doc.setTextColor(...coffee);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(store.name, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...slate);
    doc.text(store.address, margin, y + 5);
    doc.text('Tel: ' + store.phone, margin, y + 10);
    doc.text('Email: ' + store.email, margin, y + 15);

    // Invoice details (right side)
    doc.setTextColor(...coffee);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Invoice #:', pageW - margin - 45, y);
    doc.text('Date:', pageW - margin - 45, y + 5);
    doc.text('Status:', pageW - margin - 45, y + 10);
    doc.text('Payment:', pageW - margin - 45, y + 15);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...slate);
    doc.text(String(order.id), pageW - margin, y, { align: 'right' });
    doc.text(formatDateTime(order.created_at), pageW - margin, y + 5, { align: 'right' });
    doc.text(String(order.status || 'pending').toUpperCase(), pageW - margin, y + 10, { align: 'right' });
    const payLabel = order.payment_method === 'cod' ? 'Cash on Delivery' : 'MTN Mobile Money';
    doc.text(payLabel, pageW - margin, y + 15, { align: 'right' });

    // ── BILL TO ──
    y = 78;
    const hasBusiness = order.business_name || order.tin_number;
    const billBoxH = hasBusiness ? 34 : 24;
    doc.setFillColor(...cream);
    doc.rect(margin, y, pageW - margin * 2, billBoxH, 'F');
    doc.setTextColor(...forest);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('BILL TO', margin + 4, y + 6);
    doc.setTextColor(...coffee);
    doc.setFontSize(10);
    let by = y + 12;
    // Business name shown prominently if present, else customer name
    if (order.business_name) {
        doc.setFont('helvetica', 'bold');
        doc.text(order.business_name, margin + 4, by);
        by += 5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...slate);
        doc.text('Attn: ' + (order.customer_name || 'Guest'), margin + 4, by);
        by += 5;
    } else {
        doc.text(order.customer_name || 'Guest', margin + 4, by);
        by += 5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...slate);
    }
    if (order.tin_number) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...coffee);
        doc.text('TIN: ' + order.tin_number, margin + 4, by);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...slate);
        by += 5;
    }
    doc.setFontSize(9);
    doc.setTextColor(...slate);
    doc.text('Phone: ' + (order.customer_phone || 'N/A'), margin + 4, by);
    by += 5;
    doc.text('Address: ' + (order.customer_address || 'N/A'), margin + 4, by);

    // ── ITEMS TABLE ──
    // Shift table down if business box is taller
    const tableShift = hasBusiness ? 10 : 0;
    y = 112 + tableShift;
    // Table header
    doc.setFillColor(...forest);
    doc.rect(margin, y, pageW - margin * 2, 9, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('ITEM', margin + 3, y + 6);
    doc.text('QTY', pageW - margin - 60, y + 6, { align: 'center' });
    doc.text('PRICE', pageW - margin - 35, y + 6, { align: 'right' });
    doc.text('TOTAL', pageW - margin - 3, y + 6, { align: 'right' });

    // Table rows
    y += 9;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...coffee);
    doc.setFontSize(9);
    let subtotal = 0;
    (order.items || []).forEach((it, i) => {
        const lineTotal = it.price * it.qty;
        subtotal += lineTotal;
        if (i % 2 === 0) {
            doc.setFillColor(250, 248, 245);
            doc.rect(margin, y, pageW - margin * 2, 8, 'F');
        }
        // Truncate long names
        let name = it.name || '';
        if (name.length > 45) name = name.substring(0, 43) + '..';
        doc.text(name, margin + 3, y + 5.5);
        doc.text(String(it.qty), pageW - margin - 60, y + 5.5, { align: 'center' });
        doc.text(formatRWF(it.price), pageW - margin - 35, y + 5.5, { align: 'right' });
        doc.text(formatRWF(lineTotal), pageW - margin - 3, y + 5.5, { align: 'right' });
        y += 8;
    });

    // ── TOTALS ──
    y += 4;
    const delivery = order.total - subtotal;
    doc.setDrawColor(...slate);
    doc.setLineWidth(0.2);
    doc.line(pageW - margin - 70, y, pageW - margin, y);
    y += 6;
    doc.setFontSize(9);
    doc.setTextColor(...slate);
    doc.text('Subtotal:', pageW - margin - 70, y);
    doc.text(formatRWF(subtotal), pageW - margin - 3, y, { align: 'right' });
    y += 6;
    doc.text('Delivery Fee:', pageW - margin - 70, y);
    doc.text(delivery === 0 ? 'FREE' : formatRWF(delivery), pageW - margin - 3, y, { align: 'right' });
    y += 8;
    // Grand total box
    doc.setFillColor(...forest);
    doc.rect(pageW - margin - 73, y - 5, 73, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('TOTAL:', pageW - margin - 70, y + 1.5);
    doc.text(formatRWF(order.total), pageW - margin - 3, y + 1.5, { align: 'right' });

    // ── FOOTER ──
    const footerY = 275;
    doc.setDrawColor(...cream);
    doc.setLineWidth(0.5);
    doc.line(margin, footerY - 6, pageW - margin, footerY - 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...forest);
    doc.text('Thank you for shopping with Patel Stores!', pageW / 2, footerY, { align: 'center' });
    doc.setFontSize(7.5);
    doc.setTextColor(...slate);
    doc.text('Questions? Contact us at ' + store.phone + '  |  patelstoresrw.com', pageW / 2, footerY + 5, { align: 'center' });

    // Save
    // Instead of saving directly, show a preview the user can view then download
    const pdfBlob = doc.output('blob');
    const pdfUrl = URL.createObjectURL(pdfBlob);
    const fileName = 'Invoice-' + order.id + '.pdf';

    const content = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
            <div>
                <div style="font-weight:700;font-size:1rem;color:var(--coffee)">Invoice ${esc(order.id)}</div>
                <div style="font-size:0.8rem;color:var(--slate)">${esc(order.customer_name || 'Guest')} · ${formatRWF(order.total)}</div>
            </div>
            <button class="btn btn-primary" onclick="_saveInvoicePdf('${pdfUrl}','${escJs(fileName)}')">⬇ Download PDF</button>
        </div>
        <iframe src="${pdfUrl}" style="width:100%;height:60vh;border:1px solid var(--cream-dark);border-radius:8px" title="Invoice preview"></iframe>
    `;
    document.getElementById('invoice-preview-content').innerHTML = content;
    document.getElementById('invoice-modal').style.display = 'flex';
}

// Trigger the actual file download from the preview
function _saveInvoicePdf(url, fileName) {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Invoice downloaded!', 'success');
}

// Backward-compatible alias (older buttons may call downloadInvoice)
const downloadInvoice = viewInvoice;

// Close invoice modal and free the blob URL
function _closeInvoiceModal() {
    const modal = document.getElementById('invoice-modal');
    const iframe = modal.querySelector('iframe');
    if (iframe && iframe.src.startsWith('blob:')) {
        try { URL.revokeObjectURL(iframe.src); } catch (e) {}
    }
    modal.style.display = 'none';
    document.getElementById('invoice-preview-content').innerHTML = '';
}
