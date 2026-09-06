# Rendering and customization

[Handbook](../README.md) · [Contracts](backend-contracts.md) · [React runtime](react-runtime.md)

## Page composition

Django assembles page definitions from published `Page` records and
`site_layout.pages[path]`. If a layout contains a sections array, that array is
used; otherwise page content becomes a `rich_text` section. Hero sections are
merged with the selected published/draft `site_hero`, including source,
variant, title, body, bundle URL and props.

The consumer renders these definitions; it does not have a separate editable
page database. A page that coincides with a generated feature preserves its
authored sections and appends any missing feature read/create portion. The
deduplication helper matches module/resource capabilities, not section titles.
Test overlapping layouts when introducing new aliases.

Example backend layout fragment:

```json
{
  "pages": {
    "/services": {
      "enabled": true,
      "show_read": true,
      "show_create": false,
      "show_in_navigation": true,
      "navigation_label": "What we do",
      "sections": [
        {"id":"intro","type":"rich_text","title":"How we help","body":"Your published introduction."},
        {"id":"services","type":"services","title":"Our services"}
      ]
    }
  }
}
```

## Section registry

The exact mappings live in
[section-registry.tsx](../src/components/section-registry.tsx).

| Section type(s) | Rendering contract |
| --- | --- |
| `hero` | CMS title/body, optional image and explicitly configured primary/secondary actions |
| `custom_hero` | Executable source or HTTPS bundle iframe; no consumer-invented hero copy |
| `rich_text`, `about` | Text paragraphs split on newlines; not an HTML/Markdown interpreter |
| `feature_grid`, `testimonials`, `logo_cloud`, `grid`, `columns`, `stack` | Configured cards from `props.items`; these aliases currently share a renderer, not six independent layout engines |
| `faq` with configured items | Expandable questions/answers; otherwise the FAQ public collection |
| `image` | HTTPS/local image source in props, alt text, optional caption/body |
| `cta` | Title/body and explicit `props.href` + `props.label` |
| `spacer` | Numeric `props.height`, otherwise 32px |
| Registered module aliases | Collection/form using manifest capabilities |
| Unknown type with explicit module/resource | Generic module resolver; fails visibly if unsupported/unavailable |
| Unknown type without a module | Unsupported-section state |

Module alias groups:

| Area | Supported aliases |
| --- | --- |
| Catalog | products, product, product_categories, product_variants, services, service, service_categories |
| Editorial/team | blog, news, authors, blog_categories, team, departments, jobs, careers |
| Social/commercial | reviews, offers, memberships, membership, membership_plans, subscriptions, subscription_plans |
| Visual/location | gallery, albums, gallery_items, projects, portfolio, locations, location |
| Scheduling | events, event, booking, appointments, availability |
| Vertical collections | faq, faq_categories, rooms, room, room_types, menu, menu_sections, menu_items, properties, property, admissions, programs |
| Information | payments, payment_methods, delivery, delivery_zones, social_links, business_profile |
| Submission forms | contact, inquiry_form, newsletter, review_form, membership_form, lead_form, quote_request, subscription_form, event_registration, booking_form, admission_form, property_inquiry, order_form, payment_request |

Collection aliases and form aliases are conceptually distinct. However, the
current generic `ModuleSection` also looks for an available create resource and
may render a form when one is found; it is not as explicit as the feature-page
read/create controls. It also does not load relation option sets like
`PublicFeaturePage` does. Verify custom section composition, rather than
assuming every collection alias is guaranteed read-only.

## Lists, details and empty states

`PublicFeaturePage` selects specialized layouts for FAQs, menu items, reviews,
locations, plans, schedules and other recognized resources, falling back to
cards and record facts. It recognizes common fields (`title`, `name`,
`question`, `description`, `excerpt`, `body`, price, currency and media URLs).
Record detail links use `slug ?? id`; relation defaults use `id ?? slug`.

Generic section collections show at most 12 records. Starter homepage
highlights show at most three records from each of up to three enabled public
collections. Full feature pages show the collection returned by the API;
there is no general pagination/search/filter UI yet.

