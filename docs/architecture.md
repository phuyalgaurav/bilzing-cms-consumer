# Architecture and ownership

[Handbook](../README.md) · [Backend contracts](backend-contracts.md)

## What this application is

Bilzing is a modular website platform with a shared control plane and separate
public and administrative experiences. A tenant is a business/site, not a
frontend deployment. Enabling a module changes the capabilities the backend
exposes; it does not create a new React application.

| Application | Owns | Must not become |
| --- | --- | --- |
| Django backend | Tenant/domain registry, data, module policy, validation, publication, roles, APIs | An unrestricted source of private records for visitor components |
| CMS admin | Authenticated editing and workflows; a developer-only React workspace | A public admin route inside the consumer |
| Consumer | Public rendering, navigation, safe form proxies, presentation | A second CMS database or source of business facts |

PostgreSQL contains control-plane tenant and domain identity. Tenant databases
are registered and selected by the backend router; the current provisioning
path uses separate tenant SQLite databases. The consumer has no database
connection and must not know tenant database paths. See the backend's
[shared runtime guide](../../bilzing-cms-backend/docs/shared_runtime_frontends.md).

## Domain model

```text
<tenant>.admin.bilzing.com ──> shared CMS admin
<tenant>.demo.bilzing.com  ──> shared consumer
verified customer domain ──> same shared consumer
                                      │
                                      └──> Django: TenantDomain → TenantSite
```

DNS pointing at the frontend is insufficient: Django must have a verified
domain mapping to an active tenant. Public manifests reject admin-kind
mappings. Domain identity is stored without ports; local browser URLs add the
port separately.

The consumer reads `x-forwarded-host`, falling back to `host`, strips the port,
and lowercases the result. Proxies must supply a trustworthy forwarded host,
not blindly preserve a client-supplied header. The parser assumes a single DNS
hostname, not a comma-separated proxy chain or an IPv6 literal.

Django chooses a canonical host in this order: verified primary custom domain,
verified primary demo domain, `tenant.domain`. Ordinary page requests on a
different host permanently redirect to the canonical HTTPS host. Preview skips
that redirect. Current canonical redirect construction preserves the path,
not arbitrary query parameters.

## Request lifecycle

1. Next receives the visitor hostname and path.
2. `loadManifest()` requests the public manifest. A preview token or access
   cookie changes authorization and cache behavior.
3. Django verifies domain, tenant activity and site access, then supplies the
   shell and public capabilities.
4. The catch-all page resolves an authored page first, generated feature second.
5. Server components fetch collections using the manifest's tenant key.
6. Next renders metadata, header, breadcrumbs, ordered sections/feature content,
   contextual navigation and footer. Client components handle menus, forms,
   image failure state, analytics and the iframe bridge.
7. Submissions go to same-origin Next handlers, which resolve the tenant again
   before sending allowed fields to Django.

The page route is dynamic. Explicit production fetch caching is separate from
HTML rendering; see [Caching](caching.md).

## Route precedence

| Condition | Result |
| --- | --- |
| Manifest 403 | Site-access form |
| Unknown hostname / manifest 404 | Not found |
| Other manifest failure | Site unavailable; never a fallback tenant |
| Exact authored page | Its copy and ordered sections win |
| Authored page shares an enabled feature path | Missing read/create content is appended once according to section capability detection |
| Exact enabled feature path | Generated visitor page |
| One additional segment beneath a detail-enabled feature | Detail lookup by record slug, or ID if no slug exists |
| Missing detail record | Not found |
| Otherwise, matching published SEO redirect | Configured redirect |
| Otherwise | Not found |

Backend layout configuration can materialize nested feature pages without fake
`Page` records. A `Page.slug` represents a flat page; `home` maps to `/`. Module
routes are not inferred from the admin sidebar.

The frontend compatibility catalog is used only when `manifest.features` is
absent. An explicitly empty array means no generated features.

## Ownership rules

- Business names, copy, prices, media and CTA destinations belong to CMS data.
- Route capabilities and public field policy belong to backend contracts.
- Layout, theme, footer, SEO and hero configuration are backend state.
- Responsive layout, keyboard behavior and error presentation belong to the renderer.
- Demo samples are fallback fixtures, never database records or new capabilities.
- Payment capture, reservation and fulfilment require backend workflows; a form
  does not implement them by itself.

## Source map

| Source | Responsibility |
| --- | --- |
| [manifest.ts](../src/lib/manifest.ts) | Types, hostname resolution, fetch boundaries |
| [public-features.ts](../src/lib/public-features.ts) | Compatibility catalog and route resolution |
| [site-navigation.ts](../src/lib/site-navigation.ts) | Link filtering, hierarchy and active paths |
| [page.tsx](../src/app/[[...path]]/page.tsx) | Route dispatch, theme mapping, metadata, footer |
| [section-registry.tsx](../src/components/section-registry.tsx) | Section dispatch and collections |
| [public-feature-page.tsx](../src/components/public-feature-page.tsx) | Feature lists/details and relation options |
| [public-form.tsx](../src/components/public-form.tsx) | Inputs and submission UX |
| [sample-content.ts](../src/lib/sample-content.ts) | Demo fixtures and untouched starter-copy replacement |
| [API handlers](../src/app/api) | Submissions, analytics, access, invalidation |
| [Django site_manifest.py](../../bilzing-cms-backend/src/apps/tenants/site_manifest.py) | Manifest construction |
| [Django module_api.py](../../bilzing-cms-backend/src/apps/cms/module_api.py) | Resource URLs, schemas and public fields |
| [Django public_site.py](../../bilzing-cms-backend/src/apps/cms/public_site.py) | Visitor route catalog |

## Compatibility

Manifest `version` is a content/cache revision, not a semantic API schema
version. Hero SDK version is separate. Prefer additive optional fields and
coordinate breaking changes across backend and consumer releases.

The TypeScript manifest interface is a subset of the backend payload. A cast
does not validate JSON: `loadManifest()` currently checks the tenant key and
page/module arrays, not the complete nested schema. Validate new contracts on
the backend and add consumer regression fixtures.
