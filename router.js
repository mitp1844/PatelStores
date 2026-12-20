/* ═══════════════════════════════════════════
   PATEL STORES — Simple Router
   ═══════════════════════════════════════════ */

let currentRoute = '';
let routeParams = {};
let _historyReady = false; // becomes true after the first pushState/replaceState

const routes = {
    'home': () => renderHome(),
    'store': () => renderStorePage(routeParams.id),
    'login': () => renderLogin(),
    'register': () => renderRegister(),
    'staff-login': () => renderStaffLogin(),
    'cart': () => renderCart(),
    'checkout': () => renderCheckout(routeParams.storeId),
    'order-success': () => renderOrderSuccess(routeParams.orderId),
    'my-orders': () => renderMyOrders(),
    'product': () => renderProductDetail(routeParams.id, routeParams.storeId),
    // Admin
    'admin': () => renderAdminDashboard(),
    'admin-orders': () => renderAdminOrders(),
    'admin-payments': () => renderAdminPayments(),
    'admin-products': () => renderAdminProducts(),
    'admin-categories': () => renderAdminCategories(),
    'admin-customers': () => renderAdminCustomers(),
    'admin-customer-detail': () => renderAdminCustomerDetail(routeParams.id),
    'admin-drivers': () => renderAdminDrivers(),
    'admin-analytics': () => renderAdminAnalytics(),
    'admin-flyers': () => renderAdminFlyers(),
    'admin-hero': () => renderAdminHero(),
    'admin-settings': () => renderAdminSettings(),
    // Driver
    'driver': () => renderDriverDashboard(),
};

/** The web address for a page. Pages without their own address (cart, sign in, admin…) use "/". */
function routeUrl(route, params = {}) {
    if (route === 'product') {
        const p = Store.getProduct(params.id);
        return p ? SEO.productPath(p) : '/';
    }
    if (route !== 'home' && route !== 'store') return '/';
    if (params.q) return '/?' + new URLSearchParams(params.cat ? { q: params.q, cat: params.cat } : { q: params.q });
    if (params.cat) {
        const c = Store.getCategories().find(x => x.id === params.cat);
        return c ? SEO.categoryPath(c) : '/';
    }
    if (params.topic) return '/shop/' + params.topic;
    return params.all ? '/products' : '/';
}

/** The page a web address points to, or null when it is the plain home address. */
function routeFromUrl() {
    const hit = SEO.parsePath(location.pathname);
    if (!hit) {
        const query = new URLSearchParams(location.search);
        const q = query.get('q');
        return q ? { route: 'home', params: query.get('cat') ? { q, cat: query.get('cat') } : { q } } : null;
    }
    if (hit.type === 'all') return { route: 'home', params: { all: 1 } };
    if (hit.type === 'product') {
        const p = Store.getProducts().find(x => String(x.id).startsWith(hit.key));
        return { route: p ? 'product' : 'home', params: p ? { id: p.id, storeId: MAIN_STORE_ID } : {} };
    }
    if (hit.type === 'topic') return { route: 'home', params: SEO.TOPICS.some(t => t.slug === hit.key) ? { topic: hit.key } : {} };
    const c = Store.getCategories().find(x => SEO.categorySlug(x) === hit.key);
    return { route: 'home', params: c ? { cat: c.id } : {} };
}

/** Keep the tab title, description and main address right for the page being shown. */
function updatePageMeta() {
    const products = Store.getProducts();
    let meta = { ...SEO.HOME };
    if (currentRoute === 'product') {
        const p = Store.getProduct(routeParams.id);
        if (p) meta = SEO.productMeta(p);
    } else if (currentRoute === 'home' && !routeParams.q) {
        const c = Store.getCategories().find(x => x.id === routeParams.cat);
        const t = SEO.TOPICS.find(x => x.slug === routeParams.topic);
        if (c) meta = SEO.listMeta(categoryLabel(c), products.filter(p => p.category === c.id), SEO.categoryPath(c));
        else if (t) meta = SEO.listMeta(t.name, SEO.topicProducts(t, products, Store.getCategories()), SEO.topicPath(t), t.aka);
        else if (routeParams.all) meta = SEO.ALL;
    }
    document.title = meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', SEO.SITE + meta.path);
}

// Ctrl, Cmd or Shift + click opens a shop link in a new tab or window, as on any website
document.addEventListener('click', e => {
    if ((e.ctrlKey || e.metaKey || e.shiftKey) && e.target.closest?.('a[href^="/"]')) e.stopPropagation();
}, true);

function navigate(route, params = {}) {
    currentRoute = route;
    routeParams = params;
    // Save to localStorage so refresh restores the page
    try {
       if (!['admin', 'admin-orders', 'admin-payments', 'admin-products', 'admin-categories', 'admin-customers', 'admin-customer-detail', 'admin-drivers', 'admin-analytics', 'admin-flyers', 'admin-hero', 'admin-settings','driver','staff-login'].includes(route)) {
            localStorage.setItem('patel_last_route', JSON.stringify({ route, params }));
        }
    } catch(e) {}

    // Record this route in real browser history so the Back button walks
    // through in-app pages instead of leaving the site. The very first
    // navigation replaces the existing (URL-less) history entry so Back
    // from the home page still exits the site as expected; every
    // navigation after that pushes a new entry.
    const url = routeUrl(route, params);
    if (_historyReady) {
        history.pushState({ route, params, inApp: true }, '', url);
    } else {
        history.replaceState({ route, params }, '', url);
        _historyReady = true;
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
    renderApp();
}

function navigateBack() {
    // Arrived straight on this page (from Google or a shared link): Back goes to its category, not off the site
    if (!history.state?.inApp) {
        const p = currentRoute === 'product' && Store.getProduct(routeParams.id);
        return navigate('home', p ? { cat: p.category } : {});
    }
    // Let the browser's own history stack decide what "back" means —
    // this fires the popstate handler below, which re-renders in place.
    history.back();
}

// Handle the browser/hardware Back and Forward buttons
window.addEventListener('popstate', (event) => {
    const state = event.state;
    currentRoute = state && state.route ? state.route : 'home';
    routeParams = state && state.params ? state.params : {};
    window.scrollTo({ top: 0, behavior: 'instant' });
    renderApp();
});

function renderApp() {
    const container = document.getElementById('page-container');
    container.style.animation = 'none';
    container.offsetHeight; // trigger reflow
    container.style.animation = '';

    updateNav();
    updatePageMeta();

    if (routes[currentRoute]) {
        routes[currentRoute]();
    } else {
        renderHome();
    }

    renderFloatingCart();
}
