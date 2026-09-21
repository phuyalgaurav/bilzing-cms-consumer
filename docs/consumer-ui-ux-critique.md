# Everest Valley Consumer Image and Media UX Audit

Date: 2026-09-20  
Status: Living audit and implementation brief. The completed slice below reflects verified implementation; unchecked work remains required.  
Public site: `http://everest-valley-local.demo.localhost:3000/`  
Tenant admin: `http://everest-valley-local.admin.localhost:3002/media`

## Executive verdict

The school site no longer has a broken image pipeline, but it does not yet have a fully consolidated one.

Every image currently visible across the public school pages resolves through three tenant-owned Media Library assets. The five layout placements and three News records now use stable media identities. The admin exposes layout placements, post featured-media selection, reuse locations, preset selection, captions, normalized focal controls, desktop/mobile crop previews, draft preview, and image-only publishing for composition changes. This is a substantial and correct foundation.

The visual result is still thin and the system boundary is incomplete:

- only three unique photographs carry the entire six-page school site;
- Home receives three layout placements while News reuses the same three source photographs, so the improved editorial hierarchy still exposes the undersized library;
- Student Life promises sport, music, clubs, service, arts, and friendships but illustrates only sport;
- the admin can replace and semantically configure five existing slots but cannot add a new placement or compose a page in visual context;
- the picker gives editors almost no information for choosing a suitable image;
- layout, custom-hero, Page, and Post featured images use media IDs, while SEO, branding, galleries, partner logos, and many module records still use URL strings;
- the consumer has a central resolver for composition images, but other renderers still discover images from arbitrary URL-shaped fields;
- responsive derivatives, focal crops, rights data, and asset-derived placeholders do not exist.

The current state is best described as **a sound five-placement vertical slice, not a complete media system**.

## Evidence and test boundary

This audit combines live browser inspection with current source inspection.

### Live public verification

The sitemap intentionally exposes six routes. Every route was loaded at 320, 390, 768, 1024, and 1440 pixels.

- 35 school route/viewport combinations passed, including a canonical News detail route not advertised separately in the sitemap.
- All expected layout, News listing, and News detail images decoded successfully.
- Every rendered school photograph used a backend `/media/` URL.
- The custom homepage hero resolved exactly one declared media slot.
- No route overflowed horizontally.
- Every route had exactly one main `h1`.
- No serious or critical automated WCAG violation was reported.
- No technical “Please wait,” hero error, or raw runtime failure leaked to visitors.

The wider audit also exercised two other tenant presentations, for 45 total tenant/viewport combinations. Those tenants are not evaluated visually in this school-specific document.

### Live admin verification

The Everest tenant currently has:

- three active image assets;
- five public website placements;
- one homepage custom-hero placement;
- two homepage content-image placements;
- one About placement;
- one Student Life placement;
- accurate current reuse counts of 1, 2, and 2;
- draft preview and image-only publish actions;
- default, contextual, and decorative alternative-text modes.
- a Post featured-image picker that stores a Media Library asset ID rather than a delivery URL.

### Important limitation

The automated pass proves loading, decoding, canonical URLs, basic responsiveness, and serious accessibility failures. It does **not** prove that a crop is aesthetically correct, a photo is authentic, rights are valid, an image is editorially appropriate, or a page contains enough visual evidence. Those are the main subjects of this audit.

## Current end-to-end flow

### What is consolidated now

```text
Upload in tenant admin
    → MediaBlock with stable asset UUID and server-inspected file facts
    → Existing site-layout or custom-hero placement stores media_id
    → Draft preview
    → Image-only publish
    → Public manifest includes referenced active media DTOs
    → resolveMedia() / bilzing.media.get()
    → SafeCmsImage or sandboxed custom hero
```

This path is understandable, tenant-scoped, previewable, and deletion-aware.

### Where consolidation still breaks

