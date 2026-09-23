# Migration to independent consumer experiences

[Index](README.md) · [Contracts](02-contracts-and-admin.md) · [Hero SDK](03-hero-sandbox-and-sdk.md)

## Decision and boundaries

Retain the three existing repositories: backend, admin and consumer. Retain one consumer deployment serving verified *.demo.bilzing.com and customer domains. Build experience boundaries inside the consumer first. There is no gateway, per-tenant build, per-business deployment or new framework required for this migration.

The current sameness comes from SiteFrame, SiteHeader, SectionRegistry, generic feature renderers and globally cascading styles. Extracting those boundaries enables different designs while retaining trusted tenant/API infrastructure. Do not simply wrap the same markup in a school CSS class.

Proposed consumer structure:

```text
src/
  app/                         existing routing and shared API handlers
  core/
    contracts/                 validated manifest/resource types
    tenant/                    hostname resolution and access
    cms/                       capability-aware readers and submissions
    media/                     canonical media resolution and delivery
    hero/                      parent bridge and sandbox compiler/host
    publishing/                previews and revalidation
  experiences/
    registry.ts                trusted, explicit package dispatch
    legacy/                    preserved current renderer during migration
    school/
      experience.ts            definition, supported versions and routes
      layouts/                 school header/footer/page shell
      pages/                   home, about, programme, notices...
      sections/                school compositions, scoped styles
      adapters/                public DTOs to school view models
      fixtures/                approved and edge-case examples
    law_firm/ ...              equivalent boundary, different designs
  shared/
    primitives/                accessible controls, dialogs, error states
    features/                  reusable behavior, not a universal page shell
```

Start as source directories; a workspace package manager or separate package publication is not required. Extract a versioned shared hero SDK package across admin/consumer only when ready to eliminate their current duplicate implementation; ship local parity fixes before that packaging step if needed.

## Milestones

### M0 — Baseline and inventory

Owner: integration lead. Read the files linked in Contracts and Hero SDK. Inventory tenants, authored paths/section IDs, theme overrides, custom heroes and media references. Record current render screenshots, signed previews, an allowed submission and unknown-host rejection. Inventory old global CSS selectors before moving code. Use two test tenants with different themes and one restricted site.

Exit: a repeatable fixture set exists; custom JSX, source hashes and saved layouts are captured in a normal backup; no tenant has changed.

### M1 — Add experience contract

Owner: backend. Add draft/live experience configuration and schema validation described in Contracts. Add a separate schema_version; the existing manifest version remains the content/cache revision. Existing tenants resolve to legacy when no experience is explicitly selected. Do not infer and publish a redesign from their module preset.

New tenant UI can recommend an experience from its selected business type, but only experiences shipped in the deployed consumer registry can be selected for publication. A catalogue entry marked planned is not selectable. Include experience changes in revision/invalidation signals and publish validation.

Exit: old manifests and tenants still render; draft selection is previewable without changing live appearance; unknown experience/version fails validation before publish.

### M2 — Extract shared infrastructure and preserve legacy

Owner: consumer core. Move manifest access, data clients, media, access controls and hero host behind stable interfaces. Keep routes and public capability checks unchanged. Register legacy first and route all current tenants through it. Ensure public forms still use public_create_fields and X-Tenant-Key from the resolved manifest.

Experience definitions select their own shell/page templates and route adapters. An authored page retains precedence over a generated feature route. Experience adapters can change labels and layouts but cannot grant a disabled capability. Unknown routes remain 404. Unknown new experience IDs must not silently render the wrong business theme.

Move style rules into CSS Modules/experience roots. Legacy styles must not set global heading/card defaults for newly dispatched experiences. Shared fonts/reset/focus primitives may remain global. Keep client bundles isolated by server-side selection and explicit imports; measure the built output instead of assuming folder separation creates bundle separation.

Exit: baseline tenants retain behavior and screenshot geometry; a test school shell can differ completely without changing legacy.

### M3 — Preserve the sandbox and close SDK gaps

