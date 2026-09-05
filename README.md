# Bilzing shared consumer

One Next.js runtime renders every public tenant site from the hostname-resolved Django `SiteManifest`. It contains no tenant-specific content or routing.

## Empty-site previews

Demo and local tenant hostnames show clearly labeled sample records for supported
empty collections (including services, products, menus, news, team, portfolio,
offers and FAQs). Published records replace samples automatically. Failed API
reads remain errors, not sample content. Samples are never inserted into Django,
used as transaction choices, or shown on customer custom domains. Set
`CMS_SAMPLE_CONTENT=false` to disable this fallback. The demo hostname suffix
defaults to `demo.bilzing.com`; use `CMS_DEMO_DOMAIN` for another deployment.
Minimal starter demo homepages
also show highlights from enabled public collections; custom page compositions
and React heroes remain CMS-owned.

Run `npm test` for navigation, sample isolation and public-submission regression
checks. These use mocked submissions and do not create production records.

The consumer is deliberately presentation-only. Django and the tenant admin
own enabled modules, page composition, section order, copy, hero content, CTA
content, links, labels, theme tokens, access policy, and publication state. The
consumer does not synthesize a hero or CTA when those values are absent.

## Tenant-controlled design system

The Website editor owns a published `site_theme` token set for the consumer.
It controls the complete shared visual system rather than a small color swatch:
palette, border color and width, separate card/media/control/panel radii,
content width and gutters, header and section rhythm, card padding, body and
heading typography, motion timing and distance, card treatment, navigation
treatment, and shadow treatment. Django validates every value before it can
become a CSS custom property. The consumer only reads this approved set and
keeps resilient defaults for older tenants. The tenant admin's `admin_theme`
remains independent, so changing the public website never restyles the CMS.

Read sections and submission sections remain separate controls. For example,
`reviews` displays published reviews while its form uses the public-create
contract. The backend feature catalog supplies the canonical route and safe
defaults; the tenant Website editor can independently hide the collection,
hide the form, change the page copy, add introductory sections, or disable the
route.

The runtime also provides capability-gated feature routes for the common public
site journeys: blog, team, careers, services, products, checkout, payments,
delivery, booking, reviews, offers, memberships, galleries, portfolio,
locations, lead and quote capture, subscriptions, events, FAQs, rooms,
admissions, menus and properties. CMS-authored pages keep their copy and section
order at the same URL; if they do not place the matching enabled capability, the
runtime appends it once so an enabled feature cannot silently become unusable.
The route catalog itself is returned in the manifest, so the consumer has no
tenant-specific route ownership. Generated feature routes are available only
when the manifest explicitly exposes the required public-read or public-create
resource. Private operational modules such as patients, students, cases,
customers, inventory, invoices and documents never become public pages.
Enabled visitor routes are included in primary navigation by default. The
tenant Website editor can hide individual routes or change their labels. The
consumer derives a hierarchy from those routes: related paths sit beneath their
parent journey, an explicitly configured hero CTA can become the single
header action, and overflow routes move into a `More` panel. Mobile
navigation always exposes every visible parent and child route. Inner pages add
backend-derived breadcrumbs and contextual next steps, while the home page
offers a route overview. None of these navigation surfaces invent tenant copy,
hero content, or calls to action.

Anonymous manifests and public resource reads use tenant-scoped Next.js cache
tags with a five-minute fallback TTL. Django calls `/api/revalidate` after
public tenant configuration, domain, page, navigation, or resource changes.
Set the same `CACHE_REVALIDATE_SECRET` value in the consumer and
`SHARED_CONSUMER_REVALIDATE_SECRET` in Django. Preview and restricted-site
access responses are never stored in the shared cache.

## Local two-tenant test

This uses real Django tenant databases and the same running Next.js process for both sites.

1. Prepare and run Django:

   ```sh
   cd ../bilzing-cms-backend
   docker compose -f local.yml up -d --build db redis web
   docker compose -f local.yml exec web python src/manage.py seed_shared_runtime_demo
   ```

2. In another terminal, run this consumer:

   ```sh
   cp .env.local.example .env.local
   npm install
   npm run dev
   ```

3. Open [Acme](http://acme.localhost:3000) and [Northline](http://nike.localhost:3000). Modern browsers resolve `*.localhost` to loopback without hosts-file changes.

4. With both servers running, verify tenant isolation, sitemap and robots
   routes, and executable custom-hero source for both tenants:

   ```sh
   npm run verify:local
   ```

The seed is idempotent. It creates distinct hostname mappings, themes, layouts,
enabled modules, pages, navigation, code-defined sandbox heroes, and published
service or product records. Each custom hero is executable JSX: it runs inside
an isolated iframe with React and ReactDOM, can use React hooks, and can opt
into the approved `lucide-react` and `motion` package gateway. The same source
is previewed in the CMS and executed on the public site; it is not converted
into visual-editor fields. The seed never invokes legacy per-tenant frontend
deployment.
