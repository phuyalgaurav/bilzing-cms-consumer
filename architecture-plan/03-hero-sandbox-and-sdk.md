# Custom hero sandbox and dynamic data SDK

[Index](README.md) · [Contracts](02-contracts-and-admin.md)

## Fixed architectural commitment

The hero remains developer-authored React/JSX running in an isolated iframe. The experience chooses surrounding site structure; the tenant hero can have a bespoke layout, motion and media composition. Experience migration never turns the hero into a fixed universal component or overwrites saved source. This specification concerns the hero region; it does not authorize moving the entire website into an iframe.

The host owns tenant identity, credentials, authorized data access, navigation, analytics and publication. Dynamic hero content comes through an explicit host SDK. No tenant API key or admin JWT is embedded in source.

## Current implementation, verified from code on 23 September

| Location | Responsibility |
| --- | --- |
| [Consumer hero host](../src/components/hero-frame.tsx) | Allowlisted methods, context/media/CTA, height, loading/fallback |
| [Consumer iframe document](../src/lib/hero-sandbox.ts) | React boot, SDK, CSP, library gateway, error/ready messages |
| [Server compiler](../src/lib/compile-hero.server.ts) | Compiles JSX with Babel, bounded in-process result cache |
| [Admin preview host](../../bilzing-cms-admin/components/website/hero-editor.tsx) | Editor execution, tenant-bound draft identity/theme/media context and readiness; live parity remains to be browser-verified |
| [Admin iframe document](../../bilzing-cms-admin/lib/hero-sandbox.ts) | Separate SDK/runtime implementation kept in parity by consumer regression checks |
| [Backend validation](../../bilzing-cms-backend/src/apps/cms/hero_validation.py) and [views](../../bilzing-cms-backend/src/apps/cms/views.py) | JSX validation, developer authorization, drafts and hero-only publish |

Current authoring flow: GET/PATCH /api/v1/admin/react-renderer/ reads/saves site_hero to draft; PATCH accepts only site_hero. POST action publish validates saved custom source, publishes the hero and ensures the home custom-hero section without publishing unrelated site drafts. Staff status plus tenant editor-or-higher membership is required; a tenant owner alone is not a platform developer.

The public source path compiles server-side before building srcDoc; it does not need to compile JSX in the visitor browser on that path. React/ReactDOM and approved libraries still load from external CDNs. Admin preview currently uses browser Babel. render(<Hero />) is required; static imports/exports and server/Node APIs are not supported authoring syntax.

## Existing methods — usable today in the published source sandbox

| Method | Current behavior | Parity limitation |
| --- | --- | --- |
| bilzing.site.get() | Public site, theme, branding, hero and referenced media context | Admin reads signed draft identity/theme and approved placements; both replies are size-bounded |
| bilzing.cta.get() | Configured CTA label and href | Available in admin |
| bilzing.cta.activate() | Host follows configured same-site or HTTPS target | Admin reports preview action instead of navigation |
| bilzing.media.get(slotName) | Resolves hero.media_slots[slotName].media_id to an approved image asset | Existing method; unconfigured or uncleared slots return a safe error |
| bilzing.media.getSlot(name) | Returns the approved asset plus slot ID, crop preset, focal point, caption and contextual alt | Draft/live slot is sourced from the tenant manifest; no unrelated library asset is exposed |
| bilzing.capabilities.get() | Returns the experience ID, SDK method names and only manifest-granted public-read resources | Does not disclose internal endpoints or enable writes |
| bilzing.navigation.list(name) | Returns up to 50 safe links from one named public menu | Rejects unknown menus and unsafe/non-supported URL schemes |
| bilzing.data.list(module, resource, params?) | Reads only manifest-public resources; supports bounded search, ordering and page/page_size/limit, returns at most 50 and streams at most 256 KiB | Filters are limited to search/order/page controls; arbitrary model fields and caller-selected response fields are not exposed |
| bilzing.data.get(module, resource, id) | Resolves one public record by its returned ID or slug from the bounded resource collection | Both hosts return the same public DTO shape |
| bilzing.data.batch({requests}) | Batches up to 8 list/get reads, deduplicates identical requests within the batch, and returns per-operation results/errors | Does not add mutations, wider concurrency or cross-batch deduplication |
| bilzing.content.get(path, sectionId?) | Returns public page title/excerpt and safe section text by exact path/ID | Omits executable hero/custom-HTML sections and arbitrary section properties |
| bilzing.navigation.go(path) | Host navigates to a same-site path | Admin reports preview action |
| bilzing.analytics.track(name, metadata) | Host queues an analytics request; acknowledgment is not proof of backend storage | Admin simulates, does not record traffic |
| bilzing.frame.resize(height) | Numeric, rounded and clamped to 320–900px | Available in admin |
| bilzing.libraries.available() | Current package allowlist | Both runtimes define their own list |
| bilzing.libraries.import(name) | Promise-cached module import | lucide-react 0.468.0 and motion 12.34.3 currently allowed |