Owner: hero runtime across admin/consumer. Follow the SDK plan. First align preview context, media.get, readiness and fallback with the published host. Then implement public-read data methods behind capability validation, budgets and request timeouts. Keep old JSX/v1 methods working. Keep hero-only and image-only publication separate from unrelated page drafts.

Exit: the same JSX and approved data produce equivalent editor/signed-preview/live results; no regression in saved hero source, CTA, height or tenant isolation.

### M4 — Build the School experience as the first complete product

Owners: school backend/editor/consumer. Implement [School](experiences/school.md), including its visual system and content models. Use a new internal school test tenant; do not overwrite the existing demo while validating. Start with authentic/clearly labelled demonstration content and completed media slots. Feature work and the visual design both belong to this milestone.

Build home and About/Principal first to establish art direction; then programmes, notices, downloads, staff, gallery, news, admissions and contact. Implement new backend resources before connecting consumers to them. Keep an issue list for disabled/unshipped routes, not dead navigation links.

Exit: one new school tenant can be configured through admin, previewed and published without code edits or raw image URLs. Every required page and primary action passes its plan's acceptance criteria.

### M5 — Prove a second, different experience

Owner: law experience. Build [Law](experiences/law-firm.md) using the same contracts. Its header, typography, page rhythm, expertise profiles and consultation flow must be distinct. It must not import school components to obtain generic cards.

Exit: School and Law render different structures from one deployment; changing one scoped stylesheet does not alter the other's screenshots. A core fix benefits both.

### M6 — Migrate opted-in tenants, then add remaining experiences

Release backend additive contracts, SDK-compatible admin/consumer code, then migrate tenants in small reviewed batches. Use a migration command with dry-run and per-tenant report. Map existing sections to known templates; preserve IDs, authored route overrides and media placements. Leave unmatched sections on legacy or report an explicit unresolved mapping; do not discard them.

Never replace saved custom hero JSX during preset changes, reseeding or package upgrades. Migrate theme tokens explicitly. Do not grant new public capabilities automatically while changing design. Implement other experience plans in commercially useful order once School/Law prove the boundary.

Exit per tenant: editor preview reviewed, links/forms/media verified, published revision recorded, previous configuration recoverable.

### M7 — Retire legacy only when the inventory permits it

Remove a legacy renderer/field only after no active/draft site depends on it, reports show zero unmapped sections and rollback compatibility is understood. Do not delete shared legacy CSS while legacy tenants still use it.

## Parallel work boundaries

| Owner | Owns | Waits for |
| --- | --- | --- |
| Backend contract | Tenant configuration, manifest, resource schemas, public authorization, migrations | Agreed contract fixture |
| Consumer core/hero | Dispatch, shared fetching/cache/access/media/hero host | Additive backend contract |
| Admin authoring | Experience chooser, media placements, preview/publish diagnostics | Contract and SDK definition |
| Experience owner | Only its experience folder, fixtures and approved compositions | Stable core interfaces + its resource DTOs |

One integration owner edits shared registry/app dispatch and resolves cross-repo release order. Freeze sample contracts first. Experience owners request shared changes rather than all editing globals/registry/manifest types simultaneously. No worker can declare all acceptance gates passed from its own unit tests.

## Rollback

Before tenant activation, retain its prior live experience, theme, layout, hero/media references and revision outside mutable drafts. Immutable schema-versioned snapshots are captured on site-builder, media-placement and React-hero publication. `restore_site_snapshot` defaults to dry-run; applying requires a tenant-key confirmation, fresh manifest version and active platform-staff actor. Restore validation checks the snapshot checksum, schema, experience, layout, theme, hero and still-active media references. It changes live public-site configuration only, leaves current drafts untouched, records a new snapshot and audit log, increments the manifest version, and schedules cache invalidation. It cannot restore deleted database rows or binary media; database/schema/media recovery remains a separate backed-up procedure.

A shared code release still has a shared failure boundary. Use previews, legacy compatibility, staged tenant activation and per-experience regression checks. Consider separate deployable apps only if release ownership, dependencies or operational needs justify them later. That future change would need hostname routing and revalidation coordination; it is not required to make sites look different.