- A successful empty feature list displays an empty state or eligible samples.
- A failed read displays an unavailable state, not fabricated records.
- Optional shell data such as business profile/social links is best-effort and
  can be omitted on failure.
- Missing record details return not found. During a detail read failure the
  current implementation can also fall through to not found; this is a known
  distinction to improve, not evidence that a record was deleted.

## Navigation

Backend configured navigation order is preserved. The backend appends missing
enabled feature routes, prioritizing public catalog content before utility
forms. The consumer also appends missing routes for compatibility, removes
duplicate hrefs, filters unknown internal destinations, and honors explicit
`showInNavigation=false` for matching features.

The header displays up to five direct top-level links on wide screens and
three on intermediate desktop widths. Every visible route remains available
in the searchable **All pages** dialog (called **Menu** on mobile). Descendant
pages are grouped under their parent; search matches labels, descriptions,
and paths. Native modal focus containment, Escape, backdrop clicks, a close
button, and navigation clicks provide dismissal. Closing restores focus to
the trigger. A skip link targets the main content. Active-path matching
recognizes detail descendants.

Only an explicit `manifest.hero.cta_label` and safe `cta_href` produces the
header action. It is not automatically "Place an order" merely because the
orders module is enabled. Breadcrumbs and contextual next-step links are
derived from routes. Hiding navigation is not disabling access.

Header links accept same-site paths and HTTPS URLs and reject protocol-relative
URLs, whitespace/control characters and backslashes. This helper is not yet
uniformly reused by all footer/section/redirect/iframe paths. Keep URL validation
on the backend and validate any new navigation surface; do not assume all link
handling shares the same guard.

Footer content uses `manifest.footer.links/text` and public business-profile
and social-link records. `navigation.footer` is not directly read by the
current footer component. Brand text uses `site.name`; logo uses branding data.

## Theme contract

The public theme is separate from admin UI configuration. Django merges site
defaults, compatible branding fallback values, then public site overrides.
Admin width keywords such as `wide` must not become CSS lengths; normalization
filters them. The consumer also translates legacy width keywords defensively.

The following keys map to same-name hyphenated CSS variables, e.g.
`primary_color → --primary-color`, except the choice tokens, which select
classes. Exact validation is in
[theme.py](../../bilzing-cms-backend/src/apps/tenants/theme.py).

| Group | All supported keys | Accepted values |
| --- | --- | --- |
| Palette | primary_color, secondary_color, accent_color, background_color, surface_color, text_color, muted_text_color, border_color | Backend-approved hex/rgb()/rgba() forms |
| Width/rhythm | content_width, content_gutter, header_height, section_spacing, page_spacing, card_padding | `0` or nonnegative CSS lengths with px, rem, em, vw, vh, %, ch |
| Borders/radii | border_radius, card_radius, media_radius, control_radius, panel_radius, border_width | Same CSS length rule |
| Type | font_family, heading_font_family | Validated font-family text, not a font download URL |
| Type sizing | body_size | CSS length |
| Type rhythm | body_line_height, heading_tracking | Unitless number; signed px/rem/em tracking or zero |
| Motion | motion_duration, motion_distance | ms/s duration or zero; CSS length |
| Treatment | card_style | flat, bordered, elevated |
| Navigation | navigation_style | solid, glass |
| Shadows | shadow_style | none, soft, strong |

Example values are `content_width: "100%"`, `content_gutter: "28px"`,
`border_radius: "12px"`, `motion_duration: "220ms"`. The backend does not accept
arbitrary `calc()`, `var()`, CSS rules or JavaScript in these validated tokens.
Unknown keys may survive normalization but are not automatically supported by
the renderer. A font-family name does not ensure that font is installed/loaded.

This is a tokenized design system, not complete per-pixel customization. CSS
still contains fixed breakpoints, minimum touch/layout sizes, card spacing and
heading clamps. The content container subtracts at least 32px total gutter,
even if a smaller gutter token is supplied. Independent radius tokens can
override a general radius. Iframe styling does not inherit parent CSS; its
code must apply theme values obtained through the SDK.