These methods read configured/public context. The dynamic SDK surface is now implemented additively in both repositories; the remaining work is broader behavioral parity, signed Admin UI verification, compatibility fixtures and more type-specific runtime use. Data reads never enable a backend module or expose non-public records.

The current iframe has sandbox=allow-scripts with no same-origin, top-navigation, popup or form permission; srcDoc CSP blocks direct fetch connections and nested frames. Assets/fonts and approved executable CDN dependencies have specific CSP allowances. This iframe separation does not provide a guarantee against every form of abuse by executable code; keep the developer authoring boundary and method validation.

## Immediate preservation/parity work

1. Put SDK method names, envelope shapes, media DTOs, library allowlist and compatibility fixtures in one maintained contract. Until a versioned shared package is published for both repositories, use parity checks to prevent drift.
2. Implemented (2026-09-23): Admin `media.get` uses authorized draft placements; additive methods use a tenant-bound, short-lived signed draft manifest to resolve public resources, page content and navigation. A verified demo hostname is required for this Admin preview context. No token or admin JWT is embedded in the iframe.
3. Implemented (2026-09-23): both hosts and SDK runtimes use per-frame UUID channels, UUID request IDs, source/channel/method checks, 32-request active/pending caps, 512 recently-seen IDs retained for 60 seconds, 12-second host fetch aborts, 15-second SDK timeouts, and cleanup on iframe replacement/page exit. Bridge bodies and replies are capped at 256 KiB. Consumer regression asserts SDK method parity. Remaining verification: browser-level spoofed/late-message, timeout and teardown tests in the authenticated editor.
4. Implemented (2026-09-23): iframe `load` only starts the channel ping; skeleton stays until the runtime confirms React render, while runtime errors and a six-second no-readiness timeout select the accessible CTA fallback. Signed local consumer preview was visually checked at 390/768/1440px with dynamic heights 506/500/500 and no horizontal overflow; compile/runtime fallback was also checked. Admin editor's authenticated UI has not been exercised in a live browser; reduced-motion, deliberate external-CDN denial and source-mode/URL-mode compatibility still need verification.
5. Verify source-mode and external HTTPS bundle mode separately. The latter has opaque-origin/expected-origin issues under the sandbox and must not be assumed to support the SDK reliably. Retain source mode as the migration baseline.
6. Preserve source limit (250 KB) and current height bounds. Test mobile content inside those bounds before changing sizing policy. Do not cut content to fit a desktop-only height.

## Additive SDK implementation and remaining gaps

Preserve all existing v1 methods. The following methods now exist in both SDK runtimes; keep the contract tests in sync and do not advertise any capability that its host cannot serve.

| Proposed method | Purpose / result |
| --- | --- |
| bilzing.capabilities.get() | Implemented: current experience, SDK methods and public-read resources only |
| bilzing.navigation.list(name) | Implemented: up to 50 links from one named menu, URL-scheme checked |
| bilzing.media.getSlot(name) | Implemented: approved asset and canonical placement metadata |
| Extend bilzing.data.list with allowlisted query | Implemented in positional v1 form with bounded search/order/page controls; no arbitrary field filters |
| bilzing.content.get(path, sectionId?) | Implemented: safe public page/section text, never executable source or arbitrary props |
| bilzing.data.batch({requests}) | Implemented: at most 8 operations with same-batch deduplication and per-result errors |

