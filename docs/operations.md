# Development and operations

For frontend work without Django, start with the [local mock guide](local-mock.md).

[Handbook](../README.md) · [Caching](caching.md) · [Contracts](backend-contracts.md)

## Environment configuration

Runtime code currently reads these consumer settings. None requires a
`NEXT_PUBLIC_` prefix:

| Variable | Purpose | Default / requirement |
| --- | --- | --- |
| `CMS_API_URL` | Backend origin used by server-side manifest/resource/proxy calls | Defaults to `http://localhost:8000`; explicitly configure production |
| `CACHE_REVALIDATE_SECRET` | Bearer secret for `/api/revalidate` | Empty disables authorized invalidation; match Django's secret |
| `CMS_SAMPLE_CONTENT` | Enables eligible demo samples/starter enrichment | Only literal `false` disables; otherwise hostname rules apply |
| `CMS_DEMO_DOMAIN` | Demo suffix eligible for samples | `demo.bilzing.com`, no scheme/port/path |
| `NODE_ENV` | Framework development/production behavior, cache switch and access-cookie Secure flag | Managed by normal Next commands |

There is no required per-tenant consumer build variable. Do not configure a
single `CMS_TENANT_KEY` for this shared runtime. Admin settings such as
`NEXT_PUBLIC_API_URL`, `CMS_API_INTERNAL_URL` and `NEXT_PUBLIC_DEMO_MODE` belong
to the separate admin app, not this consumer's configuration contract.

Backend counterparts are `SHARED_CONSUMER_REVALIDATE_URL`,
`SHARED_CONSUMER_REVALIDATE_SECRET`, and `SHARED_CONSUMER_REVALIDATE_TIMEOUT`.
See [Caching](caching.md) before choosing their values. Use a secret manager or
deployment environment settings; never commit filled production environment
files, print secrets into logs, or embed them in public manifests.

`CMS_API_URL` must be reachable from the consumer server/function, not merely
from a visitor's browser. In containers, localhost means that container; use
the backend's internal service address if appropriate. With hosted frontends,
use the reachable backend HTTPS origin. Browser media/CDN URLs must also be
reachable by visitors, independently of server connectivity.

## Local development

The parent workspace's `npm run local` prepares Django services, runs the
idempotent shared-runtime seed, and starts admin on 3002 and consumer on 3000.
Typical consumer URLs are `http://acme-local.demo.localhost:3000` and
`http://nike-local.demo.localhost:3000`; admin hosts are separate. Hostname identity in
Django does not include the port.

To prepare only the backend from its repository:

```sh
docker compose -f local.yml up -d --build db redis web
docker compose -f local.yml exec web python src/manage.py seed_shared_runtime_demo
```

From the consumer repository, create `.env.local` using
[.env.local.example](../.env.local.example), then:

```sh
npm ci
npm run dev -- --port 3000
```

The seed creates real, distinct local tenant records, themes and content. It
is different from presentation-only sample fallback. Do not run a local seed
against production. A bare IP/localhost URL can legitimately show not found
if it has no tenant mapping.

For production-mode verification, stop your own dev process first, then:

```sh
npm run build
npm start -- --port 3000
```

Do not concurrently build and run a dev server against the same `.next`
directory. Development HMR/proxy behavior is not a substitute for testing the
production build. Use the parent workspace's `npm run down` for the standard
local stack; custom ports/processes started outside that workflow need their
own scoped shutdown. Never kill unrelated Node or Docker processes globally.

## Deployment checklist

The repo uses Next.js with Node route handlers. It is not a static-export
site. Deploy the consumer repository as its own Next.js project; if using an
umbrella checkout, select `bilzing-cms-consumer` as the project root. Use the
locked dependencies, `npm run build`, and the framework's normal output. There
is no checked-in custom Vercel build configuration or standalone Docker image
for this consumer.

1. Confirm backend migrations, tenant activity, public capabilities and verified
   domain mappings before testing frontend routing.
2. Configure consumer environment for each intended deployment environment.
   Production and preview settings are separate operational choices.
