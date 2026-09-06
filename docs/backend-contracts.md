# Backend contracts

[Handbook](../README.md) · [Architecture](architecture.md) · [Caching](caching.md)

This is the consumer integration contract, not the entire authenticated CMS
API reference. The backend's [module catalog](../../bilzing-cms-backend/src/apps/cms/module_api.py),
[visitor catalog](../../bilzing-cms-backend/src/apps/cms/public_site.py),
[views](../../bilzing-cms-backend/src/apps/cms/views.py) and
[resource viewsets](../../bilzing-cms-backend/src/apps/cms/resource_views.py)
are authoritative. URLs below are relative to `CMS_API_URL` unless marked
consumer-local. Always retain trailing slashes on Django API paths.

## 1. Hostname-resolved manifest

```http
GET /api/v1/public/site-manifest/?hostname=acme.demo.bilzing.com
```

No admin JWT or tenant header is required for discovery. The hostname must map
to a verified, active, non-admin tenant domain. Optional inputs:

| Input | Meaning |
| --- | --- |
| `hostname` query | Required normalized public hostname, not a URL with path |
| `preview` query | Signed, tenant-bound draft preview token |
| `X-Site-Access` header | Signed site-access grant, not an admin JWT |

Responses: 200 manifest; 400 invalid hostname/token; 403 access required with
an `access` policy; 404 unknown, inactive or admin hostname; throttling may
return 429. Consumer handling is in `ManifestRequestError` and the page route.

### Response shape

| Key | Contract |
| --- | --- |
| `version` | Positive tenant manifest revision; not schema version |
| `preview` | Whether draft configuration was selected |
| `site` | `tenant_key`, `name`, `canonical_domain`, `active`, `access` |
| `branding` | Currently the backend's admin-theme branding dictionary; only public-safe values belong here |
| `theme` | Normalized public-site theme tokens |
| `navigation` | Named arrays such as `main`; entries contain `label`, `href` |
| `footer` | Optional `text`, `links` |
| `seo` | Site title, description, favicon URL, robots settings |
| `hero` | Published/draft hero configuration; see [React runtime](react-runtime.md) |
| `pages` | Authored pages plus materialized configured feature pages |
| `features` | Enabled public visitor route definitions |
| `modules` | Enabled modules reduced to safe public read/create resources |

A page has `path`, `title`, `excerpt`, `seo`, and ordered `sections`. A section
has `id`, `type`, optional `variant`, `title`, `body`, `module`, `resource`,
`bundleUrl`, and `props`. Do not reorder sections in the consumer.

Illustrative fragment, not a production tenant or a complete payload:

```json
{
  "version": 12,
  "preview": false,
  "site": {
    "tenant_key": "acme", "name": "Acme",
    "canonical_domain": "acme.demo.bilzing.com",
    "active": true, "access": "public"
  },
  "navigation": {"main": [{"label": "Home", "href": "/"}]},
  "pages": [{
    "path": "/", "title": "Home", "excerpt": "", "seo": {},
    "sections": [{"id": "catalog", "type": "services", "title": "Our services"}]
  }],
  "features": [{
    "path": "/services", "module": "service_catalog", "read": "services",
    "create": null, "title": "Services", "description": "Published services.",
    "detail": true, "enabled": true, "showRead": true,
    "showCreate": true, "showInNavigation": true
  }],
  "modules": [{
    "key": "service_catalog", "name": "Services",
    "resources": [{
      "key": "services", "public_endpoint": "/api/v1/services/",
      "public_read": true, "public_create": false,
      "fields": [], "public_create_fields": []
    }]
  }]
}
```

### Feature presentation versus authorization

Features include `path`, `module`, `read`, `create`, `title`, `description`,
`detail`, `submitLabel`, `relatedOptions`, `enabled`, `available`,
`readAvailable`, `createAvailable`, `showRead`, `showCreate`,
`showInNavigation`, and `navigationLabel`.

Backend layout uses snake-case controls under `site_layout.pages[path]`:
`enabled`, `show_read`, `show_create`, `show_in_navigation`,
`navigation_label`, `title`, `description`, `sections`, and `seo`. The manifest
converts the relevant names to camelCase.

`showInNavigation=false` hides discovery, not the URL or API. `showCreate=false`
hides a form, not the underlying public-create capability. To deny an API
operation, restrict the tenant's `public_capabilities` or disable the module.
Tenant restrictions can narrow the platform's allowlist, never widen it.

## 2. Visitor route catalog

### Related discovery endpoints

The shared consumer normally gets its resource contracts inside the manifest,
but Django also exposes these public discovery endpoints for integrations:

| Endpoint | Response / distinction |
| --- | --- |
| `GET /api/v1/public/modules/` | Array of the resolved tenant's public module contracts; no page composition |
| `GET /api/v1/tenant-capabilities/` | `version: "v1"`, tenant key/name/preset/enabled modules, admin availability/URL, discovery endpoint links and public module contracts |
| `GET /api/v1/tenant-config/` | Non-secret admin runtime branding/navigation configuration, not the consumer page manifest |

