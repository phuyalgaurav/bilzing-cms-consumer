# Shared contracts and admin migration

[Index](README.md) · [Migration](01-migration.md) · [Hero SDK](03-hero-sandbox-and-sdk.md)

## Verified current anchors

- [Hostname manifest reader](../src/lib/manifest.ts) and [page renderer](../src/components/site-page-renderers.tsx).
- [Backend manifest](../../bilzing-cms-backend/src/apps/tenants/site_manifest.py), [TenantSite](../../bilzing-cms-backend/src/apps/tenants/models.py), [public routes](../../bilzing-cms-backend/src/apps/cms/public_site.py).
- [Module presets](../../bilzing-cms-backend/src/apps/tenants/modules.py), [API capabilities/fields](../../bilzing-cms-backend/src/apps/cms/module_api.py), [resource models](../../bilzing-cms-backend/src/apps/cms/resource_models.py).
- [Control-plane selector](../../bilzing-cms-backend/src/apps/tenants/admin.py). The recent Recommended/Selected/All improvements select modules; they do not select a new experience renderer.

Public GET /api/v1/public/site-manifest/?hostname=... resolves an active tenant through a verified non-admin TenantDomain. The consumer uses manifest modules/features to access permitted endpoints. Private/access and preview manifests bypass shared cache. The backend manifest currently has no explicit experience field; public theme presentation_style is a broad styling choice.

## Proposed additive contract

Add validated site_experience and site_draft_experience objects on TenantSite (or a comparably explicit versioned model; avoid hiding the choice in an arbitrary theme string). One canonical object:

```json
{
  "id": "school",
  "version": 1,
  "variant": "campus",
  "settings": {}
}
```

The published manifest gains schema_version and experience. Existing numeric version remains the content revision; experience.version selects a compatible experience contract, not a Git SHA or a license tier. Variants such as campus/classic must be declared by that experience registry; settings have a schema. Reject unknown settings/versions at authoring/publish, rather than letting arbitrary JSON alter rendering.

A supported-experience catalogue must be shared or generated from one contract source and checked against consumer registry IDs in CI. Include supported schema versions, available variants, required/optional capability bindings, section types and editor labels. Avoid independently maintained admin, backend and consumer lists.

Concrete first implementation: create backend src/apps/tenants/experiences.py as the authoritative configuration/schema catalogue and expose it through a proposed authenticated GET /api/v1/admin/experiences/ endpoint. Consumer experience modules implement those IDs; their build emits a supported-experience/version manifest. The release pipeline checks the catalogue against that artifact and promotes only deployed versions to selectable status. Admin reads the backend catalogue. Contract fixture snapshots make cross-repository drift visible without requiring a new monorepo.

Validate runtime manifest JSON at the consumer boundary; the current TypeScript cast is not schema validation. Normalize hostnames and trust forwarded-host headers only from the configured front proxy. Experience selection comes from the backend-resolved tenant, never from a visitor's query string or an unchecked cookie.

Preset, capability and experience are separate:
- module_preset recommends tools at tenant creation.
- enabled_modules plus public_capabilities authorize public data/forms.
- experience selects layout, route templates, section vocabulary and design defaults.
- theme supplies the institution/business's identity and allowed visual tokens.
- hero retains saved source, CTA, declared media slots and SDK compatibility.

Changing one must not silently overwrite the others.

## Page and section contract

Keep existing authored page.path and section.id stable. Preserve authored-page precedence over generated feature routes. Add an explicit page template identifier only where needed, e.g. school.programme-detail; map it through trusted registry entries. Section type names are namespaced (school.principal-message, law_firm.practice-overview) and schemas define required media/text/resource bindings.

Resource bindings refer to {module, resource}, record IDs and documented filters, never an arbitrary URL, database alias or visitor-supplied tenant key. Presentation routes may be labelled /programmes or /practice-areas while reading admissions/programs or service_catalog/services. Do not rename canonical endpoints merely to rename a menu.

Common behavior belongs in core: protected-site access, errors, metadata, host validation, tenant cache keys, file/media resolution and public submission filtering. An experience may render an image-backed or text-only card intentionally; it may not scrape private records to fill it.

Unknown section mapping must be visible in admin validation. Preview can show an explanatory developer placeholder; publication is blocked until a supported mapping or intentional removal is approved. Do not silently drop content.

## Drafts and publishing

Experience, layout and theme changes publish together only after compatibility checks against the deployed runtime. Existing hero-only publication must continue to publish the hero without unrelated drafts. Image-only publication continues to affect only intended media placements. Neither operation should change experience selection.

New experience selection opens a draft preview. If an existing site has content, show a migration diff: routes added/removed, section mappings, unavailable capabilities, media requirements and theme changes. Initial selection can suggest layout defaults; saving or reselecting a preset must never reseed over custom content.

Introduce immutable validated configuration snapshots for rollback. Record publisher, timestamp, schema/experience versions and affected resource references. Clearly distinguish these proposed snapshots from the current mutable site_draft_* fields.

## Editing flow

1. Platform operator chooses business type and a shipped experience. Show a real example preview and supported visitor journeys.
2. Recommend modules and show which public pages each enables. Private operations such as students, patients and legal cases stay visibly separate.
3. Tenant editors maintain their content in familiar type-specific labels using existing backend contracts. Media selection always returns a tenant asset ID/placement, not a delivery URL string.
4. Experience page editor offers supported compositions, ordered sections and defined settings. Labels describe the visible result: “Principal portrait”, “Featured room”, “Practice areas”.
5. Preview the actual tenant, locale, theme, media and resource context on desktop/mobile; show missing records/rights/CTA targets.
6. Publish only a valid draft and revalidate all affected hostname/resource tags.

Custom JSX remains in the platform-developer workspace with its current staff + tenant membership boundary. Tenant content/media editing does not imply permission to execute arbitrary source.

## Shared resource gaps to address incrementally

Complete canonical media relationships across team, programme, room, property, album/project, logo/SEO, menu and variant records as each experience needs them. Current Page/Post, composition/hero, Gallery Item, Service and Product primary media paths have already begun that migration; inspect each current serializer before adding duplicate fields.

Documents includes an access_level field but document_management/documents has no public read contract. Do not expose the whole resource to implement public downloads. Add purpose-specific public publication records with explicit publication controls and approved media attachments.

Each experience plan names additional needed DTOs. The listed pages remain planned until their safe contracts exist. API endpoints already existing for appointment/order/payment requests do not establish completed reservations, stock availability or money movement.