3. Attach the demo wildcard and approved customer domains to the shared
   consumer project, not the CMS admin. Provider domain attachment/TLS and
   Cloudflare DNS are distinct from Django domain verification. Obtain actual
   DNS records from the provider; do not invent static record targets.
4. Configure the backend callback to a reachable consumer `/api/revalidate`
   endpoint with the matching secret. Deployment protection must not block it.
5. Deploy compatible backend contracts before a consumer/admin release that
   requires them. A frontend build passing cannot create a missing API route.
6. Test at least two tenant hostnames through the same deployment and verify
   content, theme, URLs and cache isolation.
7. Test a custom canonical domain, an unknown hostname, and an admin hostname
   against the consumer. Confirm redirects/rejections, not just HTTP 200.
8. Publish a safe test record in a non-production tenant and verify invalidation
   and sample replacement. Check deployed webhook logs independently.
9. Test restricted access, preview expiry, navigation, forms and hero execution
   on the deployment; do not infer these from local lint/build success.

A provider-generated preview hostname is not automatically a registered tenant.
Use an explicitly mapped test hostname or an approved local hostname-forwarding
proxy. Do not add a hard-coded production fallback tenant to make previews load.

The private/access cookie is Secure in production. Use HTTPS for real deployed
access-flow tests. CORS settings do not replace tenant authorization. The
backend has verified-origin CORS handling, while most consumer API traffic is
server-to-server through Next.

For self-hosting multiple instances, configure shared cache/invalidation and
trusted proxy forwarding explicitly. Do not assume a single webhook reaches
every instance's local data cache. Keep admin and consumer sessions and
deployment responsibilities separate.

## Verification matrix

| Check | Command / method | What it establishes |
| --- | --- | --- |
| Regression unit checks | `npm test` | Navigation filtering/hierarchy, sample domain isolation and starter precedence, mocked submission/validation/network behavior |
| Lint | `npm run lint` | Static lint rules, not business correctness |
| Types | `npm run typecheck` | TypeScript compatibility, not runtime JSON validation |
| Build | `npm run build` | Production compilation and route generation |
| Seeded integration | `npm run verify:local` | Shared local runtime/tenant checks implemented by `scripts/verify-local.mjs`; requires its running dependencies |
| Backend suite | From backend: `docker compose -f test.yml up --build --abort-on-container-exit --exit-code-from test` | Django contract and isolation regressions in test databases |
| Browser | Desktop + narrow mobile viewport | Hydration, overflow, navigation dismissal, focus, forms, FAQ, media and iframe execution |
| Deployed flow | Browser → Next proxy → Django → record → response | Actual environment/domain/API behavior |

The existing `verify:local` script hard-codes the two seeded demo hostnames and
currently expects hero source containing both `<script>` and
`bilzing.navigation.go`. The seed now provides raw JSX using
`bilzing.cta.activate`, so that assertion is stale and may reject a correctly
shaped JSX manifest. Update it alongside a real iframe execution check before
using it as a release gate. Its source-string check never proved that React
mounted successfully in a browser.

Run frontend tests from the consumer repository. Tests with mocked POSTs do
not prove production email delivery, payment capture, successful uploads or
fulfilment. A route returning 200 does not prove its buttons work. Use only
authorized test tenants for record-creating checks and verify resulting
records are private/draft where expected.

## Troubleshooting

| Symptom | First checks |
| --- | --- |
| Unknown site / 404 | Forwarded host, verified TenantDomain, tenant active, correct deployment/backend |
| Redirect loop or wrong domain | Canonical primary mapping, proxy host, custom/demo domain ownership |
| Module missing | Enabled module → platform allowlist → tenant public capabilities → feature enabled → read/create presentation flags |
| Module absent from navigation | `showInNavigation`, exact href, known page/feature, overflow/parent grouping |
| Empty collection | Published/public status, tenant header, exact endpoint, then [cache chain](caching.md) |
| Source content shows samples | Canonical demo eligibility, empty successful read, untouched starter copy, sample environment setting |
| Form 400 | Field allowlist, requiredness, relation IDs, numeric/JSON shape |
| Form 404 | Current manifest, module public-create policy, hostname/access grant |
| Form 502 / uncertain delivery | Backend/network timeout; inspect backend records before retrying |
| `/api/revalidate` 401 | Correct deployment and matching nonempty bearer secret |
| Restricted page cannot load | Access version, expired cookie, Secure/HTTPS, member status; token is not admin JWT |
| Hero blank/error | Source save/publish, browser console, CDN scripts, JSX format, frame height, SDK replies |
| Invalid/full-width layout | Public `theme.content_width` must be a CSS length, not admin `wide`; inspect theme variables |
| Changes visible only after reload | Expected lack of live push; inspect router and HTTP cache layers |