These require tenant resolution through `X-Tenant-Key` or a registered backend
request hostname; unlike manifest discovery they do not choose the tenant from
a `hostname` query. The public module directory uses public 60/300-second HTTP
cache policy with `Vary: X-Tenant-Key`. The tenant-config response is
private/no-store. Do not replace the manifest with tenant-config merely because
both contain branding. Authenticated `/api/v1/admin/modules/` is a separate
admin contract and is not called by public visitor components.

### Generated pages

These are potential routes, not pages guaranteed to exist for every tenant.
An authored page at the same URL has precedence. `—` means no resource in that
direction. A detail route is `path/:slug` with an ID fallback for slugless data.

| Path | Module | Read resource | Create resource | Detail |
| --- | --- | --- | --- | --- |
| `/about` | settings | business-profile | — | No |
| `/contact` | contact_management | — | inquiries | No |
| `/newsletter` | notifications | — | subscriptions | No |
| `/blog` | blog | posts | — | Yes |
| `/blog/authors` | blog | authors | — | No |
| `/blog/categories` | blog | categories | — | No |
| `/team` | team_management | team-members | — | Yes |
| `/team/departments` | team_management | departments | — | No |
| `/careers` | team_management | job-postings | — | Yes |
| `/services` | service_catalog | services | — | Yes |
| `/services/categories` | service_catalog | service-categories | — | No |
| `/products` | product_catalog | products | — | Yes |
| `/products/categories` | product_catalog | product-categories | — | No |
| `/products/variants` | product_catalog | variants | — | No |
| `/checkout` | orders | — | orders | No |
| `/payment` | payments | payment-methods | payment-requests | No |
| `/delivery` | delivery | delivery-zones | — | No |
| `/book` | booking | availability | appointments | No |
| `/reviews` | reviews | reviews | reviews | No |
| `/offers` | offers | offers | — | Yes |
| `/memberships` | membership | plans | memberships | Yes |
| `/gallery` | gallery | gallery-items | — | Yes |
| `/gallery/albums` | gallery | albums | — | Yes |
| `/portfolio` | gallery | projects | — | Yes |
| `/locations` | location_management | locations | — | Yes |
| `/sales-enquiry` | crm | — | leads | No |
| `/request-a-quote` | quotation | — | quote-requests | No |
| `/subscriptions` | subscription | plans | subscriptions | Yes |
| `/events` | events | events | registrations | Yes |
| `/faqs` | faq | faqs | — | No |
| `/faqs/categories` | faq | faq-categories | — | No |
| `/rooms` | room_management | rooms | — | Yes |
| `/rooms/types` | room_management | room-types | — | Yes |
| `/admissions` | admissions | programs | applications | Yes |
| `/menu` | menu_management | menu-items | — | Yes |
| `/menu/sections` | menu_management | menu-sections | — | No |
| `/properties` | property_listings | properties | property-inquiries | Yes |

Other public resources support the shell rather than dedicated pages: pages,
navigations, media, social-links, forms, seo-settings, redirects, schema and
analytics event ingestion. Users/roles, inventory, customers, invoices,
documents, patients/treatments, students/classes, cases, internal quotations,
deliveries and CRM pipelines are not made public simply because their modules
exist. Inspect the allowlist before proposing a public page for operational data.

## 3. Public resource reads

Resolve `{module, resource}` in `manifest.modules`, require `public_read`, and
GET its exact `public_endpoint` with `X-Tenant-Key: manifest.site.tenant_key`.
Never derive the endpoint by pluralizing a module name or reading an admin URL.

The backend includes fields such as `canonical_path`, `admin_endpoint`,
`workflow`, `actions`, `line_items`, `support`, and `allowed_actions`; their
presence does not authorize an admin operation. The consumer uses the public
subset only. Most resource paths are `/api/v1/<resource>/`, with these important
collision-resolution exceptions:

| Module / resource | Endpoint |
| --- | --- |
| analytics / events | `/api/v1/analytics-events/` |
| membership / plans | `/api/v1/membership-plans/` |
| notifications / subscriptions | `/api/v1/notification-subscriptions/` |
| subscription / plans | `/api/v1/subscription-plans/` |
| subscription / subscriptions | `/api/v1/recurring-subscriptions/` |

`publicRecords()` accepts either a JSON array or an object containing a
`results` array. It does not follow `next` pagination links. An unexpected
successful JSON shape currently becomes an empty array. Feature detail lookup
searches the loaded collection; it does not request Django's detail URL.

Generic public resources filter `status=published` and `visibility=public`.
Some viewsets add resource-specific filters. Dedicated resources such as posts
have their own viewsets, so inspect those when extending their behavior.
Forbidden capabilities/modules return 404; unsupported methods can return 405.
Read schemas remove private fields such as product cost, payment provider
configuration, recipient/manager emails, internal counts and review customer
relations. Frontend hiding is not a substitute for serializer filtering.

