# Ordered architecture implementation

These are the 91 original work items. Codex owns the full sequence directly. This checklist is a scope and acceptance map, not a claim that an item is complete. Reassess each item against the current backend, admin, and consumer source before changing it; earlier partial work does not satisfy a gate without the named evidence.

Read the [architecture index](README.md), the applicable plan linked by each item, and repository instructions. Paths in scopes are relative to the relevant nested repository. Preserve existing edits, tenant isolation, authored-page precedence, saved hero JSX, separate hero/image publish behavior, and the distinction between a module preset, a granted capability, and a site experience. An experience must not be selectable until its required routes, authoring, public data, forms, media and integration checks pass. No task may silently overwrite tenant content or invent real-world claims.

For each item, record source changes, exact checks and any missing evidence. Unit/mock checks do not prove live integration. Capture layout and accessibility evidence at mobile, tablet and desktop sizes for visual work; record subjective design approval as a release gate. Keep the existing Django backend, tenant admin and shared consumer deployment, while giving each business type its own consumer shell, pages and visitor journey. Every public image must resolve through the tenant Media Library. The custom React hero remains sandboxed and its dynamic reads remain host mediated.

## Sequence overview

| IDs | Stage |
| --- | --- |
| 001–024 | Baseline, additive contracts, media, sandbox/SDK, admin/publishing and rollback |
| 025–036 | Complete School experience and acceptance |
| 037–042 | Complete Law experience and prove isolation |
| 043–047 | Clinic |
| 048–052 | Dentist |
| 053–057 | Hotel |
| 058–062 | Restaurant |
| 063–067 | Retail |
| 068–072 | Services |
| 073–077 | Real estate |
| 078–082 | Portfolio |
| 083–087 | General business |
| 088–091 | Opt-in migration, release gates, rehearsal and legacy eligibility |

Remaining-type order is an execution choice for this handoff, not a new commercial priority. Change it only before starting that portion and update dependencies/review records deliberately. Do not skip ahead automatically.

## Backend-wide bug audit — 2026-09-23, in progress

The current catalogue has 37 modules, 72 resources, 42 public-read contracts, and 14 public-create contracts. A source and serializer scan covered the public route registrations and all concrete public-read/create resources; it did not complete an internal workflow or live-tenant audit. The isolated backend suite passed 166 tests, `makemigrations --check --dry-run` found no model drift, and `git diff --check` passed. These are code/test results, not approval of any experience.

**Fixed in the working tree:** The common public queryset now excludes operationally inactive records wherever that state exists; public Reviews require explicit approval. Public submissions now start in the first declared workflow state instead of a null state while remaining draft/private. Clinic Locations gained an explicit active/inactive state, and the Clinic/Law test boundary was repaired. Representative public Product, Menu, Review, Inquiry, Appointment, and Application API tests pass. No active tenant data was changed.

**Confirmed open defects:** The dedicated anonymous Media Library read combines the generic `status="published"` filter with MediaBlock's `status="active"`, so its 200 response cannot contain any asset. Simply relaxing that filter would expose the full admin media serializer, including rights notes/metadata and unused assets; replace it with an explicit published-reference policy and safe DTO. The public order subtotal is calculated from visitor-supplied item prices without matching published products/menu items or server stock; public payment-request amount and order label are also visitor supplied. Treat those flows as unverified requests, and complete server-side catalogue/total/reference validation before claiming checkout or payment.

**Media contract gaps:** The public serializer scan found raw image URLs without canonical media relations in business profile, SEO, job postings, product categories/variants, payment methods, membership/subscription plans; raw MediaBlock primary keys plus legacy URLs in authors, offers, gallery albums/projects, locations, events, rooms, menu sections/items, and properties. Posts and Products still emit legacy image URLs alongside canonical DTOs. Reconcile these through the tenant Media Library and explicit public DTOs; retain unresolved legacy URLs as reports until safe asset identity is known. Continue the review across admin mutations, workflow transitions, tenant isolation, each module's real visitor journey, and local browser rendering before marking this audit complete.

## 001 — Capture the existing baseline

**Read:** 01-migration.md M0; 05-verification-and-operations.md.

**Write scope:** Evidence files only; no application changes.

**Work:** Record HEAD/status for all three repositories, current scripts, local service availability and pre-existing failures. Inventory custom hero source hashes, routes and image sources through authorized fixtures; never dump secrets or real private records. List checks the human must run outside the offline sandbox.

**Acceptance gate:** A bounded baseline report distinguishes observed behavior, untested behavior and existing changes; no tenant modified.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 002 — Add repeatable compatibility fixtures

**Read:** 01-migration.md M0; 02-contracts-and-admin.md.

**Write scope:** Consumer fixture/test files; corresponding backend test fixtures only.

**Work:** Create two synthetic tenants with different themes/capabilities, a restricted tenant, legacy hero source and authored-route overrides. Capture manifest/public resource samples from actual contracts. Test unknown/admin/inactive host rejection without using production data.

**Acceptance gate:** Fixtures are deterministic, contain no real credentials, and fail if tenant identity or public visibility is crossed.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.


## 003 — Define the authoritative experience catalogue

**Read:** 02-contracts-and-admin.md Proposed additive contract.

**Write scope:** Backend tenants/experiences.py (new), focused validation tests.

**Work:** Define explicit IDs, versions, variants, settings schemas and planned/shipped states for 11 experiences plus legacy. Keep module presets/capabilities separate. Initially only Legacy is selectable. School and every other new type remain unselectable until their end-to-end acceptance gate passes. Avoid a generic plugin framework.

**Acceptance gate:** Unknown IDs, versions, variants and settings reject; catalogue does not enable a module or change tenant content.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** The backend catalogue and Admin demo fallback now mark only `legacy` selectable; School and all other new types remain draft-preview-only pending their gates. `validate_published_experience` preserves an already-live unshipped selection only when ID/version/variant remain the same, so the existing synthetic School demo continues rendering without allowing activation on Legacy or a switch to another unreleased type. The focused catalogue/CMS coverage is included in the current 98-test `apps.tenants.test_experiences apps.cms.tests --keepdb` pass; `makemigrations --check --dry-run` also passed, and the live local School manifest remains HTTP 200. No tenant configuration was changed as part of this gate correction.

## 004 — Persist draft and live experience selection

**Read:** 02-contracts-and-admin.md Proposed additive contract.

**Write scope:** Backend TenantSite model, additive migration, focused model tests.

**Work:** Add site_experience and site_draft_experience with explicit legacy compatibility. Keep schema version separate from content revision. Confirm database-router placement and migration behavior against the existing PostgreSQL/control-plane plus tenant-SQLite design.

**Acceptance gate:** Existing records remain legacy, empty/draft values behave deliberately, migration reversibility is checked on a disposable database.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 005 — Validate selection and publication on the backend

**Read:** 02-contracts-and-admin.md Drafts and publishing.

**Write scope:** Backend site configuration serializers/views/services and tests.

**Work:** Expose the authenticated catalogue and draft selection using existing role boundaries. Reject unshipped/incompatible configurations at publish. Include experience changes in invalidation, but preserve hero-only and image-only publishing semantics.

**Acceptance gate:** Draft selection cannot alter live state; negative role/tenant tests pass; unrelated drafts are not accidentally published.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 006 — Extend public and preview manifest contracts

**Read:** 02-contracts-and-admin.md; 05-verification-and-operations.md Deployment and cache.

**Write scope:** Backend site_manifest.py and focused manifest/cache tests.

**Work:** Add schema_version and validated experience. Preserve numeric content revision semantics, preview/private cache bypass, verified domain resolution and public capability filtering. Update fixture samples.

**Acceptance gate:** Old tenants resolve explicitly to legacy; two-tenant and preview tests demonstrate no state/cache leakage.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 007 — Validate manifest JSON at the consumer boundary

**Read:** 02-contracts-and-admin.md Proposed additive contract.

**Write scope:** Consumer manifest/types boundary and contract tests.

**Work:** Implement runtime checks for experience/schema metadata with documented legacy handling for old manifests. Reject malformed new values with a useful safe error. Keep schema validation small and consistent with backend fixtures.

**Acceptance gate:** Missing old fields remain compatible; unknown new IDs/versions are not silently rendered as another type; invalid payload tests pass.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 008 — Extract a legacy experience without redesigning it

**Read:** 01-migration.md M2.

**Write scope:** Consumer experiences/legacy and renderer entry point.

**Work:** Wrap/extract the existing renderer behind a narrow experience interface. Preserve section IDs, authored-route precedence, access gates, navigation and saved heroes. Do not rename URLs or restyle the current site.

**Acceptance gate:** Baseline fixture behavior and screenshot geometry remain equivalent; only legacy is selected.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 009 — Introduce shared infrastructure seams

**Read:** 01-migration.md proposed folders and M2; 02-contracts-and-admin.md.

**Write scope:** Consumer core/{tenant,cms,media} interfaces and compatibility re-exports.

**Work:** Move or expose trusted manifest access, capability-aware readers and media resolution behind stable imports. Keep existing behavior; do not rewrite all callers in one pass. Core must not import an experience.

**Acceptance gate:** Existing tests pass through old and new imports; request filtering, trusted tenant key and cache tags are preserved.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 010 — Dispatch experiences from the validated manifest

**Read:** 01-migration.md M2; 02-contracts-and-admin.md Page and section contract.

**Write scope:** Consumer experiences/registry.ts, app dispatch and tests.

**Work:** Register legacy and test-only fixtures through explicit server imports. Resolve the shell/page template from trusted backend experience data, never visitor query/cookie. Add a build artifact listing supported experience versions.

**Acceptance gate:** Unknown dispatch fails safely; authored pages win; disabled/generated routes stay inaccessible; artifact is deterministic.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 011 — Contain legacy CSS and define accessible primitives

**Read:** 01-migration.md M2; 04-design-and-media.md.

**Write scope:** Consumer legacy styles, shared/primitives and styling tests.

**Work:** Inventory global selectors, scope legacy headings/cards/sections, and retain only deliberate shared reset/focus tokens. Establish skeletal layout primitives, error/empty states and reduced-motion conventions without imposing one shell.

