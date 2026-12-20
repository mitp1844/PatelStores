window._newOrderAlerts = window._newOrderAlerts || 0;

/** Fired by Store.subscribeToOrders() whenever an order is inserted. */
function handleNewOrderAlert(order) {
    window._newOrderAlerts++;
    playAlertSound();
    showToast(`🔔 New order ${order.id} — ${formatRWF(order.total)}`, 'success');
    if (['admin', 'admin-orders', 'admin-payments'].includes(currentRoute)) {
        renderApp();
    }
}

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
    const user = (typeof Store !== 'undefined' && Store.getCurrentUser && Store.getCurrentUser()) || { name: 'Admin' };
    const initial = (user.name || 'A').charAt(0).toUpperCase();
    const orderBadge = window._newOrderAlerts > 0
        ? `<span class="admin-nav-ct">${window._newOrderAlerts}</span>` : '';

    const link = (tab, route, label, extra = '') => `
        <a class="admin-nav ${activeTab===tab?'active':''}" onclick="toggleAdminMenu(false);navigate('${route}')">
            <svg viewBox="0 0 24 24">${ADMIN_ICONS[tab]||''}</svg>
            <span>${label}</span>${extra}
        </a>`;

    const nav = `
        <div class="admin-nav-grp">
            <div class="admin-nav-label">Operations</div>
            ${link('dashboard','admin','Dashboard')}
            ${link('orders','admin-orders','Orders',orderBadge)}
            ${link('payments','admin-payments','Payments')}
            ${link('customers','admin-customers','Customers')}
            ${link('drivers','admin-drivers','Drivers')}
        </div>
        <div class="admin-nav-grp">
            <div class="admin-nav-label">Catalog</div>
            ${link('products','admin-products','Products')}
            ${link('categories','admin-categories','Categories')}
        </div>
        <div class="admin-nav-grp">
            <div class="admin-nav-label">Marketing</div>
            ${link('flyers','admin-flyers','Flyers')}
            ${link('hero','admin-hero','Hero Banner')}
        </div>
        <div class="admin-nav-grp">
            <div class="admin-nav-label">System</div>
            ${link('analytics','admin-analytics','Analytics')}
            ${link('settings','admin-settings','Settings')}
        </div>`;

    return `
        <div class="admin-layout">
            <div class="admin-mtop">
                <div class="admin-brand"><div class="admin-logo">P</div><b>Patel Stores</b></div>
                <button class="admin-burger" onclick="toggleAdminMenu()" aria-label="Menu">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
                </button>
            </div>
            <div class="admin-scrim" id="admin-scrim" onclick="toggleAdminMenu(false)"></div>
            <aside class="admin-sidebar" id="admin-side">
                <div class="admin-brand admin-brand-top"><div class="admin-logo">P</div><b>Patel Stores</b></div>
                <nav class="admin-nav-wrap">${nav}</nav>
                <div class="admin-userfoot">
                    <div class="admin-av">${esc(initial)}</div>
                    <div class="admin-uinfo"><div class="nm">${esc(user.name || 'Admin')}</div><div class="rl">Administrator</div></div>
                    <button class="admin-out" onclick="doLogout()" aria-label="Sign out">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
                    </button>
                </div>
            </aside>
            <div class="admin-content">${content}</div>
        </div>
    `;
}