```text
SEO / logo / gallery / remaining module image field
    → MediaPicker often returns a delivery URL
    → URLField or JSON string stores that URL
    → Public resource payload returns the string
    → consumer guesses image meaning from image/image_url/cover/url/src
    → no durable asset relationship or complete usage graph
```

The admin UI looking like a media picker does not make this second path canonical. If the destination stores a URL, the asset's identity, usage, crop intent, and lifecycle are still lost.

## Page-by-page image critique

| Page | Current imagery | Harsh assessment | Required direction |
| --- | --- | --- | --- |
| Home | Campus hero, learning laboratory, student life | The only page with a real visual narrative. The quality is good, but three of the site's five placements are spent here. Both body photographs use the same full-width 16:9 treatment, so the second half feels mechanically repeated. | Keep the three roles, but formalize them as `hero`, `learning`, and `community` presets. Give each a deliberate crop and focal point. Do not add more homepage photography until interior pages are adequately covered. |
| About | Reuses the learning-laboratory asset | The image supports the “craft” message, but it arrives late and merely repeats Home. It proves a classroom exists; it does not establish identity, leadership, campus, history, or values. | Support an optional page hero/intro image and at least one distinct editorial placement. A real school should prefer an authentic leadership, campus, or classroom image that adds new evidence. Reuse should remain allowed, not be the default. |
| Admissions | No image | Image-free is defensible for a focused form, but the page is visually sterile and asks families to commit without showing the visit or welcome experience. The large empty introductory areas make the absence feel accidental rather than intentional. | Define an optional `admissions_intro` or `visit` placement. The template must also support an explicit “text-only page” choice so absence is intentional and not treated as missing data. Never put a decorative image inside the form merely to fill space. |
| Student Life | Reuses the football/social image | One photograph is asked to represent sport, arts, performance, clubs, service, music, and friendship. It cannot. The image makes the page read as “sports” while the copy claims broad co-curricular life. | Add a small editorial gallery or three card-image placements mapped to the actual categories. Require real, rights-cleared media; if only one image exists, narrow the copy rather than imply unsupported breadth. |
| News | Three image-backed story cards and image-backed detail pages | The functional failure is fixed: cards are scannable, link to tenant-owned `/news/<slug>` routes, and the same canonical media reference drives listing and detail rendering. The remaining visual weakness is reuse: all three photographs already appear elsewhere, so News still lacks genuine event-specific evidence. | Keep the canonical Post relationship and designed text-only fallback. Add authentic story-specific media as editors publish real news; do not fabricate stock thumbnails. Preserve the tenant-configurable public route rather than hard-coding `/blog` into the consumer. |
| Contact | No image | This is acceptable. The form is the task. Adding a generic stock photograph would reduce trust. The missing useful visual is practical location evidence, not decoration. | Keep the primary flow image-light. If the school supplies it, support a canonical campus entrance image, map/location preview, or accessibility/arrival image tied to a location record. |

## Cross-page visual problems

### P0 — The visual system has no image strategy, only available slots

The template does not encode why an image exists. It knows that a slot can hold an image, but not whether that slot is an identity hero, editorial evidence, portrait, news thumbnail, gallery item, logo, diagram, or decorative texture. Consequently every choice falls back to a broadly cropped rectangle.

#### How to fix

1. Define a small preset vocabulary in the dynamic section/resource contract: `hero`, `page_intro`, `editorial_wide`, `card`, `portrait`, `gallery`, `logo`, and `social_share`.
2. Every preset must declare intended aspect ratio, allowed media kind, minimum source dimensions, responsive `sizes`, loading priority, crop behavior, and whether contextual alt/caption is required.
3. Store the preset on the placement, not the asset. One asset may be used as a wide editorial photograph and a square card with different crops.
4. Let a tenant intentionally select “no image” where the preset is optional.
5. Make the consumer renderer select presentation from the preset rather than from arbitrary component-specific CSS.
6. Do not hard-code school-specific preset choices into the shared consumer. The backend manifest must declare them.