**Acceptance gate:** A test alternate shell is visually unaffected by legacy styling; mobile focus and loading geometry are checked.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 012 — Build the admin experience chooser

**Read:** 02-contracts-and-admin.md Editing flow.

**Write scope:** Admin configuration types/API client and experience chooser; control-plane selector only if necessary.

**Work:** Read the authenticated catalogue. Explain type versus modules versus public pages. Show planned entries as unavailable; save only draft selection and render validation errors. Preserve prior module-selector changes.

**Acceptance gate:** Selection does not publish, reseed, grant capabilities or touch saved JSX; role and unavailable-version states are tested.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 013 — Standardize media asset and placement contracts

**Read:** 04-design-and-media.md; 02-contracts-and-admin.md Shared resource gaps.

**Write scope:** Backend/consumer media DTO validation and fixtures only.

**Work:** Define canonical tenant media identity and placement fields (role, alt, aspect preset, crop/focal point). Reuse existing media references. Add cross-tenant, inactive/rights-restricted and missing-asset validation. Do not backfill all models yet.

**Acceptance gate:** Asset identity is distinct from presentation; deletion/replacement behavior is documented and negative tests pass.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 014 — Make admin media placements use the shared picker

**Read:** 04-design-and-media.md; 02-contracts-and-admin.md Editing flow.

**Write scope:** Admin media picker/placement controls and focused tests.

**Work:** Expose semantic slot labels, crop/focal preview and contextual alt using canonical media IDs. Reuse existing upload/library behavior. Keep existing compatible URL fields read-only where migration is pending; do not delete them.

**Acceptance gate:** Selection/replacement/clear and missing-rights states behave consistently; no new raw-URL image input or duplicate library.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 015 — Freeze the compatible hero SDK contract

**Read:** 03-hero-sandbox-and-sdk.md Existing methods and Immediate preservation.

**Write scope:** Shared SDK fixtures/types in admin and consumer; parity tests.

**Work:** Inventory exact v1 envelopes, methods, libraries, height/source limits and current hosts. Establish parity checks before choosing any package extraction. Document proposed methods separately from those actually implemented.

**Acceptance gate:** Tests detect drift between runtimes; saved v1 source remains a fixture; no new method is advertised prematurely.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 016 — Give admin hero preview real tenant media/context

**Read:** 03-hero-sandbox-and-sdk.md Immediate preservation.

**Write scope:** Admin hero-editor.tsx, hero-sandbox.ts and targeted tests.

**Work:** Implement missing media.get and tenant-bound authorized theme/CTA/media context. Preserve simulated preview navigation/analytics and developer permission boundaries. Do not expose tokens or private records.

**Acceptance gate:** The same saved source resolves identical assets and public branding in editor and published fixtures; wrong-tenant/draft leakage tests pass.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 017 — Harden the iframe message lifecycle

**Read:** 03-hero-sandbox-and-sdk.md Immediate preservation; Proposed next SDK.

**Write scope:** Admin and consumer sandbox bridge/runtime files and browser tests.

**Work:** Validate source/window, channel nonce, envelope/method and bounded IDs; correlate replies; reject malformed messages; time out and clear pending requests on replacement. Keep opaque-origin sandbox and direct network denial.

**Acceptance gate:** Spoofed/old frame responses and unsupported methods reject; pending requests settle on timeout/unmount; v1 calls still work.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Consumer/admin SDK and bridge now use per-frame UUID channels, UUID request IDs, source/channel/method validation, 32 pending/active request caps, a 512 recent-ID host cap with 60-second expiry, 12-second host fetch aborts, 15-second SDK timeouts, 256 KiB stream/reply limits, and cleanup on replacement/page exit. Consumer regression checks cover parity/caps; signed-preview calls were exercised after adding the reply cap. Fresh consumer/admin builds and checks are rerun for this pass. Still missing: browser-level spoofed/stale response and teardown/timeout checks and authenticated admin-preview runtime proof. Do not treat static tests as whole acceptance.

Additional regression found during the fresh browser pass: `safeInternalPath` referenced `window.location` while the hero host rendered on the server, causing a server-render exception and client-recovery message. It now validates against a fixed sentinel origin and has a regression assertion. The signed-preview browser now completes with no page errors. This fix does not replace the outstanding spoofed-message/teardown tests.

## 018 — Fix hero readiness, skeletons and fallback

**Read:** 03-hero-sandbox-and-sdk.md Immediate preservation; 04-design-and-media.md.

**Write scope:** Consumer hero host, matching admin preview and lifecycle tests.

**Work:** Replace load-event-as-ready shortcuts with an actual runtime readiness handshake. Keep measured skeleton until ready; show useful fallback for compile/runtime/CDN/data failure. Verify source mode and identify external-bundle constraints separately.

**Acceptance gate:** Delayed mount does not prematurely hide the skeleton; timeout/error yields navigation/CTA fallback; mobile and reduced motion are reviewed.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Consumer host no longer equates iframe `load` with readiness: it sends a channel ping and waits for the runtime-ready acknowledgement; runtime mount uses `flushSync`, with a measured skeleton, six-second fallback and error acknowledgement. A signed local fictional Law preview showed the custom hero at 390/768/1440px with dynamic heights 506/500/500 and no horizontal overflow; an invalid JSX source selected the accessible fallback, then the draft source was restored. Fresh mobile runtime still renders after SDK context expansion. Still missing: authenticated admin editor runtime, reduced-motion review and direct external compiler/CDN denial test.

## 019 — Implement the safe host-mediated public data bridge

**Read:** 03-hero-sandbox-and-sdk.md Request path.

**Write scope:** Consumer same-origin bridge/server reader and authorization tests.

**Work:** Resolve tenant again from trusted host. Validate resource against server manifest public capability, query/fields/ID allowlists, timeouts and limits. Return safe DTO/errors only; never proxy an arbitrary URL or accept tenant identity from iframe input.

**Acceptance gate:** Cross-tenant, private resource, draft, invalid filter, arbitrary URL and oversized request tests deny access; allowed fixture reads succeed.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** The consumer bridge resolves from the trusted host manifest, requires its `public_read` capability, never accepts an endpoint URL or tenant key from the iframe, and enforces query allowlists plus a 256 KiB streamed CMS response cap. Django public endpoints still perform their own tenant/module/public-visibility checks. A signed fictional Law preview returned public practice/team rows and bounded ID lookups; wrong-tenant/private/arbitrary-URL/oversized adversarial cases still need an explicit integration matrix before acceptance.

## 020 — Expose additive dynamic hero methods in both hosts

**Read:** 03-hero-sandbox-and-sdk.md Additive SDK implementation and remaining gaps.

**Write scope:** Admin/consumer SDK adapters, bridge integration and browser tests.

**Work:** Implement capabilities.get, navigation.list, media.getSlot, data.list/get/batch and content.get over trusted host behavior. Apply list/batch/concurrency/byte limits, deduplication and cleanup. Advertise only supported methods. Forms/realtime remain deferred.

**Acceptance gate:** Same JSX works in editor/signed preview/live against fixtures; disabled reads and timeouts return structured errors; all v1 methods still pass.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Consumer and Admin SDK/host adapters now contain `capabilities.get`, `navigation.list`, `media.getSlot`, `data.list/get/batch`, and `content.get`; query controls are bounded, lists cap at 50, batches at 8 and replies at 256 KiB. In a signed local Consumer preview, capabilities returned 18 public resources/14 methods, navigation returned 6 entries, home content returned 2 safe sections, list/get and a three-operation batch succeeded. Unsupported query fields, batches over 8, and a backslash-based external-navigation attempt were rejected; `media.getSlot` safely rejected because the fixture has no approved configured image. Admin runtime methods use a short-lived tenant-bound signed manifest but remain build/type/lint-only because an authenticated editor session was not available. No human acceptance or activation is claimed.

## 021 — Store immutable configuration snapshots

**Read:** 01-migration.md Rollback; 02-contracts-and-admin.md Drafts and publishing.

**Write scope:** Backend snapshot model/migration/service and tests.

**Work:** Capture validated live experience/theme/layout/hero/media configuration at publication with actor/version metadata. Do not invent full database rollback or expose snapshots publicly. Preserve existing partial-publish scope.

**Acceptance gate:** Snapshots cannot be mutated through normal admin edits; hero-only publishing leaves unrelated drafts unchanged; sensitive configuration stays private.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added control-plane `TenantSiteSnapshot` records with snapshot schema version 1, per-tenant monotonic content revision, publishing actor, canonical JSON SHA-256, and save/delete guards. Publication now snapshots the full validated live site for site-builder, media-placement, and React-hero-only flows inside the publication transaction; existing unrelated draft fields remain unchanged in the partial-publish paths. The snapshot contains only public-site configuration/references, not tenant records or binary media, and has no public API/admin editing surface. Four focused tenant API tests pass, covering two full-site revisions, actor/checksum, blocked edits/deletes, hero-only preservation, media-reference capture, and rejected unreleased publication; migration consistency check reports no changes. No production rollback endpoint exists yet (task 023).

## 022 — Add publish diagnostics and migration diff to admin

**Read:** 02-contracts-and-admin.md Drafts and publishing; 04-design-and-media.md.

**Write scope:** Admin preview/publish diagnostics and API response mapping.

**Work:** Show section mappings, missing assets/capabilities, route changes and unsupported versions before experience publish. Offer desktop/mobile signed preview. Do not silently delete unmapped sections or accept a cosmetic success toast as completion.

**Acceptance gate:** Invalid configuration cannot publish; saving remains possible as draft where allowed; existing JSX/source hash remains unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Backend site-builder responses now include a live-vs-draft field/route/section-ID diff plus publication blockers for unreleased experience versions, invalid layout/hero, and unresolved or disallowed media. Route diffs include enabled generated feature paths and authored pages, while section mapping compares authored pages only; a regression covers a feature `public_path` override. The diagnostic inventory includes disabled public features and flags configured routes that lack the relevant public capability without treating unrelated optional modules as blockers. Admin Settings renders the diff, capability inventory, blockers, explicit acknowledgement when a type publish also publishes other site settings, and responsive 390px/desktop signed-preview modes. The route-diagnostic, unreleased-Law and snapshot-restore regression tests pass together. Admin typecheck/lint/build pass. Authenticated visual and signed-preview embedding checks remain outstanding; do not claim release approval.

