# Caching and publication

[Handbook](../README.md) · [Backend contracts](backend-contracts.md)

## Mental model

There is no single "website cache." A request can cross Django's manifest
cache, HTTP caches in front of Django, Next's fetch cache, an HTTP cache in
front of Next, and the browser's navigation state. Invalidating one does not
automatically purge the others.

The catch-all page exports `dynamic = "force-dynamic"`. It renders using the
request hostname; this is not a static HTML export per tenant. Independently,
`manifest.ts` explicitly asks for tagged, 300-second public fetch caching in
production. The installed Next implementation distinguishes explicit fetch
revalidation from the default behavior of force-dynamic routes. Do not infer
cache hits from the route's dynamic build marker; inspect fetch/cache behavior
when changing framework versions.

This app does not configure Cache Components, a custom cache handler, a service
worker, or a browser localStorage content cache. Do not document `use cache`
semantics as if they were implemented here.

### Verified behavior for this build

A local production-build probe against an isolated mock backend on 2026-09-06
confirmed: two anonymous page renders made one manifest backend read; a valid
revalidation POST made the next page render perform a new read; a missing
webhook secret returned 401; two access-cookie page renders each made a fresh
read. This verifies the current Next manifest-cache behavior without touching
production data. It does not certify deployed CDN rules, resource-cache TTL
expiry, Django access-token validation or cross-instance propagation. Repeat
the probe after framework/cache changes, especially because generic framework
guidance about force-dynamic can differ from explicit-fetch behavior.

## Cache inventory

| Layer / response | Key or scope | Freshness / behavior |
| --- | --- | --- |
| Django manifest object | `site_manifest:<tenant_key>:<site_manifest_version>` | 300 seconds; preview skips get/set |
| Django public manifest HTTP response | Full URL, including hostname query; `Vary: Host` | `public, max-age=60, s-maxage=300, stale-while-revalidate=60` |
| Django preview/access-authorized manifest HTTP response | Private request | `private, no-store` |
| Django generic public resource HTTP response | URL and `X-Tenant-Key` variation | Successful safe reads: public 60s browser, 300s shared, 60s SWR |
| Next anonymous manifest fetch, production | Full backend URL including hostname | `next.revalidate: 300`, hostname tag |
| Next manifest fetch with preview/access cookie, or in development | Request-specific | `cache: no-store` |
| Next public resource fetch, production | Endpoint plus tenant request header | `next.revalidate: 300`, resource and tenant tags |
| Next public resource fetch, development | Endpoint plus tenant header | `cache: no-store` |
| Submission discovery and POST | Fresh operation | Explicit `no-store` |
| Sitemap response | Consumer hostname and `/sitemap.xml` | `public, max-age=60, s-maxage=300` |
| Generated favicon response | Consumer hostname and `/favicon.ico` | `public, max-age=300` |
| Browser navigation state | Current session/routes | Framework-managed; server webhook does not push an update to an open tab |

Backend HTTP headers are cache policy, not proof that a CDN is actually caching.
Production CDN rules must preserve hostname, query strings and tenant header
variation. A cache keyed only by `/api/v1/services/` can leak one tenant's
public catalog into another tenant's site. Never introduce blanket "cache
everything" rules for APIs, authenticated requests, previews or form POSTs.

## Tags

Defined in [cache-tags.ts](../src/lib/cache-tags.ts) and
[manifest.ts](../src/lib/manifest.ts):

```text
site-manifest:<normalized-hostname>
tenant-resources:<normalized-tenant-key>
resource:<tenant-key>:<resource-key>
```

The first two helpers trim, lowercase, remove characters outside letters,
digits, dot and hyphen, and cap the suffix at 180 characters. Treat these as
invalidation labels, not authorization or complete cache keys. The granular
resource tag lacks a module segment; the webhook currently invalidates the
broader tenant-resources tag, covering resources with repeated names too.

## Publication and invalidation sequence

```text
CMS save/publish
   ├─> database state / manifest revision changes
   └─> on_commit callback
          └─> POST consumer /api/revalidate
                 ├─> expire manifest tags for affected public hostnames
                 └─> expire all public-resource tags for that tenant
                        └─> next visitor request fetches fresh tagged data
```

The Django implementation is in
[cache_invalidation.py](../../bilzing-cms-backend/src/apps/tenants/cache_invalidation.py),
[tenant signals](../../bilzing-cms-backend/src/apps/tenants/signals.py), and
[CMS signals](../../bilzing-cms-backend/src/apps/cms/signals.py).

- `TenantSite.save()` advances the manifest revision unless that revision is
  being explicitly saved. Relevant public-field changes schedule invalidation.
- Page/navigation save and delete signals atomically bump the control-plane
  manifest revision and schedule invalidation.