Acceptance gate: an editor can explain the role of every public image, and the renderer can determine its shape and behavior without inspecting a field name or page slug.

### P0 — “Every image is media” is true only for five layout placements

The current layout, hero, Page/Post featured images, Gallery Item images, Service primary images, and Product primary images are canonical. Their models retain read-only legacy URL fields only for migration compatibility; new writes use MediaBlock identities, public DTOs carry the asset metadata, and usage guards cover each migrated relation. The rest of the platform is not consolidated. SEO open-graph images, business-profile logos/covers, team avatars/photos, events, rooms, properties, programs, album/project images, job photos, product variants/categories, and many other resource fields remain URL-backed. Multi-image gallery values on products/properties remain arrays of URL strings. Partner logos have a direct `next/image` path. The feature-page renderer still searches legacy `image`, `image_url`, `cover_image`, `thumbnail`, `photo`, `url`, and `src` during the migration window.

#### How to fix

1. Inventory every image-bearing model field and JSON shape. Produce a migration table with model, field, current type, public renderer, admin control, and expected preset.
2. Add canonical media-reference fields without deleting old URL fields in the same release.
3. Backfill URL values by matching tenant MediaBlock storage paths/checksums; create reviewed tenant assets only where the source is verifiable.
4. Return media IDs or constrained media-reference objects from admin/public resource serializers.
5. Update the resource contract so `media` and `media_list` mean asset references, not URL-shaped strings displayed with a picker.
6. Extend the usage resolver across published and draft pages, posts, SEO, branding, galleries, and every concrete module resource.
7. Switch each consumer renderer to the central resolver and preset renderer.
8. Keep legacy URL reads during the migration window, but reject new URL writes once a resource is migrated.
9. Remove URL columns and compatibility readers only after a tenant-by-tenant inventory reports zero remaining references.

Acceptance gate: searching public/admin payloads and persisted public content finds no newly writable image delivery URLs; every rendered image can be traced to one tenant MediaBlock and every MediaBlock reports all draft and published uses.

### P0 — The editor can replace slots but cannot compose image meaning

The new “Website image placements” panel is useful, but it is a replacement console, not a page image editor. It cannot add a placement, change a preset, edit a caption, set crop intent, reorder a gallery, or show the page context around the image. It also sits above the asset library on one very long page, mixing “where the site uses images” with “what files exist.”

#### How to fix

1. Keep the Media Library as the asset repository.
2. Move placement editing into the authoritative Pages/Website composition experience, grouped by public path and section order.
3. Give every image-bearing section an “Edit image” control that opens the same shared picker.
4. Show a page preview beside or immediately after the control, including desktop and mobile crops.
5. Link each placement to its asset detail and each asset back to named placements.
6. Retain a global “Website images” overview, but make it an audit view grouped by page—not the only editing surface.
7. Preserve the image-only draft/publish boundary so editors cannot accidentally publish unrelated copy or JSX.
8. Keep the custom hero source developer-only while keeping declared media slots editor-controlled.

Acceptance gate: a tenant editor can start from a public page, identify every image in visual order, replace or intentionally remove it, preview both major crop modes, and publish only image changes without developer access.

### P1 — Crop behavior was hidden and destructive; the composition slice is now controlled

The canonical composition-placement path now stores normalized placement-level focal coordinates, exposes the actual preset ratio in the selected-image preview, shows desktop and mobile crop frames, and applies the same `object-position` in the consumer. Preset, caption, focal point, media identity, and alt state are copied together by image-only publishing and participate in draft/live comparison. The remaining limitation is breadth: module resources, Page/Post featured-media controls, asset-level defaults, and generated derivatives do not yet share this crop contract.

#### How to fix