## 023 — Add scoped configuration rollback tooling

**Read:** 01-migration.md Rollback; 05-verification-and-operations.md Recovery.

**Write scope:** Backend restoration service/management command and tests.

**Work:** Restore an explicitly selected tenant snapshot with validation, dry-run diff, audit and hostname cache invalidation. Keep database/media backups separate. Never operate on a real tenant automatically.

**Acceptance gate:** Disposable tenant restore recovers prior experience/layout/hero and public revision behavior; wrong-tenant/unsupported snapshots reject.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added `restore_site_snapshot`, defaulting to a non-mutating diff and requiring explicit `--apply`, the exact tenant-key confirmation, a fresh expected manifest version and an active staff actor. It rejects cross-tenant, checksum/schema-invalid, unsupported-experience, invalid-layout/hero and missing/inactive-media snapshots. A restore changes live public-site config only, preserves drafts, creates a new immutable snapshot revision, writes a `DeploymentLog` audit and relies on the tenant save signal to schedule cache invalidation. Focused Django rehearsal passes: revision 1 dry-run did not mutate the site; wrong-tenant confirmation and stale manifest version were rejected; the explicit restore returned live SEO to revision 1, preserved the current draft, created revision 3, recorded the actor/audit and advanced manifest version. Migration 0016 is applied to the local development DB. Cache revalidation from test callbacks returned HTTP 401, so real host cache revalidation remains unverified. This restores configuration only, not data rows or media binaries.

## 024 — Verify the foundation before bespoke sites

**Read:** 05-verification-and-operations.md Release evidence matrix; 03-hero-sandbox-and-sdk.md Acceptance.

**Write scope:** Integration tests/fixtures and evidence only unless fixing a directly demonstrated regression.

**Work:** Exercise legacy, alternate test shell, authoring, SDK, media, draft/live and rollback together. Compare actual source and build artifact. List outside-sandbox commands for local integration.

**Acceptance gate:** Required backend/consumer/admin checks plus locally captured browser evidence pass; do not start School with a known foundation break.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** The explicit backend test suite across base, users, CMS, public-resource contracts, tenants and experience catalogue passed (158 tests); `makemigrations --check --dry-run` reports no changes. Consumer regression tests, mock-mode checks, TypeScript and production build pass. Admin TypeScript, ESLint and production build pass. `git diff --check` passes in all three nested repositories. Prior signed-preview browser evidence covers the fictional Law draft at 390/768/1440px, dynamic hero readiness/height, SDK public reads, form-consent enforcement, safe failures and no horizontal overflow. Cache invalidation was exercised end-to-end against an isolated temporary Consumer production server with the backend's runtime secret held only in process memory; it returned success. Root `local:consumer` now obtains that value from the running backend rather than using a hard-coded secret; the already-running Consumer server predates this change and was not restarted. Authenticated Admin editor visual/runtime evidence and a combined UI-to-publication rehearsal are still outstanding; keep the goal active and do not claim full foundation acceptance.

## 025 — Extend school programme and curriculum data

**Read:** experiences/school.md.

**Write scope:** Backend admissions/programme models, public serializers and additive migrations/tests.

**Work:** Implement programme type, entry requirements, award/duration, application dates, ordered curriculum/subjects and canonical media. Expose only approved public fields, with locale handling from the actual contract.

**Acceptance gate:** Programme list/detail works for school and technical-institute fixtures; disabled/private data and cross-tenant media reject.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added normalized, tenant-database curriculum stage/subject tables; programme type, locale and competencies fields; bounded nested create/reorder/partial-update validation; canonical media selection/rights checks; and an explicit public DTO that omits operational capacity/status/visibility and legacy JSON. School-stage and technical pre-diploma fixtures cover ordered nested subjects, cross-tenant/foreign-ID rejection, disabled programs, rights-restricted media, locale/date validation and private-field exclusion. A follow-up found and fixed partial-update validation gaps: pass marks are now compared with stored maximum marks, and semester-only changes retain/validate the stored year. Full backend suite passes (156 tests), migration consistency reports no model drift, and the synthetic `everest-valley-local` DB was migrated explicitly through CMS 0037 after confirming it held three demo programs and no legacy curriculum payloads. Local public list/detail endpoints return the three published School programs with approved media and no private fields; these existing demo rows have no normalized curriculum yet. Admin structured editing and visual acceptance belong to later chunks; no experience activation is claimed.

## 026 — Add public school notices and publications

**Read:** experiences/school.md.

**Write scope:** Backend public notice/publication resources, schemas and focused tests.

**Work:** Create publish/expiry/category/pin/locale rules and approved attachment media references. Keep document_management documents private; do not expose internal documents as a shortcut.

**Acceptance gate:** Expired/draft/private/other-tenant records and attachments are absent; public ordering and detail lookup are deterministic.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added tenant-scoped school notices and publication resources with explicit public DTOs, ordered/pinned notice feeds, locale/category/expiry fields, canonical media-library attachments, strict active/document/image and rights-clear checks, and publication downloads backed only by document media. Notice/publication public responses are non-stale so a revoked right or expiry cannot remain in the normal CDN/browser cache window. The public capability catalogue now maps `/notices` to the notice resource and `/publications` to the publication resource. The pre-existing generic `Documents` resource has no public-read grant and is explicitly denied to anonymous requests regardless of its `access_level`; this avoids using that field as a public safety boundary. Regression coverage includes expired list/detail exclusion, drafts, missing/foreign media, unknown/restricted rights, wrong asset kind, private-field exclusion, stable order and cache headers. CMS migration 0038 was applied only to the synthetic `everest-valley-local` tenant DB; its new notice/publication endpoints return 200 and internal `/documents/` returns 404. Full backend suite passes (158 tests). The local School demo still has no authored notice/publication records, and Admin editors, consumer templates/download interaction and visual review remain for later chunks.

## 027 — Build programme and curriculum editing

**Read:** experiences/school.md.

**Write scope:** Admin school programme fields and ordered curriculum/media controls.

**Work:** Use the new contracts, clear field labels, ordered subject editing and scoped media picker. Preserve validation and draft/public distinction. Avoid raw JSON as the primary editor.

**Acceptance gate:** A programme and its curriculum can be edited without source changes; reorder/validation/long labels work.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Admin now has a structured programme/curriculum editor (`bilzing-cms-admin/components/module-editor/program-curriculum-editor.tsx`) with ordered stages/years/semesters/subjects, add/remove/reorder controls, validation and the canonical media picker; `ordered_curriculum` is a distinct field contract rather than the generic JSON editing path. Admin TypeScript, ESLint and production build passed after these changes. No authenticated Admin session was available to verify save/reload/reorder against the live editor, and the local demo still has no normalized curriculum rows. Keep this task open until the actual authoring workflow is exercised.

## 028 — Build school notice/publication editing

**Read:** experiences/school.md.

**Write scope:** Admin notice/publication editors and attachment controls.

**Work:** Expose schedule/expiry/pinning, locale and attachment rights/visibility. Show actual publication state and useful preview. Reject private document or wrong-tenant asset references.

**Acceptance gate:** Create/edit/schedule/expire workflows work with fixtures and are verified live before acceptance.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Admin notice/publication forms use the canonical ID-based media picker for the new `media_asset_list` field, distinct from legacy URL-gallery `media_list`; document attachments are limited to document media and cleared rights, and notice image attachments use image media. Edit state is reconstructed from saved attachment IDs. Existing fields expose publication/visibility/schedule/expiry/pinning/locale. Focused backend public-contract tests pass (9 tests); Admin typecheck, lint and production build passed. The local public notice/publication endpoints return empty collections, and I could not exercise authenticated Admin create/edit/schedule/publish in the locked desktop session. Acceptance remains open pending live workflow evidence.

## 029 — Build the School shell and homepage composition

**Read:** experiences/school.md; 04-design-and-media.md.

**Write scope:** Consumer experiences/school shell/home styles, adapters and fixtures.

**Work:** Create purposeful school identity/contact/nav/footer, campus-oriented home rhythm, programme entries, notices and admissions band around the retained sandbox hero. Use authored data and semantic media slots; no generic card grid.

**Acceptance gate:** 390/768/1440 views demonstrate school-specific structure, usable navigation and correct skeletal states; record subjective art direction as pending release review; do not block code progress on a human reply.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added experience-scoped School shell/home components and typography/layout rules in `src/experiences/school/{shell,data,home,school.css}`, retaining the per-tenant sandbox hero. The first live browser pass exposed a legacy `.school-programme` selector collision that narrowed homepage photos to 72px; the home card classes are now namespaced. School authored sections keep their stored order; matching authored programme titles, existing CTA destinations and already-used canonical media are not duplicated by optional dynamic blocks. The principal block is omitted when its only candidate portrait is the same campus photo already used by the hero; the local notices/publications collections are empty. School standalone photos now use a bounded 16:9 desktop treatment and 4:3 mobile treatment. Playwright checked the real local tenant at 390/768/1440px: all widths equal `scrollWidth`, all page `<img>`s loaded, zero `.media-error` states, and the desktop school photos are each 1120×630px (mobile: 370×278px). Consumer `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` pass. The working render is substantially improved but still needs broader page-by-page and authenticated editor review; no human art-direction or task acceptance is claimed.

## 030 — Build School About and Principal pages

**Read:** experiences/school.md.

**Write scope:** Consumer school About/Principal templates and fixtures.

**Work:** Compose a correctly cropped principal portrait with readable message, factual institution story, facilities and approved media. No decorative unrelated image strips or fabricated history.

**Acceptance gate:** Wide/tall/missing portraits, long multilingual text and mobile stacking work; every placement has canonical media identity.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** The School-authored About route keeps its saved section order and is styled within the School shell; its page excerpt is suppressed only when the same normalized copy already exists in an authored section. The default About feature now composes only published profile/location fields and canonical media. Published team-member details become a leadership layout only when their public role identifies a principal/head teacher; images render only when the approved asset alt identifies that person/role as well. Live inspection found the demo Principal record points to the same campus hero asset (`campus-hero.webp`; alt says students walking on campus), so it is now omitted from the Principal portrait slot rather than misrepresented. The real `/about` route returned HTTP 200 at 390/768/1440px with no horizontal overflow, no browser errors, and its one canonical campus image loaded; the real Principal detail route returned HTTP 200 at 390/1440px with the full-width no-portrait layout and no browser errors. Consumer typecheck, lint, regression tests and production build pass. Backend tenant/CMS tests pass (98 tests with `--keepdb`).