Transitions use the route template and CSS with `prefers-reduced-motion`
overrides. Keep those overrides when adding animation. Do not animate layout
in a way that traps focus or prevents visitors from interacting.

## Forms

Controls are generated from `resource.fields` intersected with
`public_create_fields`. Field metadata includes `key`, `label`, `type`,
`required`, `options` pairs, `help_text`, and optional relation metadata.
The runtime is not a generic admin form editor.

- `source` is hidden and set to `website` when allowed.
- Phone is a tel input; date/time/datetime and numeric fields use matching controls.
- Ratings are bounded 1–5; other numeric values permit decimal input.
- Selects use backend choices or published relation options.
- Optional relations without options and optional unconfigured JSON fields
  are hidden. Required relations without choices show an unavailable selector
  and disable submission instead of asking visitors for internal IDs. Required
  checkbox groups are validated before any request is sent.
- File fields are omitted. No multipart upload is implemented in this form.
- JSON item choices use actual published records, not demo samples. Without
  catalog choices, order items use one free-text line per requested item,
  serialized as `{name, quantity: 1}`.
- Prices in item choices are visitor-request data, never trusted totals for a
  future payment workflow. Recalculate and validate them on the backend.
- Sending disables the submit button. Success resets the form; network errors
  retain fields and explain that delivery could not be confirmed.

Related options for feature routes are fetched in parallel from the configured
public resources. A failure currently becomes an empty option list; it is not
an availability guarantee. Generic JSON text may fall back to a string when
parsing fails, leaving final validation to Django. There is no automatic
idempotent retry, cart persistence or payment checkout session here.

## Images and content safety

Images use Next Image with `unoptimized`, so the source/CDN owns image
optimization and caching. Recognized sources are HTTPS and selected localhost
HTTP URLs. Missing media does not create a large fake image card; a failed
loaded image can show a simple fallback. Add actual alt text in the CMS.

Ordinary rich text is rendered as escaped React text, split into paragraphs.
Do not introduce `dangerouslySetInnerHTML` without a defined sanitization
contract. JSON-LD is the intentional script exception: JSON is serialized with
`<` escaped to prevent closing-script injection.

## SEO and auxiliary routes

- Page metadata prefers authored page SEO, then page/record/feature/site values
  according to the dispatcher. Nullish fallback means an explicit empty string
  can suppress a fallback.
- Canonical URLs use the canonical HTTPS hostname unless page SEO overrides it.
- Preview metadata uses noindex/nofollow/nocache and no-referrer.
- JSON-LD comes from the public SEO schema resource.
- `/robots.txt` reads site-level robots text for `noindex`; failure disallows
  crawling with 503. It is not an authentication mechanism.
- `/sitemap.xml` lists authored and enabled feature paths once. It does not
  enumerate every record detail or fully filter per-page noindex rules.
- `/favicon.ico` generates an SVG using tenant initial/theme color. Configured
  SEO favicon metadata is separate from this fallback endpoint.
- Demo samples do not automatically set noindex. Configure demo SEO accordingly.

## Sample content

Samples activate only when `CMS_SAMPLE_CONTENT` is not the string `false` and
the canonical hostname ends in `.<CMS_DEMO_DOMAIN>` (default
`.demo.bilzing.com`) or `.localhost`. A Vercel preview deployment alone does not
make a site eligible. Custom customer domains do not receive samples by default.

Supported fixture collections: services, products, menu-items, faqs, offers,
posts, business-profile, team-members, gallery-items, projects, plans, events,
rooms and properties. Only successful empty public reads use them. Actual
published records replace the entire sample collection, not individual slots.
There are no fake reviews, availability slots, payment methods or real locations.

Samples carry a visible notice and `sample-...` IDs. They are not stored in
Django, offered as form relation choices, or used to submit sample transactions.
Sample detail pages omit their create form. On demo sites only, exact untouched
starter About/Services copy is replaced with labeled examples; custom text wins.
Minimal demo home layouts containing only hero/custom-hero/contact sections
gain public collection highlights after their first section. More developed
CMS compositions are left alone. Set `CMS_SAMPLE_CONTENT=false` to disable
both sample fallback and this starter-home enrichment.
