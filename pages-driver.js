/* ═══════════════════════════════════════════
   PATEL STORES — Driver Portal Pages
   ═══════════════════════════════════════════ */

function renderDriverDashboard() {
    const user = Store.getCurrentUser();
    if (!user || user.role !== 'driver') return navigate('staff-login');
    const mine = Store.getOrders().filter(o => o.driver_id === user.id);
    const active = mine.filter(o => o.status === 'delivering');
    const completed = mine.filter(o => o.status === 'delivered');
    document.getElementById('page-container').innerHTML = `
        <div class="wrap narrow">
            <h1 class="page-title">Deliveries <span>${active.length} to do · ${completed.length} done</span></h1>
            ${active.length ? active.map(o => driverOrderCard(o, true)).join('') : `<div class="blank">${icon('truck', 40)}<h2>No deliveries right now</h2><p>New ones show up here when the shop assigns them to you.</p></div>`}
            ${completed.length ? `<h2 class="sub-title">Completed</h2>${completed.map(o => driverOrderCard(o, false)).join('')}` : ''}
        </div>`;
}

function driverOrderCard(order, showActions) {
    const phone = String(order.customer_phone || '').replace(/[^\d+]/g, '');
    return `
        <article class="panel order drop">
            <header><div><h2>${esc(order.customer_name || 'Guest')}</h2><p class="num">${esc(order.id)}</p></div>
                <div class="order-right">${statusTag(order.status)}<b>${formatRWF(order.total)}</b></div></header>
            <p class="drop-line">${icon('pin')}${esc(order.customer_address || 'No address')}</p>
            <p class="drop-line">${icon('phone')}${phone ? `<a href="tel:${esc(phone)}">${esc(order.customer_phone)}</a>` : 'No phone'}</p>
            <p class="drop-line">${icon('cash')}${order.payment_method === 'cod' ? (showActions ? `<b>Collect ${formatRWF(order.total)} cash</b>` : 'Cash on delivery') : order.payment_verified ? 'Paid with MTN MoMo' : 'MTN MoMo payment not confirmed yet'}</p>
            <p class="order-items">${order.items.map(it => `${esc(it.name)} × ${esc(it.qty)}`).join(', ')}</p>
            ${showActions ? `<div class="drop-actions">
                <button class="btn btn-primary btn-lg" onclick="completeDelivery('${escJs(order.id)}')">Mark as delivered</button>
                <button class="btn btn-outline btn-lg" onclick="viewDeliveryOnMap('${escJs(order.customer_address)}')">Open map</button>
            </div>` : `<p class="hint">Ordered ${formatDate(order.created_at)}</p>`}
        </article>`;
}

async function completeDelivery(orderId) {
    await Store.updateOrderStatus(orderId, 'delivered');
    await Store.refreshOrders();
    const order = Store.getOrders().find(o => o.id === orderId);
    showToast('Delivery ' + orderId + ' marked as completed!');

    if (order) {
        showEmailPreview('delivery-confirmation', {
            orderId: order.id,
            customerName: order.customer_name,
            customerEmail: order.customer_email,
            customerAddress: order.customer_address,
            storeId: order.store_id
        });
    }

    renderDriverDashboard();
}

function viewDeliveryOnMap(address) {
    window.open('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address + ', Kigali, Rwanda'), '_blank', 'noopener');
}