**Unresolved:** No correctly identified individual portrait exists in the current demo. Select a genuine cleared Principal portrait through Admin and review save/reload; check the actual bilingual/multilingual record presentation and broader image-rights workflow. Keep this chunk unaccepted until that live authoring and human visual review is completed.

## 031 — Build School programme index and detail

**Read:** experiences/school.md.

**Write scope:** Consumer school programme routes/templates and adapters.

**Work:** Render curriculum, requirements, dates, award and application CTA with distinct index/detail hierarchy. Preserve canonical endpoints and authored-page precedence.

**Acceptance gate:** Deep links, empty curriculum, closed admissions and long tables are usable; no private admissions records appear.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added a School programme index/detail renderer and routed both the authored Admissions section and manifest-backed programme detail pages through canonical public programme data. The index shows application-window state and approved media; details render award/type/duration, requirements, competencies and ordered curriculum subjects, with an honest empty-curriculum state and a keyboard-scrollable table. Closed/upcoming windows do not expose the consumer application form; invalid date-only values are ignored rather than normalized into misleading dates. Local browser verification returned HTTP 200 for `/admissions` and `/admissions/early-years-primary` at 390/768/1440px, with exactly one H1, three published programme entries, the selected programme form anchor, the expected empty curriculum state, no horizontal overflow, and no browser errors or failed requests. Regression tests, TypeScript, lint and production build pass.

**Unresolved:** The live tenant has no curriculum stages/subjects, competencies or application dates. Therefore a populated long-table render and a real closed intake cannot be verified against its public data; pure state tests cover the date boundaries only. Server-side rejection of out-of-window applications is not yet proven and remains in the admissions-workflow scope. Do not mark the programme experience ready or selectable on this evidence alone.

## 032 — Build School notices, publications and downloads

**Read:** experiences/school.md.

**Write scope:** Consumer school listing/detail/download templates.

**Work:** Build useful notice rows, categories, pinned items, publish dates and accessible attachment links. Honor visibility/expiry and preview boundaries. Do not render a PDF-only interface when text summary exists.

**Acceptance gate:** Public download works only for approved attachments; expiry refreshes; missing file/error/loading states and mobile links are tested.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added School notices and publication list/detail compositions for standalone feature routes, authored-page feature append, and typed module sections. Notices support text/category/language filtering, pin/date order and attachment previews; publication downloads require a canonical `file_media_id` matching the public document DTO. Both reject unsafe URL schemes and arbitrary HTTP hosts. Time-sensitive resources bypass the consumer's five-minute fetch cache, preserve the backend's publication/rights/expiry filter, and refresh an open page at the next UTC date boundary. The homepage publication teaser now uses actual file type/size and canonical identity. Authored page precedence remains intact; repeated School page excerpts are suppressed and resource-page spacing is scoped to School.

The real tenant's notice and publication endpoints both returned HTTP 200 with zero current records and `Cache-Control: public, max-age=0, s-maxage=0, must-revalidate`; no tenant content was created or modified. Browser checks at 390/768/1440px returned HTTP 200, one H1, no horizontal overflow, no console errors or failed requests for `/notices` and `/publications`. The notices and authored publications routes show intentional empty states. A follow-up axe-core WCAG 2.1 AA scan across 11 School routes at 390px and 1440px found no serious or critical violations; it caught and closed low-contrast gold labels in the shared kicker, active nav, About eyebrow and programme index. Regression tests cover canonical/mismatched media IDs, unsafe links, expiry/future publication boundaries, pin order, paragraph splitting and time-sensitive cache policy; consumer typecheck, lint and production build pass.

**Unresolved:** The local tenant has no published notices or publications, so live category filtering, pinned rows, approved file opening, expiry refresh with real content, and notice/publication detail routes could not be exercised. Its live manifest currently omits `/notices` from global navigation; source seed configuration opts in, but this task did not alter tenant navigation. Keep this chunk unaccepted until a disposable tenant has approved sample media/content and the actual editor-to-public workflow is verified.

## 033 — Build School staff, gallery and news templates

**Read:** experiences/school.md.

**Write scope:** Consumer school staff/gallery/news adapters and templates.

**Work:** Reuse public team/blog/gallery contracts with school-specific compositions, meaningful image sequence and accessible image viewer. Keep student/private data out. Avoid one repeated card template for all routes.

**Acceptance gate:** Index/detail navigation, long names, mixed image orientations, captions and empty collections work; media rights are respected.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added School-only staff, news and gallery list/detail compositions while reusing the tenant's existing `team-members`, `departments`, `posts`, `gallery-items` and `albums` public contracts. Staff cards/profiles render only explicit public fields (name, role, department, bio and credentials); they never dump generic record facts such as email or phone. A staff portrait now requires a canonical image asset and alt text identifying that person, so the live principal's campus image and the learning lead's laboratory group photo no longer appear as individual portraits. Missing portraits use initials rather than a misleading image. Department names are resolved from the capability-gated public department collection; the filter only appears when real departments exist. The School news archive sorts published items by date and supports title/topic search, category filtering and details. The gallery resolves album names, uses canonical image media only, provides album filtering when there are multiple albums, and opens an accessible native dialog with focusable close/previous/next controls, Escape-to-close and descriptive alt/captions. Non-image gallery media is deliberately not presented as a broken picture. School page rendering also removes the recognized generic “demo page is ready” placeholder, suppresses repeated authored excerpts, hides the runtime-only footer label, and omits the unrelated universal admissions panel from School interior pages.

The active tenant's read-only public APIs returned 2 team members, 0 departments, 3 published news posts, 1 gallery album and 1 gallery image; there are 0 public events. The two staff media relationships are not portraits, all observed image rights metadata is `unknown`, and no editorial/rights data or tenant records were changed. Live browser checks at 390/768/1440px covered `/team`, a non-principal profile, `/gallery`, a gallery detail, authored `/news`, and a news detail: all returned HTTP 200 with one H1, no horizontal overflow, no serious/critical axe-core WCAG 2.1 AA violations, no failed image decodes, no page errors or non-analytics failed requests. Staff navigation reached `/team/arjun-rai`; the gallery dialog opened, had no serious/critical axe findings and closed with Escape; searching three news stories for “design” returned one. Regression tests, typecheck, lint and production build pass.

**Unresolved:** The empty departments collection means department filtering cannot be exercised with this tenant; one album means multi-album filtering cannot be exercised. There are no published events, video playback remains unsupported, and no genuine staff portrait, long-name, populated credential, or rights-cleared media example is available. Public image DTOs report rights `unknown`; the consumer excludes restricted/expired or past-expiry assets but cannot assert permission clearance. A disposable tenant/editor workflow with multiple departments/albums, named portrait media, mixed orientations, approved rights, captions and long text is still required before acceptance.

## 034 — Connect School admissions and contact journeys

**Read:** experiences/school.md.

**Write scope:** Consumer school forms/validation and necessary existing public-create adapters.

**Work:** Bind to manifest-granted public_create_fields, show requirements/consent and honest request state. Keep applicant data private. Add locale-aware labels and useful error recovery.

**Acceptance gate:** An authorized test application/contact reaches only the intended tenant inbox; validation/rate-limit/disabled states are demonstrated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Updated the consumer public form workflow to derive visible fields from the tenant manifest's `public_create_fields`, use the configured English/Nepali locale for standard labels, helper copy, validation, success and retry states, and retain entered values with actionable retry guidance after throttling. The server-side submit proxy now preserves the upstream 429 retry headers and a bounded retry duration. School programme choices now use public programme titles and are limited to published, public, active programmes whose explicitly configured application window is open today. The consumer hides the application form when no eligible programme exists, converts the authored “Submit an application” journey step at render time into a contact-admissions step, and presents one contact fallback without changing tenant-authored data. The backend now independently rejects School applications for missing, unknown, unpublished/private, inactive, future, closed, or undated programmes; the guard is scoped to the `school` experience. The contact manifest does not grant a consent field, so no unsupported consent checkbox or field was fabricated.

Backend focused tests passed against a uniquely named disposable PostgreSQL test database with tenant SQLite files in a temporary directory (2 tests): an open programme application and a contact inquiry are stored privately and remain create-only; closed/future/unscheduled/missing programme applications reject; forged private fields reject. No active tenant database, inbox, or shared Redis was touched. `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` pass in the consumer. Local read-only browser inspection of `/admissions` shows the honest “Ask about admissions” step, one contact action, and published programme dates marked unavailable; `/contact` renders the manifest-approved name/email/phone/message fields and requirement guidance. A prior synthetic 429 browser interception confirmed that the localized wait notice appears while entered values remain in place. No form was submitted to the active tenant.

**Unresolved:** The synthetic backend test proves tenant-scoped private storage, but the authenticated admin inbox view was not exercised. Do not send a real application or contact inquiry without an explicitly authorized disposable tenant and recipient. The active tenant has no published application windows, so the live application-success path cannot be demonstrated. Nepali rendering with a tenant actually configured to `ne`, mobile-width visual inspection after the final copy/layout change, and admin-side error/retry recovery still need evidence. Keep this chunk unaccepted until those checks are completed on a disposable tenant; no experience was activated or deployed.

## 035 — Provide the School dynamic hero starter

**Read:** experiences/school.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** School hero starter/example and semantic binding editor configuration.

**Work:** Build a bespoke campus/people composition consuming site/media/programme/CTA data through the shipped SDK. Starter installation is explicit for a new test tenant only; never overwrite existing JSX.

