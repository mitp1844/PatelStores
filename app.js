/* ═══════════════════════════════════════════
   PATEL STORES — App Initialization
   ═══════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', async () => {
    // Show loading state
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="wrap skel" role="status" aria-label="Loading Patel Stores"><i class="s-hero"></i><div class="grid">' + '<i></i>'.repeat(10) + '</div></div>';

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
        else {
            // Restore last visited page on refresh
            try {
                const saved = localStorage.getItem('patel_last_route');
                if (saved) {
                    const { route, params } = JSON.parse(saved);
                    navigate(route, params);
                } else {
                    navigate('home');
                }
            } catch(e) {
                navigate('home');
            }
            maybeShowFlyerPopup();
        }
    } else {
        // Restore last visited page for guests too
        try {
            const saved = localStorage.getItem('patel_last_route');
            if (saved) {
                const { route, params } = JSON.parse(saved);
                // Only restore customer-facing pages for guests
                const guestRoutes = ['home','store','product','cart','login','register'];
                if (guestRoutes.includes(route)) {
                    navigate(route, params);
                } else {
                    navigate('home');
                }
            } else {
                navigate('home');
            }
        } catch(e) {
            navigate('home');
        }
        maybeShowFlyerPopup();
    }
});
