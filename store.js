/* ═══════════════════════════════════════════
   PATEL STORES — State Management (Supabase)
   ═══════════════════════════════════════════
   Design:
   - Local in-memory _cache holds all data (products, orders, customers, drivers, categories)
   - Store.init() fetches everything from Supabase into _cache on app start
   - Getters read synchronously from _cache
   - Writers are async: write to Supabase first, then update _cache
   - Cart data stays in localStorage (per-browser, not synced)
   - Auth: customers use Supabase Auth; admin/driver auth is custom
   - Global `sb` (Supabase client) is provided by supabase-config.js
   ═══════════════════════════════════════════ */

const Store = {
    // In-memory cache for all server data
    _cache: {
        products: [],
        orders: [],
        customers: [],
        drivers: [],
        categories: [],
        flyers: [],
        heroPhotos: [],
        settings: {},
        currentUser: null
    },

    _orderChannel: null,

    // ─── INITIALIZATION ─────────────────────────

    /** All products, newest first. The first 1,000 also tell us the total, so the rest load at the same time. */
    async _fetchProducts() {
        const size = 1000;
        const page = (from, options) => sb.from('products').select('*', options)
            .order('created_at', { ascending: false }).order('id').range(from, from + size - 1)
            .then(({ data, count, error }) => { if (error) throw new Error('Products: ' + error.message); return { data, count }; });
        const first = await page(0, { count: 'exact' });
        const rest = [];
        for (let from = size; from < first.count; from += size) rest.push(page(from));
        return [first, ...await Promise.all(rest)].flatMap(r => r.data);
    },

    /**
     * Fetch all data from Supabase into _cache.
     * Call once on app startup before rendering anything.
     */
    async init() {
        console.log('[Store] Initializing — fetching data from Supabase...');

        // Fetch all tables in parallel
        const [prodRes, ordRes, custRes, drvRes, catRes, flyRes, heroRes, setRes] = await Promise.all([
            this._fetchProducts().then(data => ({ data })),
            sb.from('orders').select('*').order('created_at', { ascending: false }),
            sb.from('customers').select('*').order('created_at', { ascending: false }),
            sb.from('drivers').select('*').order('created_at', { ascending: false }),
            sb.from('categories').select('*'),
            sb.from('flyers').select('*').order('sort_order', { ascending: true }),
            sb.from('hero_photos').select('*').order('sort_order', { ascending: true }),
            sb.from('settings').select('*')
        ]);

        this._cache.products   = prodRes.data || [];
        this._cache.orders     = ordRes.data  || [];
        this._cache.customers  = custRes.data || [];
        this._cache.drivers    = drvRes.data  || [];
        this._cache.categories = catRes.data && catRes.data.length > 0
            ? catRes.data
            : DEFAULT_CATEGORIES;
        this._cache.flyers     = flyRes.data || [];
        this._cache.heroPhotos = heroRes.data || [];
        // Settings: rows of { key, value } → flatten into a map
        this._cache.settings = {};
        (setRes.data || []).forEach(row => { this._cache.settings[row.key] = row.value; });

        // Restore currentUser from localStorage (survives page refresh)
        try {
            const saved = localStorage.getItem('patel_currentUser');
            if (saved) {
                this._cache.currentUser = JSON.parse(saved);
            }
        } catch { /* ignore corrupt data */ }

        console.log('[Store] Init complete —',
            this._cache.products.length, 'products,',
            this._cache.orders.length, 'orders,',
            this._cache.customers.length, 'customers,',
            this._cache.drivers.length, 'drivers,',
            this._cache.categories.length, 'categories');
    },

    // ─── FILE UPLOAD HELPER ─────────────────────

    /**
     * Upload a base64 data-URL to Supabase Storage.
     * @param {string} bucket  - Storage bucket name (e.g. 'uploads')
     * @param {string} path    - File path inside the bucket
     * @param {string} base64DataUrl - Data URL like "data:image/png;base64,..."
     * @returns {string} Public URL of the uploaded file
     */
    async uploadFile(bucket, path, base64DataUrl) {
        // Extract mime type and raw base64
        const [meta, base64] = base64DataUrl.split(',');
        const mime = meta.match(/:(.*?);/)[1];

        // Convert base64 to Blob
        const byteChars = atob(base64);
        const byteArray = new Uint8Array(byteChars.length);
        for (let i = 0; i < byteChars.length; i++) {
            byteArray[i] = byteChars.charCodeAt(i);
        }
        const blob = new Blob([byteArray], { type: mime });

        // Upload (upsert to allow overwrites)
        const { error } = await sb.storage.from(bucket).upload(path, blob, {
            contentType: mime,
            upsert: true
        });
        if (error) throw new Error('Upload failed: ' + error.message);

        // Get public URL
        const { data } = sb.storage.from(bucket).getPublicUrl(path);
        return data.publicUrl;
    },

    // ─── PRODUCTS ───────────────────────────────

    /** Get all products (sync, from cache). */
    getProducts() {
        return this._cache.products;
    },

    /** Find a single product by ID (sync). */
    getProduct(id) {
        return this._cache.products.find(p => p.id === id) || null;
    },

    /** Find a product by barcode (sync). */
    getProductByBarcode(barcode) {
        if (!barcode) return null;
        return this._cache.products.find(p => p.barcode === barcode) || null;
    },

    /** Link a barcode to an existing product. */
    async linkBarcode(productId, barcode) {
        return await this.updateProduct(productId, { barcode });
    },

    /**
     * Add a new product to Supabase and cache.
     * If product.image is a base64 data URL, upload it to storage first.
     * Checks for duplicate product name before adding.
     */
    async addProduct(product) {
        // ✅ CHECK FOR DUPLICATE PRODUCT NAME
        const productName = product.name.trim().toLowerCase();
        const existingProduct = this._cache.products.find(p => p.name.trim().toLowerCase() === productName);
        
        if (existingProduct) {
            throw new Error(`Product "${product.name}" already exists! Please use a different name.`);
        }

        let imageUrl = null;

        // Upload image if provided as base64
        if (product.image && product.image.startsWith('data:')) {
            const ext = product.image.match(/data:image\/(\w+)/)?.[1] || 'png';
            const path = `products/${product.id || crypto.randomUUID()}.${ext}`;
            imageUrl = await this.uploadFile('uploads', path, product.image);
        }

        const row = {
            name: product.name,
            category: product.category,
            price: product.price,
            emoji: product.emoji || null,
            stores: product.stores || [],
            image: product.images?.[0] || imageUrl || null,
            images: product.images || (imageUrl ? [imageUrl] : []),
            stock: product.stock ?? null,
            barcode: product.barcode || null,
            available: product.available !== false
        };

        // If caller provided an id, use it; otherwise let Supabase generate UUID
        if (product.id) row.id = product.id;

        const { data, error } = await sb.from('products').insert(row).select().single();
        if (error) throw new Error('addProduct failed: ' + error.message);

        // Add to front of cache
        this._cache.products.unshift(data);
        return data;
    },

    /**
     * Update an existing product in Supabase and cache.
     * @param {string} id - Product UUID
     * @param {object} updates - Fields to update
     */
    async updateProduct(id, updates) {
        // If image is base64, upload first
        if (updates.image && updates.image.startsWith('data:')) {
            const ext = updates.image.match(/data:image\/(\w+)/)?.[1] || 'png';
            const path = `products/${id}.${ext}`;
            updates.image = await this.uploadFile('uploads', path, updates.image);
        }

        const { data, error } = await sb.from('products').update(updates).eq('id', id).select().single();
        if (error) throw new Error('updateProduct failed: ' + error.message);

        // Update cache
        const idx = this._cache.products.findIndex(p => p.id === id);
        if (idx >= 0) this._cache.products[idx] = data;
        return data;
    },

    /**
     * Delete a product from Supabase and cache.
     * @param {string} id - Product UUID
     */
    async deleteProduct(id) {
        const { error } = await sb.from('products').delete().eq('id', id);
        if (error) throw new Error('deleteProduct failed: ' + error.message);
        this._cache.products = this._cache.products.filter(p => p.id !== id);
    },

    /**
     * Upload an image for a product and update its image URL.
     * @param {string} productId - Product UUID
     * @param {string} dataUrl - Base64 data URL
     */
    async setProductImage(productId, dataUrl) {
        const ext = dataUrl.match(/data:image\/(\w+)/)?.[1] || 'png';
        const path = `products/${productId}.${ext}`;
        const imageUrl = await this.uploadFile('uploads', path, dataUrl);

        return await this.updateProduct(productId, { image: imageUrl });
    },

    // ─── CART (localStorage only) ───────────────

    /** Get cart for a specific store (localStorage). */
    getCart(storeId) {
        try {
            const val = localStorage.getItem('patel_cart_' + storeId);
            return val ? JSON.parse(val) : [];
        } catch { return []; }
    },

    /** Save cart for a specific store (localStorage). */
    setCart(storeId, cart) {
        localStorage.setItem('patel_cart_' + storeId, JSON.stringify(cart));
    },

    /** Add item to cart or increment quantity. */
    addToCart(storeId, productId, qty = 1) {
        const cart = this.getCart(storeId);
        const idx = cart.findIndex(c => c.productId === productId);
        if (idx >= 0) { cart[idx].qty += qty; }
        else { cart.push({ productId, qty }); }
        this.setCart(storeId, cart);
        return cart;
    },

    /** Remove an item from the cart entirely. */
    removeFromCart(storeId, productId) {
        let cart = this.getCart(storeId);
        cart = cart.filter(c => c.productId !== productId);
        this.setCart(storeId, cart);
        return cart;
    },

    /** Update the quantity of a cart item (min 1). */
    updateCartQty(storeId, productId, qty) {
        const cart = this.getCart(storeId);
        const item = cart.find(c => c.productId === productId);
        if (item) { item.qty = Math.max(1, qty); }
        this.setCart(storeId, cart);
        return cart;
    },

    /** Clear all items from a store's cart. */
    clearCart(storeId) { this.setCart(storeId, []); },

    /** Total item count in a single store's cart. */
    getCartCount(storeId) {
        return this.getCart(storeId).reduce((s, c) => s + c.qty, 0);
    },

    /** Total item count across all stores' carts. */
    getTotalCartCount() {
        return this.getCartCount(MAIN_STORE_ID);
    },

    // ─── ORDERS ─────────────────────────────────

    /** Get all orders (sync, from cache). */
    getOrders() {
        return this._cache.orders;
    },

    /**
     * Add a new order to Supabase and cache.
     * Maps camelCase app fields to snake_case DB columns.
     * If paymentProof is base64, uploads to storage first.
     */
    async addOrder(order) {
        let paymentProofUrl = order.paymentProof || null;

        // Upload payment proof screenshot if base64
        if (paymentProofUrl && paymentProofUrl.startsWith('data:')) {
            const ext = paymentProofUrl.match(/data:image\/(\w+)/)?.[1] || 'png';
            const path = `payment-proofs/${order.id}.${ext}`;
            paymentProofUrl = await this.uploadFile('uploads', path, paymentProofUrl);
        }

        const row = {
            id: order.id,
            customer_id: order.customerId || null,
            customer_name: order.customerName,
            customer_email: order.customerEmail || null,
            customer_phone: order.customerPhone || null,
            customer_address: order.customerAddress || null,
            business_name: order.businessName || null,
            tin_number: order.tinNumber || null,
            store_id: order.storeId,
            items: order.items,            // JSONB
            total: order.total,
            status: order.status || 'pending',
            payment_method: order.paymentMethod || null,
            payment_proof: paymentProofUrl,
            payment_verified: order.paymentVerified || false,
            driver_id: order.driverId || null
        };

        // Insert WITHOUT returning the row. Guest orders (customer_id = null)
        // can't be read back under scoped RLS, and RETURNING would fail — so we
        // build the saved record locally from what we just inserted.
        const { error } = await sb.from('orders').insert(row);
        if (error) throw new Error('addOrder failed: ' + error.message);

        const saved = { ...row, created_at: new Date().toISOString() };
        this._cache.orders.unshift(saved);
        return saved;
    },

    /**
     * Update an order's status in Supabase and cache.
     */
    async updateOrderStatus(orderId, status) {
        const { data, error } = await sb.from('orders')
            .update({ status })
            .eq('id', orderId)
            .select()
            .single();
        if (error) throw new Error('updateOrderStatus failed: ' + error.message);

        const idx = this._cache.orders.findIndex(o => o.id === orderId);
        if (idx >= 0) this._cache.orders[idx] = data;
        return data;
    },

    /**
     * Listen for newly-inserted orders in real time (requires the 'orders'
     * table to have Realtime/replication enabled in the Supabase dashboard).
     * Safe to call repeatedly — only subscribes once until unsubscribeFromOrders().
     */
    subscribeToOrders(onNewOrder) {
        if (this._orderChannel) return;
        this._orderChannel = sb.channel('admin-new-orders')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
                const order = payload.new;
                if (!this._cache.orders.find(o => o.id === order.id)) {
                    this._cache.orders.unshift(order);
                }
                onNewOrder(order);
            })
            .subscribe();
    },

    /** Stop listening for new orders (call on staff logout). */
    unsubscribeFromOrders() {
        if (this._orderChannel) {
            sb.removeChannel(this._orderChannel);
            this._orderChannel = null;
        }
    },

    /**
     * Assign a driver to an order and set status to 'delivering'.
     */
    async assignDriver(orderId, driverId) {
        const { data, error } = await sb.from('orders')
            .update({ driver_id: driverId, status: 'delivering' })
            .eq('id', orderId)
            .select()
            .single();
        if (error) throw new Error('assignDriver failed: ' + error.message);

        const idx = this._cache.orders.findIndex(o => o.id === orderId);
        if (idx >= 0) this._cache.orders[idx] = data;
        return data;
    },

    // ─── CUSTOMERS ──────────────────────────────

    /** Get all customers (sync, from cache). */
    getCustomers() {
        return this._cache.customers;
    },

    /**
     * Add a customer record after Supabase Auth signup.
     * Uses the auth user's UUID as the customer id.
     */
    async addCustomer(customer) {
        const row = {
            id: customer.id,      // UUID from auth.users
            name: customer.name,
            email: customer.email,
            phone: customer.phone || null,
            address: customer.address || null
        };

        const { data, error } = await sb.from('customers').insert(row).select().single();
        if (error) throw new Error('addCustomer failed: ' + error.message);

        this._cache.customers.push(data);
        return data;
    },

    /** Find a single customer by ID (sync). */
    getCustomer(id) {
        return this._cache.customers.find(c => c.id === id) || null;
    },

    // ─── DRIVERS ────────────────────────────────

    /** Get all drivers (sync, from cache). */
    getDrivers() {
        return this._cache.drivers;
    },

    /**
     * Add a new driver to Supabase and cache.
     */
    async addDriver(driver) {
        // No password stored here — drivers authenticate via Supabase Auth.
        const row = {
            name: driver.name,
            email: driver.email,
            phone: driver.phone || null,
            vehicle: driver.vehicle || null
        };
        if (driver.id) row.id = driver.id;

        const { data, error } = await sb.from('drivers').insert(row).select().single();
        if (error) throw new Error('addDriver failed: ' + error.message);

        this._cache.drivers.push(data);
        return data;
    },

    /** Find a single driver by ID (sync). */
    getDriver(id) {
        return this._cache.drivers.find(d => d.id === id) || null;
    },

    // ─── AUTH ────────────────────────────────────

    /**
     * Get current logged-in user (sync, from cache).
     * On first call after page load, restores from localStorage.
     */
    getCurrentUser() {
        return this._cache.currentUser;
    },

    /**
     * Set current user in cache and persist to localStorage.
     */
    setCurrentUser(user) {
        this._cache.currentUser = user;
        if (user) {
            localStorage.setItem('patel_currentUser', JSON.stringify(user));
        } else {
            localStorage.removeItem('patel_currentUser');
        }
    },

    /**
     * Log out: clear Supabase auth session, cache, and localStorage user.
     */
    async logout() {
        await sb.auth.signOut();
        this._cache.currentUser = null;
        localStorage.removeItem('patel_currentUser');
    },

    /**
     * Re-fetch the tables a role needs right after login, now that the
     * request carries an authenticated session (RLS may return more/different
     * rows than the pre-login anonymous fetch in init() did).
     */
    async loadSensitiveData(role) {
        if (role === 'admin') {
            await Promise.all([this.refreshOrders(), this.refreshCustomers(), this.refreshDrivers()]);
        } else if (role === 'driver') {
            await this.refreshOrders();
        }
    },

    /**
     * Re-fetch orders right after a customer logs in, so their own order
     * history (RLS-scoped to their account) is up to date in the cache.
     */
    async loadMyOrders(customerId) {
        await this.refreshOrders();
    },

    // ─── CATEGORIES ─────────────────────────────

    /** Get all categories (sync, from cache). */
    getCategories() {
        return this._cache.categories;
    },

    /**
     * Add a new category to Supabase and cache.
     * New categories are placed at the end of the display order by default.
     */
    async addCategory(cat) {
        const maxOrder = this._cache.categories.reduce((m, c) => Math.max(m, c.sort_order || 0), 0);
        const row = { id: cat.id, name: cat.name, emoji: cat.emoji || null, sort_order: maxOrder + 1 };

        const { data, error } = await sb.from('categories').insert(row).select().single();
        if (error) throw new Error('addCategory failed: ' + error.message);

        this._cache.categories.push(data);
        return data;
    },

    /**
     * Update a category's fields (e.g. sort_order for admin reordering) in Supabase and cache.
     */
    async updateCategory(id, updates) {
        const { data, error } = await sb.from('categories').update(updates).eq('id', id).select().single();
        if (error) throw new Error('updateCategory failed: ' + error.message);

        const idx = this._cache.categories.findIndex(c => c.id === id);
        if (idx >= 0) this._cache.categories[idx] = data;
        return data;
    },

    /**
     * Remove a category from Supabase and cache.
     * Protects the 'all' pseudo-category from deletion.
     */
    async removeCategory(id) {
        if (id === 'all') return; // never delete the "All" category

        const { error } = await sb.from('categories').delete().eq('id', id);
        if (error) throw new Error('removeCategory failed: ' + error.message);

        this._cache.categories = this._cache.categories.filter(c => c.id !== id);
    },

    // ─── FLYERS (promotional popups) ────────────

    /** Get all flyers (sync, from cache). */
    getFlyers() {
        return this._cache.flyers;
    },

    /** Get only active flyers, in display order (sync). */
    getActiveFlyers() {
        return this._cache.flyers
            .filter(f => f.active)
            .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    },

    /**
     * Add a new flyer to Supabase and cache.
     * flyer.images may contain a mix of already-uploaded URLs and base64 data
     * URLs (which get uploaded to storage first, one per file, no fixed cap).
     */
    async addFlyer(flyer) {
        const images = await this._resolveFlyerImages(flyer.images);

        const maxOrder = this._cache.flyers.reduce((m, f) => Math.max(m, f.sort_order || 0), 0);
        const row = {
            title: flyer.title || null,
            body: flyer.body || null,
            image: images[0] || null,
            images,
            active: flyer.active !== false,
            sort_order: maxOrder + 1
        };

        const { data, error } = await sb.from('flyers').insert(row).select().single();
        if (error) throw new Error('addFlyer failed: ' + error.message);

        this._cache.flyers.push(data);
        return data;
    },

    /**
     * Update an existing flyer in Supabase and cache.
     * @param {string} id - Flyer UUID
     * @param {object} updates - Fields to update; updates.images (if present) may mix URLs and base64 data URLs.
     */
    async updateFlyer(id, updates) {
        if (updates.images) {
            updates.images = await this._resolveFlyerImages(updates.images);
            updates.image = updates.images[0] || null;
        }

        const { data, error } = await sb.from('flyers').update(updates).eq('id', id).select().single();
        if (error) throw new Error('updateFlyer failed: ' + error.message);

        const idx = this._cache.flyers.findIndex(f => f.id === id);
        if (idx >= 0) this._cache.flyers[idx] = data;
        return data;
    },

    /** Upload any base64 data URLs in a flyer images array, leaving existing URLs untouched. */
    async _resolveFlyerImages(images) {
        const list = Array.isArray(images) ? images : [];
        const resolved = [];
        for (const img of list) {
            if (img && img.startsWith('data:')) {
                const ext = img.match(/data:image\/(\w+)/)?.[1] || 'png';
                const path = `flyers/${crypto.randomUUID()}.${ext}`;
                resolved.push(await this.uploadFile('uploads', path, img));
            } else if (img) {
                resolved.push(img);
            }
        }
        return resolved;
    },

    /**
     * Delete a flyer from Supabase and cache.
     * @param {string} id - Flyer UUID
     */
    async deleteFlyer(id) {
        const { error } = await sb.from('flyers').delete().eq('id', id);
        if (error) throw new Error('deleteFlyer failed: ' + error.message);
        this._cache.flyers = this._cache.flyers.filter(f => f.id !== id);
    },

    // ─── HERO PHOTOS (home page banner slideshow) ────

    /** Get all hero photos (sync, from cache). */
    getHeroPhotos() {
        return this._cache.heroPhotos;
    },

    /** Get only active hero photos, in display order (sync). */
    getActiveHeroPhotos() {
        return this._cache.heroPhotos
            .filter(p => p.active)
            .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    },

    /**
     * Add a hero photo to Supabase and cache.
     * @param {string} image - Base64 data URL or already-hosted URL.
     */
    async addHeroPhoto(image) {
        let imageUrl = image;
        if (image && image.startsWith('data:')) {
            const ext = image.match(/data:image\/(\w+)/)?.[1] || 'png';
            const path = `hero/${crypto.randomUUID()}.${ext}`;
            imageUrl = await this.uploadFile('uploads', path, image);
        }

        const maxOrder = this._cache.heroPhotos.reduce((m, p) => Math.max(m, p.sort_order || 0), 0);
        const row = { image: imageUrl, active: true, sort_order: maxOrder + 1 };

        const { data, error } = await sb.from('hero_photos').insert(row).select().single();
        if (error) throw new Error('addHeroPhoto failed: ' + error.message);

        this._cache.heroPhotos.push(data);
        return data;
    },

    /**
     * Update a hero photo's fields (active, sort_order) in Supabase and cache.
     */
    async updateHeroPhoto(id, updates) {
        const { data, error } = await sb.from('hero_photos').update(updates).eq('id', id).select().single();
        if (error) throw new Error('updateHeroPhoto failed: ' + error.message);

        const idx = this._cache.heroPhotos.findIndex(p => p.id === id);
        if (idx >= 0) this._cache.heroPhotos[idx] = data;
        return data;
    },

    /**
     * Delete a hero photo from Supabase and cache.
     */
    async deleteHeroPhoto(id) {
        const { error } = await sb.from('hero_photos').delete().eq('id', id);
        if (error) throw new Error('deleteHeroPhoto failed: ' + error.message);
        this._cache.heroPhotos = this._cache.heroPhotos.filter(p => p.id !== id);
    },

    // ─── SETTINGS (store-wide, admin-editable) ──

    /** Current delivery fee in RWF (sync, from cache). Defaults to 2000. */
    getDeliveryFee() {
        const v = parseInt(this._cache.settings?.delivery_fee, 10);
        return Number.isFinite(v) ? v : 2000;
    },

    /**
     * Update the store-wide delivery fee (admin only).
     * Upserts the 'delivery_fee' row in the settings table and updates cache.
     * @param {number} amount - New delivery fee in RWF.
     */
    async setDeliveryFee(amount) {
        const value = String(parseInt(amount, 10));
        const { error } = await sb.from('settings')
            .upsert({ key: 'delivery_fee', value }, { onConflict: 'key' });
        if (error) throw new Error('setDeliveryFee failed: ' + error.message);
        this._cache.settings.delivery_fee = value;
        return this.getDeliveryFee();
    },

    /** Festival look: '' = automatic, 'off', or 'diwali|2027-10-31' (chosen by hand until that day). */
    getFestivalSetting() {
        return String(this._cache.settings?.festival_look || '');
    },

    async setFestivalSetting(value) {
        const { error } = await sb.from('settings').upsert({ key: 'festival_look', value }, { onConflict: 'key' });
        if (error) throw new Error(error.message);
        this._cache.settings.festival_look = value;
    },

    /** Current MoMo Pay code (sync, from cache). Falls back to the built-in default. */
    getMomoCode() {
        const v = this._cache.settings?.momo_code;
        return (v && String(v).trim()) || '400000';
    },

    /** Current MoMo account name (sync, from cache). */
    getMomoAccountName() {
        const v = this._cache.settings?.momo_account_name;
        return (v && String(v).trim()) || 'Patel Grocery LTD.';
    },

    /**
     * Update the MoMo Pay code and/or account name (admin only).
     * Upserts the settings rows and updates cache.
     */
    async setMomoSettings(code, accountName) {
        const rows = [
            { key: 'momo_code', value: String(code).trim() },
            { key: 'momo_account_name', value: String(accountName).trim() }
        ];
        const { error } = await sb.from('settings').upsert(rows, { onConflict: 'key' });
        if (error) throw new Error('setMomoSettings failed: ' + error.message);
        this._cache.settings.momo_code = rows[0].value;
        this._cache.settings.momo_account_name = rows[1].value;
        return true;
    },

    // ─── REFRESH HELPERS ────────────────────────

    /** Re-fetch orders from Supabase into cache. */
    async refreshOrders() {
        const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false });
        if (error) { console.error('refreshOrders failed:', error.message); return null; } // keep what is on screen
        this._cache.orders = data || [];
        return this._cache.orders;
    },

    /** Re-fetch products from Supabase into cache. */
    async refreshProducts() {
        this._cache.products = await this._fetchProducts();
        return this._cache.products;
    },

    /** Re-fetch customers from Supabase into cache. */
    async refreshCustomers() {
        const { data } = await sb.from('customers').select('*').order('created_at', { ascending: false });
        this._cache.customers = data || [];
        return this._cache.customers;
    },

    /** Re-fetch drivers from Supabase into cache. */
    async refreshDrivers() {
        const { data } = await sb.from('drivers').select('*').order('created_at', { ascending: false });
        this._cache.drivers = data || [];
        return this._cache.drivers;
    }
};