**Acceptance gate:** Media/title/programme updates flow through preview/publish; loading/failure is useful; mobile text/photo/CTA remain legible.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added `bilzing-cms-admin/lib/school-hero-starter.ts`, an optional JSX starter that reads the tenant name/theme and public home excerpt, configured CTA, named main navigation, approved `school_campus` media placement and capability-gated published admissions programmes through the existing SDK. It displays no fabricated metrics. Programmes with currently open, explicitly dated intakes are distinguished before using application-oriented configured CTA copy; when no window is open, an application-sounding CTA is replaced with the actual contact/admissions menu destination. Empty SDK/media responses produce an in-frame skeleton while loading, a useful campus-photo setup prompt when no approved slot is selected, or the site's own name/content when optional programme data is unavailable. The layout has responsive photo/text/action ordering, uses the chosen placement's alt/caption/focal point, and respects reduced motion.

The internal React editor offers the starter only when the current draft experience is School and has neither JSX nor existing media slots. It shows a new-disposable-test-tenant warning and a confirmation; insertion marks the page draft dirty but does not save or publish. A `school_campus` slot is created with the canonical `hero` preset and a semantic label. The existing Website image placements picker can choose/reframe/alt-text that asset; the backend now displays the slot's bounded label instead of the generic custom-hero label. Existing JSX or other slots make the installer return no change. The live Everest demo was not edited, and no starter was installed or published.

Validation: Admin `npm run typecheck`, `npm run lint` and `npm run build` pass. The backend's isolated `test_tenant_editor_can_draft_preview_and_publish_only_media_placements` passes with the new semantic label, and the backend hero validator accepts the exact School starter JSX. No media was uploaded and no tenant data or live hero was changed.

**Unresolved:** The authenticated admin editor was not opened (the available admin browser session is expired), so the confirmation, iframe data/CTA/media bridge, media replacement refresh and draft-to-publish behavior have not been exercised end-to-end. The new source has not had a human visual review at 390/768/1440 widths with an approved real test image. Perform those checks only on a newly created disposable School tenant; keep this chunk unaccepted until then. Do not expose the installer as an automatic seed or use it on the existing demo.

## 036 — Accept the School experience end to end

**Read:** experiences/school.md; 05-verification-and-operations.md.

**Write scope:** School tests, fixture provisioning and evidence; supported catalogue activation only after passing gates.

**Work:** Configure a new disposable school tenant through admin. Review every enabled page at three widths and complete key journeys. Verify image replacement, rights, notice expiry, bilingual content and saved hero preservation.

**Acceptance gate:** Real local authoring/publish/form/media evidence exists, with subjective design judgment recorded as pending release review; only then mark School implementation ready for the eventual deployment step.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Read-only local browser inspection reconfirmed `/`, `/admissions`, and `/contact` render the current Everest Valley tenant, the admissions page has no eligible dated intake and now offers its single contact fallback, and the contact form exposes only the tenant-approved fields. The existing saved home hero still renders from its original iframe source; it was not replaced, reseeded, or published. Tasks 034–035 backend/consumer/admin checks pass as recorded above.

**Acceptance blocked, not waived:** The available admin tab is at the session-expired login screen, so I cannot create/configure a new disposable School tenant or exercise image replacement, admin inbox visibility, signed preview/publish, rights-cleared sample media, or a real open intake. The existing local tenant has no active application window and its untouched saved homepage hero still shows “Begin your application”; do not claim this CTA has been fixed for existing saved JSX. No tenant was changed. Continue only with isolated source/test work and keep School unaccepted and non-selectable until a fresh authenticated disposable-tenant walkthrough plus human design review is available.

## 037 — Extend public law-firm data safely

**Read:** experiences/law-firm.md.

**Write scope:** Backend public practitioner/service extensions, media relations and tests.

**Work:** Add credentials/jurisdictions/languages and relevant practice relationships without exposing legal cases or confidential clients. Use editorial approval for any public case-study content.

**Acceptance gate:** Public DTOs are explicit, tenant-scoped and truthful; private case/document resource rejection tested.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Existing backend changes already provide structured `TeamMembers` credentials, jurisdictions, languages and canonical `photo_media_id`; the public profile DTO explicitly returns approved public biography/profile fields and approved media while omitting email, phone, availability and other staff-only data. Public practice services include scope, process, preparation, canonical media and related public practitioner slugs. Related profile resolution filters to published/public profiles, and malformed, duplicate or missing practitioner references reject. Private legal case records are not registered as a public resource (`GET /api/v1/cases/` returns 404); internal documents remain outside the public publication contract. The admin field catalogue exposes these DTOs, though the practitioner relationship still appears as JSON and is addressed in Task 038.

Six focused tests pass in an isolated disposable test database: published-only profiles/practitioner links, invalid practitioner relations, canonical/rights-cleared portrait rules, consent-gated private consultation inquiry behavior, and explicit public team/service field contracts. These were existing implementation files, not new code changes in this chunk; no client matter, tenant record or public marketing case study was created.

**Unresolved:** The focused profile test used a single synthetic tenant; although the router assigns a separate tenant database per tenant, a second-tenant lawyer-link leakage test should be added during integration hardening. Authenticated admin authoring, real approved portraits and a local legal site editor/publish flow remain pending. Keep Law unselectable and do not mark this task accepted until the admin/editor path and intended test-tenant isolation are verified.

## 038 — Build law-specific admin authoring

**Read:** experiences/law-firm.md.

**Write scope:** Admin lawyer/practice fields, media controls and validated section settings.

**Work:** Use legal labels, practitioner relationships and canonical portraits; avoid imposing price/duration booking fields on expertise pages. Keep claims and consent editable/accountable.

**Acceptance gate:** A firm can configure its practice areas, practitioners and contact intent without editing JSX or arbitrary JSON.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Source review confirms the Admin adapts `service_catalog` to “Practice areas”, `team_management` to “Lawyers”, `blog` to “Insights”, and `contact_management` to “Consultation requests” only when the draft/live experience is `law_firm`; module enablement remains independent. Law practice forms remove price/duration/capacity fields, render scope/process/preparation as editable string lists, use the canonical service media picker, and replace practitioner JSON with a relation picker backed by the tenant's admin lawyer endpoint. The relationship control labels unpublished lawyers and explicitly notes that drafts/inactive profiles will not appear publicly. Lawyer editing includes editable credentials/jurisdictions/languages and canonical portrait media; contact forms consume the backend's required consent contract rather than inventing consent semantics. Admin typecheck, lint and production build pass after this code review.

**Unresolved:** The authenticated Admin UI is not reachable in the current expired session, so the forms, relationship option loading, media replacement, consent editing and draft/publish side effects were not operated. The checks above are source/build evidence only; do not mark accepted until an authorized test tenant is configured and reviewed. No firm data or settings were changed.

## 039 — Build the Law shell and homepage

**Read:** experiences/law-firm.md; 04-design-and-media.md.

**Write scope:** Consumer experiences/law_firm shell/home/styles/fixtures.

**Work:** Create an editorial trust-led composition and restrained legal identity distinct from School. Use purposeful portraits/office imagery and navigable practice taxonomy around the tenant sandbox hero.

**Acceptance gate:** Without logos, a reviewer can distinguish Law from School; scoped styles do not change School screenshots.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-22, not accepted):** `src/experiences/law_firm/{shell,home,law-firm.css}` now supplies a separate shell and homepage composition around the existing hero renderer. A fictional, local-only Law fixture was viewed at 390/768/1440 px with zero horizontal overflow; desktop/mobile screenshots exposed and then corrected an empty no-portrait layout. Consumer typecheck, tests and build pass. Approved portrait/office imagery, comparison against a live School tenant, and human art-direction approval remain open. Law stays unselectable.

## 040 — Build practice, lawyer and insight templates

**Read:** experiences/law-firm.md.

**Write scope:** Consumer law index/detail/about/insight routes and adapters.

**Work:** Implement expertise detail, practitioner profile and long-form insight layouts; handle jurisdictions, related experts and realistic long copy. Keep authored routes and capability boundaries.

**Acceptance gate:** Deep links, empty relations, absent portraits and multilingual long names work at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-22, not accepted):** `src/experiences/law_firm/{list,detail,about,labels}` provides dedicated practice, lawyer, insight and generated About layouts. Fictional mock index/detail routes returned HTTP 200 at 390/768/1440 px with zero horizontal overflow; one no-image practice-detail gap was corrected after screenshot review. The mock is not a real tenant, long multilingual copy and canonical portrait placements are not yet fully exercised, and authored About, consultation, and live publish flows still need acceptance evidence.

## 041 — Connect law consultation and dynamic hero

**Read:** experiences/law-firm.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Consumer law consultation workflow, hero starter and focused tests.

**Work:** Use an honest consultation-request flow, privacy-safe analytics and explicit consent. Add SDK-driven selected practices/practitioner media to an optional starter without overwriting saved heroes.

**Acceptance gate:** Submission stays private and reaches the right tenant; no claim of representation/confirmed appointment; hero parity tests pass.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** A fictional local Law tenant was exercised through a signed draft preview. Its real consumer-rendered consent form rejected a direct no-consent backend POST with HTTP 400; a synthetic consented request was stored in that tenant DB as a private draft with `consent_recorded=true`, and the UI showed pending/review wording, not confirmed representation. The hero's SDK-driven public practice/lawyer reads returned live local tenant data; the CTA navigated to `/contact`. The rendered consent control and request persistence were checked; prior 76 backend API tests passed. Custom hero remained draft-only; the live site stayed on Legacy and its saved hero hash was unchanged. No authenticated Admin UI preview, live publish, analytics privacy audit, approved canonical portrait or human visual approval has been completed. Law remains unselectable; do not claim 041 accepted from this evidence.

## 042 — Accept Law and prove experience isolation

**Read:** experiences/law-firm.md; 05-verification-and-operations.md.

**Write scope:** Cross-experience tests, evidence and supported catalogue checks.

**Work:** Review School/Law/legacy in one consumer build; compare bundles, style isolation, navigation and primary journeys. Run regression after a deliberate scoped style change and restore only that task-owned change.

**Acceptance gate:** Automated visual/DOM checks and actual local integration evidence for both types; no cross-imported business shell or hidden shared global styling.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Consumer `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` pass, including the fixture-based Law experience and local/mock isolation assertions. Source review confirms `site-page-renderers.tsx` selects the Law shell only from validated `experience.id`, with explicit School/Law code boundaries; Law styling is rooted under `.site-experience-law_firm` and School styling under `.site-experience-school`. Existing Law mock previews at 390/768/1440px and School page checks at mobile/desktop are documented in earlier task evidence, but are separate fixture/live surfaces rather than a side-by-side comparison of all three types in one actual tenant build.