1. Add normalized focal coordinates to the asset as a default; placement-level overrides are implemented for composition images.
2. Extend the implemented placement-level focal override to Page/Post featured media and migrated module resources.
3. Store crop mode and optional safe-area intent with the placement preset.
4. Apply focal data consistently through CSS `object-position` or generated crop parameters.
5. **Completed for composition placements:** show the actual target aspect ratio in the selected-image control.
6. **Completed for composition placements:** provide desktop and mobile preview frames before save.
7. Warn—not silently crop—when an asset is below the preset's minimum dimensions or is an unsuitable orientation.

Acceptance gate: the subject remains intentionally framed in desktop and mobile previews, and the admin preview crop matches the consumer crop.

### P1 — The picker helps choose a file, not the right image

The placement-aware modal now shows dimensions, file type, alt readiness, named public usages, and a visible resolution warning; compatible images sort first. It also provides orientation, usage, and accessibility filters, while debounced text search queries the server even when the page supplied an initial asset list. Rights, creation date, tags, and true cursor pagination remain absent, and an unfiltered browse still stops at the server's maximum page size.

#### How to fix

1. **Completed for website placements:** pass preset dimensions and the current placement context into the picker.
2. **Partially completed:** show dimensions, file type, named usages, alt readiness, and rights status. Add creation date and explicit orientation labels.
3. **Partially completed:** rank resolution-compatible images first and warn below the preset minimum. Add aspect-orientation scoring rather than relying only on dimensions.
4. **Partially completed:** add orientation, used/unused, alt-readiness, and rights-status filters. Add tags and date filtering.
5. **Partially completed:** text search is now server-backed and retrieves up to the API maximum rather than filtering only the parent preload. Add cursor or page controls for unfiltered browsing beyond 100 assets.
6. **Completed for currently indexed usages:** show real named placement strings rather than an opaque count.
7. Distinguish actions clearly: “Select existing,” “Upload new,” and eventually “Replace asset everywhere.”
8. Preserve keyboard navigation, accessible names, and image-only filtering.

Acceptance gate: an editor can choose an appropriate asset from a library of thousands without guessing from a cropped thumbnail or knowing its filename.

### P1 — The site has too little authentic visual material

Three technically polished images are not enough to sustain a school site. Reuse on Home, About, and Student Life creates coherence at first glance but quickly exposes the demonstration nature of the content. Images are not decoration here; they are evidence of environment, teaching, community, and activity.

#### How to fix

1. Establish a minimum editorial set, not a fixed universal count: campus/arrival, learning, community, student life, staff/leadership, and recent news/event coverage where those claims appear.
2. Use only authentic, approved tenant media. Do not invent facilities, students, achievements, uniforms, or activities with generic generation.
3. Add a content-readiness report that identifies pages whose copy makes visual claims without supporting media.
4. Allow purposeful image reuse, but show a “reused in N placements” warning during selection.
5. Prefer fewer honest images over stock-photo saturation.

Acceptance gate: every major visual claim has relevant, rights-cleared evidence, and no photograph is reused merely because the library lacks alternatives.

### P1 — Usage and lifecycle are incomplete outside composition roots

The Media Library correctly protects the three current assets because usage is detected in live/draft site layout, hero documents, Pages, and Posts. Archived assets now have a tenant-scoped restore API, an audited restore event, and a visible archive/restore workflow in the Media Library. Protection still does not cover URL-backed resources, SEO, branding, or every module; replace-here/everywhere and controlled purge remain absent.

#### How to fix

1. Build a normalized usage index covering asset ID, tenant, owner type, owner ID, field/slot, draft/published state, page path, and preset.
2. Update it transactionally or derive it authoritatively at write/publish time.
3. Block archive when published usage exists unless the editor chooses and previews replacements.
4. Add “replace this placement” and “replace every usage” as separate workflows.
5. **Completed:** add restore for archived media, with tenant permissions and activity history.
6. Allow permanent purge only for an unused archived asset after retention policy and audit-log checks.
7. Invalidate manifest/CDN data only after the reference mutation succeeds.

Acceptance gate: archive, restore, replacement, and purge cannot produce a broken public image, and every action has an auditable actor and affected-placement list.

