# Frontend development without a backend

You only need this **consumer repository**, Node.js 22+ and npm. No Django,
Docker, Python, database, account, tenant setup, or separate mock server is
needed. npm needs internet for the initial dependency install; the default
mock website then uses local fixtures and makes no CMS network requests.

## Start here

From `bilzing-cms-consumer`:

```sh
npm ci
npm run dev:mock
```

Open **http://localhost:3000**. You do not need an `.env.local` file. If another
app uses port 3000, run `npm run dev:mock -- --port 3100` and open
**http://localhost:3100**. Stop with Ctrl+C.

The homepage and footer identify the fictional site. All public visitor
modules are enabled by default. Use the header's navigation directory to
browse them, open detail pages, and fill out forms. Successful forms display
“Mock submission accepted. Nothing was sent or saved.” They return HTTP 202,
just like the live submission proxy, with an additional `{ "mock": true }` body.
Submitted data is discarded: reloads do not add records, send email, reserve
appointments, charge money or change any real system. Inspect the request
payload and response in the browser's Network tab when debugging a form.

## Select modules

```sh
npm run dev:mock -- --modules product_catalog,orders,contact_management
npm run dev:mock -- --modules service_catalog,booking,reviews
npm run dev:mock -- --modules menu_management,location_management
```

Selection replaces the enabled list; modules are not implicitly added. Include
related modules yourself (for example `product_catalog` for checkout item
options, `service_catalog` for booking/review service options). Unknown keys
fail with a list of available modules. Stop the server before changing options.

The checked-in catalog covers 29 modules and 53 public resources:

```text
website_pages, media_library, settings, contact_management, seo_management,
analytics, notifications, blog, team_management, service_catalog,
product_catalog, orders, payments, delivery, booking, reviews, offers,
membership, gallery, location_management, crm, quotation, subscription,
events, faq, room_management, admissions, menu_management, property_listings
```

The existing [visitor route table](backend-contracts.md#generated-pages) maps
modules to routes such as `/products`, `/book`, `/checkout`, `/events`, `/menu`
and `/contact`. Supporting resources such as media, SEO and analytics do not
have their own visitor pages. Private admin modules (inventory, users, patients,
and similar operational data) intentionally have no public mock capability.

## Build your website

Edit [src/lib/mock/fixtures.ts](../src/lib/mock/fixtures.ts):

- `site.name`, `site.branding`, and `site.theme` control the shell and theme.
- `site.pages` contains normal manifest pages with ordered sections. Add a
  page such as `/about`, or add a section with `type: "products"` to the homepage.
- `records` replaces a collection using **`module/resource`** as its key. Every
  other public collection gets three generic sample records automatically.

For example, add this entry to `records`:

```ts
"product_catalog/products": [
  {
    id: "1",
    slug: "sample-mug",
    name: "Sample mug",
    description: "Fictional product for layout testing.",
    price: 500,
    currency: "NPR",
    image: "/mock/mug.jpg",
  },
],
```

Put your image at `public/mock/mug.jpg`. The product appears at `/products` and
`/products/sample-mug`. IDs/slugs should be stable and unique within the
collection. Relation options use those IDs. Set a collection to `[]` to test
just that collection's empty state. Use [Rendering](rendering.md) for supported
section types, media fields and theme tokens.

Edit the real components in `src/components/` and styles in
`src/app/globals.css` to develop the design. These are the same components used
with Django. Normal Next.js development updates apply when fixtures or UI
files change. Custom hero code or external URLs you add can require internet;
the default fixtures do not use remote images or hero libraries.

## Exercise failure and empty states

```sh
npm run dev:mock -- --scenario empty
npm run dev:mock -- --modules product_catalog --scenario read-error
npm run dev:mock -- --modules contact_management --scenario submit-error
```

| Scenario | Behavior |
| --- | --- |
| `default` | Fixture collections and simulated successful submissions |
| `empty` | All collection reads return empty lists; manifest/navigation remain available |
| `read-error` | Collection reads return 503, exercising resource error UI |
| `submit-error` | Submissions return a readable 400 error; the form retains entered data |

The commands disable the older sample-content fallback so empty collections
remain empty. Mock validation checks allowed fields, required fields, email,
number, and select values. `modules.json` snapshots the backend public resource
names, capability flags, endpoints and allowlists; form metadata is a simplified
fixture based on the backend catalog's field overrides. It does **not** reproduce
all model/serializer constraints, authentication, signed preview, uploads,
workflows, payment processing, pagination or analytics aggregation. Analytics
is accepted and discarded when its module is enabled. A passing mock test is
frontend evidence, not evidence of a live backend integration.

## Test a production-style build locally

```sh
npm run build:mock
npm run start:mock -- --port 3100
```

Open **http://localhost:3100**. `start:mock` requires a completed `build:mock`.
You can also pass `--modules` and `--scenario` to `start:mock`; pages resolve
fixtures at request time. This is a local Next.js server, not a static export.

Mock commands bind to `127.0.0.1`, use the isolated `.next-mock` build folder,
reject CI/known hosting environments, and reject non-local site hostnames. They
set mock flags only for the child process and override `CMS_API_URL` with an
unreachable placeholder. Unknown mock requests never fall through to Django.
Do not put `CMS_MOCK_MODE` or `CMS_MOCK_LOCAL` in deployment environment files.

To return to the real backend, stop the mock process and use the existing
`npm run dev`, or `npm run build` / `npm start`, with your usual CMS environment.
The normal `.next` build is separate. To reset the mock build cache, delete only
`.next-mock` while its server is stopped; restore fixture edits through your
normal source-control workflow if you want the original sample content.

## Checks and maintenance

```sh
npm test
npm run lint
npm run typecheck
npm run build:mock
```

Regression checks cover all visitor routes/public collections, module selection,
submission validation and failures, local-only guards, and zero CMS network
fallback. When the backend contract changes, update `src/lib/mock/modules.json`
and the fixtures alongside [Backend contracts](backend-contracts.md). Keep
resource keys paired with module keys, and never add private capabilities to
make a public component appear to work.