Resource examples: School reads admissions/programs and the proposed notices resource; Law reads service_catalog/services and public team profiles; Hotel reads room_management/rooms; Restaurant reads menu_management/menu-items; Retail reads product_catalog/products. Resource existence and public_read must be checked at runtime. Adding a hero method does not enable a backend module.

### Request path

Iframe call → parent validates message/method/query → host looks up resource in the already resolved tenant manifest → same-origin consumer bridge route/server reader → canonical Django public endpoint with the trusted tenant key → validated public DTO → reply to the requesting frame.

The iframe supplies neither a tenant key nor an endpoint URL. The server independently resolves the tenant from the trusted request host and repeats authorization. A client manifest is not permission. Validate id/query values, restrict returned fields and reject module/resource mismatches; no generic proxy and no arbitrary server fetch URL.

Current implementation bounds each hero to 32 pending/active bridge calls, 512 host-seen IDs per 60-second retention window, 256 KiB per hero public-data body/reply, and 12-second host data-fetch aborts; SDK calls reject at 15 seconds, batches at 8 operations and lists at 50 items. Consumer public-data fetches use tenant-tagged CMS caching in production; duplicate operations are deduplicated only within one batch. Search, ordering and page controls are allowlisted, but response-field selection and arbitrary filters are not implemented. Errors must remain safe and must not expose internal URLs or traces.

Keep sensitive student/patient/case/customer/application data inaccessible. A signed draft preview may read draft page/media context; ordinary public-resource endpoints still expose only published public records. Admin obtains its short-lived preview token through the existing developer-authorized preview action, then reads the signed site manifest; no token crosses into the iframe.

Use read data to render a hero without code edits: changing a programme title, featured room or selected media slot updates through publish/cache invalidation. Never hard-code record IDs into every tenant's hero starter; store selected bindings in validated hero settings.

## Writing and live updates

Keep forms in the parent page or navigate to their routes initially. A future bilzing.forms.submit(formId, fields) requires separate public_create schema, field filtering, validation, throttling and explicit user submission. Do not smuggle mutations into data.list/get. No private CRUD, admin actions or direct payments SDK in the hero bridge.

Version one of the data extension can refresh on load/publish invalidation. Live subscriptions, polling, realtime availability and cross-tab synchronization are separate future requirements, not implied by the word dynamic.

## Authoring example: existing API

The slot below must be configured in hero.media_slots. Add skeleton, error/fallback and cancellation handling around asynchronous calls in production source.

```jsx
function Hero() {
  const [data, setData] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => {
    let mounted = true;
    Promise.all([
      bilzing.site.get(),
      bilzing.media.get("hero"),
      bilzing.cta.get()
    ]).then(([site, image, cta]) => {
      if (mounted) setData({ site, image, cta });
    }).catch(() => { if (mounted) setFailed(true); });
    return () => { mounted = false; };
  }, []);
  if (failed) return <p role="status">Explore the website using the navigation above.</p>;
  if (!data) return <div aria-label="Loading introduction" style={{ minHeight: 320 }} />;
  return <section>
    <h1>{data.site.site.name}</h1>
    <img src={data.image.url} alt={data.image.alt} />
    {data.cta.label && data.cta.href && <button onClick={() => {
      bilzing.cta.activate().catch(() => setFailed(true));
    }}>
      {data.cta.label}
    </button>}
  </section>;
}
render(<Hero />);
```

This is an API example, not the visual design to ship. School/law/etc. plans specify their bespoke hero compositions. The parent theme CSS does not enter the iframe; hero source explicitly consumes tokens.

## Acceptance

Run the same saved source in admin preview, signed consumer preview and live consumer. Confirm media identity/crop, configured CTA, theme, resize, libraries and errors. Add denied-resource/cross-tenant/spoofed-message/timeout tests for the new data methods, and verify pending work is cleaned up on navigation. Disable external CDN access to verify a useful host fallback. Existing heroes must render unchanged before any tenant is migrated.