## 4. Public form submission

The browser sends this to the consumer, not directly to the backend:

```http
POST /api/public-submit
Content-Type: application/json

{"module":"contact_management","resource":"inquiries","payload":{"name":"Example visitor","message":"Example inquiry"}}
```

The handler re-resolves the manifest with `no-store`, forwards any site-access
cookie as `X-Site-Access` for discovery, requires `public_create`, rejects
unsupported fields, and POSTs to the manifest endpoint with the resolved tenant
header. It does not trust a browser-supplied tenant key or destination URL.
Timeouts: 8 seconds for manifest, 12 for the backend submission, 20 in the UI.

On backend success, Next returns **202 with no response body**. This means the
request was received, not payment captured or a reservation confirmed. Generic
backend submissions get generated slugs and are saved draft/private for review.
Validation errors retain the backend status and readable field messages; 5xx
messages are generalized. Network failures return 502 with uncertain-delivery
wording. A timed-out POST may already have succeeded: do not automatically
retry it or promise that duplicate requests are impossible.

### Current public-create allowlists

The manifest is the runtime authority. These are the current platform fields;
tenant policy can disable the operation. Requiredness comes from `fields` and
backend validation, not from this table.

| Module / resource | Allowed input keys |
| --- | --- |
| contact_management / inquiries | name, email, phone, message, source, reference_image |
| notifications / subscriptions | email, channel, preferences |
| orders / orders | customer, items, shipping_address |
| payments / payment-requests | order_id, amount, currency |
| booking / appointments | customer, date, start_time, service, notes |
| reviews / reviews | author, rating, comment, service |
| membership / memberships | customer, plan, date |
| crm / leads | name, email, phone, company, notes |
| quotation / quote-requests | name, email, requirements |
| subscription / subscriptions | customer, plan, date |
| events / registrations | event, attendee, email |
| admissions / applications | applicant, program, email, notes |
| property_listings / property-inquiries | name, email, phone, property, notes |

`reference_image` is allowed by Django, but the current generic consumer form
does not implement file uploads. See [form behavior](rendering.md#forms).

## 5. Restricted-site access and previews

Browser `POST /api/site-access` accepts `{email?, password?}`. Next adds the
request hostname and calls Django `POST /api/v1/public/site-access/`.
Password-protected sites check the site password. Authenticated/invite-only
sites currently both require an active global user, matching active tenant
membership and a valid password; this is not customer self-registration.

Django issues a signed `site-access` token containing tenant key and access
version, valid for 30 days. Next stores it as `bilzing_site_access`, HttpOnly,
SameSite=Lax, Secure in production, host-only, path `/`, max-age 30 days.
Invalid credentials return 403. Incrementing `site_access_version` revokes old
grants; this token is not an admin session and does not confer resource CRUD.

Preview tokens use the separate `site-preview` signing salt and one-hour
expiry. The legacy developer-only site-builder API can issue `preview_url`.
Preview manifests select draft shell configuration and include unpublished
Page records. Public collection reads still use their ordinary published APIs;
the token is not forwarded by `publicRecords()`. Normal links also do not
propagate `?preview=`. See the security/preview caveats in [Caching](caching.md).

## 6. Analytics

Browser `POST /api/analytics` resolves a manifest without access-cookie
forwarding, then POSTs `/api/v1/analytics-events/` with the resolved tenant key
and `source: "shared-consumer"`. Success is 202. This path does not dynamically
discover an alternate analytics endpoint and is not a proxy for the admin's
analytics reports.

The standard client emits `page_view`, `engagement` on `pagehide`, and
`conversion` for clicks beneath `data-bilzing-conversion`. Fields emitted are
`event_name`, `path`, `page_title`, `duration_ms`, `client_event_id`, and optional
`metadata`. Page views are deduplicated by pathname and performance time origin
within the current JavaScript runtime. Engagement is not a complete SPA
session-duration model. Custom hero events use the same proxy.

Django also allows `occurred_at`, `session_id`, `landing_page`, `referrer`,
`visitor_id`, UTM fields, `device_type`, `value`, and `currency`; the standard
client does not automatically populate all of them. Do not send passwords,
contact form contents, private identifiers or sensitive records in metadata.
No consent-management UI is implemented here. Analytics failure must not be
treated as failure of the visitor's primary action.

## 7. Invalidation and authoring contracts

Consumer `POST /api/revalidate` accepts a bearer secret plus
`{tenant_key, hostnames}`. Its exact behavior is documented in [Caching](caching.md).
The public consumer never calls admin authoring endpoints. Developer React
GET/PATCH/publish contracts are in [React runtime](react-runtime.md).

For schema changes, update backend field metadata, serializer validation,
capability policy, consumer presentation and tests together. Treat resource
names that repeat across modules as a `{module, resource}` pair, never as a
globally unique string.
