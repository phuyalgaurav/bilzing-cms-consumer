# Dental practice

Experience ID: dentist. [Shared migration](../01-migration.md) · [Sandbox SDK](../03-hero-sandbox-and-sdk.md).

## Audience and visual direction

A patient is deciding whether to trust this practice, understand a treatment and book a first visit. Use warm clinical imagery, friendly type, comfortable spacing and reassuring information. Real dentist portraits and treatment-room photographs are more useful than repeated stock smiles. The experience should have its own patient journey even if scheduling behavior is shared with Clinic.

A family practice, specialist orthodontic practice and cosmetic studio may use different approved variants. Avoid implying that whitening, veneers or cosmetic imagery represent every dental service.

## Pages and composition

Home: welcoming custom hero → common treatment paths → meet the dentist/team → first-visit explanation → location/hours → booking action. Treatment index groups preventive/restorative/specialist offerings from actual records. Treatment detail explains the service, appointment steps, clinician and approved fee/finance information where supplied. Dentist profiles show qualifications and real portraits. First Visit answers practical questions. Contact/Booking make calling and directions easy.

Before/after galleries and testimonials are optional, consent-reviewed features with explicit media provenance. They are never default seed content or generated outcome claims.

## Capabilities and gaps

Build on service_catalog, booking, team_management, reviews and optional gallery/FAQ/contact/location. The current dentist preset includes clinical/private operations; recommendations for public web content can add missing modules, but design selection must not grant access to patient_records or documents.

Add structured treatment sections, public clinician qualifications and media relationships. If showing prices, distinguish consultation fees, starting estimates and a full treatment price with editor-controlled wording. Appointment requests need clear pending/confirmed states. Review approval is mandatory before public display.

The admin should use treatment-centric labels and a first-visit content checklist. Media controls must link the dentist photo to the profile and the treatment illustration to its purpose.

## Sandboxed hero

Use custom source for a personal welcome, practice imagery and first-visit booking CTA. Existing SDK supplies identity/media/CTA; proposed reads can populate selected treatments or a lead dentist. No patient record, treatment outcome or private appointment detail is exposed.

## Sequence and acceptance

Prototype Home and Treatment Detail plus mobile First Visit. Extend public treatment/profile contracts, consolidate required media, build editing/preview and connect request flow. Add approved review/gallery components only where data exists.

Test absent prices, multiple clinicians, a long treatment name, closed hours and booking failure. Verify mobile contact actions, accepted request in the correct inbox, fully accessible imagery and calm readable copy. A dentist site must feel personal and specific, not like Clinic with a tooth icon swapped in.
