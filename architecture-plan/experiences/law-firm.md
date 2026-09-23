# Law firm

Experience ID: law_firm. Second architecture proof after School. [Shared migration](../01-migration.md) · [Sandbox SDK](../03-hero-sandbox-and-sdk.md).

## Audience and visual direction

Visitors need to identify relevant expertise, judge the people behind it and request an initial conversation. The site should feel measured, precise and trustworthy. Use an editorial grid, controlled reading measure, strong typographic hierarchy, a restrained firm palette and authentic partner/office portraits. A dignified serif can work here with a clear sans body; do not inherit the School palette or layouts.

Avoid generic gavels, scales-of-justice stock imagery, flashy counters and a wall of indistinguishable service cards. Lead with practice focus, actual practitioners and useful information. Business disputes, family practice and corporate counsel may choose different approved compositions within the same experience.

## Pages and compositions

Home: bespoke firm hero → selected practice areas as a readable editorial list → lead practitioners/firm approach → approved insights → consultation path and location. Practice listing groups specialties meaningfully; detail pages explain who the service is for, scope, process and relevant lawyers. Lawyer profiles pair portrait, role, admitted jurisdictions, credentials and authored insights. Firm/About is a narrative with real office/team imagery. Insights needs a comfortable article template. Consultation/Contact is a focused form with channel/office details.

Do not generate public “Cases” navigation from case_management. A marketing case study is separately approved public content, never a client matter record.

## Current capabilities and gaps

Use service_catalog/services for practice areas, team_management for lawyers, blog for insights, contact_management for inquiries, locations for offices and booking for a consultation request if enabled. The current law preset does not guarantee all of those are enabled (blog/contact/location are additions to recommend explicitly where needed). Preserve its existing private case/CRM/customer/documents/billing operations.

Extend public lawyer profiles with structured credentials, jurisdictions, languages and canonical portrait media. Add public marketing case-study content only if requested, with explicit editorial approval. Service pages need structured scope/process and linked practitioners rather than prices/durations forced into every practice card. Submitted confidential material must not be echoed into public analytics or published records.

Admin labels should be “Practice areas”, “Lawyers”, “Insights”, “Consultation requests”. Editors select authentic photos, approved biographies and practice relationships. The platform developer retains hero JSX control.

## Sandboxed hero and dynamic bindings

Allow a typographic firm statement beside one intentional portrait/office scene or a restrained full-width photograph. Existing SDK supplies firm identity, named hero media and configured consultation CTA. Proposed data methods can read selected public practice areas or lead lawyers; no client/case data enters the frame. A text-only hero is valid when the firm lacks approved imagery.

## Implementation and acceptance

Build Home, Practice Detail and Lawyer Profile prototypes first. Add profile/media/relationship fields with migrations and public DTO tests; connect editor controls; implement the experience's shell and page templates; finish consultation and insights.

Test long lawyer names, multiple jurisdictions, missing portraits, small/large practice lists and text-heavy articles at mobile/desktop. Verify a consultation request reaches the correct tenant and is labelled as a request. A visual comparison without logos must distinguish this site from School. No fabricated outcomes, awards or quotations; user-provided professional claims remain editable content with an accountable publisher.