**Unresolved:** No new live Law/School/Legacy visual comparison or deliberate style-change regression was performed in this chunk. School remains unaccepted because the authenticated disposable-tenant gate is blocked, and Law's earlier preview used a fictional tenant without approved portraits. No type was activated. Keep this task unaccepted until the combined local rendering, actual domain/manifest routing, three-width comparison, and human art-direction review are complete.

## 043 — Clinic: public data and media contracts

**Read:** experiences/clinic.md; 02-contracts-and-admin.md; 04-design-and-media.md.

**Write scope:** Backend relevant resource models/serializers/migrations and focused tests only.

**Work:** Inspect current contracts first; implement only missing specialties, clinician credentials/location relations, preparation copy and canonical photos. Add explicit public-field, status and cross-tenant tests. Backfill matching tenant assets by safe ID/dry-run; unresolved URLs remain reported, never guessed or fetched arbitrarily.

**Acceptance gate:** Existing clients remain compatible; private/draft/wrong-tenant records reject. Required DTO fixtures unblock authoring; no experience is activated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

**Working evidence (2026-09-23, not accepted):** Added structured clinician specialties and tenant-location slugs, a public clinician DTO that omits private contact and draft/inactive locations, image approval checks, explicit Clinic location operational status, and additive migration `0039_clinic_clinician_profile_fields`. The backend-wide 166-test run, migration drift check, and focused public DTO checks passed on unique disposable test databases. The test checks an unknown relation slug, but a second independently provisioned tenant and real wrong-tenant asset rejection are not yet demonstrated. No existing asset URL was guessed or backfilled; live Admin authoring, browser image replacement, and human review remain open. Clinic is not selectable.

## 044 — Clinic: admin authoring

**Read:** experiences/clinic.md; 02-contracts-and-admin.md.

**Write scope:** Admin type-specific resource/section editors and fixtures only.

**Work:** Build usable fields/relations for the preceding DTOs, semantic media slots and preview diagnostics. Read this type's plan for exact fields. Preserve module/experience separation and editability of authentic copy; no raw JSON or URL entry as the normal path.

**Acceptance gate:** A test editor can supply every required template field/media binding; invalid/empty/disabled states are explained; no publish side effect.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 045 — Clinic: shell, home and hero

**Read:** experiences/clinic.md; 04-design-and-media.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Only this consumer experience's shell/home/adapters/styles/fixtures and reviewed registry entry.

**Work:** Implement a calm care-led shell with prominent clinician/service navigation and readable locations. Build an optional bespoke SDK hero starter from configured bindings, with loading/fallback, without replacing tenant JSX. Use the type's real content/media and scoped styles. Do not import another business's shell.

**Acceptance gate:** Capture 390/768/1440 compositions and test loading states; record subjective aesthetics as pending release review; image intent is clear; School/Law/legacy remain unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 046 — Clinic: interior page templates

**Read:** experiences/clinic.md.

**Write scope:** Only this experience's route adapters, page templates and focused fixtures/tests.

**Work:** Implement service, clinician, department and location index/detail pages. Follow the source plan's complete page inventory, authored-route precedence and declared capabilities. Use list and detail compositions appropriate to this type, with intentional no-image layouts, errors and empty states.

**Acceptance gate:** Every enabled route/deep link and image placement works with real DTO fixtures; no dead navigation; long/missing content works at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 047 — Clinic: primary journey and acceptance

**Read:** experiences/clinic.md; 05-verification-and-operations.md.

**Write scope:** This experience's public form integration/tests/evidence; catalogue readiness only after review.

**Work:** Complete appointment requests with pending state, not invented real-time availability; never expose patients. Configure a disposable tenant through admin and exercise media replacement, preview/publish, hero and all pages. Add regression against prior experiences. Report optional/unimplemented integrations honestly.

**Acceptance gate:** Real local request storage/visibility and automated layout checks required; subjective visual judgment stays pending release review. Unit/mock success alone cannot mark this type shipped; no actual deployment in this chunk.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 048 — Dental practice: public data and media contracts

**Read:** experiences/dentist.md; 02-contracts-and-admin.md; 04-design-and-media.md.

**Write scope:** Backend relevant resource models/serializers/migrations and focused tests only.

**Work:** Inspect current contracts first; implement only missing structured treatment content, clinician qualifications, approved reviews, canonical media and honestly labelled estimated fees. Add explicit public-field, status and cross-tenant tests. Backfill matching tenant assets by safe ID/dry-run; unresolved URLs remain reported, never guessed or fetched arbitrarily.

**Acceptance gate:** Existing clients remain compatible; private/draft/wrong-tenant records reject. Required DTO fixtures unblock authoring; no experience is activated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 049 — Dental practice: admin authoring

**Read:** experiences/dentist.md; 02-contracts-and-admin.md.

**Write scope:** Admin type-specific resource/section editors and fixtures only.

**Work:** Build usable fields/relations for the preceding DTOs, semantic media slots and preview diagnostics. Read this type's plan for exact fields. Preserve module/experience separation and editability of authentic copy; no raw JSON or URL entry as the normal path.

**Acceptance gate:** A test editor can supply every required template field/media binding; invalid/empty/disabled states are explained; no publish side effect.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 050 — Dental practice: shell, home and hero

**Read:** experiences/dentist.md; 04-design-and-media.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Only this consumer experience's shell/home/adapters/styles/fixtures and reviewed registry entry.

**Work:** Implement a reassuring treatment/first-visit composition with genuine team and facility photography. Build an optional bespoke SDK hero starter from configured bindings, with loading/fallback, without replacing tenant JSX. Use the type's real content/media and scoped styles. Do not import another business's shell.

**Acceptance gate:** Capture 390/768/1440 compositions and test loading states; record subjective aesthetics as pending release review; image intent is clear; School/Law/legacy remain unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 051 — Dental practice: interior page templates

**Read:** experiences/dentist.md.

**Write scope:** Only this experience's route adapters, page templates and focused fixtures/tests.

**Work:** Implement treatment detail, clinician, first-visit, approved review and gallery pages. Follow the source plan's complete page inventory, authored-route precedence and declared capabilities. Use list and detail compositions appropriate to this type, with intentional no-image layouts, errors and empty states.

**Acceptance gate:** Every enabled route/deep link and image placement works with real DTO fixtures; no dead navigation; long/missing content works at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 052 — Dental practice: primary journey and acceptance

**Read:** experiences/dentist.md; 05-verification-and-operations.md.

**Write scope:** This experience's public form integration/tests/evidence; catalogue readiness only after review.

**Work:** Complete appointment requests with clear next steps and consent; no guaranteed clinical outcomes or private patient records. Configure a disposable tenant through admin and exercise media replacement, preview/publish, hero and all pages. Add regression against prior experiences. Report optional/unimplemented integrations honestly.

**Acceptance gate:** Real local request storage/visibility and automated layout checks required; subjective visual judgment stays pending release review. Unit/mock success alone cannot mark this type shipped; no actual deployment in this chunk.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 053 — Hotel: public data and media contracts

**Read:** experiences/hotel.md; 02-contracts-and-admin.md; 04-design-and-media.md.

**Write scope:** Backend relevant resource models/serializers/migrations and focused tests only.

**Work:** Inspect current contracts first; implement only missing room amenities/occupancy/rates, canonical room/gallery media and truthful availability boundaries. Add explicit public-field, status and cross-tenant tests. Backfill matching tenant assets by safe ID/dry-run; unresolved URLs remain reported, never guessed or fetched arbitrarily.

**Acceptance gate:** Existing clients remain compatible; private/draft/wrong-tenant records reject. Required DTO fixtures unblock authoring; no experience is activated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 054 — Hotel: admin authoring

**Read:** experiences/hotel.md; 02-contracts-and-admin.md.

**Write scope:** Admin type-specific resource/section editors and fixtures only.

**Work:** Build usable fields/relations for the preceding DTOs, semantic media slots and preview diagnostics. Read this type's plan for exact fields. Preserve module/experience separation and editability of authentic copy; no raw JSON or URL entry as the normal path.

**Acceptance gate:** A test editor can supply every required template field/media binding; invalid/empty/disabled states are explained; no publish side effect.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 055 — Hotel: shell, home and hero

**Read:** experiences/hotel.md; 04-design-and-media.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Only this consumer experience's shell/home/adapters/styles/fixtures and reviewed registry entry.

**Work:** Implement an immersive but usable stay-led shell with room selection and location context. Build an optional bespoke SDK hero starter from configured bindings, with loading/fallback, without replacing tenant JSX. Use the type's real content/media and scoped styles. Do not import another business's shell.

**Acceptance gate:** Capture 390/768/1440 compositions and test loading states; record subjective aesthetics as pending release review; image intent is clear; School/Law/legacy remain unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 056 — Hotel: interior page templates

**Read:** experiences/hotel.md.

**Write scope:** Only this experience's route adapters, page templates and focused fixtures/tests.

**Work:** Implement room index/detail, amenities, dining, gallery and location pages. Follow the source plan's complete page inventory, authored-route precedence and declared capabilities. Use list and detail compositions appropriate to this type, with intentional no-image layouts, errors and empty states.

**Acceptance gate:** Every enabled route/deep link and image placement works with real DTO fixtures; no dead navigation; long/missing content works at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 057 — Hotel: primary journey and acceptance

**Read:** experiences/hotel.md; 05-verification-and-operations.md.

**Write scope:** This experience's public form integration/tests/evidence; catalogue readiness only after review.

**Work:** Complete stay inquiries/booking requests with dates and guest count; no confirmed inventory/payment claims without implemented server workflows. Configure a disposable tenant through admin and exercise media replacement, preview/publish, hero and all pages. Add regression against prior experiences. Report optional/unimplemented integrations honestly.

**Acceptance gate:** Real local request storage/visibility and automated layout checks required; subjective visual judgment stays pending release review. Unit/mock success alone cannot mark this type shipped; no actual deployment in this chunk.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 058 — Restaurant: public data and media contracts

**Read:** experiences/restaurant.md; 02-contracts-and-admin.md; 04-design-and-media.md.