- Domain save/delete bumps the revision and invalidates current public
  hostnames plus the changed mapping where applicable.
- Generic resource save/delete schedules tenant-wide invalidation. Analytics
  event records are excluded to avoid purging on every page view.
- Bulk `QuerySet.update()` and raw SQL do not invoke ordinary model save
  signals. New bulk workflows must explicitly perform the corresponding
  version bump/invalidation.

The callback uses `transaction.on_commit()` without a database alias. The
project has multiple databases; when adding tenant-database transactions,
verify callback timing relative to the actual database commit. Do not assume
this is already an alias-aware distributed transaction mechanism.

The current notifier makes one HTTP request with a configurable timeout
(default 2 seconds), logs request failures and returns false. It is not a
durable queue, retry worker, outbox or delivery guarantee. Blank URL/secret
disables the callback. Cache expiry is the fallback.

## Webhook contract

Configure matching secrets on each side:

```dotenv
# Django
SHARED_CONSUMER_REVALIDATE_URL=https://consumer-runtime.example/api/revalidate
SHARED_CONSUMER_REVALIDATE_SECRET=<same-random-secret>
SHARED_CONSUMER_REVALIDATE_TIMEOUT=2.0

# Consumer
CACHE_REVALIDATE_SECRET=<same-random-secret>
```

The URL must reach the shared consumer deployment directly, without login
protection, redirecting to another project, or crossing into the admin app.
The endpoint does not require a tenant-mapped host because it does not load a
site manifest. The secret must never use a `NEXT_PUBLIC_` name.

```http
POST /api/revalidate
Authorization: Bearer <same-random-secret>
Content-Type: application/json

{"tenant_key":"acme","hostnames":["acme.demo.bilzing.com","www.acme.example"]}
```

The route uses a timing-safe comparison, returns 401 for a missing/incorrect
secret, deduplicates hostname strings and processes at most 100. It expires
the hostname tags and, if provided, the tenant resource tag with
`revalidateTag(tag, { expire: 0 })`. This makes the next matching request a
blocking cache refresh; it does not eagerly rebuild every page.

Success shape:

```json
{"revalidated":true,"hostnames":2,"resources":true}
```

This acknowledges tag expiry, not that a visitor has already received fresh
content. The route expects `hostnames` to be an array; its current validation
is not a complete JSON schema validator. Use the documented body shape.

## Why "five minutes" is not an end-to-end guarantee

A refetch can receive stale content from a separately cached upstream HTTP
response. The webhook purges Next tags, not Django-facing CDN objects,
sitemap/favicon browser caches, or open-tab router state. Independent TTLs and
SWR windows can therefore compound. Check the actual response chain before
promising a strict five-minute publication SLA.

An open page will not live-update when a tenant publishes. Reload or navigate
after publication. Similarly, a sample collection is replaced when the next
successful public read sees real records, not at the exact instant an admin
clicks Save.

## Preview, access and sensitive data

Preview/access-authorized **manifest fetches** bypass Next's shared data cache.
Preview bypasses Django's manifest object cache too. For an access grant,
Django can still reuse the tenant's published manifest object internally after
checking the grant; the HTTP response is private/no-store.

**Resource collections are different:** `publicRecords()` does not inspect
the preview flag or access cookie and does not forward those tokens. It uses
published public endpoints and the production resource cache in both cases.
Therefore a draft page layout may display published collection records.

More importantly, restricted-site access currently gates manifest discovery,
not a comprehensive private-resource portal. Public resource viewsets use
tenant/module/capability checks and published/public filtering; they do not
validate the site-access token. Do not publish confidential resources and rely
on the site's password alone to protect their direct API URLs. Private
resource access needs explicit backend authorization and separate private
fetch/cache handling before it is supported.

## Stale-content investigation

1. Confirm the intended tenant hostname and backend deployment.
2. Confirm the record is published/public, and the change is not only a draft.
3. Read the backend manifest; compare `version`, sections and relevant feature.
4. Fetch the exact resource endpoint with the manifest tenant key.
5. Inspect `Cache-Control`, `Age`, `Vary` and any provider cache-status headers
   actually present. Do not guess a cache hit from a 200 alone.
6. Check notifier logs and URL/secret configuration. A 401 is a configuration
   failure; a timeout is not proof that expiry never happened.
7. Trigger the documented webhook against the correct deployment if authorized.
8. Reload the consumer and inspect both content and request headers.
9. If only an alias is stale, check its hostname tag/domain mapping. If only
   sitemap or favicon is stale, inspect their independent HTTP cache policy.

Do not solve staleness with an unscoped global purge or by caching private
responses. For multi-instance self-hosting, design a shared cache/invalidation
strategy; one process receiving a webhook does not automatically clear every
other process's local cache.