// ── Helper: Order Card (used everywhere instead of table rows) ──
function orderCard(o, showActions = false) {
    const store = STORES.find(s => s.id === o.store_id);
    const drivers = Store.getDrivers();
    const statusColor = {'awaiting-payment':'#B45309',pending:'#EA580C',confirmed:'#2563EB',delivering:'#D97706',delivered:'#16A34A',cancelled:'#DC2626'}[o.status] || '#666';

    return `
        <div class="card" style="margin-bottom:8px;border-left:3px solid ${statusColor}">
            <div class="card-body" style="padding:12px">
                <div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:6px;margin-bottom:6px;cursor:pointer" onclick="showOrderDetail('${escJs(o.id)}')" title="Click to enlarge">
                    <div>
                        <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px">
                            <span style="font-weight:700;font-family:var(--font-mono);font-size:0.82rem">${esc(o.id)}</span>
                            ${statusTag(o.status)}
                            <span style="font-size:0.7rem;color:var(--light-slate)">🔍</span>
                        </div>
                        <div style="font-size:0.78rem;color:var(--slate)">${esc(store?.name?.replace('Patel ','') || '')}</div>
                    </div>
                    <div style="text-align:right">
                        <div style="font-weight:800;color:var(--forest);font-size:1rem">${formatRWF(o.total)}</div>
                        <div style="font-size:0.72rem;color:var(--light-slate)">${formatDateTime(o.created_at)}</div>
                    </div>
                </div>
                <div style="background:#F0F7F4;border-radius:8px;padding:8px 10px;margin-bottom:8px">
                    <div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--light-slate);margin-bottom:4px">Customer</div>
                    <div style="font-size:0.85rem;font-weight:600;color:var(--coffee)">👤 ${esc(o.customer_name || 'Guest')}</div>
                    ${o.business_name ? `<div style="font-size:0.8rem;color:var(--coffee);margin-top:2px">🏢 ${esc(o.business_name)}</div>` : ''}
                    ${o.tin_number ? `<div style="font-size:0.8rem;color:var(--slate);margin-top:2px">🧾 TIN: ${esc(o.tin_number)}</div>` : ''}
                    <div style="font-size:0.8rem;color:var(--slate);margin-top:2px">📞 ${esc(o.customer_phone || 'No phone')}</div>
                    <div style="font-size:0.8rem;color:var(--slate);margin-top:2px">📍 ${esc(o.customer_address || 'No address')}</div>
                </div>
                <div style="background:var(--cream-light);border-radius:8px;padding:8px 10px;margin-bottom:${showActions ? '8px' : '0'}">
                    <div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--light-slate);margin-bottom:4px">Items (${esc(o.items.reduce((s,it)=>s+it.qty,0))})</div>
                    ${o.items.map(it => {
                        const liveProduct = Store.getProducts().find(p => p.id === it.productId);
                        const img = it.image || liveProduct?.image || (liveProduct?.images && liveProduct.images[0]) || null;
                        const thumb = img
                            ? `<img src="${escUrl(img)}" style="width:32px;height:32px;border-radius:6px;object-fit:cover;flex-shrink:0" onerror="this.outerHTML='<span style=\\'font-size:1.1rem\\'>${escJs(esc(it.emoji || '📦'))}</span>'">`
                            : `<span style="font-size:1.1rem;width:32px;text-align:center;flex-shrink:0">${esc(it.emoji || '📦')}</span>`;
                        return `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0;font-size:0.82rem">
                            <div style="display:flex;align-items:center;gap:8px;min-width:0">
                                ${thumb}
                                <span style="color:var(--coffee);overflow:hidden;text-overflow:ellipsis">${esc(it.name)}</span>
                            </div>
                            <span style="font-weight:700;color:var(--forest);white-space:nowrap">× ${esc(it.qty)}</span>
                        </div>`;
                    }).join('')}
                </div>
                ${showActions ? `
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px;padding-top:8px;border-top:1px solid var(--cream-dark)">
                    <select class="form-input" style="padding:6px 8px;font-size:0.78rem;flex:1;min-width:120px" onchange="changeOrderStatus('${escJs(o.id)}',this.value)">
                        ${['awaiting-payment','pending','confirmed','delivering','delivered','cancelled'].map(s =>
                            `<option value="${s}" ${o.status===s?'selected':''}>${s.charAt(0).toUpperCase()+s.slice(1).replace('-',' ')}</option>`
                        ).join('')}
                    </select>
                    ${o.status === 'confirmed' ? `
                        <select class="form-input" style="padding:6px 8px;font-size:0.78rem;flex:1;min-width:120px" onchange="assignDriverToOrder('${escJs(o.id)}',this.value)">
                            <option value="">Assign driver...</option>
                            ${drivers.map(d => `<option value="${esc(d.id)}" ${o.driver_id===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}
                        </select>
                    ` : ''}
                    <div style="font-size:0.75rem;color:var(--slate)">${paymentLabel(o.payment_method)}</div>
                    <button class="btn btn-outline btn-sm" style="padding:6px 10px;font-size:0.75rem" onclick="downloadInvoice('${escJs(o.id)}')">📄 View Invoice</button>
                </div>
                ` : ''}
            </div>
        </div>
    `;
}

// ── Helper: Product Card ──
function adminProductCard(p) {
    const images = Array.isArray(p.images) ? p.images : (p.image ? [p.image] : []);
    const img = images.length > 0 ? `<img src="${escUrl(images[0])}" style="width:100%;height:100%;object-fit:cover">` : `<span style="font-size:1.8rem">${esc(p.emoji)}</span>`;
    const stockColor = p.stock === 0 ? 'var(--red)' : p.stock <= 5 ? 'var(--orange)' : 'var(--forest)';
    const stockText = p.stock === 0 ? 'Out of stock' : p.stock != null ? p.stock + ' left' : 'In stock';
    const isAvailable = p.available !== false;

    return `
       <div class="card" style="margin-bottom:8px;${isAvailable ? '' : 'opacity:0.6'}" data-barcode="${esc(p.barcode || '')}">
            <div class="card-body" style="padding:10px;display:flex;align-items:center;gap:10px">
                <div style="width:52px;height:52px;border-radius:var(--radius-sm);background:var(--cream);overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center">
                    ${img}
                </div>
                <div style="flex:1;min-width:0">
                    <div style="font-weight:600;font-size:0.88rem;color:var(--coffee);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}${isAvailable ? '' : ' <span style="color:var(--red);font-weight:700;font-size:0.68rem">· UNAVAILABLE</span>'}</div>
                    <div style="display:flex;gap:8px;align-items:center;margin-top:2px">
                        <span style="font-weight:800;color:var(--forest);font-size:0.88rem">${formatRWF(p.price)}</span>
                        <span style="font-size:0.72rem;font-weight:600;color:${stockColor}">${esc(stockText)}</span>
                    </div>
                    ${p.barcode ? `<div style="font-size:0.7rem;color:var(--light-slate);margin-top:1px">📊 ${esc(p.barcode)}</div>` : ''}
                </div>
                <div style="display:flex;gap:4px;flex-shrink:0">
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="toggleProductAvailability('${escJs(p.id)}',${isAvailable})" title="${isAvailable ? 'Mark unavailable' : 'Mark available'}">${isAvailable ? '🚫' : '✅'}</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="showEditProductForm('${escJs(p.id)}')">✏️</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="deleteProduct('${escJs(p.id)}')">🗑️</button>
                </div>
            </div>
        </div>
    `;
}

// ═══════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════
function renderAdminDashboard() {
    const orders = Store.getOrders();
    const customers = Store.getCustomers();
    const products = Store.getProducts();
    const totalRevenue = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);
    const pending = orders.filter(o => o.status === 'pending' || o.status === 'awaiting-payment').length;
    const delivering = orders.filter(o => o.status === 'delivering').length;

    const content = `
        <div class="admin-header">
            <div>
                <h1 style="font-size:1.4rem">Dashboard</h1>
                <p style="color:var(--slate);font-size:0.85rem">Welcome back, Admin</p>
            </div>
        </div>

        <div class="stats-grid">
            <div class="stat-card saffron">
                <div class="stat-label">Revenue</div>
                <div class="stat-value" style="font-size:1.4rem">${formatRWF(totalRevenue)}</div>
                <div class="stat-sub">${orders.length} total orders</div>
            </div>
            <div class="stat-card green">
                <div class="stat-label">Customers</div>
                <div class="stat-value">${customers.length}</div>
                <div class="stat-sub">Registered</div>
            </div>
            <div class="stat-card terra">
                <div class="stat-label">Pending</div>
                <div class="stat-value">${pending}</div>
                <div class="stat-sub">${delivering} delivering</div>
            </div>
            <div class="stat-card blue">
                <div class="stat-label">Products</div>
                <div class="stat-value">${products.length}</div>
                <div class="stat-sub">In catalog</div>
            </div>
        </div>

        <div style="margin-bottom:var(--gap-md)">
            <h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:var(--gap-sm);font-size:1rem">Recent Orders</h3>
            ${orders.slice(0, 6).map(o => orderCard(o)).join('')}
            ${orders.length === 0 ? '<div class="empty-state" style="padding:var(--gap-lg)"><div class="empty-icon">📋</div><h3>No orders yet</h3></div>' : ''}
        </div>
    `;

    document.getElementById('page-container').innerHTML = adminShell('dashboard', content);
}

// ═══════════════════════════════════════════
// ORDERS
// ═══════════════════════════════════════════
let _orderFilter = 'all';
// Defaults to 'today' so the view starts clean each day; pick a date/range to see older orders.
let _orderDateMode = 'today'; // 'today' | 'range' | 'all'
let _orderDateFrom = null;
let _orderDateTo = null;

// STORE_TZ (Africa/Kigali) is defined in data.js. "Today" and each order's day
// are computed in the store's timezone so they mean the store's day no matter
// where the admin is viewing from.

// Returns YYYY-MM-DD for a given date (or now) in the store's timezone.
function _dayInStoreTz(dateLike) {
    const d = dateLike ? new Date(dateLike) : new Date();
    if (isNaN(d)) return '';
    // en-CA formats as YYYY-MM-DD
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: STORE_TZ, year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(d);
}

function _todayStr() {
    return _dayInStoreTz();
}

// Format a YYYY-MM-DD string as "28 Oct 2026" without any timezone shifting.
function _fmtDayLabel(ymd) {
    if (!ymd) return '';
    const parts = ymd.split('-');
    if (parts.length !== 3) return ymd;
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${parseInt(parts[2],10)} ${months[parseInt(parts[1],10)-1]} ${parts[0]}`;
}