**Write scope:** Backend relevant resource models/serializers/migrations and focused tests only.

**Work:** Inspect current contracts first; implement only missing menu categories/options, dietary/allergen fields, price/currency, hours, sold-out state and canonical dish media. Add explicit public-field, status and cross-tenant tests. Backfill matching tenant assets by safe ID/dry-run; unresolved URLs remain reported, never guessed or fetched arbitrarily.

**Acceptance gate:** Existing clients remain compatible; private/draft/wrong-tenant records reject. Required DTO fixtures unblock authoring; no experience is activated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 059 — Restaurant: admin authoring

**Read:** experiences/restaurant.md; 02-contracts-and-admin.md.

**Write scope:** Admin type-specific resource/section editors and fixtures only.

**Work:** Build usable fields/relations for the preceding DTOs, semantic media slots and preview diagnostics. Read this type's plan for exact fields. Preserve module/experience separation and editability of authentic copy; no raw JSON or URL entry as the normal path.

**Acceptance gate:** A test editor can supply every required template field/media binding; invalid/empty/disabled states are explained; no publish side effect.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 060 — Restaurant: shell, home and hero

**Read:** experiences/restaurant.md; 04-design-and-media.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Only this consumer experience's shell/home/adapters/styles/fixtures and reviewed registry entry.

**Work:** Implement a food-led shell with fast mobile menu access and visit/contact controls. Build an optional bespoke SDK hero starter from configured bindings, with loading/fallback, without replacing tenant JSX. Use the type's real content/media and scoped styles. Do not import another business's shell.

**Acceptance gate:** Capture 390/768/1440 compositions and test loading states; record subjective aesthetics as pending release review; image intent is clear; School/Law/legacy remain unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 061 — Restaurant: interior page templates

**Read:** experiences/restaurant.md.

**Write scope:** Only this experience's route adapters, page templates and focused fixtures/tests.

**Work:** Implement mobile menu, dish/category, visit, story and gallery pages. Follow the source plan's complete page inventory, authored-route precedence and declared capabilities. Use list and detail compositions appropriate to this type, with intentional no-image layouts, errors and empty states.

**Acceptance gate:** Every enabled route/deep link and image placement works with real DTO fixtures; no dead navigation; long/missing content works at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 062 — Restaurant: primary journey and acceptance

**Read:** experiences/restaurant.md; 05-verification-and-operations.md.

**Write scope:** This experience's public form integration/tests/evidence; catalogue readiness only after review.

**Work:** Complete reservation requests; ordering only to its existing verified request level, validating options/totals/server sold-out state. Configure a disposable tenant through admin and exercise media replacement, preview/publish, hero and all pages. Add regression against prior experiences. Report optional/unimplemented integrations honestly.

**Acceptance gate:** Real local request storage/visibility and automated layout checks required; subjective visual judgment stays pending release review. Unit/mock success alone cannot mark this type shipped; no actual deployment in this chunk.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 063 — Retail: public data and media contracts

**Read:** experiences/retail.md; 02-contracts-and-admin.md; 04-design-and-media.md.

**Write scope:** Backend relevant resource models/serializers/migrations and focused tests only.

**Work:** Inspect current contracts first; implement only missing product/variant/category public DTOs, canonical image galleries, price/currency and server stock validation. Add explicit public-field, status and cross-tenant tests. Backfill matching tenant assets by safe ID/dry-run; unresolved URLs remain reported, never guessed or fetched arbitrarily.

**Acceptance gate:** Existing clients remain compatible; private/draft/wrong-tenant records reject. Required DTO fixtures unblock authoring; no experience is activated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 064 — Retail: admin authoring

**Read:** experiences/retail.md; 02-contracts-and-admin.md.

**Write scope:** Admin type-specific resource/section editors and fixtures only.

**Work:** Build usable fields/relations for the preceding DTOs, semantic media slots and preview diagnostics. Read this type's plan for exact fields. Preserve module/experience separation and editability of authentic copy; no raw JSON or URL entry as the normal path.

**Acceptance gate:** A test editor can supply every required template field/media binding; invalid/empty/disabled states are explained; no publish side effect.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 065 — Retail: shell, home and hero

**Read:** experiences/retail.md; 04-design-and-media.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Only this consumer experience's shell/home/adapters/styles/fixtures and reviewed registry entry.

**Work:** Implement a discovery-led storefront with useful search/filter/cart entry points. Build an optional bespoke SDK hero starter from configured bindings, with loading/fallback, without replacing tenant JSX. Use the type's real content/media and scoped styles. Do not import another business's shell.

**Acceptance gate:** Capture 390/768/1440 compositions and test loading states; record subjective aesthetics as pending release review; image intent is clear; School/Law/legacy remain unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 066 — Retail: interior page templates

**Read:** experiences/retail.md.

**Write scope:** Only this experience's route adapters, page templates and focused fixtures/tests.

**Work:** Implement category/search results and detailed product/variant/gallery pages. Follow the source plan's complete page inventory, authored-route precedence and declared capabilities. Use list and detail compositions appropriate to this type, with intentional no-image layouts, errors and empty states.

**Acceptance gate:** Every enabled route/deep link and image placement works with real DTO fixtures; no dead navigation; long/missing content works at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 067 — Retail: primary journey and acceptance

**Read:** experiences/retail.md; 05-verification-and-operations.md.

**Write scope:** This experience's public form integration/tests/evidence; catalogue readiness only after review.

**Work:** Complete actual supported cart/order request workflow; do not claim captured payment or available stock from client-only state. Configure a disposable tenant through admin and exercise media replacement, preview/publish, hero and all pages. Add regression against prior experiences. Report optional/unimplemented integrations honestly.

**Acceptance gate:** Real local request storage/visibility and automated layout checks required; subjective visual judgment stays pending release review. Unit/mock success alone cannot mark this type shipped; no actual deployment in this chunk.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 068 — Appointment-based services: public data and media contracts

**Read:** experiences/services.md; 02-contracts-and-admin.md; 04-design-and-media.md.

**Write scope:** Backend relevant resource models/serializers/migrations and focused tests only.

**Work:** Inspect current contracts first; implement only missing service/provider/location/schedule public DTOs, preparation, prices and canonical media. Add explicit public-field, status and cross-tenant tests. Backfill matching tenant assets by safe ID/dry-run; unresolved URLs remain reported, never guessed or fetched arbitrarily.

**Acceptance gate:** Existing clients remain compatible; private/draft/wrong-tenant records reject. Required DTO fixtures unblock authoring; no experience is activated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 069 — Appointment-based services: admin authoring

**Read:** experiences/services.md; 02-contracts-and-admin.md.

**Write scope:** Admin type-specific resource/section editors and fixtures only.

**Work:** Build usable fields/relations for the preceding DTOs, semantic media slots and preview diagnostics. Read this type's plan for exact fields. Preserve module/experience separation and editability of authentic copy; no raw JSON or URL entry as the normal path.

**Acceptance gate:** A test editor can supply every required template field/media binding; invalid/empty/disabled states are explained; no publish side effect.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 070 — Appointment-based services: shell, home and hero

**Read:** experiences/services.md; 04-design-and-media.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Only this consumer experience's shell/home/adapters/styles/fixtures and reviewed registry entry.

**Work:** Implement a service-choice shell oriented around outcome, provider and next available request step. Build an optional bespoke SDK hero starter from configured bindings, with loading/fallback, without replacing tenant JSX. Use the type's real content/media and scoped styles. Do not import another business's shell.

**Acceptance gate:** Capture 390/768/1440 compositions and test loading states; record subjective aesthetics as pending release review; image intent is clear; School/Law/legacy remain unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 071 — Appointment-based services: interior page templates

**Read:** experiences/services.md.

**Write scope:** Only this experience's route adapters, page templates and focused fixtures/tests.

**Work:** Implement service index/detail, providers, location and preparation pages. Follow the source plan's complete page inventory, authored-route precedence and declared capabilities. Use list and detail compositions appropriate to this type, with intentional no-image layouts, errors and empty states.

**Acceptance gate:** Every enabled route/deep link and image placement works with real DTO fixtures; no dead navigation; long/missing content works at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 072 — Appointment-based services: primary journey and acceptance

**Read:** experiences/services.md; 05-verification-and-operations.md.

**Write scope:** This experience's public form integration/tests/evidence; catalogue readiness only after review.

**Work:** Complete tenant-bound booking request, duration/provider validation and honest pending state; no false guaranteed timeslots. Configure a disposable tenant through admin and exercise media replacement, preview/publish, hero and all pages. Add regression against prior experiences. Report optional/unimplemented integrations honestly.

**Acceptance gate:** Real local request storage/visibility and automated layout checks required; subjective visual judgment stays pending release review. Unit/mock success alone cannot mark this type shipped; no actual deployment in this chunk.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 073 — Real estate: public data and media contracts

**Read:** experiences/real-estate.md; 02-contracts-and-admin.md; 04-design-and-media.md.

**Write scope:** Backend relevant resource models/serializers/migrations and focused tests only.

**Work:** Inspect current contracts first; implement only missing public property fields/status/location/privacy controls, canonical gallery/floorplan media and inquiry linkage. Add explicit public-field, status and cross-tenant tests. Backfill matching tenant assets by safe ID/dry-run; unresolved URLs remain reported, never guessed or fetched arbitrarily.

**Acceptance gate:** Existing clients remain compatible; private/draft/wrong-tenant records reject. Required DTO fixtures unblock authoring; no experience is activated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 074 — Real estate: admin authoring

**Read:** experiences/real-estate.md; 02-contracts-and-admin.md.

**Write scope:** Admin type-specific resource/section editors and fixtures only.

**Work:** Build usable fields/relations for the preceding DTOs, semantic media slots and preview diagnostics. Read this type's plan for exact fields. Preserve module/experience separation and editability of authentic copy; no raw JSON or URL entry as the normal path.

**Acceptance gate:** A test editor can supply every required template field/media binding; invalid/empty/disabled states are explained; no publish side effect.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 075 — Real estate: shell, home and hero

**Read:** experiences/real-estate.md; 04-design-and-media.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Only this consumer experience's shell/home/adapters/styles/fixtures and reviewed registry entry.

