# Verification and essential operations

## Current local verification boundary

Verified locally on 2026-09-23: the Compose PostgreSQL/Redis/Django services are running and healthy (Celery worker running), the additive tenant snapshot migration is applied, and consumer/admin production builds pass. The consumer’s fictional Law draft tenant was exercised through a signed browser preview at 390/768/1440px; the page had no horizontal overflow or browser page errors, and the hero SDK read the tenant’s public resources. This is test-only preview evidence, not human design approval or a live publish. The fixture has no approved hero image, so `media.getSlot("hero")` correctly returns a safe unavailable error. The explicit backend suite passed 153 tests; consumer checks/build, admin typecheck/lint/build, migration consistency and all three nested-repository diff checks passed. Cache invalidation was exercised end-to-end against a temporary Consumer production server with the backend secret passed in process memory and returned success. `npm run local` now supplies that same runtime setting dynamically instead of a hard-coded local secret; the already-running port-3000 process predates this change and remains unchanged until the next local restart. Admin authenticated preview/publish UI and the combined signed UI-to-publication browser rehearsal have not been verified. Do not mark a release gate complete from unit, mock or build output alone.

[Index](README.md) · [Migration](01-migration.md)

This consolidates the operations needed to execute the migration. Detailed historical deployment/email/RBAC guides remain recoverable in the archive named in the index; do not treat their old provider-specific values as current environment facts.

## Local workspace

From the umbrella bilzing-cms directory, npm run local starts/health-checks Compose dependencies, runs the local demo seed, and starts consumer (3000) and admin (3002). Before launching Consumer, the local script reads `SHARED_CONSUMER_REVALIDATE_SECRET` from the running backend container and passes it to the Consumer process as `CACHE_REVALIDATE_SECRET` without writing it to a file or printing it. Backend is on 8000. npm run local:verify checks the configured local integration. npm run down stops the standard local stack while retaining its database volume. Inspect scripts before changing targets; do not use global process-kill commands.

Use registered tenant hostnames such as acme-local.demo.localhost:3000 and acme-local.admin.localhost:3002. Hostname mappings store no port. The school demo in this workspace is everest-valley-local.demo.localhost:3000. Plain localhost does not automatically identify a tenant.

Consumer-only mock development: npm run dev:mock from the consumer repository; build:mock/start:mock provide the mock build workflow. Mock mode must stay local, use the existing local-only guards and never masquerade as verified Django integration. Preserve the central cms-fetch.ts boundary.

## Environment responsibilities

| Runtime | Key settings |
| --- | --- |
| Consumer | CMS_API_URL (server-reachable backend), CACHE_REVALIDATE_SECRET |
| Consumer local samples | CMS_SAMPLE_CONTENT, CMS_DEMO_DOMAIN; inspect sample guards before use |
| Admin | NEXT_PUBLIC_API_URL (browser-facing), CMS_API_INTERNAL_URL (server), NEXT_PUBLIC_DEMO_MODE=false for real backend |
| Backend callbacks | SHARED_CONSUMER_REVALIDATE_URL, SHARED_CONSUMER_REVALIDATE_SECRET, SHARED_CONSUMER_REVALIDATE_TIMEOUT |
| Backend core | DJANGO_SETTINGS_MODULE, DJANGO_SECRET_KEY, DJANGO_ADMIN_URL, DATABASE_URL, TENANT_DATABASE_DIR |
| Domain identity | SHARED_FRONTEND_BASE_DOMAIN, verified TenantDomain records |

Use checked-in environment examples for all required values. Do not copy real credentials into plans. Restart the relevant process after environment changes; localhost inside a container is not the host machine.

## Deployment and cache

The intended topology remains one admin project plus one consumer project and a Django backend. The consumer is a server-rendered Next app with route handlers, not a static export. *.demo.bilzing.com and verified customer domains reach the same consumer. *.admin.bilzing.com reaches admin. Provider domain/TLS configuration and backend hostname verification are separate requirements.

Current public reads use tenant/hostname-aware caches and backend-triggered revalidation with finite TTL fallback. Draft/access-authorized contexts bypass shared caches. Add experience/schema metadata to the correct revisions without turning the content revision into a schema version. Preserve tag isolation across tenants and invalidate all relevant public domains when a tenant publishes.