function _filterOrdersByDate(orders) {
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

function _orderDateScopeLabel() {
    if (_orderDateMode === 'today') return `Today · ${_fmtDayLabel(_todayStr())}`;
    if (_orderDateMode === 'range' && _orderDateFrom && _orderDateTo) return `${_fmtDayLabel(_orderDateFrom)} – ${_fmtDayLabel(_orderDateTo)}`;
    return 'All time';
}

function renderAdminOrders() {
    window._newOrderAlerts = 0;
    const allOrders = Store.getOrders();
    const dateFiltered = _filterOrdersByDate(allOrders);
    const orders = _orderFilter === 'all' ? dateFiltered : dateFiltered.filter(o => o.status === _orderFilter);

    // Count per status for filter badges — scoped to the current date range, not all-time
    const counts = {
        all: dateFiltered.length,
        'awaiting-payment': dateFiltered.filter(o => o.status === 'awaiting-payment').length,
        pending: dateFiltered.filter(o => o.status === 'pending').length,
        confirmed: dateFiltered.filter(o => o.status === 'confirmed').length,
        delivering: dateFiltered.filter(o => o.status === 'delivering').length,
        delivered: dateFiltered.filter(o => o.status === 'delivered').length,
        cancelled: dateFiltered.filter(o => o.status === 'cancelled').length,
    };
    const filters = [
        { id: 'all', label: 'All' },
        { id: 'awaiting-payment', label: 'Awaiting Pay' },
        { id: 'pending', label: 'Pending' },
        { id: 'confirmed', label: 'Confirmed' },
        { id: 'delivering', label: 'Delivering' },
        { id: 'delivered', label: 'Delivered' },
        { id: 'cancelled', label: 'Cancelled' },
    ];

    const content = `
        <div class="admin-header">
            <h1 style="font-size:1.3rem">Orders (${counts.all})</h1>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
            <button class="btn btn-sm ${_orderDateMode==='today'?'btn-primary':'btn-outline'}" onclick="setOrderDateMode('today')">Today</button>
            <button class="btn btn-sm ${_orderDateMode==='all'?'btn-primary':'btn-outline'}" onclick="setOrderDateMode('all')">All Time</button>
            <input type="date" id="order-date-from" class="form-input" style="padding:6px 8px;font-size:0.78rem;width:130px" value="${_orderDateFrom || ''}">
            <span style="font-size:0.78rem;color:var(--slate)">to</span>
            <input type="date" id="order-date-to" class="form-input" style="padding:6px 8px;font-size:0.78rem;width:130px" value="${_orderDateTo || ''}">
            <button class="btn btn-secondary btn-sm" onclick="applyOrderDateRange()">Go</button>
            <span style="font-size:0.78rem;color:var(--slate);font-weight:600;margin-left:4px">Showing: ${_orderDateScopeLabel()}</span>
        </div>

        <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;margin-bottom:12px;-webkit-overflow-scrolling:touch">
            ${filters.map(f => `
                <button onclick="setOrderFilter('${escJs(f.id)}')"
                    style="white-space:nowrap;padding:6px 12px;border-radius:20px;font-size:0.8rem;font-weight:600;cursor:pointer;border:1px solid ${_orderFilter===f.id?'var(--forest)':'var(--cream-dark)'};background:${_orderFilter===f.id?'var(--forest)':'white'};color:${_orderFilter===f.id?'white':'var(--slate)'}">
                    ${esc(f.label)} ${counts[f.id] > 0 ? `(${counts[f.id]})` : ''}
                </button>
            `).join('')}
        </div>
        ${orders.map(o => orderCard(o, true)).join('')}
        ${orders.length === 0 ? `
            <div class="empty-state">
                <div class="empty-icon">📦</div>
                <h3>No ${_orderFilter === 'all' ? '' : _orderFilter.replace('-',' ')} orders ${_orderDateMode === 'today' ? 'today' : _orderDateMode === 'range' ? 'in this date range' : ''}</h3>
                ${_orderDateMode !== 'all' ? `<p>Try <a href="#" onclick="setOrderDateMode('all');return false">viewing all orders</a>, or pick a date range above.</p>` : ''}
            </div>
        ` : ''}
    `;
    document.getElementById('page-container').innerHTML = adminShell('orders', content);
}

function setOrderFilter(status) {
    _orderFilter = status;
    renderAdminOrders();
}

function setOrderDateMode(mode) {
    _orderDateMode = mode;
    renderAdminOrders();
}

function applyOrderDateRange() {
    const from = document.getElementById('order-date-from').value;
    const to = document.getElementById('order-date-to').value;
    if (!from || !to) return showToast('Pick both a start and end date', 'error');
    if (from > to) return showToast('Start date must be before end date', 'error');
    _orderDateFrom = from;
    _orderDateTo = to;
    _orderDateMode = 'range';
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
            ? `<img src="${escUrl(img)}" style="width:48px;height:48px;border-radius:8px;object-fit:cover;flex-shrink:0" onerror="this.outerHTML='<span style=\\'font-size:1.6rem\\'>${escJs(esc(it.emoji || '📦'))}</span>'">`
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
                ${statusTag(o.status)}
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

            <button class="btn btn-primary btn-full" onclick="downloadInvoice('${escJs(o.id)}')">📄 View Invoice</button>
        </div>
    `;
    document.getElementById('order-detail-content').innerHTML = content;
    document.getElementById('order-detail-modal').style.display = 'flex';
}

async function changeOrderStatus(orderId, status) {
    const order = await Store.updateOrderStatus(orderId, status);
    showToast('Order ' + orderId + ' → ' + status.replace('-',' '));
    if (order) {
        showEmailPreview('status-update', {
            orderId: order.id, customerName: order.customer_name,
            customerEmail: order.customer_email, storeId: order.store_id, status: order.status
        });
    }
    renderAdminOrders();
}

async function assignDriverToOrder(orderId, driverId) {
    if (!driverId) return;
    await Store.assignDriver(orderId, driverId);
    showToast('Driver assigned to ' + orderId);
    renderAdminOrders();
}

// ═══════════════════════════════════════════
// PAYMENTS
// ═══════════════════════════════════════════
function renderAdminPayments() {
    const orders = Store.getOrders();
    const awaitingPayment = orders.filter(o => o.status === 'awaiting-payment' && o.payment_proof);
    const verifiedRecently = orders.filter(o => o.payment_verified && o.payment_method !== 'cod').slice(0, 10);

    const awaitingCards = awaitingPayment.length === 0
        ? '<div class="empty-state" style="padding:var(--gap-lg)"><div class="empty-icon">✅</div><h3>All payments verified</h3><p>No pending proofs to review.</p></div>'
        : awaitingPayment.map(o => `
            <div class="card" style="margin-bottom:10px;border-left:3px solid #B45309">
                <div class="card-body" style="padding:12px">
                    <div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:6px;margin-bottom:8px">
                        <div>
                            <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px">
                                <span style="font-weight:700;font-family:var(--font-mono);font-size:0.82rem">${esc(o.id)}</span>
                                ${statusTag(o.status)}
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
                        <img src="${escUrl(o.payment_proof)}" style="max-width:100%;max-height:300px;border-radius:var(--radius-md);border:1px solid var(--cream-dark)" onclick="window.open(this.src,'_blank')">
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                        <button class="btn btn-secondary btn-sm" style="flex:1" onclick="verifyPayment('${escJs(o.id)}',true)">✓ Confirm</button>
                        <button class="btn btn-danger btn-sm" style="flex:1" onclick="verifyPayment('${escJs(o.id)}',false)">✕ Reject</button>
                    </div>
                </div>
            </div>
        `).join('');

    const content = `
        <div class="admin-header">
            <div>
                <h1 style="font-size:1.3rem">Payments</h1>
                <p style="color:var(--slate);font-size:0.82rem">Review MoMo payment screenshots</p>
            </div>
            ${awaitingPayment.length > 0 ? `<span class="tag tag-awaiting-payment" style="font-size:0.78rem;padding:5px 12px">${awaitingPayment.length} pending</span>` : ''}
        </div>

        <h3 style="margin-bottom:var(--gap-sm);font-size:0.95rem">Pending Verification</h3>
        ${awaitingCards}

        ${verifiedRecently.length > 0 ? `
            <h3 style="margin:var(--gap-lg) 0 var(--gap-sm);font-size:0.95rem">Recently Verified</h3>
            ${verifiedRecently.map(o => orderCard(o)).join('')}
        ` : ''}
    `;

    document.getElementById('page-container').innerHTML = adminShell('payments', content);
}

async function verifyPayment(orderId, approved) {
    if (approved) {
        await sb.from('orders').update({ payment_verified: true, status: 'pending' }).eq('id', orderId);
        await Store.refreshOrders();
        showToast('Payment confirmed — order processing', 'success');
    } else {
        await sb.from('orders').update({ payment_verified: false, status: 'cancelled' }).eq('id', orderId);
        await Store.refreshOrders();
        showToast('Payment rejected — order cancelled', 'error');
    }
    renderAdminPayments();
}

// ═══════════════════════════════════════════
// PRODUCTS
// ═══════════════════════════════════════════
function renderAdminProducts() {
    const products = Store.getProducts();
    const catOptions = Store.getCategories().filter(c => c.id !== 'all').map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');

    const content = `
        <div class="admin-header">
            <h1 style="font-size:1.3rem">Products (${products.length})</h1>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button class="btn btn-secondary btn-sm" onclick="openBarcodeScanner()">📷 Scan Barcode</button>
                <button class="btn btn-primary btn-sm" onclick="showAddProductForm()">+ Add Product</button>
            </div>
        </div>

        <!-- BARCODE SCANNER -->
        <div id="barcode-scanner-container" style="display:none;margin-bottom:var(--gap-md)">
            <div class="card" style="border:2px solid var(--forest)">
                <div class="card-body" style="padding:14px">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                        <h3 style="font-family:var(--font-body);font-weight:700;font-size:0.95rem">📷 Scan Barcode</h3>
                        <button class="btn btn-ghost btn-sm" onclick="closeBarcodeScanner()">✕ Close</button>
                    </div>
                    <div id="barcode-reader" style="width:100%;border-radius:var(--radius-md);overflow:hidden"></div>
                    <div style="margin-top:10px;text-align:center">
                        <p style="color:var(--slate);font-size:0.82rem;margin-bottom:8px">Or enter barcode manually:</p>
                        <div style="display:flex;gap:6px">
                            <input type="text" class="form-input" id="manual-barcode" placeholder="Enter barcode number" style="flex:1" 
                                onkeydown="if(event.key==='Enter')searchByBarcode(this.value)">
                            <button class="btn btn-secondary btn-sm" onclick="searchByBarcode(document.getElementById('manual-barcode').value)">Search</button>
                        </div>
                    </div>
                    <div id="barcode-result" style="display:none;margin-top:12px"></div>
                </div>
            </div>
        </div>

        <div style="display:flex;gap:6px;margin-bottom:var(--gap-sm)">
            <div class="search-bar" style="flex:1;margin-bottom:0">
                <span class="search-icon">🔍</span>
                <input type="text" placeholder="Search by name or barcode..." oninput="searchAdminProducts(this.value)">
            </div>
            <button class="btn btn-secondary btn-sm" style="flex-shrink:0;padding:8px 12px" onclick="openBarcodeScanner()">📷</button>
        </div>

        <!-- ADD PRODUCT FORM -->
        <div id="add-product-form" style="display:none;margin-bottom:var(--gap-md)">
            <div class="card" style="border:2px solid var(--saffron)">
                <div class="card-body" style="padding:14px">
                    <h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:var(--gap-sm);font-size:0.95rem">Add New Product</h3>
                    <div class="form-group"><label>Product Name</label><input type="text" class="form-input" id="new-prod-name" placeholder="Product name"></div>
                    <div class="form-row">
                        <div class="form-group"><label>Price (RWF)</label><input type="number" class="form-input" id="new-prod-price" placeholder="0"></div>
                        <div class="form-group"><label>Stock</label><input type="number" class="form-input" id="new-prod-stock" placeholder="50" min="0"></div>
                    </div>
                    <div class="form-row">
                        <div class="form-group"><label>Category</label><select class="form-input" id="new-prod-cat">${catOptions}</select></div>
                        <div class="form-group"><label>Emoji</label><input type="text" class="form-input" id="new-prod-emoji" placeholder="🛒" value="🛒"></div>
                    </div>
                    <div class="form-group"><label>Barcode</label><div style="display:flex;gap:6px"><input type="text" class="form-input" id="new-prod-barcode" placeholder="Enter barcode (optional)" style="flex:1"><button type="button" class="btn btn-secondary btn-sm" style="flex-shrink:0" onclick="scanBarcodeForField('new-prod-barcode')">📷 Scan</button></div></div>
                    <div class="form-group">
                        <label>Photos (up to 5)</label>
                        <div style="display:flex;gap:var(--gap-xs);flex-wrap:wrap" id="new-prod-images-preview"></div>
                        <div class="upload-zone" style="margin-top:6px;padding:var(--gap-md)" onclick="document.getElementById('new-prod-images').click()">
                            <div class="upload-icon">📷</div><p>Tap to add photos</p>
                        </div>
                        <input type="file" id="new-prod-images" accept="image/*" multiple style="display:none" onchange="previewNewProductImages(this)">
                    </div>
                    <div style="display:flex;gap:6px">
                        <button class="btn btn-primary btn-sm" style="flex:1" onclick="addNewProduct()">Add Product</button>
                        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('add-product-form').style.display='none'">Cancel</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- EDIT PRODUCT FORM -->
        <div id="edit-product-form" style="display:none;margin-bottom:var(--gap-md)">
            <div class="card" style="border:2px solid var(--saffron)">
                <div class="card-body" style="padding:14px">
                    <h3 style="font-family:var(--font-body);font-weight:700;margin-bottom:var(--gap-sm);font-size:0.95rem">✏️ Edit Product</h3>
                    <input type="hidden" id="edit-prod-id">
                    <div class="form-group"><label>Product Name</label><input type="text" class="form-input" id="edit-prod-name"></div>
                    <div class="form-row">
                        <div class="form-group"><label>Price (RWF)</label><input type="number" class="form-input" id="edit-prod-price"></div>
                        <div class="form-group"><label>Stock</label><input type="number" class="form-input" id="edit-prod-stock" min="0"></div>
                    </div>
                    <div class="form-row">
                        <div class="form-group"><label>Category</label><select class="form-input" id="edit-prod-cat">${catOptions}</select></div>
                        <div class="form-group"><label>Emoji</label><input type="text" class="form-input" id="edit-prod-emoji"></div>
                    </div>
                    <div class="form-group">
                        <label>Photos</label>
                        <div style="display:flex;gap:var(--gap-xs);flex-wrap:wrap" id="edit-prod-images-preview"></div>
                        <div class="upload-zone" style="margin-top:6px;padding:var(--gap-md)" onclick="document.getElementById('edit-prod-images').click()">
                            <div class="upload-icon">📷</div><p>Add more photos</p>
                        </div>
                        <input type="file" id="edit-prod-images" accept="image/*" multiple style="display:none" onchange="addEditProductImages(this)">
                    </div>
                    <div style="display:flex;gap:6px">
                        <button class="btn btn-primary btn-sm" style="flex:1" onclick="saveEditProduct()">💾 Save</button>
                        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('edit-product-form').style.display='none'">Cancel</button>
                    </div>
                </div>
            </div>
        </div>

        <div id="admin-products-list">
            ${products.map(p => adminProductCard(p)).join('')}
        </div>
        ${products.length === 0 ? '<div class="empty-state"><div class="empty-icon">🏷️</div><h3>No products</h3><p>Add your first product!</p></div>' : ''}
    `;

    document.getElementById('page-container').innerHTML = adminShell('products', content);
}

function searchAdminProducts(query) {
    const q = query.trim().toLowerCase();
    document.querySelectorAll('#admin-products-list .card').forEach(card => {
        const text = card.textContent.toLowerCase();
        const barcode = card.dataset.barcode || '';
        card.style.display = (text.includes(q) || barcode.includes(q)) ? '' : 'none';
    });
}

function showAddProductForm() {
    document.getElementById('edit-product-form').style.display = 'none';
    document.getElementById('add-product-form').style.display = '';
    document.getElementById('add-product-form').scrollIntoView({ behavior: 'smooth' });
}

let newProductImages = [];
function previewNewProductImages(input) {
    const files = Array.from(input.files);
    const remaining = 5 - newProductImages.length;
    if (files.length > remaining) showToast(`Only ${remaining} more photo(s) allowed`, 'error');
    files.slice(0, remaining).forEach(file => {
        if (file.size > 2 * 1024 * 1024) { showToast(file.name + ' is over 2MB', 'error'); return; }
        const reader = new FileReader();
        reader.onload = (e) => { newProductImages.push(e.target.result); renderNewProductImagePreviews(); };
        reader.readAsDataURL(file);
    });
    input.value = '';
}
function renderNewProductImagePreviews() {
    const c = document.getElementById('new-prod-images-preview'); if (!c) return;
    c.innerHTML = newProductImages.map((img, i) => `<div style="position:relative"><img src="${escUrl(img)}" style="width:64px;height:64px;border-radius:8px;object-fit:cover;border:1px solid var(--cream-dark)"><button onclick="removeNewProductImage(${i})" style="position:absolute;top:-4px;right:-4px;background:var(--red);color:white;border:none;border-radius:50%;width:18px;height:18px;cursor:pointer;font-size:0.65rem;display:flex;align-items:center;justify-content:center">✕</button></div>`).join('');
}
function removeNewProductImage(i) { newProductImages.splice(i, 1); renderNewProductImagePreviews(); }

async function addNewProduct() {
    const name = document.getElementById('new-prod-name').value.trim();
    const price = parseInt(document.getElementById('new-prod-price').value);
    const category = document.getElementById('new-prod-cat').value;
    const emoji = document.getElementById('new-prod-emoji').value || '🛒';
    const stock = parseInt(document.getElementById('new-prod-stock').value) || null;
    const barcode = document.getElementById('new-prod-barcode')?.value.trim() || null;
    const stores = [MAIN_STORE_ID];
    if (!name || !price) return showToast('Fill all fields', 'error');
    try {
        let imageUrls = [];
        for (let i = 0; i < newProductImages.length; i++) {
            const ext = newProductImages[i].match(/data:image\/(\w+)/)?.[1] || 'png';
            const path = `products/${crypto.randomUUID()}.${ext}`;
            const url = await Store.uploadFile('uploads', path, newProductImages[i]);
            imageUrls.push(url);
        }
        await Store.addProduct({ name, category, price, emoji, stores, stock, barcode, image: imageUrls[0] || null, images: imageUrls });
        newProductImages = [];
        showToast('"' + name + '" added!');
        renderAdminProducts();
    } catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

let editProductImages = [];
function showEditProductForm(productId) {
    const p = Store.getProduct(productId); if (!p) return;
    document.getElementById('add-product-form').style.display = 'none';
    document.getElementById('edit-prod-id').value = p.id;
    document.getElementById('edit-prod-name').value = p.name;
    document.getElementById('edit-prod-price').value = p.price;
    document.getElementById('edit-prod-emoji').value = p.emoji || '';
    document.getElementById('edit-prod-stock').value = p.stock ?? '';
    document.getElementById('edit-prod-cat').value = p.category;
    editProductImages = Array.isArray(p.images) ? [...p.images] : (p.image ? [p.image] : []);
    renderEditProductImagePreviews();
    document.getElementById('edit-product-form').style.display = '';
    document.getElementById('edit-product-form').scrollIntoView({ behavior: 'smooth' });
}
function addEditProductImages(input) {
    const files = Array.from(input.files);
    const remaining = 5 - editProductImages.length;
    if (files.length > remaining) showToast(`Only ${remaining} more allowed`, 'error');
    files.slice(0, remaining).forEach(file => {
        if (file.size > 2 * 1024 * 1024) { showToast(file.name + ' too large', 'error'); return; }
        const reader = new FileReader();
        reader.onload = (e) => { editProductImages.push(e.target.result); renderEditProductImagePreviews(); };
        reader.readAsDataURL(file);
    });
    input.value = '';
}
function renderEditProductImagePreviews() {
    const c = document.getElementById('edit-prod-images-preview'); if (!c) return;
    c.innerHTML = editProductImages.map((img, i) => `<div style="position:relative"><img src="${escUrl(img)}" style="width:64px;height:64px;border-radius:8px;object-fit:cover;border:1px solid var(--cream-dark)"><button onclick="removeEditProductImage(${i})" style="position:absolute;top:-4px;right:-4px;background:var(--red);color:white;border:none;border-radius:50%;width:18px;height:18px;cursor:pointer;font-size:0.65rem;display:flex;align-items:center;justify-content:center">✕</button></div>`).join('');
}
function removeEditProductImage(i) { editProductImages.splice(i, 1); renderEditProductImagePreviews(); }

async function saveEditProduct() {
    const id = document.getElementById('edit-prod-id').value;
    const name = document.getElementById('edit-prod-name').value.trim();
    const price = parseInt(document.getElementById('edit-prod-price').value);
    const category = document.getElementById('edit-prod-cat').value;
    const emoji = document.getElementById('edit-prod-emoji').value || '🛒';
    const stock = document.getElementById('edit-prod-stock').value !== '' ? parseInt(document.getElementById('edit-prod-stock').value) : null;
    const stores = [MAIN_STORE_ID];
    if (!name || !price) return showToast('Fill all fields', 'error');
    try {
        let finalImages = [];
        for (let img of editProductImages) {
            if (img.startsWith('data:')) {
                const ext = img.match(/data:image\/(\w+)/)?.[1] || 'png';
                const path = `products/${crypto.randomUUID()}.${ext}`;
                const url = await Store.uploadFile('uploads', path, img);
                finalImages.push(url);
            } else { finalImages.push(img); }
        }
        await Store.updateProduct(id, { name, price, category, emoji, stores, stock, image: finalImages[0] || null, images: finalImages });
        showToast('"' + name + '" updated!');
        document.getElementById('edit-product-form').style.display = 'none';
        renderAdminProducts();
    } catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

async function deleteProduct(productId) {
    const p = Store.getProduct(productId);
    if (!confirm('Delete "' + (p?.name || productId) + '"?')) return;
    try { await Store.deleteProduct(productId); showToast('Deleted'); renderAdminProducts(); }
    catch (err) { showToast('Failed: ' + err.message, 'error'); }
}

async function toggleProductAvailability(productId, currentlyAvailable) {
    try {
        await Store.updateProduct(productId, { available: !currentlyAvailable });
        renderAdminProducts();
    } catch (err) { showToast('Failed: ' + err.message, 'error'); }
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
            <h1 style="font-size:1.3rem">Categories</h1>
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
                <button class="btn btn-ghost btn-sm" style="font-size:0.72rem;padding:4px 8px" onclick="deleteCategory('${escJs(c.id)}')">🗑️</button>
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
                <h1 style="font-size:1.3rem">Flyers</h1>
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
    const img = images.length ? `<img src="${escUrl(images[0])}" style="width:100%;height:100%;object-fit:cover">` : `<span style="font-size:1.6rem">📢</span>`;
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
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="toggleFlyerActive('${escJs(f.id)}', ${!f.active})">${f.active ? '🙈' : '👁️'}</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="showEditFlyerForm('${escJs(f.id)}')">✏️</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="deleteFlyerConfirm('${escJs(f.id)}')">🗑️</button>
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
                <h1 style="font-size:1.3rem">Hero Banner</h1>
                <p style="color:var(--slate);font-size:0.85rem">Photos shown at the top of the home page. Add more than one and they'll slideshow automatically for every store.</p>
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
                <img src="${escUrl(p.image)}" style="width:64px;height:64px;border-radius:var(--radius-sm);object-fit:cover;flex-shrink:0">
                <div style="flex:1;min-width:0">
                    <div style="font-size:0.78rem;font-weight:600;color:${p.active ? 'var(--forest)' : 'var(--light-slate)'}">${p.active ? '● Active' : '○ Inactive'}</div>
                </div>
                <div style="display:flex;gap:4px;flex-shrink:0">
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" ${i === 0 ? 'disabled' : ''} onclick="moveHeroPhoto('${escJs(p.id)}',-1)">⬆️</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" ${i === total - 1 ? 'disabled' : ''} onclick="moveHeroPhoto('${escJs(p.id)}',1)">⬇️</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="toggleHeroPhotoActive('${escJs(p.id)}', ${!p.active})">${p.active ? '🙈' : '👁️'}</button>
                    <button class="btn btn-ghost btn-sm" style="padding:5px 8px;font-size:0.75rem" onclick="deleteHeroPhotoConfirm('${escJs(p.id)}')">🗑️</button>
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
        if (file.size > 2 * 1024 * 1024) { showToast(file.name + ' is over 2MB', 'error'); continue; }
        try {
            const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = e => resolve(e.target.result);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            await Store.addHeroPhoto(dataUrl);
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
            <h1 style="font-size:1.3rem">Settings</h1>
        </div>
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
function renderAdminCustomers() {
    const customers = Store.getCustomers();
    const orders = Store.getOrders();
    const content = `
        <div class="admin-header"><h1 style="font-size:1.3rem">Customers (${customers.length})</h1></div>
        <div class="search-bar" style="margin-bottom:var(--gap-sm)">
            <span class="search-icon">🔍</span>
            <input type="text" placeholder="Search customers..." oninput="searchCustomerCards(this.value)">
        </div>
        <div id="customer-cards-list">
        ${customers.map(c => {
            const custOrders = orders.filter(o => o.customer_id === c.id);
            const spent = custOrders.reduce((s, o) => s + o.total, 0);
            return `<div class="card" style="margin-bottom:6px;cursor:pointer" onclick="navigate('admin-customer-detail',{id:'${escJs(c.id)}'})">
                <div class="card-body" style="padding:10px;display:flex;align-items:center;gap:10px">
                    <div class="nav-avatar" style="width:38px;height:38px;font-size:0.9rem;flex-shrink:0">${esc(c.name.charAt(0))}</div>
                    <div style="flex:1;min-width:0">
                        <div style="font-weight:600;font-size:0.88rem;color:var(--coffee)">${esc(c.name)}</div>
                        <div style="font-size:0.75rem;color:var(--slate)">${esc(c.email)} · ${esc(c.phone)}</div>
                    </div>
                    <div style="text-align:right;flex-shrink:0">
                        <div style="font-weight:700;color:var(--forest);font-size:0.85rem">${formatRWF(spent)}</div>
                        <div style="font-size:0.7rem;color:var(--light-slate)">${custOrders.length} orders</div>
                    </div>
                </div>
            </div>`;
        }).join('')}
        </div>
    `;
    document.getElementById('page-container').innerHTML = adminShell('customers', content);
}

function searchCustomerCards(query) {
    const q = query.toLowerCase();
    document.querySelectorAll('#customer-cards-list .card').forEach(card => {
        card.style.display = card.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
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
            <h1 style="font-size:1.3rem">Drivers</h1>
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
        <div class="admin-header"><h1 style="font-size:1.3rem">Analytics</h1></div>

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

function openBarcodeScanner() {
    document.getElementById('barcode-scanner-container').style.display = '';
    document.getElementById('barcode-result').style.display = 'none';
    document.getElementById('manual-barcode').value = '';

    // Stop existing scanner if any
    if (barcodeScanner) {
        barcodeScanner.clear().catch(() => {});
        barcodeScanner = null;
    }

    barcodeScanner = new Html5Qrcode("barcode-reader");
    barcodeScanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 120 }, aspectRatio: 1.5 },
        (decodedText) => {
            // Barcode scanned successfully
            barcodeScanner.stop().catch(() => {});
            document.getElementById('manual-barcode').value = decodedText;
            searchByBarcode(decodedText);
        },
        () => {} // ignore scan errors
    ).catch(err => {
        console.warn('Camera not available:', err);
        document.getElementById('barcode-reader').innerHTML = `
            <div style="padding:20px;text-align:center;background:var(--cream);border-radius:var(--radius-md)">
                <div style="font-size:2rem;margin-bottom:8px">📷</div>
                <p style="color:var(--slate);font-size:0.85rem">Camera not available. Use manual entry below.</p>
            </div>
        `;
    });

    document.getElementById('barcode-scanner-container').scrollIntoView({ behavior: 'smooth' });
}

function closeBarcodeScanner() {
    if (barcodeScanner) {
        barcodeScanner.stop().catch(() => {});
        barcodeScanner.clear().catch(() => {});
        barcodeScanner = null;
    }
    document.getElementById('barcode-scanner-container').style.display = 'none';
}

function searchByBarcode(barcode) {
    barcode = barcode.trim();
    if (!barcode) return showToast('Enter or scan a barcode', 'error');

    const product = Store.getProductByBarcode(barcode);
    const resultDiv = document.getElementById('barcode-result');
    resultDiv.style.display = '';

    if (product) {
        // Product found — show it with edit options
        const img = product.images?.[0] || product.image;
        resultDiv.innerHTML = `
            <div style="background:var(--green-light);border:2px solid var(--forest);border-radius:var(--radius-md);padding:14px">
                <div style="font-weight:700;color:var(--forest);margin-bottom:8px;font-size:0.9rem">✅ Product Found!</div>
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
                    <div style="width:52px;height:52px;border-radius:var(--radius-sm);background:var(--cream);overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center">
                        ${img ? `<img src="${escUrl(img)}" style="width:100%;height:100%;object-fit:cover">` : `<span style="font-size:1.8rem">${esc(product.emoji)}</span>`}
                    </div>
                    <div>
                        <div style="font-weight:700;font-size:0.95rem">${esc(product.name)}</div>
                        <div style="color:var(--forest);font-weight:800;font-size:1rem">${formatRWF(product.price)}</div>
                        <div style="font-size:0.78rem;color:var(--slate)">Stock: ${esc(product.stock != null ? product.stock : 'N/A')} · Barcode: ${esc(barcode)}</div>
                    </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button class="btn btn-primary btn-sm" onclick="closeBarcodeScanner();showEditProductForm('${escJs(product.id)}')">✏️ Edit Product</button>
                    <button class="btn btn-outline btn-sm" onclick="quickUpdateStock('${escJs(product.id)}')">📦 Update Stock</button>
                </div>
            </div>
        `;
    } else {
        // No product found — offer to link or create
        const allProducts = Store.getProducts();
        resultDiv.innerHTML = `
            <div style="background:var(--orange-light);border:2px solid var(--orange);border-radius:var(--radius-md);padding:14px">
                <div style="font-weight:700;color:var(--orange);margin-bottom:8px;font-size:0.9rem">⚠️ No product with barcode "${esc(barcode)}"</div>
                <p style="font-size:0.82rem;color:var(--slate);margin-bottom:10px">Link this barcode to an existing product, or create a new one.</p>

                <div style="margin-bottom:10px">
                    <label style="font-weight:600;font-size:0.82rem;display:block;margin-bottom:4px">Link to existing product:</label>
                    <select class="form-input" id="barcode-link-product" style="font-size:0.85rem">
                        <option value="">— Select a product —</option>
                        ${allProducts.map(p => `<option value="${esc(p.id)}">${esc(p.emoji)} ${esc(p.name)} (${formatRWF(p.price)})${p.barcode ? ' [has barcode]' : ''}</option>`).join('')}
                    </select>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button class="btn btn-secondary btn-sm" onclick="linkBarcodeToProduct('${escJs(barcode)}')">🔗 Link Barcode</button>
                    <button class="btn btn-primary btn-sm" onclick="closeBarcodeScanner();showAddProductFormWithBarcode('${escJs(barcode)}')">+ Create New Product</button>
                </div>
            </div>
        `;
    }
}

async function linkBarcodeToProduct(barcode) {
    const productId = document.getElementById('barcode-link-product').value;
    if (!productId) return showToast('Select a product first', 'error');

    try {
        await Store.linkBarcode(productId, barcode);
        showToast('Barcode linked!');
        searchByBarcode(barcode); // refresh to show the found state
    } catch (err) {
        showToast('Failed: ' + err.message, 'error');
    }
}

function showAddProductFormWithBarcode(barcode) {
    showAddProductForm();
    // Set the barcode in the form
    const barcodeInput = document.getElementById('new-prod-barcode');
    if (barcodeInput) barcodeInput.value = barcode;
}

function quickUpdateStock(productId) {
    const product = Store.getProduct(productId);
    if (!product) return;
    const newStock = prompt('Current stock: ' + (product.stock ?? 'N/A') + '\n\nEnter new stock count:', product.stock || '');
    if (newStock === null) return;
    const qty = parseInt(newStock);
    if (isNaN(qty) || qty < 0) return showToast('Enter a valid number', 'error');
    Store.updateProduct(productId, { stock: qty }).then(() => {
        showToast(product.name + ' stock updated to ' + qty);
        renderAdminProducts();
    }).catch(err => showToast('Failed: ' + err.message, 'error'));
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
