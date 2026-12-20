# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary:** Kigali households doing regular grocery shopping, mostly on a phone, for home delivery.

**Secondary (supported in the code):**
- Business buyers who need a business name and TIN on their invoice.
- Store staff, who manage orders, payments, products, categories, customers, drivers, flyers and settings.
- Drivers, who see their assigned deliveries and mark them as delivered.

## Product Purpose

Patel Stores lets people in Kigali order groceries and household essentials online and have them delivered. It also gives staff and drivers the tools to fulfil those orders.

Success metrics: undecided.

## Positioning

Confirmed by the owner:
- Real local shops: three physical locations in Kigali, serving since 2004.
- Product range: items or brands that are hard to find elsewhere.
- Fast delivery across Kigali by the store's own drivers.
- Easy local payment: MTN Mobile Money or cash on delivery.

## Operating Context

- **Customer:** browse, add to cart, check out as a guest or signed in, then pay by MTN MoMo or cash on delivery.
- **MoMo payment:** the customer pays the store's MoMo code outside the app and uploads a screenshot. Staff review it.
- **Staff:** manage orders and assign drivers from the admin area.
- **Driver:** works from a delivery list showing customer, phone, address and items.
- **Physical shops:** Patel Supermarket, Patel Grocers and Patel Shop. Online shopping uses one combined "Patel Stores" catalog.
- Dates and times display in Kigali time.

## Capabilities and Constraints

- Must stay light and work well on low-cost Android phones and slow mobile data.
- Existing stack: plain HTML, CSS and JavaScript with Supabase; installable as a PWA. Whether this is a permanent constraint is undecided.
- Prices are in Rwandan francs, shown as "RWF 2,000". Staff set the delivery fee.
- The interface is in English. Support for other languages is undecided.

## Brand Commitments

- Keep the name "Patel Stores".
- Keep the current P logo mark.

## Evidence on Hand

- Shop addresses, hours and phone numbers: `data.js`, `index.html`.
- App icons: `icons/`.
- Products, photos and flyers are managed by staff and stored in Supabase.
- No testimonials, ratings, customer counts or measured delivery times were found in the code. Do not invent them.

## Product Principles

1. Design first for a household shopping on a phone.
2. Treat speed on slow data as part of the product.
3. Make payment and delivery steps clear, especially paying by MoMo and uploading proof.
4. Build trust with facts about the real shops, not invented claims.