### P1 — Rights and provenance now exist, but tenant policy and reporting remain incomplete

MediaBlock now stores source URL, photographer/credit, copyright owner, rights status, expiry, and private rights notes. Editors can maintain those facts in the Media Library; the picker labels and filters rights state, disables restricted/expired choices, and warns on unknown status. Publish validation rejects restricted or expired assets, and anonymous manifests/resource DTOs stop exposing an asset if its permission later becomes invalid. The remaining gap is policy sophistication: unknown status currently warns rather than blocks, consent references are still unstructured private notes, and there is no rights-expiry dashboard or scheduled notification.

#### How to fix

The following first-class asset fields are implemented:

- source/original URL;
- photographer or credit line;
- copyright owner;
- license/permission basis;
- consent or release reference where applicable;
- rights status: unknown, cleared, restricted, expired;
- expiry/review date;
- internal notes not exposed publicly.

Publishing rejects expired/restricted assets and warns on unknown status. Credits are part of the public asset DTO and are renderable by shared hero/editorial placements when no placement caption overrides them. Add tenant-selectable unknown-rights policy, structured consent references, expiry reporting, and notifications before closing this issue.

Acceptance gate: an administrator can answer who supplied an image, whether it may be published, when permission expires, and every public location using it.

### P2 — Delivery is functional but not responsive

`SafeCmsImage` receives good `sizes` hints, but images are rendered `unoptimized` and the manifest provides one original URL per asset. The 2200×1238 hero file is sent to both desktop and small mobile contexts. There is no `srcset` derivative contract, dominant color, blur data, or explicit production cache evidence in this local audit.

#### How to fix

1. Generate width-aware AVIF/WebP derivatives at ingestion or through a trusted image service.
2. Put derivative descriptors in the public media DTO: URL, width, height, MIME type, and byte size.
3. Select variants through one renderer using the placement's `sizes` and preset.
4. Preserve the original as a protected source; do not use it by default in card/mobile placements.
5. Add dominant-color or blur metadata derived from the actual asset.
6. Configure immutable caching for content-addressed derivatives and revalidation for mutable manifests.
7. Verify real production response headers and transfer sizes; do not infer them from local Django behavior.

Acceptance gate: a 390-pixel viewport does not download a 1600- or 2200-pixel original when a smaller approved derivative exists, and replacement invalidation is deterministic.

### P2 — Loading states are generic rather than image-aware

The earlier raw waiting text has been removed. The custom hero uses a structural skeleton and `SafeCmsImage` uses a loading layer backed by a dominant color calculated from the actual upload. Failed meaningful images preserve the preset geometry, retain their accessible description, show a restrained “Image unavailable” state, and emit an asset-ID-only diagnostic event; decorative failures remain hidden from assistive technology. The browser audit actively delays one canonical request to verify the asset-derived loading color and blocks another to verify the failure state. The remaining weakness is that no compact blur placeholder or responsive derivative exists, and the diagnostic event still needs a production telemetry subscriber.

#### How to fix

1. **Dominant color completed:** ingestion calculates it, the public media DTO carries it, and the shared renderer uses it. A compact blur placeholder remains optional future work.
2. Reserve exact aspect ratio from derivative metadata before loading.
3. **Completed:** use asset-derived loading colors and disable shimmer animation under reduced motion.
4. **Completed for shared consumer images:** meaningful failures preserve layout and accessible meaning; decorative failures are semantically hidden.
5. **Partially completed:** failures emit an asset-ID-only event instead of a raw URL. Add placement IDs and connect the event to production telemetry.
6. **Partially completed:** the browser audit verifies delayed, aborted, HTTP 404, and wrong-MIME responses. Add the archived-asset race case.

Acceptance gate: no page flashes raw waiting copy or collapses during loading, and a failed asset is diagnosable without exposing technical details to visitors.

### P2 — Alternative text is improved but not governed end to end

