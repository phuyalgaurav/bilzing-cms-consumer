# Restaurant

Experience ID: restaurant. [Shared migration](../01-migration.md) · [Sandbox SDK](../03-hero-sandbox-and-sdk.md).

## Audience and visual direction

Make the food and venue desirable, then let a visitor read the menu, check opening hours and decide how to visit/order. Use real dish photography, expressive but legible brand type, tactile colour and a compact useful header. A café, fine-dining restaurant and fast-service venue need distinct menu and action emphasis.

Avoid a corporate “our services” home page. Let menu typography, food crops and venue character do the work. The menu remains usable without a photo for every dish.

## Pages and composition

Home: bespoke food/venue hero → current menu highlights → venue story → hours/location/reservation action. Menu uses sections, dish name, description, price and dietary markers; it is searchable/scannable on mobile and is not only a PDF. Dish detail is optional when meaningful. Visit/Contact prioritizes hours, phone, map/directions and accessibility. Reservations collect only the required details. Ordering/cart/checkout appear only when real order handling exists. Gallery can show dining space and selected dishes without repeating the home hero.

## Capabilities and gaps

Use menu_management/menu-items/menu-sections, booking, orders, delivery, offers and approved reviews as enabled. Location/contact/media resources may need added recommendations beyond the current restaurant preset.

Add structured dietary/allergen information, availability windows, currency/pricing and canonical dish media where absent. Editor-controlled sold-out state must match what public ordering can accept. Table inventory, party size, service periods and reservation confirmation are separate from generic appointment requests. Online ordering requires actual menu options, totals, fulfillment method, server-side validation and a transparent request/confirmed state.

Do not label a generic payment request as completed online payment. Keep a manual order/reservation mode available when that's what the restaurant operates.

## Sandboxed hero

Custom source can use named food/venue slots, brand context and configured menu/reservation CTA. Proposed reads can show current menu highlights or a published offer. Opening-hour logic must use the venue timezone and exceptions, not a hard-coded “Open now”. Hero actions route to parent menu/order/reservation flows.

## Sequence and acceptance

Prototype Home and mobile Menu first. Add missing menu/availability/media DTOs and editorial controls; build menu and Visit pages; connect reservations; implement order workflow only to its declared level.

Verify a long bilingual menu, no dish photos, allergen labels, multiple prices/options, sold-out items and late-night hours. Test primary actions while scrolling on mobile. Review whether food remains appetizing and text legible in actual crops; no invented ratings or dishes.
