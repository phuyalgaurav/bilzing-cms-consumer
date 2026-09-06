# React hero runtime

[Handbook](../README.md) · [Rendering](rendering.md)

## Purpose and authoring boundary

Custom hero source is executable React JSX, not a string interpreted as plain
HTML/CSS. It is developer-authored code saved by the backend and executed in
an isolated iframe. The parent website retains ownership of tenant identity,
approved navigation, analytics and configured CTA values.

The current admin `/website` screen is a **platform-developer React workspace**,
not a tenant-owner website builder. Its backend endpoint is
`/api/v1/admin/react-renderer/`. Access requires an active platform staff user
with the current tenant's editor-or-higher membership. Tenant `super_admin`
alone does not imply global developer status.

| Operation | Request | Meaning |
| --- | --- | --- |
| GET | No body | Returns `site_hero` draft-or-published configuration and `manifest_version` |
| PATCH | `{"site_hero": {...}}` only | Validates and saves custom source to `site_draft_hero` |
| POST | `{"action":"publish"}` | Publishes the saved hero and ensures a home custom-hero section; leaves unrelated drafts unpublished |

The legacy `/api/v1/admin/site-builder/` contract is also developer-restricted.
It manages broader draft configuration and can issue preview links, but the
current React-only admin UI does not expose a complete visual site builder.
Do not write docs or components implying that ordinary tenant owners can use it.

## Source execution

The consumer's [buildHeroDocument](../src/lib/hero-sandbox.ts) produces an iframe
document. It loads Babel Standalone 7.26.0 from unpkg, React 19.2.0 and ReactDOM
19.2.0 from esm.sh, compiles JSX using the classic React preset, and executes it
with these bindings:

| Binding | Use |
| --- | --- |
| `React` | React APIs, hooks and element creation |
| `render(node)` | Mount into the iframe's existing React root |
| `bilzing` | Approved host bridge and library gateway |

Use a component and call `render(<Component />)`. This is not a Next.js module:
there are no server components, server actions, Node APIs, filesystem, process
environment or automatic imports from the parent app. Static ES-module
`import`/`export` and TypeScript syntax are not the supported source format;
the compiler only applies the React JSX preset before evaluating a function.

Illustrative source:

```jsx
function TenantHero() {
  const [context, setContext] = React.useState(null);
  const [cta, setCta] = React.useState(null);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let active = true;
    Promise.all([bilzing.site.get(), bilzing.cta.get()])
      .then(([siteContext, action]) => {
        if (active) { setContext(siteContext); setCta(action); }
      })
      .catch(() => { if (active) setError("This section could not be loaded."); });
    return () => { active = false; };
  }, []);

  if (error) return <p role="status">{error}</p>;
  if (!context) return <p role="status">Loading…</p>;
  return (
    <section style={{ padding: 24, color: context.theme.text_color,
      background: context.theme.background_color }}>
      <h1>{context.site.name}</h1>
      {cta?.label && cta?.href ? (
        <button onClick={() => bilzing.cta.activate().catch(() => setError("No action is configured."))}>
          {cta.label}
        </button>
      ) : null}
    </section>
  );
}
render(<TenantHero />);
```

This demonstrates the API; it is not default business copy to inject into
every site. Keep hooks inside components, clean up effects, provide semantic
controls, responsive layouts and reduced-motion behavior.

## Library gateway

```js
const available = bilzing.libraries.available();
const icons = await bilzing.libraries.import("lucide-react");
const motionLibrary = await bilzing.libraries.import("motion");
```

The current allowlist is `lucide-react@0.468.0` and `motion@12.34.3`, loaded as
bundles from esm.sh. Imports are promise-cached inside the frame. Any other
gateway package name rejects. Packages installed in the parent repository are
**not automatically available** in the iframe, and offline operation is not
guaranteed. React, Babel and gateway dependencies currently require external
CDN access in the visitor's browser.

To add a library, audit it for browser compatibility, React version behavior,
network requirements, license and bundle cost; update both consumer and admin
preview runtimes and test the published iframe. Do not promise arbitrary npm
execution from the current allowlist.

## Host SDK v1

Except library discovery/import, SDK operations return promises resolved via
`postMessage`. The parent only accepts its own iframe's messages and a fixed
method allowlist.

| Call | Result / behavior |
| --- | --- |
| `bilzing.site.get()` | Public `{site, theme, branding, hero}` context, not the full manifest or credentials |
| `bilzing.cta.get()` | `{label, href}` from configured hero CTA |
| `bilzing.cta.activate()` | Navigates to configured same-site path or HTTPS destination; rejects absent/invalid destinations |
| `bilzing.navigation.go('/contact')` | Same-site path navigation; external destinations reject |
| `bilzing.analytics.track(name, metadata)` | Requests analytics delivery; `{tracked:true}` means queued by the parent, not confirmed by Django |
| `bilzing.frame.resize(height)` | Rounds/clamps numeric height to 320–900px and returns `{height}` |
| `bilzing.libraries.available()` | Current approved package names |
| `bilzing.libraries.import(name)` | Promise of the selected module namespace |

Event names must match a letter followed by up to 63 letters/digits/underscore/
colon/hyphen. Navigation success changes the top-level page and does not return
a separate success reply before leaving. Bridge requests have no general
timeout/cancellation mechanism; a missing parent reply can leave a promise
pending. Never send sensitive data through analytics metadata.

## Isolation and size limits

The iframe has `sandbox="allow-scripts"` and `referrerPolicy="no-referrer"`.
There is no `allow-same-origin`, form submission, popup or top-navigation grant.
Inline source uses a restrictive CSP: default none; inline/eval scripts plus
unpkg/esm.sh; inline styles; HTTPS/data/blob images; HTTPS/data fonts; no fetch
connections, nested frames, objects, base URLs or form actions.

This deliberately permits React/Babel execution while separating it from the
parent DOM and cookies. It is not permission to execute code in the backend,
read private CMS records or use parent secrets. The parent CSS does not cascade
into the iframe; retrieve and apply public theme tokens explicitly.

Backend validation limits source to 250 KB and frame height to 320–900px. The
consumer independently clamps height. The frame is not wrapped in a decorative
card; its layout still lives inside the site's page structure. Responsive code
should request a new height as needed and avoid resize loops.

Source compilation/synchronous startup errors display a runtime-error message.
There is no comprehensive React error boundary for all later asynchronous or
render errors. Test actual browser execution, not only source-string presence.

## External bundles and verification

If source is absent, `HeroFrame` accepts an HTTPS bundle URL. This is a separate
document, not a server-side npm bundle executed in the parent. The source-mode
CSP is injected only for `srcDoc`; externally served documents need their own
appropriate policy. The external-bundle message bridge checks the URL origin,
while sandboxed documents without same-origin permission can have opaque
origins. Verify that path end-to-end before relying on its SDK; source mode is
the developer editor's current normal path.

Before publishing, test: mounting, hooks, each used library, missing CTA,
same-site navigation, narrow/wide layout, height changes, reduced motion,
network/CDN failures, console errors, and lack of parent DOM/cookie access.
Do not expand iframe permissions to make one library work without a separate
security review.
