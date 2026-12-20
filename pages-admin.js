window._newOrderAlerts = window._newOrderAlerts || 0;

/** Fired by Store.subscribeToOrders() whenever an order is inserted. */
function handleNewOrderAlert(order) {
    window._newOrderAlerts++;
    playAlertSound();
    showToast(`New order ${order.id}, ${formatRWF(order.total)}`, 'success');
    // Never redraw the screen while someone is typing or choosing a driver
    if (['admin', 'admin-orders', 'admin-payments'].includes(currentRoute) && !_adminIsTyping()) renderApp();
}

function _adminIsTyping() {
    return /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || '') || document.getElementById('order-detail-modal').style.display !== 'none';
}

/** Runs a save once, with the button locked, and shows any problem in plain words. */
async function adminRun(btn, work) {
    if (btn?.disabled) return;
    if (btn) { btn.disabled = true; btn.classList.add('busy'); }
    try { return await work(); }
    catch (err) {
        console.error('[Admin]', err);
        showToast(navigator.onLine ? 'Not saved: ' + err.message : 'Not saved. Check your internet connection.', 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.classList.remove('busy'); }
    }
}

/** Small photo for lists. Falls back to the original if the small copy is unavailable. */
function adminThumb(src, size = 120) {
    return src ? `<img loading="lazy" decoding="async" src="${escUrl(resizedImage(src, size))}" data-original="${escUrl(src)}" onerror="imageFallback(this)" alt="">` : '';
}

/** Phone photos are often 4 MB or more. Shrink them before upload so they save quickly and load fast for customers. */
async function shrinkPhoto(file, max = 1200) {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        await new Promise((ok, bad) => { img.onload = ok; img.onerror = () => bad(new Error('This photo type is not supported. Use JPG or PNG.')); img.src = url; });
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.85);
    } finally { URL.revokeObjectURL(url); }
}

/** Get the latest orders, for example after another employee changed one. */
async function refreshAdminOrders(btn) {
    await adminRun(btn, async () => {
        if (!await Store.refreshOrders()) throw new Error('could not get the latest orders');
        if (btn) showToast('Orders are up to date');
        if (['admin', 'admin-orders', 'admin-payments'].includes(currentRoute) && !_adminIsTyping()) renderApp();
    });
}

// Coming back to the admin after a minute away: get the latest orders quietly
let _adminHiddenAt = 0;
document.addEventListener('visibilitychange', () => {
    if (document.hidden) { _adminHiddenAt = Date.now(); return; }
    if (Store.getCurrentUser()?.role === 'admin' && Date.now() - _adminHiddenAt > 60000 && ['admin', 'admin-orders', 'admin-payments'].includes(currentRoute)) refreshAdminOrders();
});

// Line icons (feather-style) used across the admin sidebar
const ADMIN_ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    orders: '<path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4"/>',
    payments: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    customers: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/>',
    drivers: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7M5.5 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18.5 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>',
    products: '<path d="M20.59 13.41 13.42 20.6a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/>',
    categories: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    flyers: '<path d="M3 11l18-5v12L3 14v-3zM11.6 16.8a3 3 0 0 1-5.8-1.6"/>',
    hero: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    analytics: '<path d="M3 3v18h18M7 14l3-3 3 3 5-5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 8.9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 8.9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
};

function toggleAdminMenu(open) {
    const side = document.getElementById('admin-side');
    const scrim = document.getElementById('admin-scrim');
    if (!side) return;
    const show = open === undefined ? !side.classList.contains('open') : open;
    side.classList.toggle('open', show);
    if (scrim) scrim.style.display = show ? 'block' : 'none';
}

function adminShell(activeTab, content) {
    document.getElementById('order-detail-modal').style.display = 'none';
    stopBarcodeScanner(); // never leave the camera running after changing screen
    const user = Store.getCurrentUser() || { name: 'Admin' };
    const initial = (user.name || 'A').charAt(0).toUpperCase();
    const toCheck = _paymentsToCheck().length;
    const fresh = Store.getOrders().filter(o => o.status === 'pending').length;
    const badge = n => n > 0 ? `<span class="admin-nav-ct">${n}</span>` : '';

    const link = (tab, route, label, extra = '') => `
        <a class="admin-nav ${activeTab === tab ? 'active' : ''}" href="#" ${activeTab === tab ? 'aria-current="page"' : ''} onclick="toggleAdminMenu(false);navigate('${route}');return false">
            <svg viewBox="0 0 24 24" aria-hidden="true">${ADMIN_ICONS[tab] || ''}</svg>
            <span>${label}</span>${extra}
        </a>`;
    const group = (label, links) => `<div class="admin-nav-grp"><div class="admin-nav-label">${label}</div>${links}</div>`;

    const nav = group('Every day',
            link('dashboard', 'admin', 'Home') + link('orders', 'admin-orders', 'Orders', badge(fresh))
            + link('payments', 'admin-payments', 'Payments', badge(toCheck)) + link('products', 'admin-products', 'Products'))
        + group('People', link('customers', 'admin-customers', 'Customers') + link('drivers', 'admin-drivers', 'Drivers'))
        + group('Website', link('categories', 'admin-categories', 'Categories') + link('flyers', 'admin-flyers', 'Flyers') + link('hero', 'admin-hero', 'Home banner'))
        + group('Manager', link('analytics', 'admin-analytics', 'Analytics') + link('settings', 'admin-settings', 'Settings'));

    const tab = (id, route, label, n = 0) => `
        <button class="${activeTab === id ? 'on' : ''}" onclick="navigate('${route}')">
            <svg viewBox="0 0 24 24" aria-hidden="true">${ADMIN_ICONS[id]}</svg>${label}${badge(n)}
        </button>`;

    return `
        <div class="admin-layout">
            <div class="admin-mtop">
                <div class="admin-brand"><div class="admin-logo">P</div><b>Patel Stores</b></div>
            </div>
            <div class="admin-scrim" id="admin-scrim" onclick="toggleAdminMenu(false)"></div>
            <aside class="admin-sidebar" id="admin-side">
                <div class="admin-brand admin-brand-top"><div class="admin-logo">P</div><b>Patel Stores</b></div>
                <nav class="admin-nav-wrap" aria-label="Admin">${nav}</nav>
                <div class="admin-userfoot">
                    <div class="admin-av">${esc(initial)}</div>
                    <div class="admin-uinfo"><div class="nm">${esc(user.name || 'Admin')}</div></div>
                    <button class="admin-signout" onclick="doLogout()">Sign out</button>
                </div>
            </aside>
            <div class="admin-content">${content}</div>
            <nav class="admin-tabs" aria-label="Main screens">
                ${tab('dashboard', 'admin', 'Home')}${tab('orders', 'admin-orders', 'Orders', fresh)}${tab('payments', 'admin-payments', 'Payments', toCheck)}${tab('products', 'admin-products', 'Products')}
                <button class="${['dashboard', 'orders', 'payments', 'products'].includes(activeTab) ? '' : 'on'}" onclick="toggleAdminMenu()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>More</button>
            </nav>
        </div>
    `;
}

// ── Orders: plain names and the one next step for each stage ──
const ORDER_STAGES = {
    'awaiting-payment': 'Waiting for payment',
    pending: 'New order',
    confirmed: 'Getting ready',
    delivering: 'On the way',
    delivered: 'Delivered',
    cancelled: 'Cancelled'
};
const OPEN_STAGES = ['awaiting-payment', 'pending', 'confirmed', 'delivering'];
const stageTag = status => `<span class="tag tag-${esc(status)}">${esc(ORDER_STAGES[status] || status)}</span>`;
const _paymentsToCheck = () => Store.getOrders().filter(o => o.status === 'awaiting-payment' && o.payment_proof);

