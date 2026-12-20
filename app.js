/* ═══════════════════════════════════════════
   PATEL STORES — App Initialization
   ═══════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', async () => {
    // Show loading state
    const container = document.getElementById('page-container');
    // Product and category pages arrive with their content already in place; keep it visible while loading
    if (!container.dataset.ssr) container.innerHTML = '<div class="wrap skel" role="status" aria-label="Loading Patel Stores"><i class="s-hero"></i><div class="grid">' + '<i></i>'.repeat(10) + '</div></div>';

    try {
        // Initialize store — fetch all data from Supabase
        await Store.init();
    } catch (err) {
        console.error('[App] Init failed:', err);
        container.innerHTML = '<div class="wrap"><div class="blank"><h1>We can’t reach the shop</h1><p>Check your internet connection, then try again.</p><button class="btn btn-primary btn-lg" onclick="location.reload()">Try again</button></div></div>';
        return;
    }

    // Check auth state and route
    const user = Store.getCurrentUser();
if (user) {
        if (user.role === 'admin') { Store.subscribeToOrders(handleNewOrderAlert); navigate('admin'); }
        else if (user.role === 'driver') navigate('driver');
        else { openStartPage(); maybeShowFlyerPopup(); }
    } else {
        openStartPage();
        maybeShowFlyerPopup();
    }
});

/** Open the page in the web address. Cart, checkout and similar pages have no address of their own, so a refresh restores those. */
function openStartPage() {
    const fromUrl = routeFromUrl();
    if (fromUrl) return navigate(fromUrl.route, fromUrl.params);
    const routesToRestore = Store.getCurrentUser() ? ['cart', 'checkout', 'my-orders', 'order-success'] : ['cart', 'login', 'register'];
    try {
        const { route, params } = JSON.parse(localStorage.getItem('patel_last_route')) || {};
        if (routesToRestore.includes(route)) return navigate(route, params);
    } catch (e) {}
    navigate('home');
}
