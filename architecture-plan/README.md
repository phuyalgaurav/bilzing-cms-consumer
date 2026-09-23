# Bilzing experience architecture — start here

Prepared 22 September 2026. Status: implementation in progress; experience release gates remain open. This folder replaces the scattered project handbooks, audits and prior school brief. Code remains the authority for current behavior.

## The product we are building

One Django backend, one tenant admin and one shared consumer deployment. Inside the consumer, each business type gets an independently designed experience: its own navigation, page structures, components, type, image compositions and visitor journeys. A school should immediately feel like a school; a restaurant should make someone want to eat there; a law firm should communicate judgment and trust. Changing a logo and three colours is not an experience.

The custom React hero stays sandboxed. Each tenant can have a bespoke hero, using dynamic CMS data through the host SDK. Experience packages control the surrounding website and offer hero starting points; they never replace the tenant's saved JSX on a routine upgrade. Every image comes from the tenant Media Library.

## Read in this order

The [ordered implementation checklist](06-ordered-implementation.md) retains all 91 original tasks and their acceptance gates. Codex is carrying out that work directly. Earlier partial changes must be checked against each gate before an item is marked done.

1. [Migration and ownership](01-migration.md): target folders, dependencies, rollout and rollback.
2. [Backend and admin contracts](02-contracts-and-admin.md): experience selection, schema, publishing and authoring.
3. [Sandboxed hero and dynamic SDK](03-hero-sandbox-and-sdk.md): methods available now, gaps and proposed data methods.
4. [Design and media rules](04-design-and-media.md): the quality bar that prevents another boilerplate site.
5. [Verification and operations](05-verification-and-operations.md): essential retained runbook and release evidence.
6. [Ordered implementation](06-ordered-implementation.md): the full task sequence and acceptance gates.
7. Choose one experience below. Start with School; Law is the second proof that the architecture supports a fundamentally different site.

## Experience plans

Keys deliberately match the current backend preset keys. Experience selection and module selection become independent.

| Key | Plan | Visitor's primary job |
| --- | --- | --- |
| school | [School / educational institute](experiences/school.md) | Understand the school, find a programme, read notices, apply or visit |
| law_firm | [Law firm](experiences/law-firm.md) | Find relevant expertise and request a consultation |
| clinic | [Medical clinic](experiences/clinic.md) | Find an appropriate clinician/service and request care |
| dentist | [Dental practice](experiences/dentist.md) | Understand treatment and book an initial visit |
| hotel | [Hotel / hospitality](experiences/hotel.md) | Compare rooms, location and stay options |
| restaurant | [Restaurant](experiences/restaurant.md) | Read the menu, find opening hours and reserve/order |
| retail | [Retail / ecommerce](experiences/retail.md) | Discover, compare and buy products |
| services | [Appointment-based services](experiences/services.md) | Choose a service, provider and time |
| real_estate | [Real estate](experiences/real-estate.md) | Compare properties and arrange a viewing |
| portfolio | [Portfolio / studio](experiences/portfolio.md) | Evaluate work and discuss a project |
| general_business | [General business](experiences/general-business.md) | Understand the offer and make a qualified inquiry |

This covers all 11 presets in the current modules.py. Presentation labels such as institutional and hospitality are legacy style categories, not additional business types. New types require a real audience, route/content definition and reviewed visual plan.

## What is current versus proposed

Current source includes hostname-to-tenant resolution, capability-driven APIs, draft/published site configuration, a sandboxed custom hero, media references on many resources, a shared runtime, an experience catalogue, manifest metadata, some type-specific collection renderers, School programme fields, notice/publication filtering, a dry-run migration command, an admin selector and hero data bridges. Only Legacy and School are currently selectable; the other catalogue entries remain explicit, unreleased drafts because their full shells, interior routes, authoring, journeys and live acceptance are not yet proven. Canonical media coverage and SDK parity also require a full audit.

We inspected the current consumer hero runtime, the admin preview, backend manifest/module contracts, media-bearing models, tenant selector and existing docs. The School visual direction also incorporates the desktop/mobile review of api.edu.np from this conversation. Other experience directions are proposed product/design specifications, not claims that external reference sites were audited.

## Documentation ownership and cleanup

This folder lives in the consumer Git repository so it is versioned, although it covers all three sibling repositories. Cross-repo changes must update the affected plan here. Do not create another competing audit/plan elsewhere. Keep current facts and future work visibly distinct; mark a milestone complete only with recorded evidence.

Old project Markdown, including generated graph reports/query notes and obsolete copied deployment READMEs, was archived before removal. AGENTS.md and CLAUDE.md remain because they are repository/tool instructions. Dependency/cache Markdown is outside this cleanup. The generated graph JSON remains available; old graph-derived notes are no longer architectural authority.

Backup: /Users/gauravphuyal/work/bilzing-cms-docs-before-experience-plan-20260922-1790014918968.tar.gz. It preserves all 53 original Markdown files, including uncommitted school planning content. Extract it into a separate directory to recover a document without overwriting the new plan.

This cleanup changes documentation and removes the backend package metadata's obsolete README file reference. It does not implement the migration, switch a tenant experience, republish a hero, or deploy code.

## Partial foundation (22 September 2026)

The shared catalogue, draft/live experience fields, manifest metadata, School programme fields, public post/notice contract, public publication filtering and consumer experience registry have partial implementations with focused tests and production builds. Those checks do not prove the complete architecture or a finished experience. The next work must complete each ordered experience gate before making another type selectable.

To migrate one tenant safely, use the backend command in dry-run mode first:

```bash
python src/manage.py migrate_site_experience --tenant <tenant-key> --experience school
```

Pass `--apply` only when the target and report are correct. The command changes draft state only; use the existing Site Builder publish workflow to make it live.