function _nextStep(o) {
    const id = escJs(o.id);
    if (o.status === 'awaiting-payment') return o.payment_proof
        ? `<button class="btn btn-primary" onclick="navigate('admin-payments')">Check payment</button>`
        : `<span class="a-wait">No payment screenshot yet. Call the customer.</span>`;
    if (o.status === 'pending') return `<button class="btn btn-primary" onclick="changeOrderStatus('${id}','confirmed',this)">Accept order</button>`;
    if (o.status === 'confirmed') {
        const drivers = Store.getDrivers();
        if (!drivers.length) return `<button class="btn btn-primary" onclick="changeOrderStatus('${id}','delivering',this)">Send for delivery</button>`;
        return `<select class="form-input" aria-label="Driver for ${esc(o.id)}"><option value="">Choose a driver</option>${drivers.map(d => `<option value="${esc(d.id)}" ${o.driver_id === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select>
            <button class="btn btn-primary" onclick="assignDriverToOrder('${id}',this.previousElementSibling.value,this)">Send with driver</button>`;
    }
    if (o.status === 'delivering') return `<button class="btn btn-primary" onclick="changeOrderStatus('${id}','delivered',this)">Mark as delivered</button>`;
    return '';
}

// ── Helper: Order Card (used everywhere instead of table rows) ──
function orderCard(o, showActions = false) {
    const items = o.items || [];
    const count = items.reduce((s, it) => s + it.qty, 0);
    const driver = o.driver_id && Store.getDrivers().find(d => d.id === o.driver_id);
    return `
        <article class="a-order s-${esc(o.status)}">
            <div class="a-order-top">
                <div>${stageTag(o.status)}<h3>${esc(o.customer_name || 'Guest')}</h3><p class="a-dim">${esc(o.id)}, ${formatDateTime(o.created_at)}</p></div>
                <div class="a-order-sum"><b>${formatRWF(o.total)}</b><span class="a-dim">${o.payment_method === 'cod' ? 'Cash on delivery' : o.payment_verified ? 'MoMo, paid' : 'MoMo'}</span></div>
            </div>
            <p class="a-contact">${o.customer_phone ? `<a href="tel:${esc(String(o.customer_phone).replace(/[^\d+]/g, ''))}">${esc(o.customer_phone)}</a>` : 'No phone'}<span>${esc(o.customer_address || 'No address')}</span></p>
            ${o.business_name || o.tin_number ? `<p class="a-dim">${esc(o.business_name || '')} ${o.tin_number ? 'TIN ' + esc(o.tin_number) : ''}</p>` : ''}
            <p class="a-items"><b>${esc(count)} item${count === 1 ? '' : 's'}:</b> ${items.slice(0, 4).map(it => `${esc(it.qty)} × ${esc(it.name)}`).join(', ')}${items.length > 4 ? ` and ${items.length - 4} more` : ''}</p>
            ${driver ? `<p class="a-dim">Driver: ${esc(driver.name)}</p>` : ''}
            <div class="a-order-act">
                ${showActions ? _nextStep(o) : ''}
                <button class="btn btn-outline" onclick="showOrderDetail('${escJs(o.id)}')">See order</button>
            </div>
        </article>`;
}

// ═══════════════════════════════════════════
// HOME
// ═══════════════════════════════════════════
function renderAdminDashboard() {
    const orders = Store.getOrders();
    const products = Store.getProducts();
    const n = s => orders.filter(o => o.status === s).length;
    const today = _todayStr();
    const todays = orders.filter(o => _dayInStoreTz(o.created_at) === today && o.status !== 'cancelled');
    const open = orders.filter(o => OPEN_STAGES.includes(o.status));
    const soldOut = products.filter(p => p.stock === 0).length;
    const first = String(Store.getCurrentUser()?.name || '').split(' ')[0];

    const job = (num, label, click) => `
        <button class="a-job ${num ? 'has' : ''}" onclick="${click}"><b>${num}</b><span>${label}</span></button>`;

    document.getElementById('page-container').innerHTML = adminShell('dashboard', `
        <div class="admin-header">
            <div><h1>Hello${first ? ', ' + esc(first) : ''}</h1>
            <p class="a-dim">Today: ${todays.length} order${todays.length === 1 ? '' : 's'}, ${formatRWF(todays.reduce((s, o) => s + o.total, 0))}</p></div>
            <button class="btn btn-outline" onclick="refreshAdminOrders(this)">Refresh</button>
        </div>
        <h2>What needs doing</h2>
        <div class="a-jobs">
            ${job(_paymentsToCheck().length, 'Payments to check', "navigate('admin-payments')")}
            ${job(n('pending'), 'New orders to accept', "showOrders('pending')")}
            ${job(n('confirmed'), 'Orders to send out', "showOrders('confirmed')")}
            ${job(n('delivering'), 'On the way', "showOrders('delivering')")}
            ${job(soldOut, 'Products sold out', "showProducts('out')")}
        </div>
        <div class="a-quick">
            <button class="btn btn-primary btn-lg" onclick="navigate('admin-products');openBarcodeScanner()">Scan a product</button>
            <button class="btn btn-outline btn-lg" onclick="navigate('admin-products');showAddProductForm()">Add a product</button>
        </div>
        <div class="a-head"><h2>Open orders</h2>${open.length > 5 ? `<button class="btn btn-ghost" onclick="showOrders('all')">See all ${open.length}</button>` : ''}</div>
        ${open.slice(0, 5).map(o => orderCard(o, true)).join('')}
        ${open.length ? '' : '<div class="a-empty"><h3>No open orders</h3><p>New orders will appear here with a sound.</p></div>'}
    `);
}

/** Open the Orders screen on one stage, across all days. */
function showOrders(stage) {
    _orderDateMode = 'open'; _orderFilter = stage; _orderQuery = ''; _ordersShown = ADMIN_PAGE;
    navigate('admin-orders');
}

// ═══════════════════════════════════════════
// ORDERS
// ═══════════════════════════════════════════
const ADMIN_PAGE = 30; // how many orders, products or customers are drawn at a time
let _orderFilter = 'all';
// Starts on every unfinished order, whatever day it came in, so nothing is missed overnight
let _orderDateMode = 'open'; // 'open' | 'today' | 'range' | 'all'
let _orderDateFrom = null;
let _orderDateTo = null;
let _orderQuery = '';
let _ordersShown = ADMIN_PAGE;

// STORE_TZ (Africa/Kigali) is defined in data.js. "Today" and each order's day
// are computed in the store's timezone so they mean the store's day no matter
// where the admin is viewing from.
const _storeDayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: STORE_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

// Returns YYYY-MM-DD for a given date (or now) in the store's timezone.
function _dayInStoreTz(dateLike) {
    const d = dateLike ? new Date(dateLike) : new Date();
    return isNaN(d) ? '' : _storeDayFormat.format(d);
}

function _todayStr() {
    return _dayInStoreTz();
}

function _filterOrdersByDate(orders) {
    if (_orderDateMode === 'open') return orders.filter(o => OPEN_STAGES.includes(o.status));
    if (_orderDateMode === 'today') {
        const today = _todayStr();
        return orders.filter(o => _dayInStoreTz(o.created_at) === today);
    }
    if (_orderDateMode === 'range' && _orderDateFrom && _orderDateTo) {
        return orders.filter(o => {
            const d = _dayInStoreTz(o.created_at);
            return d >= _orderDateFrom && d <= _orderDateTo;
        });
    }
    return orders;
}

function renderAdminOrders() {
    window._newOrderAlerts = 0;
    const scoped = _filterOrdersByDate(Store.getOrders());
    const stages = _orderDateMode === 'open' ? OPEN_STAGES : Object.keys(ORDER_STAGES);
    if (_orderFilter !== 'all' && !stages.includes(_orderFilter)) _orderFilter = 'all';
    const chip = (id, label, n) => `<button class="a-chip ${_orderFilter === id ? 'on' : ''}" aria-pressed="${_orderFilter === id}" onclick="setOrderFilter('${id}')">${label} <b>${n}</b></button>`;
    const mode = (id, label) => `<button class="${_orderDateMode === id ? 'on' : ''}" aria-pressed="${_orderDateMode === id}" onclick="setOrderDateMode('${id}')">${label}</button>`;

    document.getElementById('page-container').innerHTML = adminShell('orders', `
        <div class="admin-header"><h1>Orders</h1><button class="btn btn-outline" onclick="refreshAdminOrders(this)">Refresh</button></div>
        <div class="a-tools">
            <div class="a-seg">${mode('open', 'Not finished')}${mode('today', 'Today')}${mode('all', 'All')}${mode('range', 'Pick dates')}</div>
            <input type="search" class="form-input a-search" placeholder="Name, phone or order number" aria-label="Search orders" value="${esc(_orderQuery)}" oninput="_orderQuery=this.value;_ordersShown=ADMIN_PAGE;_drawAdminOrders()">
        </div>
        ${_orderDateMode === 'range' ? `<div class="a-dates">
            <label>From <input type="date" id="order-date-from" class="form-input" value="${_orderDateFrom || ''}"></label>
            <label>To <input type="date" id="order-date-to" class="form-input" value="${_orderDateTo || ''}"></label>
            <button class="btn btn-secondary" onclick="applyOrderDateRange()">Show orders</button></div>` : ''}
        <div class="a-chips">${chip('all', 'All', scoped.length)}${stages.map(s => chip(s, ORDER_STAGES[s], scoped.filter(o => o.status === s).length)).join('')}</div>
        <div id="admin-orders-list"></div>
    `);
    _drawAdminOrders();
}

function _drawAdminOrders() {
    const q = _orderQuery.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    // A search looks through every order, so nobody has to guess the right tab first
    const list = !q
        ? _filterOrdersByDate(Store.getOrders()).filter(o => _orderFilter === 'all' || o.status === _orderFilter)
        : Store.getOrders().filter(o => (`${o.id} ${o.customer_name || ''} ${o.business_name || ''}`.toLowerCase().includes(q) || (digits.length > 2 && String(o.customer_phone || '').replace(/\D/g, '').includes(digits))));
    document.getElementById('admin-orders-list').innerHTML =
        list.slice(0, _ordersShown).map(o => orderCard(o, true)).join('')
        + _moreButton(list.length, _ordersShown, '_ordersShown+=ADMIN_PAGE;_drawAdminOrders()')
        + (list.length ? '' : `<div class="a-empty"><h3>${q ? 'No order matches your search' : _orderDateMode === 'open' ? 'Nothing waiting here' : 'No orders here'}</h3>${_orderDateMode !== 'all' ? `<p><a href="#" onclick="setOrderDateMode('all');return false">Look in all orders</a></p>` : ''}</div>`);
}

function _moreButton(total, shown, click) {
    return total > shown ? `<div class="a-more"><p class="a-dim">Showing ${shown} of ${total.toLocaleString()}</p><button class="btn btn-outline btn-lg" onclick="${click}">Show more</button></div>` : '';
}

function setOrderFilter(status) {
    _orderFilter = status;
    _ordersShown = ADMIN_PAGE;
    renderAdminOrders();
}

function setOrderDateMode(mode) {
    _orderDateMode = mode;
    _ordersShown = ADMIN_PAGE;
    renderAdminOrders();
}

function applyOrderDateRange() {
    const from = document.getElementById('order-date-from').value;
    const to = document.getElementById('order-date-to').value;
    if (!from || !to) return showToast('Pick both a start and end date', 'error');
    if (from > to) return showToast('Start date must be before end date', 'error');
    _orderDateFrom = from;
    _orderDateTo = to;
    _ordersShown = ADMIN_PAGE;
    renderAdminOrders();
}

function showOrderDetail(orderId) {
    const o = Store.getOrders().find(ord => ord.id === orderId);
    if (!o) return;
    const store = STORES.find(s => s.id === o.store_id);
    const products = Store.getProducts();

    let subtotal = 0;
    const itemsHtml = o.items.map(it => {
        const lineTotal = it.price * it.qty;
        subtotal += lineTotal;
        const liveProduct = products.find(p => p.id === it.productId);
        const img = it.image || liveProduct?.image || (liveProduct?.images && liveProduct.images[0]) || null;
        const thumb = img
            ? `<img src="${escUrl(resizedImage(img, 120))}" style="width:48px;height:48px;border-radius:8px;object-fit:contain;background:#fff;flex-shrink:0" onerror="this.outerHTML='<span style=\\'font-size:1.6rem\\'>${escJs(esc(it.emoji || '📦'))}</span>'">`
            : `<span style="font-size:1.6rem;width:48px;text-align:center;flex-shrink:0">${esc(it.emoji || '📦')}</span>`;
        return `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--cream-dark)">
                ${thumb}
                <div style="flex:1;min-width:0">
                    <div style="font-weight:600;font-size:0.88rem;color:var(--coffee)">${esc(it.name)}</div>
                    <div style="font-size:0.78rem;color:var(--slate)">${formatRWF(it.price)} × ${esc(it.qty)}</div>
                </div>
                <div style="font-weight:700;color:var(--forest);white-space:nowrap">${formatRWF(lineTotal)}</div>
            </div>`;
    }).join('');
    const delivery = o.total - subtotal;

    const content = `
        <div style="padding:4px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                <span style="font-weight:700;font-family:var(--font-mono);font-size:1rem">${esc(o.id)}</span>
                ${stageTag(o.status)}
            </div>
            <div style="font-size:0.8rem;color:var(--slate);margin-bottom:16px">${esc(store?.name || '')} · ${formatDateTime(o.created_at)}</div>

            <div style="background:#F0F7F4;border-radius:10px;padding:12px;margin-bottom:16px">
                <div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--light-slate);margin-bottom:6px">Customer</div>
                <div style="font-size:0.95rem;font-weight:600;color:var(--coffee)">👤 ${esc(o.customer_name || 'Guest')}</div>
                ${o.business_name ? `<div style="font-size:0.85rem;color:var(--coffee);margin-top:3px">🏢 ${esc(o.business_name)}</div>` : ''}
                ${o.tin_number ? `<div style="font-size:0.85rem;color:var(--slate);margin-top:3px">🧾 TIN: ${esc(o.tin_number)}</div>` : ''}
                <div style="font-size:0.85rem;color:var(--slate);margin-top:3px">📞 ${esc(o.customer_phone || 'No phone')}</div>
                <div style="font-size:0.85rem;color:var(--slate);margin-top:3px">📍 ${esc(o.customer_address || 'No address')}</div>
                ${o.customer_email ? `<div style="font-size:0.85rem;color:var(--slate);margin-top:3px">✉️ ${esc(o.customer_email)}</div>` : ''}
            </div>

            <div style="background:var(--cream-light);border-radius:10px;padding:12px;margin-bottom:16px">
                <div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--light-slate);margin-bottom:6px">Items (${esc(o.items.reduce((s,it)=>s+it.qty,0))})</div>
                ${itemsHtml}
                <div style="display:flex;justify-content:space-between;padding:8px 0 0;font-size:0.85rem;color:var(--slate)">
                    <span>Subtotal</span><span>${formatRWF(subtotal)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:0.85rem;color:var(--slate)">
                    <span>Delivery</span><span>${delivery === 0 ? 'FREE' : formatRWF(delivery)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;padding:8px 0 0;font-weight:800;font-size:1.05rem;color:var(--forest);border-top:1px solid var(--cream-dark);margin-top:4px">
                    <span>Total</span><span>${formatRWF(o.total)}</span>
                </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
                <span style="font-size:0.85rem;color:var(--slate)">Payment</span>
                <span style="font-size:0.85rem;font-weight:600">${paymentLabel(o.payment_method)} ${o.payment_verified ? '✓' : ''}</span>
            </div>

            ${o.payment_proof ? `
            <div style="margin-bottom:16px">
                <div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--light-slate);margin-bottom:6px">Payment Screenshot</div>
                <img src="${escUrl(o.payment_proof)}" style="max-width:100%;border-radius:10px;border:1px solid var(--cream-dark);cursor:pointer" onclick="window.open(this.src,'_blank')">
            </div>` : ''}

            <div class="a-detail-act">
                <button class="btn btn-primary btn-full" onclick="downloadInvoice('${escJs(o.id)}')">Open invoice</button>
                <label>Made a mistake? Change the stage
                    <select class="form-input" onchange="changeOrderStatus('${escJs(o.id)}',this.value,this)">${Object.entries(ORDER_STAGES).map(([v, l]) => `<option value="${v}" ${o.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
                </label>
            </div>
        </div>
    `;
    document.getElementById('order-detail-content').innerHTML = content;
    document.getElementById('order-detail-modal').style.display = 'flex';
}

/** After an order changes, redraw whichever screen is open. */
function _orderChanged(message) {
    showToast(message);
    document.getElementById('order-detail-modal').style.display = 'none';
    document.activeElement?.blur?.();
    const y = window.scrollY;
    renderApp();
    window.scrollTo({ top: y, behavior: 'instant' });
}

async function changeOrderStatus(orderId, status, btn) {
    const o = Store.getOrders().find(x => x.id === orderId);
    if (!o || o.status === status) return;
    if (status === 'cancelled' && !confirm(`Cancel the order for ${o.customer_name || 'this customer'}?`)) { if (btn) btn.value = o.status; return; }
    await adminRun(btn, async () => {
        await Store.updateOrderStatus(orderId, status);
        _orderChanged(`${o.customer_name || orderId}: ${ORDER_STAGES[status]}`);
    });
}

async function assignDriverToOrder(orderId, driverId, btn) {
    if (!driverId) return showToast('Choose a driver first', 'error');
    await adminRun(btn, async () => {
        await Store.assignDriver(orderId, driverId);
        _orderChanged('Sent with ' + (Store.getDrivers().find(d => d.id === driverId)?.name || 'driver'));
    });
}

// ═══════════════════════════════════════════
// PAYMENTS
// ═══════════════════════════════════════════
function renderAdminPayments() {
    const orders = Store.getOrders();
    const awaitingPayment = _paymentsToCheck();
    const verifiedRecently = orders.filter(o => o.payment_verified && o.payment_method !== 'cod').slice(0, 10);

    const awaitingCards = awaitingPayment.length === 0
        ? '<div class="empty-state" style="padding:var(--gap-lg)"><div class="empty-icon">✅</div><h3>No payments to check</h3></div>'
        : awaitingPayment.map(o => `
            <div class="card" style="margin-bottom:10px;border-left:3px solid #B45309">
                <div class="card-body" style="padding:12px">
                    <div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:6px;margin-bottom:8px">
                        <div>
                            <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px">
                                <span style="font-weight:700;font-family:var(--font-mono);font-size:0.82rem">${esc(o.id)}</span>
                                ${stageTag(o.status)}
                            </div>
                            <div style="font-weight:600;font-size:0.9rem">${esc(o.customer_name)}</div>
                            <div style="font-size:0.78rem;color:var(--slate)">${esc(o.customer_phone)} · ${esc(o.customer_email)}</div>
                            <div style="font-size:0.78rem;color:var(--slate)">📍 ${esc(o.customer_address)}</div>
                        </div>
                        <div style="text-align:right">
                            <div style="font-weight:800;color:var(--forest);font-size:1.1rem">${formatRWF(o.total)}</div>
                            <div style="font-size:0.72rem;color:var(--light-slate)">${formatDateTime(o.created_at)}</div>
                        </div>
                    </div>
                    <div style="background:var(--cream-light);border-radius:8px;padding:8px 10px;margin-bottom:8px">
                        <div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--light-slate);margin-bottom:4px">Items (${esc(o.items.reduce((s,it)=>s+it.qty,0))})</div>
                        ${o.items.map(it => `
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:3px 0;font-size:0.82rem">
                                <span style="color:var(--coffee)">${esc(it.emoji || '📦')} ${esc(it.name)}</span>
                                <span style="font-weight:700;color:var(--forest);white-space:nowrap">× ${esc(it.qty)}</span>
                            </div>
                        `).join('')}
                    </div>
                    <div style="margin-bottom:10px">
                        <div style="font-weight:600;font-size:0.78rem;margin-bottom:4px">Payment Screenshot:</div>
                        <img loading="lazy" src="${escUrl(o.payment_proof)}" alt="Payment screenshot" style="cursor:zoom-in;max-width:100%;max-height:420px;border-radius:var(--radius-md);border:1px solid var(--cream-dark)" onclick="window.open(this.src,'_blank')">
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                        <button class="btn btn-primary" style="flex:2" onclick="verifyPayment('${escJs(o.id)}',true,this)">Money received</button>
                        <button class="btn btn-outline a-del" style="flex:1" onclick="verifyPayment('${escJs(o.id)}',false,this)">Reject</button>
                    </div>
                </div>
            </div>
        `).join('');

    const content = `
        <div class="admin-header">
            <div>
                <h1>Payments</h1>
                <p style="color:var(--slate);font-size:0.82rem">Check that the amount and name on the screenshot match, and that the money is in your MoMo account.</p>
            </div>
            ${awaitingPayment.length > 0 ? `<span class="tag tag-awaiting-payment" style="font-size:0.78rem;padding:5px 12px">${awaitingPayment.length} pending</span>` : ''}
        </div>

        <h3 style="margin-bottom:var(--gap-sm);font-size:0.95rem">To check</h3>
        ${awaitingCards}

        ${verifiedRecently.length > 0 ? `
            <h3 style="margin:var(--gap-lg) 0 var(--gap-sm);font-size:0.95rem">Confirmed recently</h3>
            ${verifiedRecently.map(o => orderCard(o)).join('')}
        ` : ''}
    `;

    document.getElementById('page-container').innerHTML = adminShell('payments', content);
}

async function verifyPayment(orderId, approved, btn) {
    const o = Store.getOrders().find(x => x.id === orderId);
    if (!approved && !confirm(`Reject this payment? The order for ${o?.customer_name || 'this customer'} will be cancelled.`)) return;
    await adminRun(btn, async () => {
        const { error } = await sb.from('orders').update({ payment_verified: approved, status: approved ? 'pending' : 'cancelled' }).eq('id', orderId).select().single();
        if (error) throw new Error(error.message);
        await Store.refreshOrders();
        showToast(approved ? 'Payment confirmed. The order is now in New orders.' : 'Payment rejected. The order was cancelled.', approved ? 'success' : 'error');
        renderAdminPayments();
    });
}

// ═══════════════════════════════════════════
// PRODUCTS
// ═══════════════════════════════════════════
let _prodQuery = '', _prodFilter = 'all', _prodCat = '', _prodShown = ADMIN_PAGE, _prodTimer = null;
const PRODUCT_FILTERS = {
    all: ['All', () => true],
    out: ['Sold out', p => p.stock === 0],
    low: ['5 or fewer left', p => p.stock > 0 && p.stock <= 5],
    hidden: ['Hidden', p => p.available === false],
    nophoto: ['No photo', p => !_images(p).length]
};

function showProducts(filter) {
    _prodFilter = filter; _prodQuery = ''; _prodCat = ''; _prodShown = ADMIN_PAGE;
    navigate('admin-products');
}

function renderAdminProducts() {
    const catOptions = _orderedCategories().map(c => `<option value="${esc(c.id)}">${esc(categoryLabel(c))}</option>`).join('');
    document.getElementById('page-container').innerHTML = adminShell('products', `
        <div class="admin-header">
            <h1>Products</h1>
            <div class="a-btns"><button class="btn btn-outline" onclick="openBarcodeScanner()">Scan barcode</button><button class="btn btn-primary" onclick="showAddProductForm()">Add product</button></div>
        </div>

        <div id="barcode-scanner-container" class="a-panel" style="display:none">
            <div class="a-head"><h2>Scan a barcode</h2><button class="btn btn-ghost" onclick="closeBarcodeScanner()">Close</button></div>
            <div id="barcode-reader"></div>
            <form class="a-inline" onsubmit="searchByBarcode(document.getElementById('manual-barcode').value);return false">
                <input type="text" inputmode="numeric" class="form-input" id="manual-barcode" placeholder="Or type the barcode number" aria-label="Barcode number">
                <button class="btn btn-secondary">Find</button>
            </form>
            <div id="barcode-result" style="display:none"></div>
        </div>

        <div class="a-tools">
            <input type="search" class="form-input a-search" id="prod-search" placeholder="Product name or barcode" aria-label="Search products" value="${esc(_prodQuery)}" oninput="searchAdminProducts(this.value)">
            <select class="form-input" aria-label="Category" id="prod-cat-filter" onchange="_prodCat=this.value;_prodShown=ADMIN_PAGE;_drawAdminProducts()"><option value="">All categories</option>${catOptions}</select>
        </div>
        <div class="a-chips" id="prod-chips"></div>
        <div id="admin-products-list"></div>

        <div id="product-form" class="modal-overlay" style="display:none">
            <form class="modal-card a-form" onsubmit="saveProductForm();return false">
                <div class="a-head"><h2 id="pf-title"></h2><button type="button" class="btn btn-ghost" onclick="closeProductForm()">Close</button></div>
                <input type="hidden" id="pf-id">
                <div class="form-group"><label for="pf-name">Product name and size</label><input type="text" class="form-input" id="pf-name" placeholder="Madhoor Turmeric Powder 500g" required></div>
                <div class="form-row">
                    <div class="form-group"><label for="pf-price">Price (RWF)</label><input type="number" inputmode="numeric" class="form-input" id="pf-price" min="1" required></div>
                    <div class="form-group"><label for="pf-stock">How many in stock</label><input type="number" inputmode="numeric" class="form-input" id="pf-stock" min="0" placeholder="Leave empty if not counted"></div>
                </div>
                <div class="form-group"><label for="pf-cat">Category</label><select class="form-input" id="pf-cat" required><option value="">Choose a category</option>${catOptions}</select></div>
                <div class="form-group"><label for="pf-barcode">Barcode (optional)</label><div class="a-inline"><input type="text" inputmode="numeric" class="form-input" id="pf-barcode"><button type="button" class="btn btn-outline" onclick="scanBarcodeForField('pf-barcode')">Scan</button></div></div>
                <div class="form-group"><label>Photos (up to 5, the first is the main photo)</label>
                    <div class="a-photos" id="pf-photos"></div>
                    <input type="file" id="pf-file" accept="image/*" multiple style="display:none" onchange="addProductPhotos(this)">
                </div>
                <div class="a-form-end"><button class="btn btn-primary btn-lg" id="pf-save">Save product</button><button type="button" class="btn btn-ghost a-del" id="pf-delete" onclick="deleteProduct(document.getElementById('pf-id').value,this)">Delete product</button></div>
            </form>
        </div>
    `);
    document.getElementById('prod-cat-filter').value = _prodCat;
    _drawAdminProducts();
}

function _drawAdminProducts() {
    const box = document.getElementById('admin-products-list');
    if (!box) return;
    const words = _prodQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const found = Store.getProducts().filter(p => (!_prodCat || p.category === _prodCat) && (!words.length || words.every(w => p.name.toLowerCase().includes(w)) || String(p.barcode || '').includes(words.join(''))));
    const list = found.filter(PRODUCT_FILTERS[_prodFilter][1]);
    document.getElementById('prod-chips').innerHTML = Object.entries(PRODUCT_FILTERS).map(([id, [label, test]]) =>
        `<button class="a-chip ${_prodFilter === id ? 'on' : ''}" aria-pressed="${_prodFilter === id}" onclick="_prodFilter='${id}';_prodShown=ADMIN_PAGE;_drawAdminProducts()">${label} <b>${found.filter(test).length.toLocaleString()}</b></button>`).join('');
    box.innerHTML = list.slice(0, _prodShown).map(adminProductCard).join('')
        + _moreButton(list.length, _prodShown, '_prodShown+=ADMIN_PAGE;_drawAdminProducts()')
        + (list.length ? '' : '<div class="a-empty"><h3>No products found</h3><p>Try a shorter word, or choose All.</p></div>');
}

function searchAdminProducts(query) {
    clearTimeout(_prodTimer);
    _prodTimer = setTimeout(() => { _prodQuery = query; _prodShown = ADMIN_PAGE; _drawAdminProducts(); }, 150);
}

function adminProductCard(p) {
    const on = p.available !== false;
    const id = escJs(p.id);
    const stock = p.stock === 0 ? ['out', 'Sold out'] : p.stock == null ? ['', 'Not counted'] : [p.stock <= 5 ? 'low' : '', `${p.stock} in stock`];
    return `
        <article class="a-prod ${on ? '' : 'off'}">
            <button class="a-prod-main" onclick="showEditProductForm('${id}')">
                <span class="a-thumb">${adminThumb(_images(p)[0]) || esc(p.emoji || '')}</span>
                <span><b>${esc(p.name)}</b><span>${formatRWF(p.price)}${on ? '' : ' <em>Hidden from shop</em>'}</span></span>
            </button>
            <div class="a-prod-act">
                <button class="btn btn-outline a-stock ${stock[0]}" onclick="quickUpdateStock('${id}')" aria-label="Change stock, ${esc(stock[1])}">${esc(stock[1])}</button>
                <button class="btn btn-outline" onclick="toggleProductAvailability('${id}',${on},this)">${on ? 'Hide' : 'Show in shop'}</button>
                <button class="btn btn-secondary" onclick="showEditProductForm('${id}')">Edit</button>
            </div>
        </article>`;
}

// ── Add and edit use the same form ──
let _formPhotos = [];
function _openProductForm(p, barcode = '') {
    const set = (id, v) => { document.getElementById(id).value = v ?? ''; };
    document.getElementById('pf-title').textContent = p ? 'Edit product' : 'Add a product';
    set('pf-id', p?.id); set('pf-name', p?.name); set('pf-price', p?.price); set('pf-stock', p?.stock);
    set('pf-cat', p?.category); set('pf-barcode', p?.barcode || barcode);
    document.getElementById('pf-delete').style.display = p ? '' : 'none';
    _formPhotos = p ? [..._images(p)] : [];
    _drawFormPhotos();
    document.getElementById('product-form').style.display = 'flex';
}
function showAddProductForm() { _openProductForm(null); document.getElementById('pf-name').focus(); }
function showEditProductForm(productId) { const p = Store.getProduct(productId); if (p) _openProductForm(p); }
function showAddProductFormWithBarcode(barcode) { _openProductForm(null, barcode); }
function closeProductForm() { document.getElementById('product-form').style.display = 'none'; }

function _drawFormPhotos() {
    const c = document.getElementById('pf-photos');
    if (!c) return;
    c.innerHTML = _formPhotos.map((img, i) => `<span class="a-photo"><img src="${escUrl(img.startsWith('data:') ? img : resizedImage(img, 200))}" data-original="${escUrl(img)}" onerror="imageFallback(this)" alt="Photo ${i + 1}"><button type="button" onclick="_formPhotos.splice(${i},1);_drawFormPhotos()" aria-label="Remove photo ${i + 1}">&times;</button></span>`).join('')
        + (_formPhotos.length < 5 ? `<button type="button" class="a-addphoto" onclick="document.getElementById('pf-file').click()">Add photo</button>` : '');
}
async function addProductPhotos(input) {
    const files = Array.from(input.files);
    input.value = '';
    const room = 5 - _formPhotos.length;
    if (files.length > room) showToast(`Only ${room} more photo${room === 1 ? '' : 's'} allowed`, 'error');
    const target = _formPhotos; // ignore the result if another product is opened meanwhile
    for (const f of files.slice(0, room)) {
        try { const photo = await shrinkPhoto(f); if (target === _formPhotos) { target.push(photo); _drawFormPhotos(); } }
        catch (err) { showToast(err.message, 'error'); }
    }
}

async function saveProductForm() {
    const val = id => document.getElementById(id).value.trim();
    const id = val('pf-id'), name = val('pf-name'), price = parseInt(val('pf-price')), barcode = val('pf-barcode') || null;
    const stock = val('pf-stock') === '' ? null : parseInt(val('pf-stock'));
    const category = val('pf-cat');
    if (!name) return showToast('Enter the product name', 'error');
    if (!(price > 0)) return showToast('Enter the price', 'error');
    if (!category) return showToast('Choose a category', 'error');
    const same = barcode && Store.getProductByBarcode(barcode);
    if (same && same.id !== id) return showToast(`This barcode is already used by ${same.name}`, 'error');
    const photos = [..._formPhotos];
    await adminRun(document.getElementById('pf-save'), async () => {
        const images = [];
        for (const img of photos) images.push(img.startsWith('data:') ? await Store.uploadFile('uploads', `products/${crypto.randomUUID()}.jpg`, img) : img);
        const fields = { name, price, category, stock, barcode, image: images[0] || null, images };
        if (id) await Store.updateProduct(id, fields);
        else await Store.addProduct({ ...fields, emoji: '🛒', stores: [MAIN_STORE_ID] });
        showToast(`${name} saved`);
        if (currentRoute === 'admin-products') { closeProductForm(); _drawAdminProducts(); }
    });
}

async function deleteProduct(productId, btn) {
    const p = Store.getProduct(productId);
    if (!p || !confirm(`Delete ${p.name} for good? To take it off the shop for now, use Hide instead.`)) return;
    await adminRun(btn, async () => { await Store.deleteProduct(productId); showToast('Product deleted'); closeProductForm(); _drawAdminProducts(); });
}

async function toggleProductAvailability(productId, currentlyAvailable, btn) {
    await adminRun(btn, async () => {
        const p = await Store.updateProduct(productId, { available: !currentlyAvailable });
        showToast(currentlyAvailable ? `${p.name} is hidden from the shop` : `${p.name} is back in the shop`);
        _drawAdminProducts();
    });
}

// ═══════════════════════════════════════════
// CATEGORIES
// ═══════════════════════════════════════════
// Same ordering rule the customer home page uses: explicit sort_order first,
// falling back to most-products-first for categories that haven't been reordered yet.
function _orderedCategories() {
    const categories = Store.getCategories().filter(c => c.id !== 'all');
    const products = Store.getProducts();
    const countOf = {};
    products.forEach(p => { countOf[p.category] = (countOf[p.category] || 0) + 1; });
    return [...categories].sort((a, b) => {
        const diff = (a.sort_order || 0) - (b.sort_order || 0);
        if (diff !== 0) return diff;
        return (countOf[b.id] || 0) - (countOf[a.id] || 0);
    });
}

function renderAdminCategories() {
    const categories = _orderedCategories();
    const products = Store.getProducts();
    const content = `
        <div class="admin-header">
            <h1>Categories</h1>
            <button class="btn btn-primary btn-sm" onclick="showAddCategoryForm()">+ Add</button>
        </div>
        <div id="add-category-form" style="display:none;margin-bottom:var(--gap-md)">
            <div class="card" style="border:2px solid var(--saffron)">
                <div class="card-body" style="padding:14px">
                    <h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:var(--gap-sm);font-size:0.95rem">Add Category</h3>
                    <div class="form-row">
                        <div class="form-group"><label>Name</label><input type="text" class="form-input" id="new-cat-name" placeholder="e.g. Frozen Foods"></div>
                        <div class="form-group"><label>Emoji</label><input type="text" class="form-input" id="new-cat-emoji" value="🛒" style="max-width:80px"></div>
                    </div>
                    <div style="display:flex;gap:6px">
                        <button class="btn btn-primary btn-sm" onclick="addNewCategory()">Add</button>
                        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('add-category-form').style.display='none'">Cancel</button>
                    </div>
                </div>
            </div>
        </div>
        <p style="font-size:0.78rem;color:var(--slate);margin-bottom:var(--gap-sm)">Drag <b>⠿</b> to reorder — this controls the order categories appear in on the home page.</p>
        <div id="category-drag-list">
        ${categories.map((c) => {
            const count = products.filter(p => p.category === c.id).length;
            return `<div class="card cat-row" data-cat-id="${esc(c.id)}" style="margin-bottom:6px"><div class="card-body" style="padding:10px;display:flex;align-items:center;gap:10px">
                <span class="cat-drag-handle" style="cursor:grab;font-size:1.3rem;color:var(--light-slate);touch-action:none;padding:4px;user-select:none">⠿</span>
                <span style="font-size:1.6rem">${esc(c.emoji)}</span>
                <div style="flex:1"><div style="font-weight:600;font-size:0.88rem">${esc(c.name)}</div><div style="font-size:0.72rem;color:var(--slate)">${count} product${count!==1?'s':''}</div></div>
                <button class="btn btn-ghost btn-sm" style="font-size:0.72rem;padding:4px 8px" onclick="deleteCategory('${escJs(c.id)}')">Delete</button>
            </div></div>`;
        }).join('')}
        </div>
    `;
    document.getElementById('page-container').innerHTML = adminShell('categories', content);
    _initCategoryDrag();
}

// Drag-to-reorder for the category list, via Pointer Events (works for mouse,
// touch and pen alike — unlike native HTML5 drag-and-drop, which touch devices
// support unreliably at best).
function _initCategoryDrag() {
    const list = document.getElementById('category-drag-list');
    if (!list) return;

    list.querySelectorAll('.cat-drag-handle').forEach(handle => {
        handle.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const card = handle.closest('.cat-row');
            const startY = e.clientY;
            let shift = 0;

            card.classList.add('cat-dragging');
            card.style.position = 'relative';
            card.style.zIndex = '20';
            card.style.boxShadow = '0 10px 24px rgba(0,0,0,.2)';
            handle.style.cursor = 'grabbing';
            document.body.style.userSelect = 'none';

            function elementAfter(y) {
                const rows = [...list.querySelectorAll('.cat-row:not(.cat-dragging)')];
                return rows.reduce((closest, row) => {
                    const box = row.getBoundingClientRect();
                    const offset = y - box.top - box.height / 2;
                    if (offset < 0 && offset > closest.offset) return { offset, element: row };
                    return closest;
                }, { offset: Number.NEGATIVE_INFINITY, element: null }).element;
            }

            function onMove(ev) {
                card.style.top = (shift + (ev.clientY - startY)) + 'px';

                const next = elementAfter(ev.clientY);
                if (next !== card.nextElementSibling && next !== card) {
                    const before = card.getBoundingClientRect().top;
                    if (next) list.insertBefore(card, next);
                    else list.appendChild(card);
                    // Compensate for the layout jump so the card doesn't visually snap
                    shift += before - card.getBoundingClientRect().top;
                    card.style.top = (shift + (ev.clientY - startY)) + 'px';
                }
            }

            async function onUp() {
                document.removeEventListener('pointermove', onMove);
                document.removeEventListener('pointerup', onUp);
                card.classList.remove('cat-dragging');
                card.style.position = '';
                card.style.top = '';
                card.style.zIndex = '';
                card.style.boxShadow = '';
                handle.style.cursor = 'grab';
                document.body.style.userSelect = '';

                const ids = [...list.querySelectorAll('.cat-row')].map(r => r.dataset.catId);
                try {
                    await Promise.all(ids.map((id, i) => Store.updateCategory(id, { sort_order: i })));
                } catch (err) {
                    showToast('Failed: ' + err.message, 'error');
                    renderAdminCategories();
                }
            }

            document.addEventListener('pointermove', onMove);
            document.addEventListener('pointerup', onUp, { once: true });
        });
    });
}
function showAddCategoryForm() { document.getElementById('add-category-form').style.display = ''; }
async function addNewCategory() {
    const name = document.getElementById('new-cat-name').value.trim();
    const emoji = document.getElementById('new-cat-emoji').value.trim() || '🛒';
    if (!name) return showToast('Enter a name', 'error');
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (Store.getCategories().find(c => c.id === id)) return showToast('Already exists', 'error');
    try { await Store.addCategory({ id, name, emoji }); showToast('"' + name + '" added'); renderAdminCategories(); }
    catch (err) { showToast('Failed: ' + err.message, 'error'); }
}
async function deleteCategory(catId) {
    const count = Store.getProducts().filter(p => p.category === catId).length;
    if (count > 0 && !confirm(count + ' products will become uncategorized. Continue?')) return;
    try { await Store.removeCategory(catId); showToast('Removed'); renderAdminCategories(); }
    catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

// ═══════════════════════════════════════════
// FLYERS (popup shown to visitors on site open)
// ═══════════════════════════════════════════
let newFlyerImages = [];
let editFlyerImages = [];

function renderAdminFlyers() {
    const flyers = [...Store.getFlyers()].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    const content = `
        <div class="admin-header">
            <div>
                <h1>Flyers</h1>
                <p style="color:var(--slate);font-size:0.85rem">Popups shown to visitors when they open the site. Multiple photos on one flyer slideshow automatically; multiple active flyers slideshow one after another.</p>
            </div>
            <button class="btn btn-primary btn-sm" onclick="showAddFlyerForm()">+ Add</button>
        </div>

        <!-- ADD FLYER FORM -->
        <div id="add-flyer-form" style="display:none;margin-bottom:var(--gap-md)">
            <div class="card" style="border:2px solid var(--saffron)">
                <div class="card-body" style="padding:14px">
                    <h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:var(--gap-sm);font-size:0.95rem">Add Flyer</h3>
                    <div class="form-group"><label>Title (optional)</label><input type="text" class="form-input" id="new-flyer-title" placeholder="e.g. 20% Off This Weekend"></div>
                    <div class="form-group"><label>Message</label><textarea class="form-input" id="new-flyer-body" rows="3" placeholder="Flyer text shown to visitors"></textarea></div>
                    <div class="form-group">
                        <label>Photos (optional — add as many as you like)</label>
                        <div style="display:flex;gap:var(--gap-xs);flex-wrap:wrap" id="new-flyer-image-preview"></div>
                        <div class="upload-zone" style="margin-top:6px;padding:var(--gap-md)" onclick="document.getElementById('new-flyer-image').click()">
                            <div class="upload-icon">📷</div><p>Tap to add photos</p>
                        </div>
                        <input type="file" id="new-flyer-image" accept="image/*" multiple style="display:none" onchange="previewNewFlyerImages(this)">
                    </div>
                    <label class="form-check" style="margin-bottom:var(--gap-sm)"><input type="checkbox" id="new-flyer-active" checked> Active (visible to visitors)</label>
                    <div style="display:flex;gap:6px">
                        <button class="btn btn-primary btn-sm" onclick="addNewFlyer()">Add Flyer</button>
                        <button class="btn btn-ghost btn-sm" onclick="cancelAddFlyer()">Cancel</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- EDIT FLYER FORM -->
        <div id="edit-flyer-form" style="display:none;margin-bottom:var(--gap-md)">
            <div class="card" style="border:2px solid var(--saffron)">
                <div class="card-body" style="padding:14px">
                    <h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:var(--gap-sm);font-size:0.95rem">✏️ Edit Flyer</h3>
                    <input type="hidden" id="edit-flyer-id">
                    <div class="form-group"><label>Title (optional)</label><input type="text" class="form-input" id="edit-flyer-title"></div>
                    <div class="form-group"><label>Message</label><textarea class="form-input" id="edit-flyer-body" rows="3"></textarea></div>
                    <div class="form-group">
                        <label>Photos (optional — add as many as you like)</label>
                        <div style="display:flex;gap:var(--gap-xs);flex-wrap:wrap" id="edit-flyer-image-preview"></div>
                        <div class="upload-zone" style="margin-top:6px;padding:var(--gap-md)" onclick="document.getElementById('edit-flyer-image').click()">
                            <div class="upload-icon">📷</div><p>Add more photos</p>
                        </div>
                        <input type="file" id="edit-flyer-image" accept="image/*" multiple style="display:none" onchange="previewEditFlyerImages(this)">
                    </div>
                    <label class="form-check" style="margin-bottom:var(--gap-sm)"><input type="checkbox" id="edit-flyer-active"> Active (visible to visitors)</label>
                    <div style="display:flex;gap:6px">
                        <button class="btn btn-primary btn-sm" style="flex:1" onclick="saveEditFlyer()">💾 Save</button>
                        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('edit-flyer-form').style.display='none'">Cancel</button>
                    </div>
                </div>
            </div>
        </div>

        <div id="admin-flyers-list">
            ${flyers.map(f => adminFlyerCard(f)).join('')}
        </div>
        ${flyers.length === 0 ? '<div class="empty-state"><div class="empty-icon">📢</div><h3>No flyers yet</h3><p>Add one to show visitors a popup when they open the site.</p></div>' : ''}
    `;
    document.getElementById('page-container').innerHTML = adminShell('flyers', content);
}

function adminFlyerCard(f) {
    const images = Array.isArray(f.images) && f.images.length ? f.images : (f.image ? [f.image] : []);
    const img = images.length ? `<img loading="lazy" src="${escUrl(resizedImage(images[0], 120))}" data-original="${escUrl(images[0])}" onerror="imageFallback(this)" alt="" style="width:100%;height:100%;object-fit:cover">` : `<span style="font-size:1.6rem">📢</span>`;
    return `
        <div class="card" style="margin-bottom:8px">
            <div class="card-body" style="padding:10px;display:flex;align-items:center;gap:10px">
                <div style="width:52px;height:52px;border-radius:var(--radius-sm);background:var(--cream);overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center">
                    ${img}
                </div>
                <div style="flex:1;min-width:0">
                    <div style="font-weight:600;font-size:0.88rem;color:var(--coffee);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(f.title) || '(No title)'}</div>
                    <div style="font-size:0.78rem;color:var(--slate);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(f.body)}</div>
                    <div style="font-size:0.72rem;font-weight:600;color:${f.active ? 'var(--forest)' : 'var(--light-slate)'};margin-top:2px">${f.active ? '● Active' : '○ Inactive'}${images.length > 1 ? ` · ${images.length} photos` : ''}</div>
                </div>
                <div style="display:flex;gap:4px;flex-shrink:0">
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="toggleFlyerActive('${escJs(f.id)}', ${!f.active})">${f.active ? 'Hide' : 'Show'}</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="showEditFlyerForm('${escJs(f.id)}')">Edit</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="deleteFlyerConfirm('${escJs(f.id)}')">Delete</button>
                </div>
            </div>
        </div>
    `;
}

function _flyerImagePreviewChip(img, onRemove) {
    return `<div style="position:relative"><img src="${escUrl(img)}" style="width:72px;height:72px;border-radius:8px;object-fit:cover;border:1px solid var(--cream-dark)"><button onclick="${onRemove}" style="position:absolute;top:-4px;right:-4px;background:var(--red);color:white;border:none;border-radius:50%;width:18px;height:18px;cursor:pointer;font-size:0.65rem;display:flex;align-items:center;justify-content:center">✕</button></div>`;
}

function showAddFlyerForm() {
    document.getElementById('edit-flyer-form').style.display = 'none';
    newFlyerImages = [];
    document.getElementById('new-flyer-title').value = '';
    document.getElementById('new-flyer-body').value = '';
    document.getElementById('new-flyer-active').checked = true;
    renderNewFlyerImagePreviews();
    document.getElementById('add-flyer-form').style.display = '';
    document.getElementById('add-flyer-form').scrollIntoView({ behavior: 'smooth' });
}
function cancelAddFlyer() {
    document.getElementById('add-flyer-form').style.display = 'none';
    newFlyerImages = [];
}
function previewNewFlyerImages(input) {
    const files = Array.from(input.files);
    files.forEach(file => {
        if (file.size > 2 * 1024 * 1024) { showToast(file.name + ' is over 2MB', 'error'); return; }
        const reader = new FileReader();
        reader.onload = (e) => { newFlyerImages.push(e.target.result); renderNewFlyerImagePreviews(); };
        reader.readAsDataURL(file);
    });
    input.value = '';
}
function renderNewFlyerImagePreviews() {
    const c = document.getElementById('new-flyer-image-preview'); if (!c) return;
    c.innerHTML = newFlyerImages.map((img, i) => _flyerImagePreviewChip(img, `removeNewFlyerImage(${i})`)).join('');
}
function removeNewFlyerImage(i) { newFlyerImages.splice(i, 1); renderNewFlyerImagePreviews(); }

async function addNewFlyer() {
    const title = document.getElementById('new-flyer-title').value.trim();
    const body = document.getElementById('new-flyer-body').value.trim();
    const active = document.getElementById('new-flyer-active').checked;
    if (!body && newFlyerImages.length === 0) return showToast('Add a message or a picture', 'error');
    try {
        await Store.addFlyer({ title, body, images: newFlyerImages, active });
        newFlyerImages = [];
        showToast('Flyer added!');
        renderAdminFlyers();
    } catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

function showEditFlyerForm(flyerId) {
    const f = Store.getFlyers().find(x => x.id === flyerId); if (!f) return;
    document.getElementById('add-flyer-form').style.display = 'none';
    document.getElementById('edit-flyer-id').value = f.id;
    document.getElementById('edit-flyer-title').value = f.title || '';
    document.getElementById('edit-flyer-body').value = f.body || '';
    document.getElementById('edit-flyer-active').checked = !!f.active;
    editFlyerImages = Array.isArray(f.images) && f.images.length ? [...f.images] : (f.image ? [f.image] : []);
    renderEditFlyerImagePreviews();
    document.getElementById('edit-flyer-form').style.display = '';
    document.getElementById('edit-flyer-form').scrollIntoView({ behavior: 'smooth' });
}
function previewEditFlyerImages(input) {
    const files = Array.from(input.files);
    files.forEach(file => {
        if (file.size > 2 * 1024 * 1024) { showToast(file.name + ' is over 2MB', 'error'); return; }
        const reader = new FileReader();
        reader.onload = (e) => { editFlyerImages.push(e.target.result); renderEditFlyerImagePreviews(); };
        reader.readAsDataURL(file);
    });
    input.value = '';
}
function renderEditFlyerImagePreviews() {
    const c = document.getElementById('edit-flyer-image-preview'); if (!c) return;
    c.innerHTML = editFlyerImages.map((img, i) => _flyerImagePreviewChip(img, `removeEditFlyerImage(${i})`)).join('');
}
function removeEditFlyerImage(i) { editFlyerImages.splice(i, 1); renderEditFlyerImagePreviews(); }

async function saveEditFlyer() {
    const id = document.getElementById('edit-flyer-id').value;
    const title = document.getElementById('edit-flyer-title').value.trim();
    const body = document.getElementById('edit-flyer-body').value.trim();
    const active = document.getElementById('edit-flyer-active').checked;
    if (!body && editFlyerImages.length === 0) return showToast('Add a message or a picture', 'error');
    try {
        await Store.updateFlyer(id, { title, body, images: editFlyerImages, active });
        showToast('Flyer updated!');
        document.getElementById('edit-flyer-form').style.display = 'none';
        renderAdminFlyers();
    } catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

async function toggleFlyerActive(flyerId, active) {
    try { await Store.updateFlyer(flyerId, { active }); renderAdminFlyers(); }
    catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

async function deleteFlyerConfirm(flyerId) {
    if (!confirm('Delete this flyer?')) return;
    try { await Store.deleteFlyer(flyerId); showToast('Flyer removed'); renderAdminFlyers(); }
    catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

// ═══════════════════════════════════════════
// HERO BANNER (home page photo slideshow)
// ═══════════════════════════════════════════
function renderAdminHero() {
    const photos = [...Store.getHeroPhotos()].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    const content = `
        <div class="admin-header">
            <div>
                <h1>Home banner</h1>
                <p style="color:var(--slate);font-size:0.85rem">Photos for the home page banner. The fruit photo is used first, then the first active photo in this list.</p>
            </div>
        </div>

        <div class="upload-zone" style="margin-bottom:var(--gap-md);padding:var(--gap-md)" onclick="document.getElementById('hero-photo-input').click()">
            <div class="upload-icon">📷</div><p>Tap to add photos</p>
        </div>
        <input type="file" id="hero-photo-input" accept="image/*" multiple style="display:none" onchange="uploadHeroPhotos(this)">

        <div id="admin-hero-list">
            ${photos.map((p, i) => adminHeroPhotoCard(p, i, photos.length)).join('')}
        </div>
        ${photos.length === 0 ? '<div class="empty-state"><div class="empty-icon">🖼️</div><h3>No hero photos yet</h3><p>The site is showing a default photo until you add your own.</p></div>' : ''}
    `;
    document.getElementById('page-container').innerHTML = adminShell('hero', content);
}

function adminHeroPhotoCard(p, i, total) {
    return `
        <div class="card" style="margin-bottom:8px">
            <div class="card-body" style="padding:10px;display:flex;align-items:center;gap:10px">
                <img loading="lazy" decoding="async" src="${escUrl(resizedImage(p.image, 200))}" data-original="${escUrl(p.image)}" onerror="imageFallback(this)" alt="" style="width:64px;height:64px;border-radius:var(--radius-sm);object-fit:cover;flex-shrink:0">
                <div style="flex:1;min-width:0">
                    <div style="font-size:0.78rem;font-weight:600;color:${p.active ? 'var(--forest)' : 'var(--light-slate)'}">${p.active ? '● Active' : '○ Inactive'}</div>
                </div>
                <div style="display:flex;gap:4px;flex-shrink:0">
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" ${i === 0 ? 'disabled' : ''} onclick="moveHeroPhoto('${escJs(p.id)}',-1)">Up</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" ${i === total - 1 ? 'disabled' : ''} onclick="moveHeroPhoto('${escJs(p.id)}',1)">Down</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="toggleHeroPhotoActive('${escJs(p.id)}', ${!p.active})">${p.active ? 'Hide' : 'Show'}</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="deleteHeroPhotoConfirm('${escJs(p.id)}')">Delete</button>
                </div>
            </div>
        </div>
    `;
}

async function uploadHeroPhotos(input) {
    const files = Array.from(input.files);
    input.value = '';
    let added = 0;
    for (const file of files) {
        try {
            await Store.addHeroPhoto(await shrinkPhoto(file, 1600));
            added++;
        } catch (err) { showToast('Failed: ' + err.message, 'error'); }
    }
    if (added > 0) showToast(added + ' photo' + (added > 1 ? 's' : '') + ' added!');
    renderAdminHero();
}

async function moveHeroPhoto(id, dir) {
    const photos = [...Store.getHeroPhotos()].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const idx = photos.findIndex(p => p.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= photos.length) return;
    const a = photos[idx], b = photos[swapIdx];
    try {
        await Promise.all([
            Store.updateHeroPhoto(a.id, { sort_order: b.sort_order }),
            Store.updateHeroPhoto(b.id, { sort_order: a.sort_order })
        ]);
        renderAdminHero();
    } catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

async function toggleHeroPhotoActive(id, active) {
    try { await Store.updateHeroPhoto(id, { active }); renderAdminHero(); }
    catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

async function deleteHeroPhotoConfirm(id) {
    if (!confirm('Delete this photo?')) return;
    try { await Store.deleteHeroPhoto(id); showToast('Removed'); renderAdminHero(); }
    catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

// ═══════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════
function renderAdminSettings() {
    const fee = Store.getDeliveryFee();
    const momoCode = Store.getMomoCode();
    const momoName = Store.getMomoAccountName();
    const content = `
        <div class="admin-header">
            <h1>Settings</h1>
        </div>
        ${_festivalCard()}
        <div class="card" style="max-width:480px;margin-bottom:var(--gap-md)">
            <div class="card-body">
                <h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:6px;font-size:1rem">🚚 Delivery Fee</h3>
                <p style="color:var(--slate);font-size:0.85rem;margin-bottom:var(--gap-md)">
                    Charged on every order. Changing it here updates the fee for all new orders immediately.
                </p>
                <label style="font-size:0.8rem;font-weight:600;color:var(--slate)">Delivery fee (RWF)</label>
                <div style="display:flex;gap:10px;align-items:center;margin-top:6px">
                    <input type="number" id="setting-delivery-fee" class="form-input" value="${esc(fee)}" min="0" step="100" style="flex:1">
                    <button class="btn btn-primary" onclick="saveDeliveryFee()">Save</button>
                </div>
                <div style="margin-top:10px;font-size:0.82rem;color:var(--slate)">
                    Current fee: <b style="color:var(--forest)">${formatRWF(fee)}</b>
                </div>
            </div>
        </div>
        <div class="card" style="max-width:480px">
            <div class="card-body">
                <h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:6px;font-size:1rem">📱 MTN MoMo Payment</h3>
                <p style="color:var(--slate);font-size:0.85rem;margin-bottom:var(--gap-md)">
                    Shown to customers at checkout when they pay by MTN Mobile Money.
                </p>
                <label style="font-size:0.8rem;font-weight:600;color:var(--slate)">MoMo Pay code</label>
                <input type="text" id="setting-momo-code" class="form-input" value="${esc(momoCode)}" placeholder="e.g. 400000" style="margin-top:6px;margin-bottom:12px">
                <label style="font-size:0.8rem;font-weight:600;color:var(--slate)">Account name</label>
                <input type="text" id="setting-momo-name" class="form-input" value="${esc(momoName)}" placeholder="e.g. Patel Grocery LTD." style="margin-top:6px">
                <button class="btn btn-primary" style="margin-top:12px" onclick="saveMomoSettings()">Save</button>
                <div style="margin-top:10px;font-size:0.82rem;color:var(--slate)">
                    Customers will dial: <b style="color:var(--coffee)">*182*8*1*${esc(momoCode)}#</b>
                </div>
            </div>
        </div>
    `;
    document.getElementById('page-container').innerHTML = adminShell('settings', content);
    _festivalPicked();
}

const _festDay = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function _festivalCard() {
    const set = Store.getFestivalSetting();
    const cur = FEST.now();
    const picked = set === 'off' ? 'off' : cur?.byHand ? cur.id : '';
    const opt = (v, l) => `<option value="${v}" ${picked === v ? 'selected' : ''}>${esc(l)}</option>`;
    return `
        <div class="card fest-card" style="margin-bottom:var(--gap-md)"><div class="card-body">
            <h2>Festival look</h2>
            <p class="a-dim">${cur ? `Showing now: <b>${esc(FEST.LOOKS[cur.id].name)}</b>${cur.until ? `, until ${_festDay(cur.until)}` : ''}` : 'Showing now: <b>normal look</b>'}</p>
            <div class="fest-fields">
                <label>Choose the look<select class="form-input" id="fest-pick" onchange="_festivalPicked()">
                    ${opt('', 'Automatic, by date (best)')}${opt('off', 'Off, always the normal look')}
                    <optgroup label="Show one now">${Object.entries(FEST.LOOKS).map(([id, l]) => opt(id, l.name)).join('')}</optgroup>
                </select></label>
                <label id="fest-until-box">Last day to show it<input type="date" class="form-input" id="fest-until" min="${_todayStr()}" value="${cur?.byHand ? cur.until : _dayInStoreTz(Date.now() + 6 * 864e5)}"></label>
                <button class="btn btn-primary" onclick="saveFestivalLook(this)">Save</button>
            </div>
            <div id="fest-demo"></div>
            <h3 style="margin-top:18px">Coming up</h3>
            <ul class="fest-dates">${FEST.next(6).map(([id, a, b]) => `<li><b>${esc(FEST.LOOKS[id].name)}</b><span>${_festDay(a)} to ${_festDay(b)}</span></li>`).join('')}</ul>
            <p class="a-dim">Eid follows the moon, so choose it by hand when the date is announced.</p>
        </div></div>`;
}

/** Show a small picture of the chosen look before it is saved. */
function _festivalPicked() {
    const v = document.getElementById('fest-pick').value;
    const id = v || FEST.onDay(_todayStr())?.id;
    const l = v !== 'off' && FEST.LOOKS[id];
    document.getElementById('fest-until-box').style.display = v && v !== 'off' ? '' : 'none';
    document.getElementById('fest-demo').innerHTML = !l ? '' : l.quiet ? `<div class="fest-demo plain">${esc(l.quiet)}</div>`
        : `<div class="fest-demo" style="--fb:${l.bg};--fi:${l.ink}"><div class="fest-strip" style="background-image:${esc(FEST.strip(id))}"></div>${FEST.art(id)}<p>${esc(FEST.title(id))}</p></div>`;
}

async function saveFestivalLook(btn) {
    const v = document.getElementById('fest-pick').value;
    const until = document.getElementById('fest-until').value;
    const byHand = v && v !== 'off';
    if (byHand && (!until || until < _todayStr())) return showToast('Choose the last day to show it', 'error');
    await adminRun(btn, async () => {
        await Store.setFestivalSetting(byHand ? `${v}|${until}` : v);
        showToast('Festival look saved');
        renderAdminSettings();
    });
}

async function saveMomoSettings() {
    const code = document.getElementById('setting-momo-code').value.trim();
    const name = document.getElementById('setting-momo-name').value.trim();
    if (!code) return showToast('Enter the MoMo Pay code', 'error');
    if (!name) return showToast('Enter the account name', 'error');
    try {
        await Store.setMomoSettings(code, name);
        showToast('MoMo payment details updated');
        renderAdminSettings();
    } catch (err) {
        showToast('Failed to save: ' + err.message, 'error');
    }
}

async function saveDeliveryFee() {
    const input = document.getElementById('setting-delivery-fee');
    const amount = parseInt(input.value, 10);
    if (!Number.isFinite(amount) || amount < 0) {
        return showToast('Enter a valid delivery fee', 'error');
    }
    try {
        await Store.setDeliveryFee(amount);
        showToast('Delivery fee updated to ' + formatRWF(amount));
        renderAdminSettings();
    } catch (err) {
        showToast('Failed to save: ' + err.message, 'error');
    }
}

// ═══════════════════════════════════════════
// CUSTOMERS
// ═══════════════════════════════════════════
let _custQuery = '', _custShown = ADMIN_PAGE;
function renderAdminCustomers() {
    _custQuery = ''; _custShown = ADMIN_PAGE;
    document.getElementById('page-container').innerHTML = adminShell('customers', `
        <div class="admin-header"><h1>Customers (${Store.getCustomers().length})</h1></div>
        <div class="a-tools"><input type="search" class="form-input a-search" placeholder="Name, phone or email" aria-label="Search customers" oninput="searchCustomerCards(this.value)"></div>
        <div id="customer-cards-list"></div>
    `);
    _drawAdminCustomers();
}

function _drawAdminCustomers() {
    const q = _custQuery.trim().toLowerCase();
    const list = Store.getCustomers().filter(c => !q || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(q));
    const totals = {};
    Store.getOrders().forEach(o => { const t = totals[o.customer_id] ||= { n: 0, sum: 0 }; t.n++; t.sum += o.total; });
    document.getElementById('customer-cards-list').innerHTML = list.slice(0, _custShown).map(c => {
        const t = totals[c.id] || { n: 0, sum: 0 };
        return `<button class="a-person" onclick="navigate('admin-customer-detail',{id:'${escJs(c.id)}'})">
            <span class="admin-av">${esc((c.name || '?').charAt(0))}</span>
            <span><b>${esc(c.name)}</b><span class="a-dim">${esc(c.phone || 'No phone')}, ${esc(c.email || '')}</span></span>
            <span class="a-person-sum"><b>${formatRWF(t.sum)}</b><span class="a-dim">${t.n} order${t.n === 1 ? '' : 's'}</span></span>
        </button>`;
    }).join('') + _moreButton(list.length, _custShown, '_custShown+=ADMIN_PAGE;_drawAdminCustomers()')
        + (list.length ? '' : '<div class="a-empty"><h3>No customers found</h3></div>');
}

function searchCustomerCards(query) {
    _custQuery = query; _custShown = ADMIN_PAGE;
    _drawAdminCustomers();
}

function renderAdminCustomerDetail(customerId) {
    const customer = Store.getCustomer(customerId);
    if (!customer) return navigate('admin-customers');
    const orders = Store.getOrders().filter(o => o.customer_id === customerId);
    const totalSpent = orders.reduce((s, o) => s + o.total, 0);
    const content = `
        <button class="btn btn-ghost btn-sm" onclick="navigate('admin-customers')" style="margin-bottom:var(--gap-sm)">← Back</button>
        <div style="display:flex;align-items:center;gap:var(--gap-sm);margin-bottom:var(--gap-md)">
            <div class="nav-avatar" style="width:48px;height:48px;font-size:1.2rem">${esc(customer.name.charAt(0))}</div>
            <div>
                <h2 style="margin:0;font-size:1.2rem">${esc(customer.name)}</h2>
                <div style="font-size:0.82rem;color:var(--slate)">${esc(customer.email)} · ${esc(customer.phone)}</div>
            </div>
        </div>
        <div class="stats-grid" style="margin-bottom:var(--gap-md)">
            <div class="stat-card saffron"><div class="stat-label">Orders</div><div class="stat-value">${orders.length}</div></div>
            <div class="stat-card green"><div class="stat-label">Spent</div><div class="stat-value" style="font-size:1.2rem">${formatRWF(totalSpent)}</div></div>
        </div>
        <div style="font-size:0.82rem;color:var(--slate);margin-bottom:var(--gap-md)">📍 ${esc(customer.address || 'No address')} · Since ${formatDate(customer.created_at)}</div>
        <h3 style="font-size:0.95rem;margin-bottom:var(--gap-sm)">Order History</h3>
        ${orders.map(o => orderCard(o)).join('')}
        ${orders.length === 0 ? '<div class="empty-state"><p>No orders yet</p></div>' : ''}
    `;
    document.getElementById('page-container').innerHTML = adminShell('customers', content);
}

// ═══════════════════════════════════════════
// DRIVERS
// ═══════════════════════════════════════════
function renderAdminDrivers() {
    const drivers = Store.getDrivers();
    const orders = Store.getOrders();
    const content = `
        <div class="admin-header">
            <h1>Drivers</h1>
            <button class="btn btn-primary btn-sm" onclick="showAddDriverForm()">+ Add</button>
        </div>
        <div id="add-driver-form" style="display:none;margin-bottom:var(--gap-md)">
            <div class="card" style="border:2px solid var(--saffron)">
                <div class="card-body" style="padding:14px">
                    <h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:var(--gap-sm);font-size:0.95rem">Add Driver</h3>
                    <div class="form-group"><label>Name</label><input type="text" class="form-input" id="new-drv-name" placeholder="Full name"></div>
                    <div class="form-row">
                        <div class="form-group"><label>Email</label><input type="email" class="form-input" id="new-drv-email" placeholder="driver@patelstores.rw"></div>
                        <div class="form-group"><label>Phone</label><input type="tel" class="form-input" id="new-drv-phone" placeholder="+250 7XX"></div>
                    </div>
                    <div class="form-group" style="font-size:0.78rem;color:var(--slate)">Create the driver's login in Supabase → Authentication → Users (email + password), then add them here with the same email.</div>
                    <div style="display:flex;gap:6px">
                        <button class="btn btn-primary btn-sm" style="flex:1" onclick="addNewDriver()">Create</button>
                        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('add-driver-form').style.display='none'">Cancel</button>
                    </div>
                </div>
            </div>
        </div>
        ${drivers.map(d => {
            const assigned = orders.filter(o => o.driver_id === d.id);
            const delivered = assigned.filter(o => o.status === 'delivered').length;
            const active = assigned.filter(o => o.status === 'delivering').length;
            return `<div class="card" style="margin-bottom:8px"><div class="card-body" style="padding:12px;display:flex;align-items:center;gap:10px">
                <div class="nav-avatar" style="width:42px;height:42px;font-size:1rem;background:linear-gradient(135deg,var(--forest),var(--forest-light));flex-shrink:0">${esc(d.name.charAt(0))}</div>
                <div style="flex:1"><div style="font-weight:600;font-size:0.9rem">${esc(d.name)}</div><div style="font-size:0.75rem;color:var(--slate)">${esc(d.email)} · ${esc(d.phone)}</div></div>
                <div style="display:flex;gap:12px;text-align:center;flex-shrink:0">
                    <div><div style="font-weight:700;font-size:1.1rem;color:var(--saffron)">${active}</div><div style="font-size:0.6rem;color:var(--slate)">Active</div></div>
                    <div><div style="font-weight:700;font-size:1.1rem;color:var(--forest)">${delivered}</div><div style="font-size:0.6rem;color:var(--slate)">Done</div></div>
                </div>
            </div></div>`;
        }).join('')}
    `;
    document.getElementById('page-container').innerHTML = adminShell('drivers', content);
}
function showAddDriverForm() { document.getElementById('add-driver-form').style.display = ''; }
async function addNewDriver() {
    const name = document.getElementById('new-drv-name').value.trim();
    const email = document.getElementById('new-drv-email').value.trim();
    const phone = document.getElementById('new-drv-phone').value.trim();
    if (!name || !email) return showToast('Fill name and email', 'error');
    try { await Store.addDriver({ name, email, phone }); showToast('"' + name + '" added'); renderAdminDrivers(); }
    catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

// ═══════════════════════════════════════════
// ANALYTICS
// ═══════════════════════════════════════════
let analyticsUnlocked = false;

function renderAdminAnalytics() {
    if (!analyticsUnlocked) {
        const content = `
            <div class="analytics-login">
                <div class="auth-card" style="max-width:360px">
                    <div style="text-align:center;font-size:2.5rem;margin-bottom:var(--gap-sm)">📊</div>
                    <h2 style="text-align:center;font-size:1.2rem">Analytics</h2>
                    <p class="auth-sub">Enter password to continue</p>
                    <div class="form-group"><label>Password</label><input type="password" class="form-input" id="analytics-pass" value="analytics123"></div>
                    <button class="btn btn-primary btn-full" onclick="unlockAnalytics()">Unlock</button>
                    <div style="margin-top:var(--gap-sm);font-size:0.75rem;color:var(--slate);text-align:center">Demo: analytics123</div>
                </div>
            </div>
        `;
        document.getElementById('page-container').innerHTML = adminShell('analytics', content);
        return;
    }

    const orders = Store.getOrders().filter(o => o.status !== 'cancelled');

    // Store breakdown
    const storeSales = {};
    STORES.forEach(s => storeSales[s.id] = { name: s.name, emoji: s.emoji, revenue: 0, orders: 0 });
    orders.forEach(o => { if (storeSales[o.store_id]) { storeSales[o.store_id].revenue += o.total; storeSales[o.store_id].orders++; } });

    // Daily revenue
    const dayData = {};
    for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); dayData[_dayInStoreTz(d)] = { revenue: 0, orders: 0 }; }
    orders.forEach(o => { const d = _dayInStoreTz(o.created_at); if (dayData[d]) { dayData[d].revenue += o.total; dayData[d].orders++; } });
    const maxRev = Math.max(...Object.values(dayData).map(d => d.revenue), 1);

    // Payment methods
    const payMethods = { mtn: 0, cod: 0 };
    orders.forEach(o => { if (payMethods[o.payment_method] !== undefined) payMethods[o.payment_method]++; });
    const payTotal = Object.values(payMethods).reduce((s, v) => s + v, 0) || 1;

    // Top products
    const productSales = {};
    orders.forEach(o => (o.items || []).forEach(it => {
        if (!productSales[it.name]) productSales[it.name] = { name: it.name, emoji: it.emoji, qty: 0, revenue: 0 };
        productSales[it.name].qty += it.qty; productSales[it.name].revenue += it.price * it.qty;
    }));
    const topProducts = Object.values(productSales).sort((a, b) => b.revenue - a.revenue).slice(0, 8);

    const content = `
        <div class="admin-header"><div><h1>Analytics</h1><p class="a-dim">All sales: ${formatRWF(orders.reduce((t, o) => t + o.total, 0))} from ${orders.length} orders</p></div></div>

        <!-- Store Revenue -->
        <div class="stats-grid" style="margin-bottom:var(--gap-md)">
            ${Object.values(storeSales).map((s, i) => `
                <div class="stat-card ${['saffron','green','terra','blue'][i % 4]}">
                    <div class="stat-label">${esc(s.emoji)} ${esc(s.name.replace('Patel ',''))}</div>
                    <div class="stat-value" style="font-size:1.3rem">${formatRWF(s.revenue)}</div>
                    <div class="stat-sub">${s.orders} orders</div>
                </div>
            `).join('')}
        </div>

        <!-- Daily Revenue Chart -->
        <div class="card" style="margin-bottom:var(--gap-md)">
            <div class="card-body" style="padding:14px">
                <h3 style="font-family:var(--font-body);font-weight:700;font-size:0.9rem;margin-bottom:10px">Daily Revenue (14 days)</h3>
                <div style="display:flex;align-items:flex-end;gap:3px;height:140px">
                    ${Object.entries(dayData).map(([date, d]) => `
                        <div style="flex:1;display:flex;flex-direction:column;align-items:center;height:100%">
                            <div style="flex:1"></div>
                            <div style="width:100%;border-radius:3px 3px 0 0;min-height:3px;background:${d.revenue > 0 ? 'linear-gradient(to top,var(--saffron),var(--saffron-light))' : 'var(--cream-dark)'};height:${Math.max((d.revenue / maxRev) * 100, 2)}%;transition:height .3s" title="${formatRWF(d.revenue)} · ${d.orders} orders"></div>
                        </div>
                    `).join('')}
                </div>
                <div style="display:flex;justify-content:space-between;margin-top:4px;font-size:0.65rem;color:var(--light-slate)">
                    <span>${formatDate(Object.keys(dayData)[0])}</span>
                    <span>${formatDate(Object.keys(dayData).pop())}</span>
                </div>
            </div>
        </div>

        <!-- Payment Methods -->
        <div class="card" style="margin-bottom:var(--gap-md)">
            <div class="card-body" style="padding:14px">
                <h3 style="font-family:var(--font-body);font-weight:700;font-size:0.9rem;margin-bottom:10px">Payment Methods</h3>
                ${Object.entries(payMethods).map(([m, cnt]) => `
                    <div style="margin-bottom:8px">
                        <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:3px">
                            <span style="font-weight:600">${m === 'mtn' ? '📱 MTN MoMo' : '💵 Cash on Delivery'}</span>
                            <span style="color:var(--slate)">${cnt} (${Math.round(cnt/payTotal*100)}%)</span>
                        </div>
                        <div style="height:6px;background:var(--cream-dark);border-radius:3px">
                            <div style="height:100%;border-radius:3px;background:${m === 'mtn' ? 'var(--saffron)' : 'var(--forest)'};width:${(cnt/payTotal)*100}%"></div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>

        <!-- Top Products -->
        <div class="card">
            <div class="card-body" style="padding:14px">
                <h3 style="font-family:var(--font-body);font-weight:700;font-size:0.9rem;margin-bottom:10px">Top Products</h3>
                ${topProducts.map((p, i) => `
                    <div style="display:flex;align-items:center;gap:8px;padding:7px 0;${i < topProducts.length - 1 ? 'border-bottom:1px solid var(--cream-dark)' : ''}">
                        <span style="font-weight:800;font-size:0.85rem;color:var(--saffron);width:18px;text-align:center">${i+1}</span>
                        <span style="font-size:1.1rem">${esc(p.emoji)}</span>
                        <div style="flex:1;min-width:0">
                            <div style="font-size:0.82rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</div>
                            <div style="font-size:0.7rem;color:var(--slate)">${esc(p.qty)} sold</div>
                        </div>
                        <span style="font-weight:700;color:var(--forest);font-size:0.82rem">${formatRWF(p.revenue)}</span>
                    </div>
                `).join('')}
                ${topProducts.length === 0 ? '<div style="text-align:center;padding:20px;color:var(--light-slate);font-size:0.82rem">No sales data yet</div>' : ''}
            </div>
        </div>
    `;

    document.getElementById('page-container').innerHTML = adminShell('analytics', content);
}

function unlockAnalytics() {
    if (document.getElementById('analytics-pass').value === 'analytics123') {
        analyticsUnlocked = true;
        showToast('Analytics unlocked');
        renderAdminAnalytics();
    } else { showToast('Wrong password', 'error'); }
}

// ═══════════════════════════════════════════
// BARCODE SCANNER
// ═══════════════════════════════════════════

let barcodeScanner = null;

/** Turn the camera off. Safe to call at any time. */
function stopBarcodeScanner() {
    const s = barcodeScanner;
    barcodeScanner = null;
    if (!s) return;
    try { s.stop().then(() => s.clear()).catch(() => {}); } catch (e) { /* camera had not started */ }
}

function openBarcodeScanner() {
    stopBarcodeScanner();
    document.getElementById('barcode-scanner-container').style.display = '';
    document.getElementById('barcode-result').style.display = 'none';
    document.getElementById('manual-barcode').value = '';
    const reader = document.getElementById('barcode-reader');
    const noCamera = () => { const el = document.getElementById('barcode-reader'); if (el) el.innerHTML = '<p class="a-empty">The camera is not available. Type the barcode number below.</p>'; };
    reader.innerHTML = '';
    document.getElementById('barcode-scanner-container').scrollIntoView({ block: 'start' });
    if (!window.Html5Qrcode) return noCamera();

    const scanner = barcodeScanner = new Html5Qrcode('barcode-reader');
    scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 120 }, aspectRatio: 1.5 },
        code => {
            if (barcodeScanner !== scanner) return;
            stopBarcodeScanner();
            document.getElementById('manual-barcode').value = code;
            searchByBarcode(code);
        },
        () => {} // ignore scan errors
    ).then(() => {
        // The screen was closed while the camera was still starting
        if (barcodeScanner !== scanner) scanner.stop().catch(() => {});
    }).catch(err => {
        console.warn('Camera not available:', err);
        if (barcodeScanner === scanner) { barcodeScanner = null; noCamera(); }
    });
}

function closeBarcodeScanner() {
    stopBarcodeScanner();
    document.getElementById('barcode-scanner-container').style.display = 'none';
}

function searchByBarcode(barcode) {
    barcode = barcode.trim();
    if (!barcode) return showToast('Scan or type a barcode', 'error');
    const product = Store.getProductByBarcode(barcode);
    const box = document.getElementById('barcode-result');
    box.style.display = '';
    box.innerHTML = product ? `<p class="a-found">Found this product</p>${adminProductCard(product)}
            <button class="btn btn-outline" onclick="openBarcodeScanner()">Scan another</button>`
        : `<p class="a-found no">No product has the barcode ${esc(barcode)}</p>
            <button class="btn btn-primary" onclick="closeBarcodeScanner();showAddProductFormWithBarcode('${escJs(barcode)}')">Add it as a new product</button>
            <label class="a-link-label" for="barcode-link-search">Or find the product it belongs to</label>
            <input type="search" class="form-input" id="barcode-link-search" placeholder="Type the product name" oninput="_drawBarcodeMatches(this.value,'${escJs(barcode)}')">
            <div id="barcode-matches"></div>`;
}

function _drawBarcodeMatches(query, barcode) {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = words.length ? Store.getProducts().filter(p => words.every(w => p.name.toLowerCase().includes(w))).slice(0, 8) : [];
    document.getElementById('barcode-matches').innerHTML = list.map(p => `
        <button class="a-person" onclick="linkBarcodeToProduct('${escJs(barcode)}','${escJs(p.id)}',this)"><span class="a-thumb">${adminThumb(_images(p)[0])}</span>
        <span><b>${esc(p.name)}</b><span class="a-dim">${formatRWF(p.price)}${p.barcode ? ', has barcode ' + esc(p.barcode) : ''}</span></span></button>`).join('');
}

async function linkBarcodeToProduct(barcode, productId, btn) {
    const p = Store.getProduct(productId);
    if (p.barcode && !confirm(`${p.name} already has the barcode ${p.barcode}. Replace it?`)) return;
    await adminRun(btn, async () => {
        await Store.linkBarcode(productId, barcode);
        showToast('Barcode saved');
        _drawAdminProducts();
        searchByBarcode(barcode);
    });
}

async function quickUpdateStock(productId) {
    const p = Store.getProduct(productId);
    if (!p) return;
    const answer = prompt(`${p.name}\n\nHow many are in stock now?`, p.stock ?? '');
    if (answer === null) return;
    if (!/^\d+$/.test(answer.trim())) return showToast('Enter a number, for example 12', 'error');
    await adminRun(null, async () => {
        await Store.updateProduct(productId, { stock: parseInt(answer) });
        showToast(`${p.name}: ${parseInt(answer)} in stock`);
        _drawAdminProducts();
        const box = document.getElementById('barcode-result');
        if (box && box.style.display !== 'none' && p.barcode) searchByBarcode(p.barcode);
    });
}


function scanBarcodeForField(fieldId) {
    if (!window.Html5Qrcode) return showToast('Scanner not loaded', 'error');
    
    // Create modal
    const modal = document.createElement('div');
    modal.id = 'barcode-field-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:300;display:flex;flex-direction:column;align-items:center;padding:16px;padding-top:60px';
    
    // Close button at the very top
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕ Close Scanner';
    closeBtn.style.cssText = 'position:fixed;top:16px;right:16px;z-index:999;background:#DC2626;color:white;border:none;border-radius:12px;padding:12px 20px;font-size:16px;font-weight:700;cursor:pointer;font-family:inherit';
    modal.appendChild(closeBtn);
    
    // Scanner box
    const box = document.createElement('div');
    box.style.cssText = 'background:white;border-radius:16px;padding:16px;width:100%;max-width:400px';
    box.innerHTML = '<div id="barcode-field-reader" style="width:100%;border-radius:8px;overflow:hidden"></div><p style="text-align:center;font-size:13px;color:#64748B;margin-top:8px">Point camera at the barcode</p>';
    modal.appendChild(box);
    
    document.body.appendChild(modal);
    
    // Close function
    function closeIt() {
        try { if (window._fieldScanner) window._fieldScanner.stop().catch(()=>{}); } catch(e) {}
        try { if (window._fieldScanner) window._fieldScanner.clear().catch(()=>{}); } catch(e) {}
        window._fieldScanner = null;
        if (document.getElementById('barcode-field-modal')) document.getElementById('barcode-field-modal').remove();
    }
    
    closeBtn.ontouchend = function(e) { e.preventDefault(); closeIt(); };
    closeBtn.onclick = function(e) { e.preventDefault(); closeIt(); };
    
    // Start scanner
    var scanner = new Html5Qrcode("barcode-field-reader");
    window._fieldScanner = scanner;
    scanner. start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 120 } },
        function(code) {
            document.getElementById(fieldId).value = code;
            closeIt();
            showToast('Barcode scanned: ' + code);
        },
        function() {}
    ).catch(function() { closeIt(); showToast('Camera not available', 'error'); });
}

function closeBarcodeFieldModal() {
    try { if (window._fieldScanner) window._fieldScanner.stop().catch(()=>{}); } catch(e) {}
    try { if (window._fieldScanner) window._fieldScanner.clear().catch(()=>{}); } catch(e) {}
    window._fieldScanner = null;
    var modal = document.getElementById('barcode-field-modal');
    if (modal) modal.remove();
}