## Known boundaries and gaps

These are current implementation limits, not features to claim complete:

- Restricted-site policy protects manifest access but is not full private
  resource authorization. Published public endpoints can be addressed directly
  with the tenant key. Confidential portals need a separate authorization design.
- Preview selects draft page/shell state, not draft collection records; normal
  navigation does not preserve preview tokens.
- Manifest/schema parsing is partial. Unexpected successful collection JSON can
  appear empty, and detail-load failures can appear as not found.
- Generic consumer forms omit file inputs and do not implement multipart uploads.
  Required relations without options and generic JSON input need more specific UX.
- Orders/payments/bookings/subscriptions are request forms, not a full cart,
  gateway, billing, reservation or fulfilment system. POST retries are not
  generally idempotent.
- Generic module sections may auto-select create resources and do not fetch
  relation options in the same way as feature pages. Verify custom composition.
- Collections have no universal search/filter/pagination UI; detail lookup uses
  the fetched collection, so future pagination needs corresponding detail fetches.
- Theme tokens cover the main design system, not every pixel/breakpoint. Font
  names do not download fonts. Layout/radius safety defaults can override tokens.
- Header URL guards are stricter than some other link surfaces; do not assume
  uniform validation across footer, redirects, CTA and iframe navigation.
- Analytics has no consent UI, does not forward site-access cookies for manifest
  discovery, and is not guaranteed to work on restricted sites. Its success
  cannot certify the visitor's business action.
- Sitemap lacks record-detail URLs and complete per-page noindex filtering.
  Demo samples need deliberate SEO settings; sample mode alone is not noindex.
- Hero code uses external CDNs, approved libraries and an isolated runtime, not
  arbitrary npm/Node execution. Async error recovery and external-bundle bridge
  behavior require dedicated tests.
- Invalidation has no durable retry/outbox and its on-commit callback is not
  explicitly tenant-database-alias-aware. Upstream HTTP caches are not purged by
  Next tag expiry. See the full [cache caveats](caching.md).
- Some proxies (access/analytics) lack the submission handler's complete timeout
  and network-error handling. Throttling is principally backend-enforced.

## How to extend the platform correctly

For a new public module:

1. Decide which operations and fields are genuinely safe for anonymous visitors.
   Keep operational/private resources out of public contracts.
2. Add/update backend models, serializers, `MODULE_APIS`, canonical URL mapping,
   public-create allowlists and public-read hidden fields.
3. Add tenant capability checks and backend tests for allowed/denied reads,
   writes, status/visibility, tenant separation and invalidation.
4. Add the backend visitor route and relation-option mappings. Keep the frontend
   compatibility catalog aligned, without overriding an explicit manifest list.
5. Implement semantic list/detail/form presentation and any section aliases.
   Show real empty/error states; do not fabricate transaction success.
6. Add safely labeled demo fixtures only where appropriate; never use fixture
   IDs as live relation choices.
7. Test navigation, deep links, custom composition, restricted cases, desktop,
   mobile, sample replacement and production-mode caching.
8. Update this handbook and deploy backend/consumer in compatible order.

For a new field, do not stop at TypeScript: verify serializer policy, manifest
metadata, requiredness, read display, form encoding and error handling. For a
new theme token, add backend validation/defaults, consumer variable/class
mapping, CSS usage and a regression test. For a new hero library, update both
preview and published runtimes and review the isolation boundary.