Deploy additive backend support before admin/consumer depend on it. Activate the new experience only after the compatible consumer version is deployed. Keep old renderers available for existing tenants and rollback. For multiple consumer instances, verify distributed invalidation rather than assuming one callback reaches every cache.

## Checks by kind of change

- Documentation-only: verify local links, experience coverage, current/proposed labels and cleanup inventory; no application rebuild needed.
- Backend: run the existing test.yml test stack, Django checks and migration drift checks. That stack represents PostgreSQL control plane plus isolated tenant SQLite. A focused local SQLite suite is useful but not a substitute for the intended topology.
- Consumer: npm test, npm run lint, npm run typecheck, npm run build as appropriate; then relevant browser/tenant checks. Inspect package.json/scripts for exact current coverage.
- Admin: lint, typecheck and build; exercise changed editing/preview/publish flows in the browser.
- Sandbox SDK: browser tests on actual iframe source, messages, context and methods in admin and consumer; string matching in a source file proves neither execution nor isolation.

Do not build and run a dev process against the same Next output directory concurrently. Use an isolated checkout/output or pause the relevant dev process when necessary.

## Release evidence matrix

| Gate | Required evidence |
| --- | --- |
| Tenant routing | Two different tenants and a custom domain resolve correctly; unknown/admin/inactive host rejects |
| Compatibility | Legacy tenant and saved hero still render; unsupported experience cannot publish |
| Authoring | New experience can be configured, previewed and published from admin with no source edit per tenant |
| Visibility | Disabled/private/draft resources are absent publicly; preview does not pollute public caches |
| Media | All required images load from tenant assets; replacements/crops show in preview/live and deletion checks work |
| Primary journey | Actual authorized inquiry/application/booking request stored and visible to the intended tenant team |
| Visual quality | Home + key interior templates reviewed at 390/768/1440px, including long/empty/loading/error content |
| SDK | Existing methods preserved, preview parity, new read validation and timeout/fallback verified |
| Rollback | Restore prior validated site configuration and verify domain/content/cache consistency |

A booking/payment/order request record is not proof of a confirmed booking, captured payment or fulfilled order. Show the visitor the actual state.

## Recovery

Keep database and tenant-content backups before migrations; the control-plane backup alone does not contain per-tenant SQLite content or media. Use a consistent SQLite backup process, including writer coordination/WAL handling. Restore tests are part of release preparation.

Published website configuration can be inspected safely with `restore_site_snapshot`, which is dry-run unless `--apply` is supplied. First name one exact tenant and revision, then copy the expected manifest version from the diff:

```sh
docker compose -f bilzing-cms-backend/local.yml exec -T web python src/manage.py restore_site_snapshot --tenant-key <tenant-key> --snapshot-revision <revision>
docker compose -f bilzing-cms-backend/local.yml exec -T web python src/manage.py restore_site_snapshot --tenant-key <tenant-key> --snapshot-revision <revision> --apply --confirm-tenant-key <tenant-key> --expected-manifest-version <version-from-dry-run> --actor-email <active-staff-email>
```

Apply requires the same exact value with `--confirm-tenant-key`, the unchanged `--expected-manifest-version`, and an active platform staff `--actor-email`. The command rejects cross-tenant, checksum/schema-invalid, unsupported-experience, broken-layout/hero, and inactive/missing-media snapshots. It restores only public-site configuration, preserves current draft configuration, records an audit entry and a new revision, and schedules revalidation. It does not restore tenant data rows, document contents, uploads, or deleted media. Never use the command as a substitute for database/media backups.

Diagnose by layer: hostname/manifest → capability → canonical API → media/record → experience rendering → cache/publish. For “CMS API configuration is missing”, inspect the relevant runtime's configured API base and restart it; do not inject one tenant's key into the shared consumer.

## Documentation cleanup record

53 old project/generated Markdown files were archived and removed from their previous paths. This folder contains the current plan set. AGENTS.md/CLAUDE.md and third-party/cache files were retained. The removed backend README reference was also removed from pyproject.toml so package metadata does not depend on a deleted file. Application code, databases, media, environment files and existing uncommitted implementation changes were outside the documentation cleanup. That cleanup predates the current implementation; current verification evidence is recorded above and per task in the ordered checklist.

Recover individual historical documents by listing/extracting the archive into a separate directory. The archive's paths are relative to the umbrella workspace.