The five placement controls now correctly distinguish inherited, contextual, and decorative text. That distinction does not yet cover every resource renderer. Some renderer fallbacks use the record title, and galleries historically generated labels such as “Gallery image 1,” which describe interface order rather than content.

#### How to fix

1. Preserve three explicit states on every placement: inherit asset default, contextual override, decorative.
2. Do not treat a title or filename as valid alt text automatically.
3. Require a reviewed default description before a meaningful asset can publish, or require an override at the placement.
4. Never generate “image N” alt text.
5. Keep captions and credits separate from alt text.
6. Add an accessibility report listing published meaningful placements with missing/weak descriptions and decorative images used in suspicious semantic contexts.

Acceptance gate: every public image has an intentional accessibility state, and changing an asset title never silently changes its alt text.

## Four isolated implementation workstreams

The work below is intentionally separated so four agents or teams can operate concurrently. Each stream owns different files and contracts. Interface changes must be agreed in the shared contract table before implementation, but one stream should not need to rewrite another stream's internals.

### Stream A — Public visual composition and page coverage

**Owns:** school layout/seed content, page section definitions, page-specific image strategy, captions, and browser visual assertions.  
**Does not own:** MediaBlock schema, resource migrations, admin picker internals, derivative generation.

Tasks:

1. Define the image role for each of the six current pages.
2. Add backend-declared optional slots/sections for About, Admissions, Student Life, News, and Contact where the page strategy calls for them.
3. **Completed:** News listings and details consume canonical featured media and use the backend-declared `/news` detail base.
4. Add gallery/card arrangements only where authentic media exists.
5. Reduce repeated full-width treatments and verify rhythm at all five viewport widths.
6. Extend the browser audit to assert intended placement counts/presets per route, not just successful decoding.

Done when: the page matrix above is satisfied with real tenant media, each absence is intentional, and screenshots show a coherent visual narrative at 390 and 1440 pixels.

### Stream B — Tenant admin image experience

**Owns:** Website/Page placement UI, MediaPicker, Media Library information architecture, crop/focal UI, contextual alt/caption controls, and admin usability tests.  
**Does not own:** consumer renderer CSS, backend storage implementation, resource-model migrations.

Tasks:

1. Separate asset management from page placement editing while retaining cross-links.
2. Group placement overview by page and public order.
3. **Completed for composition placements:** add preset-aware selection, suitability warnings, page names, and actual usage locations. Resource migrations remain separate Stream C work.
4. **Completed for composition placements:** add desktop/mobile crop previews and focal-point controls against the contract from Stream D.
5. Replace fixed preload behavior with paginated search/filtering.
6. **Restore completed:** design replace-here/everywhere flows against the remaining lifecycle APIs from Stream C.
7. Add keyboard and screen-reader interaction tests for picker, crop control, and publish states.

Done when: a junior editor can find a page image, understand its role, select a suitable asset, preview the real crops, save a draft, and publish without opening developer tools or interpreting storage URLs.

### Stream C — Canonical media contract, migrations, and lifecycle

**Owns:** backend models, serializers, module resource contract, migrations, usage resolver/index, archive/restore/replace/purge APIs, rights fields, and backend tests.  
**Does not own:** public layout styling, admin visual design, image rendering implementation.

Tasks:

1. Produce and commit the full image-field migration inventory.
2. Define canonical single and ordered-list media-reference schemas.
3. **Pages, Posts, Gallery Items, Services, and Product primary images completed:** migrate SEO/branding next, then the remaining concrete module resources and multi-image galleries.
4. Make `media`/`media_list` contracts return identities and placement metadata rather than copied URLs.
5. Expand draft/published usage and deletion guards to every owner.
6. Add rights/provenance and audit history.
7. Provide stable public DTOs for Stream D and placement/picker DTOs for Stream B.
8. Backfill per tenant and produce a zero-legacy-reference report before removing compatibility fields.

