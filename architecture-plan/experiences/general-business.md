# General business

Experience ID: general_business. [Shared migration](../01-migration.md) · [Sandbox SDK](../03-hero-sandbox-and-sdk.md).

## Audience and visual direction

Serve companies whose offer does not yet justify a specialized experience: engineering suppliers, local firms, B2B consultancies and similar businesses. Visitors need to understand the offer, evidence and next step. “General” is a flexible business composition, not permission to publish a generic template.

Use an industry-appropriate identity, actual team/work/site photography and a concise hierarchy. Allow a work-led variant, an expertise-led variant and an inquiry-focused variant when supported by real content. Avoid universal mission statements and three vaguely named benefit cards.

## Pages and composition

Home: bespoke proposition and relevant hero image → concrete services/solutions → approved work or proof → operating approach/team → inquiry. Services index/detail explains actual deliverables and audience. About uses authentic company history/people. Projects/case studies and news are optional when the business has content. Locations/contact define service area and response path. Quote requests can replace a generic contact form where line-item requirements matter.

Do not automatically expose every enabled backend tool in navigation. Choose the menu based on the visitor's decisions and published content.

## Capabilities and gaps

The current general_business preset provides contact, SEO, analytics, notifications, services, team and blog plus essentials. Add gallery/project, location, FAQ, CRM or quotation only where needed. Public quote requests are a separate contract from internal quotations/invoices.

Service primary media is canonical; team/project/branding media still need completion where used. Define solution-specific facts and linked case studies as explicit fields/sections rather than forcing all content into one description. Keep shared resource names/API contracts stable while adapting customer-facing language.

Admin should offer relevant labels, selected service/project ordering and practical inquiry fields. Editors must understand which home section each selected record feeds. The experience should not require raw JSON to edit ordinary content.

## Sandboxed hero

Keep unique per-tenant React composition and named media/CTA bindings. Proposed resource reads can show real service categories, selected work or an approved offer. Treat business copy and media as data; do not bake a tenant's name or stock image URLs into shared starters.

## Sequence and acceptance

Prototype Home and the primary Service/Solution Detail around one actual business. Implement the selected composition variant, schema/media gaps, editor bindings, inquiry/quote path and useful About/Contact. Compare a second general business to check that variation is meaningful.

Test small and large service sets, no approved case studies, text-only sections, long multilingual names and form errors. Verify the correct tenant receives the inquiry and only enabled public data is rendered. Reject a release whose copy could describe any company after changing the name.
