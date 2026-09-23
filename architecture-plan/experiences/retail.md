# Retail / ecommerce

Experience ID: retail. [Shared migration](../01-migration.md) · [Sandbox SDK](../03-hero-sandbox-and-sdk.md).

## Audience and visual direction

Visitors need to discover, compare and buy products confidently. Prioritize product photography, category navigation, variants, price and availability. The surrounding brand can be editorial, sports-led or restrained luxury; the product grid and detail must remain useful and consistent. Promotional composition can be expressive without burying commerce facts.

No oversized institution-style welcome block before the catalogue. Product imagery should preserve the actual item, with deliberate contain/cover decisions and consistent backgrounds where appropriate.

## Pages and composition

Home: brand campaign hero → category discovery → featured/new collections → useful merchandising/story → delivery/returns information. Category/Collection: filters, sort, available count and consistent product cards. Product Detail: ordered image gallery, variant selector, actual price/state, specifications, delivery/return information and valid action. Cart/Checkout: explicit totals, fulfillment and confirmation. Search, policy pages and contact complete the experience.

The route set reflects the implemented commerce level. An inquiry-only catalogue must present “Request availability/order” rather than pretending to offer a complete checkout.

## Capabilities and gaps

product_catalog primary media is already canonical; complete variant/category and ordered gallery media migration. Use product/variant/category contracts plus permitted orders, delivery, offers, reviews and payment methods. Inventory and internal customer records remain private.

Audit existing order-line snapshots and workflows before adding another cart model. Implement validated variant combinations, authoritative prices/taxes/delivery fees, stock reservation where needed, idempotent order creation and payment-provider confirmation for transactional checkout. Current payment requests do not process card charges. Public stock indicators must be safe derived availability, not the internal inventory API.

Admin merchandisers need collection ordering, variant photo selection, size/specification data and honest sale pricing/offer dates. Keep operational orders separate from product storytelling.

## Sandboxed hero

Custom campaign JSX reads media slots, identity and collection CTA today. Proposed resource reads can populate a featured collection/offer. The hero is never authoritative for prices/stock/cart totals; parent/server commerce handlers validate actions. Normal catalogue changes should not require regenerating the hero.

## Sequence and acceptance

Prototype Collection and Product Detail alongside Home. Complete media/variant DTOs, then editor and consumer catalogue/search. Declare inquiry versus transaction scope; implement required order/payment steps and test provider sandbox if using real checkout.

Test missing variants, stock change during submission, no images, long titles, slow gallery loading, empty search and mobile filter controls. Every displayed option and amount must map to a server-validated product state. No simulated successful payment or purchase.