**Work:** Implement a property-discovery shell with useful filters, photography and visible sale/rent context. Build an optional bespoke SDK hero starter from configured bindings, with loading/fallback, without replacing tenant JSX. Use the type's real content/media and scoped styles. Do not import another business's shell.

**Acceptance gate:** Capture 390/768/1440 compositions and test loading states; record subjective aesthetics as pending release review; image intent is clear; School/Law/legacy remain unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 076 — Real estate: interior page templates

**Read:** experiences/real-estate.md.

**Write scope:** Only this experience's route adapters, page templates and focused fixtures/tests.

**Work:** Implement search/listing detail, agent, area and floorplan/gallery pages. Follow the source plan's complete page inventory, authored-route precedence and declared capabilities. Use list and detail compositions appropriate to this type, with intentional no-image layouts, errors and empty states.

**Acceptance gate:** Every enabled route/deep link and image placement works with real DTO fixtures; no dead navigation; long/missing content works at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 077 — Real estate: primary journey and acceptance

**Read:** experiences/real-estate.md; 05-verification-and-operations.md.

**Write scope:** This experience's public form integration/tests/evidence; catalogue readiness only after review.

**Work:** Complete property-bound viewing inquiries; respect hidden addresses, private seller data and changed listing status. Configure a disposable tenant through admin and exercise media replacement, preview/publish, hero and all pages. Add regression against prior experiences. Report optional/unimplemented integrations honestly.

**Acceptance gate:** Real local request storage/visibility and automated layout checks required; subjective visual judgment stays pending release review. Unit/mock success alone cannot mark this type shipped; no actual deployment in this chunk.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 078 — Portfolio / studio: public data and media contracts

**Read:** experiences/portfolio.md; 02-contracts-and-admin.md; 04-design-and-media.md.

**Write scope:** Backend relevant resource models/serializers/migrations and focused tests only.

**Work:** Inspect current contracts first; implement only missing public project metadata, client/role/credits where approved, ordered narrative blocks and canonical image/video references. Add explicit public-field, status and cross-tenant tests. Backfill matching tenant assets by safe ID/dry-run; unresolved URLs remain reported, never guessed or fetched arbitrarily.

**Acceptance gate:** Existing clients remain compatible; private/draft/wrong-tenant records reject. Required DTO fixtures unblock authoring; no experience is activated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 079 — Portfolio / studio: admin authoring

**Read:** experiences/portfolio.md; 02-contracts-and-admin.md.

**Write scope:** Admin type-specific resource/section editors and fixtures only.

**Work:** Build usable fields/relations for the preceding DTOs, semantic media slots and preview diagnostics. Read this type's plan for exact fields. Preserve module/experience separation and editability of authentic copy; no raw JSON or URL entry as the normal path.

**Acceptance gate:** A test editor can supply every required template field/media binding; invalid/empty/disabled states are explained; no publish side effect.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 080 — Portfolio / studio: shell, home and hero

**Read:** experiences/portfolio.md; 04-design-and-media.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Only this consumer experience's shell/home/adapters/styles/fixtures and reviewed registry entry.

**Work:** Implement a work-first shell with distinctive typography, image sequencing and accessible motion. Build an optional bespoke SDK hero starter from configured bindings, with loading/fallback, without replacing tenant JSX. Use the type's real content/media and scoped styles. Do not import another business's shell.

**Acceptance gate:** Capture 390/768/1440 compositions and test loading states; record subjective aesthetics as pending release review; image intent is clear; School/Law/legacy remain unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 081 — Portfolio / studio: interior page templates

**Read:** experiences/portfolio.md.

**Write scope:** Only this experience's route adapters, page templates and focused fixtures/tests.

**Work:** Implement work index, full narrative project detail, studio/about and contact pages. Follow the source plan's complete page inventory, authored-route precedence and declared capabilities. Use list and detail compositions appropriate to this type, with intentional no-image layouts, errors and empty states.

**Acceptance gate:** Every enabled route/deep link and image placement works with real DTO fixtures; no dead navigation; long/missing content works at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 082 — Portfolio / studio: primary journey and acceptance

**Read:** experiences/portfolio.md; 05-verification-and-operations.md.

**Write scope:** This experience's public form integration/tests/evidence; catalogue readiness only after review.

**Work:** Complete qualified project inquiry and SDK-selected featured work; no invented client outcomes or unsupported video behavior. Configure a disposable tenant through admin and exercise media replacement, preview/publish, hero and all pages. Add regression against prior experiences. Report optional/unimplemented integrations honestly.

**Acceptance gate:** Real local request storage/visibility and automated layout checks required; subjective visual judgment stays pending release review. Unit/mock success alone cannot mark this type shipped; no actual deployment in this chunk.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 083 — General business: public data and media contracts

**Read:** experiences/general-business.md; 02-contracts-and-admin.md; 04-design-and-media.md.

**Write scope:** Backend relevant resource models/serializers/migrations and focused tests only.

**Work:** Inspect current contracts first; implement only missing public offer/team/project/location/FAQ DTO gaps and canonical image placements; quote inquiry distinct from internal quotations. Add explicit public-field, status and cross-tenant tests. Backfill matching tenant assets by safe ID/dry-run; unresolved URLs remain reported, never guessed or fetched arbitrarily.

**Acceptance gate:** Existing clients remain compatible; private/draft/wrong-tenant records reject. Required DTO fixtures unblock authoring; no experience is activated.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 084 — General business: admin authoring

**Read:** experiences/general-business.md; 02-contracts-and-admin.md.

**Write scope:** Admin type-specific resource/section editors and fixtures only.

**Work:** Build usable fields/relations for the preceding DTOs, semantic media slots and preview diagnostics. Read this type's plan for exact fields. Preserve module/experience separation and editability of authentic copy; no raw JSON or URL entry as the normal path.

**Acceptance gate:** A test editor can supply every required template field/media binding; invalid/empty/disabled states are explained; no publish side effect.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 085 — General business: shell, home and hero

**Read:** experiences/general-business.md; 04-design-and-media.md; 03-hero-sandbox-and-sdk.md.

**Write scope:** Only this consumer experience's shell/home/adapters/styles/fixtures and reviewed registry entry.

**Work:** Implement a deliberate business-specific editorial shell based on its actual audience, not a universal fallback template. Build an optional bespoke SDK hero starter from configured bindings, with loading/fallback, without replacing tenant JSX. Use the type's real content/media and scoped styles. Do not import another business's shell.

**Acceptance gate:** Capture 390/768/1440 compositions and test loading states; record subjective aesthetics as pending release review; image intent is clear; School/Law/legacy remain unchanged.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 086 — General business: interior page templates

**Read:** experiences/general-business.md.

**Write scope:** Only this experience's route adapters, page templates and focused fixtures/tests.

**Work:** Implement offer detail, about/team, approved projects, FAQ and locations/contact pages. Follow the source plan's complete page inventory, authored-route precedence and declared capabilities. Use list and detail compositions appropriate to this type, with intentional no-image layouts, errors and empty states.

**Acceptance gate:** Every enabled route/deep link and image placement works with real DTO fixtures; no dead navigation; long/missing content works at mobile/desktop.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 087 — General business: primary journey and acceptance

**Read:** experiences/general-business.md; 05-verification-and-operations.md.

**Write scope:** This experience's public form integration/tests/evidence; catalogue readiness only after review.

**Work:** Complete qualified contact/quote requests using allowed fields; no automatic internal quotation/invoice exposure. Configure a disposable tenant through admin and exercise media replacement, preview/publish, hero and all pages. Add regression against prior experiences. Report optional/unimplemented integrations honestly.

**Acceptance gate:** Real local request storage/visibility and automated layout checks required; subjective visual judgment stays pending release review. Unit/mock success alone cannot mark this type shipped; no actual deployment in this chunk.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 088 — Prepare opt-in migration and media reconciliation

**Read:** 01-migration.md M6; 04-design-and-media.md; 05-verification-and-operations.md.

**Write scope:** Backend dry-run migration/reconciliation command and tests.

**Work:** Map existing section IDs, routes, themes and media to opted-in experiences. Preserve JSX and capabilities; report unresolved URL assets/section mappings. Process one explicitly named disposable tenant first; never migrate all tenants by default.

**Acceptance gate:** Dry-run changes nothing; repeat application is idempotent; unmatched content blocks activation rather than disappearing; validated snapshot rollback passes.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 089 — Prepare cross-repository release compatibility gates

**Read:** 02-contracts-and-admin.md catalogue/build artifact; 05-verification-and-operations.md Deployment.

**Write scope:** Build/CI contract checks and release checklist only.

**Work:** Compare backend catalogue/schema against consumer supported artifact and admin contract fixtures. Encode additive backend then compatible admin/consumer deployment order. Distinguish implemented from deployed/selectable. No cloud CI run or deployment without separate authorization.

**Acceptance gate:** Incompatible/unshipped versions cannot be activated; local artifact check passes and rollback versions are recorded.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 090 — Run the full regression and activation rehearsal

**Read:** 05-verification-and-operations.md Release evidence matrix; 01-migration.md M6.

**Write scope:** Integration fixtures/tests and evidence only.

**Work:** On explicitly disposable local tenants, rehearse selection, migration, publish, custom-domain resolution, cache invalidation and rollback across all implemented types. Check bundle isolation and image/loading performance. Use only disposable local test services for live checks; record missing infrastructure as an unmet verification gate.

**Acceptance gate:** Evidence covers tenant isolation, private data, all primary journeys, SDK, media, visuals and rollback; any missing evidence blocks production release.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.

## 091 — Audit legacy retirement eligibility; do not delete by default

**Read:** 01-migration.md M7; 05-verification-and-operations.md Recovery.

**Write scope:** Read-only inventory/report and current plan status only.

**Work:** Count live/draft/rollback dependencies on legacy fields, styles and renderer. Identify unmatched content and unconverted media. Keep legacy if any dependency remains. Propose exact safe removals separately; do not execute destructive schema/data cleanup in this task.

**Acceptance gate:** An evidence-backed release/retirement decision exists. Production migration, deletion and deployment await explicit user authorization.

**Evidence:** Record changed files, exact checks, functional and visual proof, unresolved work, and the next dependency.
