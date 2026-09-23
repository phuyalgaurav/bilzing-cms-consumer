# School / educational institute

Experience ID: school. First implementation priority. [Shared architecture](../01-migration.md) · [Hero SDK](../03-hero-sandbox-and-sdk.md) · [Media/design](../04-design-and-media.md).

## Intent and benchmark

A credible, lively school website that parents/students can actually use. The user explicitly chose [Annapurna Polytechnic Institute](https://api.edu.np/) as the quality reference, including its look and feel. Desktop/mobile review showed a compact identity/contact/navigation stack, prominent school group photograph, vivid programme blocks, portrait-led principal message, admission band, notices/resources and detailed footer. Borrow that level of composition and specificity; do not copy its name, brand, photographs, institutional claims or curriculum.

The current Everest Valley demo's repeating pale sections, large serif headings, generic bordered cards, disconnected photographs and empty spacing do not meet this brief. Fixing an image's width is not enough. This experience must own its complete visual structure after the sandboxed hero too.

The reference's gallery/resources were partly empty and its initial modal obscured the first impression. Preserve the useful announcement feature as an optional accessible, dismissible notice; do not force a modal on every visit. Some reference subpages timed out in the earlier review; menu presence is evidence of a linked feature, not proof of all interactions.

## Art direction

Use the institution's actual identity with deep anchor colour, confident accent blocks, warm highlights and light reading surfaces. Prefer a strong legible sans display system with Nepali/English support; optional serif belongs to a deliberate variant. Combine a wide campus/people hero, compact programme links, a portrait/copy split and useful notice rows. Photography should show the actual campus, teachers, facilities and student activities with appropriate rights/consent.

Offer at least a campus-oriented composition and a more formal academic variant after the first design is proven. A primary school and a technical institute share the experience infrastructure but need different language, programme labels and visual emphasis.

## Page and section plan

| Page | Composition / visitor task | Data and media |
| --- | --- | --- |
| Home | Useful header, bespoke hero, programme entry points, leadership story, admission band, campus gallery, current notices/resources, contact/footer | Site identity, selected programmes, principal profile, notice feed, named media slots |
| About | Identity/history/values/facilities as linked image-and-copy stories | Authored sections, separate campus/leadership imagery |
| Principal | Portrait beside actual message, credentials/name/role and contact action | Team profile relation + message content |
| Programmes | Programme families, award/duration and admission status; detail with curriculum/requirements | admissions/programs extended below |
| Staff | Department filters, consistent portraits/roles, individual profiles where justified | team_management public records |
| Notices | Search/category/date, pinned current items, archive and detail attachment | New safe notice resource |
| Publications / downloads | Dense searchable resources with file metadata and real preview/download actions | New public publication record + document media |
| Gallery / video | Albums, captions and respectful lightbox/video controls | gallery resources; video support is incomplete and must be specified |
| News / events | Real updates with story-specific media; calendar/list where useful | blog/posts, events/events |
| Admissions | Programme choice, steps, requirements/deadlines, application or approved external intake | applications public-create whitelist; do not expose applicants |
| Contact | Address, map/directions, hours, useful contacts, short inquiry | settings/contact/location capabilities |

Each entry is a page/template proposal. CMS-authored paths can differ, and optional areas appear only when enabled/published. “Syllabus” and “Apply” are working links, not visual props.

## Backend and editor work

1. Extend Programs with programme type (long-term, short-term, pre-diploma or school stage), award, duration, requirements, competencies, application dates and canonical media. Add ordered curriculum years/semesters and subjects (code/title/theory/practical/marks when applicable); avoid opaque JSON as the only editing experience.
2. Add public notices with category/type, slug, body, publish/expiry dates, pin order, locale and approved media attachments. Create a separate public publication/download model. Existing document_management is private; its access_level field alone does not create a safe public contract.
3. Add principal-message and selected staff/programme bindings to section schemas. Store media identity/crop/alt rather than photos in arbitrary HTML.
4. Build purpose-specific editor forms, curriculum reorder controls, notice pin/expiry controls and document previews. Show which page each field feeds.
5. Plan translations and locale routes explicitly; a locale setting does not translate content. Store canonical dates and render AD/BS using a tested conversion/date contract. Keep published Nepali/English texts editable independently with an intentional fallback.
6. Preserve private students/classes/applications. Do not ship public result documents containing sensitive details merely because notice attachments exist.

## Sandboxed hero

Keep per-tenant React source. Its visual starting point is real school photography, concise school promise, programmes/admissions action and an optional current-admission indicator. Existing site.get, media.get and cta methods supply identity, selected image and CTA. Proposed data.list/get can supply selected programme summaries and notices once their contracts ship. New data APIs must not be used in a starter before both hosts support them.

Copy, media and programme bindings live in validated settings; normal content changes should not require editing JSX. Mobile must show the school identity, readable CTA and meaningful photograph without a cropped strip or duplicate H1 announcement.

## Implementation order and completion

First prototype Home and About/Principal at 390/1440px using believable approved/demo content. Establish header, type, colour rhythm and semantic image slots. Implement programme/curriculum and public notice/publication contracts, then their admin controls and consumer pages. Finish staff/gallery/news/admissions/contact, bilingual behavior and state handling.

Done means: a new school tenant is created/configured through the shared CMS; all enabled routes work; each image traces to media; an application reaches the correct private inbox; a notice attachment is readable only when public; expired/draft notices disappear correctly; actual desktop/mobile pages meet the reference's level of care. Review every page, not only the hero. No placeholder statistics, invented accreditations, borrowed principal or repeated generic card sections.

Reference detail evidence: [programme](https://api.edu.np/programs/plant-science), [pre-diploma](https://api.edu.np/programs/pre-diploma), [notices](https://api.edu.np/notices), [publications](https://api.edu.np/publications), [downloads](https://api.edu.np/downloads), [principal](https://api.edu.np/principal-message).
