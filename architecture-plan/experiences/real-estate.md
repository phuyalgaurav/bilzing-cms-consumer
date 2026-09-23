# Real estate

Experience ID: real_estate. [Shared migration](../01-migration.md) · [Sandbox SDK](../03-hero-sandbox-and-sdk.md).

## Audience and visual direction

Visitors want to locate suitable properties, understand facts and arrange a viewing. Prioritize real listing images, useful search/filtering and readable location/price metadata. Brokerage identity should feel capable and local. A listing-led agency and a developer marketing one project can use different approved compositions.

Avoid generic skyscraper stock, misleading map positions and property cards whose only meaningful difference is the title. Let gallery quality and factual hierarchy lead.

## Pages and composition

Home: custom locality/property hero plus a useful search entry → curated listings → area expertise → agents/contact. Listings: filters for transaction type, location, price and supported property facts with URL-preserved state. Property Detail: substantial gallery, price/status, structured facts, description, floor plan, approximate/approved location and agent/viewing inquiry. Agents, About and Contact support trust. Neighborhood/project pages are optional authored templates, not automatically fabricated content.

## Capabilities and gaps

Use property_listings/properties and property-inquiries, team_management, gallery and locations/contact as enabled. Existing property images/image arrays and team photos need canonical media/ordered-placement migration. CRM and documents stay private.

Define typed property facts with explicit units/currency, listing status and approved geographic precision. Add an asset slot for floor plans and documents with public consent. Search/filter params must correspond to supported indexed/validated backend filters. Avoid fetching every listing into the browser as the default search implementation.

Viewing requests must link property/agent and remain distinct from confirmed appointments. A map provider/integration is optional; directions/region information must work without it.

Admin editors need sortable listing galleries, cover selection, factual attributes, status updates and inquiries. Private owner contacts/contracts should never leak through the public DTO.

## Sandboxed hero

Custom source may highlight the locality or a selected property, with media/CTA from current SDK. Proposed reads can populate selected listings and capability-supported search choices. The hero search navigates to the proper parent listing route with validated query parameters; public users never choose the tenant scope.

## Sequence and acceptance

Prototype Listing Search and Property Detail plus Home. Normalize fact/media/filter contracts; add editor controls; implement listing/detail and inquiry; add map display only if supported.

Test zero results, sold/unavailable listings, missing prices, unit/currency differences, many photos, map failure and mobile filter state. Verify each viewing request references the correct listing and tenant. Never claim current inventory/status from stale hero copy.