Done when: every public image is a tenant asset reference, usage is complete, URL writes are rejected, and lifecycle tests prove that no operation can orphan a published placement.

### Stream D — Unified renderer, crops, derivatives, and loading

**Owns:** public media DTO consumption, shared consumer media component, preset rendering, focal application, responsive derivative selection, placeholders, failure telemetry, and performance tests.  
**Does not own:** editorial asset choices, admin navigation, database migration orchestration.

Tasks:

1. Define the versioned media DTO and placement-preset interface with Stream C.
2. Route standard heroes, custom heroes, section images, cards, feature pages, products, galleries, logos, and SEO metadata through the same resolution rules.
3. Remove raw-field image guessing after each backend migration lands.
4. **Completed for layout and declared hero placements:** apply focal points and preset aspect ratios consistently. Extend this to migrated resource images before closing the stream.
5. Consume responsive variants and asset-derived placeholders.
6. Preserve iframe isolation for custom heroes while exposing only declared media slots.
7. Add unit tests for legacy/canonical resolution during migration and browser tests for crop, loading, failures, and transfer-size budgets.

Done when: one renderer contract covers every public image role, the browser downloads appropriate variants, and no component accepts an arbitrary image URL outside the explicitly time-boxed migration reader.

## Shared interface contract between streams

Agree this shape before parallel implementation. Exact names may change; responsibilities may not.

```ts
type MediaReference = {
  asset_id: string;
  preset: MediaPreset;
  alt_mode: "inherit" | "override" | "decorative";
  alt_text?: string;
  caption?: string;
  focal_point?: { x: number; y: number };
};

type PublicMediaAsset = {
  id: string;
  kind: "image";
  title: string;
  default_alt: string;
  width: number;
  height: number;
  dominant_color?: string;
  blur_data_url?: string;
  variants: Array<{
    url: string;
    width: number;
    height: number;
    mime_type: string;
    bytes: number;
  }>;
};
```

Rules:

- delivery URLs exist only inside the public asset DTO, never as authoring values;
- the asset owns file facts, default alt, provenance, rights, and default focal point;
- the placement owns semantic role, preset, contextual alt, caption, and focal override;
- the backend decides which referenced assets enter the public manifest;
- the consumer never receives the tenant's full private library;
- custom code reads declared slots but cannot request arbitrary tenant files.

## Release order

1. **First:** finish canonical ownership for posts/news and extend usage/lifecycle protection. This removes the largest product contradiction.
2. **Second:** introduce versioned presets/focal data and make the admin picker placement-aware.
3. **Third:** migrate remaining module, SEO, gallery, branding, and logo fields in bounded batches.
4. **Fourth:** add responsive derivatives/placeholders and remove `unoptimized` original delivery.
5. **Last:** remove all compatibility URL readers only after the cross-tenant legacy report is zero.

## Non-negotiable final acceptance checklist

- [ ] Every public `<img>` and metadata image traces to an active tenant MediaBlock.
- [ ] No editor pastes or stores a delivery URL for an image.
- [ ] Every page explicitly declares its image strategy, including intentional no-image states.
- [x] News featured images render from canonical media in listings and details.
- [ ] Every placement has a preset and an intentional alt state.
- [ ] Desktop and mobile crops can be previewed and preserve the chosen focal subject.
- [ ] The Media Library lists real named draft and published usages across all resource types.
- [ ] Archive, restore, replace, and purge are safe and audited.
- [ ] Rights, provenance, and expiry are known or policy-gated.
- [ ] Responsive variants prevent oversized originals on mobile.
- [ ] Loading, error, reduced-motion, keyboard, screen-reader, and slow-network cases pass.
- [ ] The legacy URL inventory is zero before compatibility readers are deleted.
- [ ] All backend tests, admin type/lint/build checks, consumer tests/type/lint/build checks, and the route/viewport browser audit pass.

Until every box is proven by current tests and runtime evidence, the media consolidation work is incomplete.
