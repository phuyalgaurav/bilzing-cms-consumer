# Bilzing consumer runtime

The public-facing half of Bilzing's modular, multi-tenant website platform.
One Next.js deployment renders many businesses' websites. Django resolves the
hostname and supplies the published pages, public capabilities, navigation,
theme, and React hero configuration. This is **not the admin app**, a static
landing-page template, or a separate frontend build for each tenant.

The consumer turns the backend contract into a usable visitor experience
without exposing operational records or inventing tenant content. Public forms
submit requests; they do not imply completed payments, confirmed reservations,
or fulfilled orders.

## Developer handbook

These documents describe the checked-in implementation as of 2026-09-06.
They are not evidence that a particular production deployment contains it.

| Read | Purpose |
| --- | --- |
| [Architecture and ownership](docs/architecture.md) | Product model, tenant isolation, request flow, routing and source map |
| [Backend contracts](docs/backend-contracts.md) | Manifest schema, every visitor route, public reads/writes, access and analytics |
| [Rendering and customization](docs/rendering.md) | Sections, theme tokens, navigation, forms, images, SEO and sample content |
| [React hero runtime](docs/react-runtime.md) | Executable JSX, library gateway, SDK, isolation and developer publishing |
| [Caching and publication](docs/caching.md) | Cache layers, keys, TTLs, invalidation, preview and stale-content investigation |
| [Backend-free local development](docs/local-mock.md) | Frontend-only mock mode, fixtures, module selection, scenarios and local builds |
| [Development and operations](docs/operations.md) | Environment, local setup, deployment, tests, limitations and extension workflow |

Start with Architecture, then Backend contracts. Read Caching before changing
data fetching, publication, domains, access rules, or deployment topology.

## Frontend-only local development

No backend available? Run this consumer repository on its own:

```sh
npm ci
npm run dev:mock
```

Open **http://localhost:3000**. All public modules use fictional local data and
forms are simulated. Select modules, customize pages/data, test failures, and
run local builds with the [backend-free development guide](docs/local-mock.md).
No Docker, Django, database or environment file is required.

## Quick start

From the workspace containing the backend, admin, and consumer repositories:

```sh
npm run local
```

This prepares Django and starts the shared local frontends. Open
[Acme](http://acme-local.demo.localhost:3000) or [Northline](http://nike-local.demo.localhost:3000).
Use a hostname assigned to a tenant; plain localhost is not automatically one.

To run only the consumer against an already running backend, create a local
environment file from [.env.local.example](.env.local.example), then:

```sh
npm ci
npm run dev -- --port 3000
```

## Quality checks

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

With the seeded local backend running, `npm run verify:local` provides older
integration checks. Its hero-source assertion is currently out of sync with
the JSX seed; [Operations](docs/operations.md) explains this limitation and what
each check proves.

## Non-negotiable boundaries

- Resolve identity from the hostname and trusted manifest. Never choose a fallback tenant.
- Render only Django's public capabilities. Hiding a link is not authorization.
- Keep published content separate from drafts and sample records.
- Keep admin credentials, private records and secrets out of public payloads and the iframe.
- Preserve backend ownership of hero/CTA content and site configuration.
- Do not describe a request submission as a completed commercial transaction.
- Never share-cache preview or access-authorized manifests.

The implementation has important limitations around private resource access,
draft resource previews, uploads and transaction completion. Read the explicit
[known boundaries](docs/operations.md#known-boundaries-and-gaps) before extending it.
