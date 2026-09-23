# Shared design principles and media migration

[Index](README.md) · [Experience plans](README.md#experience-plans)

## The intended feel

Bilzing should deliver sites that appear thoughtfully commissioned for each business. The user rejected generic boilerplate, thin cosmetic presets, monotonous grids, isolated images and large purposeless gaps. The reference school site succeeds through confident identity, actual people/campus imagery, changing section rhythm and useful information density. A law firm, shop or hotel needs its own equivalent design logic.

Shared infrastructure should be visually unobtrusive. Share accessibility, media loading and data behavior freely; share page shells or card markup only where the composition actually fits. No mandatory global giant serif heading, icon-card trio, FAQ or dark CTA panel on every home page. Each experience can contain multiple deliberate design variants without each tenant needing a new repository.

## Design work before and during implementation

For each experience, build a reviewable home and critical interior page prototype at 390 and 1440px using representative content. Choose typography, contrast, grid, imagery and page rhythm together. The School plan is grounded in the supplied reference; other plans state original proposed directions. Review prototypes with the user as concrete work, then iterate. The requirement is useful visual review, not an extra permission ritual before every component.

Define semantic tokens for body/display type, heading scale, line lengths, surfaces, primary action, muted information, borders, spacing, image shape and motion. Permit tenant identity to customize tokens within accessible combinations. Scope experience rules so a restaurant menu does not inherit school table/card rules.

Default to legible 16px body text, readable long-form measure, comfortable line height, clearly visible focus, keyboard-operable menus and roughly 44px touch controls. These are starting constraints, not a reason to make every site look alike. Nepali/English layouts must handle actual glyphs and bilingual labels.

## Composition contract

Every section schema identifies its role, allowed variants, optional/required fields, permitted public data binding, media slots and empty-state behavior. Every page template owns how its sections form a coherent reading/task sequence. Persist the editor's order; do not move an image next to unrelated text using arbitrary heuristics.

An image/text composition should share one semantic section or explicit relation so media stays beside the relevant copy on desktop and follows a clear reading order on mobile. A standalone photo needs a deliberate width, caption and contextual purpose. Portraits, product images, technical diagrams and document scans cannot all use the same object-fit crop.

Header/footer/navigation are experience-owned. Core supplies safe link resolution and allowed pages. School needs notices/programmes; Restaurant needs menu/hours; Retail needs discovery/cart only when implemented. Do not expose every enabled module in main navigation.

Skeletons reserve the final layout and image ratio. Empty content is intentionally omitted or shows a useful next step; it never produces fake testimonials, projects, stock, certificates or success metrics. Loading failure must resolve into an error/fallback rather than an endless shimmer.

## Every image is media

Canonical asset: tenant MediaBlock identity, file and metadata. Placement: asset ID, semantic slot/preset, contextual alt/caption, crop/focal point, credit/display requirements and responsive intent. Store meaning and relationships; resolve delivery URLs at read time. Public serializers must filter inactive, restricted or expired assets.

Current migration is partial. Canonical paths exist for hero/layout and Page/Post featured media, Gallery Item, Service and Product primary media. Many other fields remain URL-backed: team photo, programme/room/property image, album/project cover, branding/SEO, variants and image lists. Inventory each current model and serializer before changing it.

Implementation sequence:
1. Produce a resource-by-field inventory with old type, admin control, consumer renderer, asset relation and migration status.
2. Add nullable media relations/ordered placement models while preserving old reads. Backfill by tenant-owned asset identity/path/checksum; unresolved URLs are reported for review.
3. Update admin pickers and DTOs to write asset references. Reject new URL writes once a resource is migrated.
4. Resolve placement defaults and focal points once in shared media code; experience components consume the result.
5. Extend where-used checks across draft/live hero, pages, resource records, branding and SEO. Block or resolve deletion of referenced assets.
6. Verify each tenant's placements, then remove legacy URL writes/readers only when the inventory is clear.

## Slot guidance

| Role | Default treatment | Main failure to prevent |
| --- | --- | --- |
| Hero scene | Deliberate wide/mobile crop, readable copy safe area | Faces cropped out, text over unreadable backgrounds |
| Leadership/team portrait | 4:5 or square, consistent eye line, own name/role | Stretching a landscape photo into a portrait |
| Product | Contain when full item matters; controlled gallery ratios | Cutting off the product or inconsistent scaling |
| Editorial/news | Crop chosen per story; caption/credit connected | Repeating unrelated campus/stock images everywhere |
| Room/property | Wide gallery with deliberate detail shots | Misrepresenting the actual room/listing |
| Logo | Contain, correct contrast/background, no distortion | Treating a logo as a photographic cover |
| Diagram/floor plan/document | Preserve legibility/aspect, accessible enlargement/download | Cropping away labels or notice text |

Ratios are defaults. The backend placement preset remains authoritative and editors see desktop/mobile previews. Do not add new conflicting global aspect-ratio overrides.

## Quality gates

At 390/768/1440px and long translated copy: no horizontal overflow, clipped controls, detached image captions, overlapping sticky UI or cropped critical subject. Verify images after loading and under failure/delay. Review more than the hero; the entire page must retain a deliberate rhythm.

Compare School and Law without logos. Their content hierarchy and layout should still reveal their purpose. Within one experience, compare two tenants: authentic imagery, identity, section choices and hero should provide visible individuality.

Test changed core infrastructure against all shipped experiences; test scoped experience changes against its own templates plus a shared smoke check. Record screenshots and actions, not just “build passed”.
