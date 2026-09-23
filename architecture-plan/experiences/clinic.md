# Medical clinic

Experience ID: clinic. [Shared migration](../01-migration.md) · [Sandbox SDK](../03-hero-sandbox-and-sdk.md).

## Audience and visual direction

Help a visitor identify the right service/clinician, understand practical visit details and request an appointment. Use calm but warm colour, clear typography, strong wayfinding and real clinicians/facilities. The design should reduce uncertainty: availability channels, address, hours and visit preparation are easy to find. Avoid decorative medical dashboards, generic heart icons everywhere and oversized marketing claims.

Use service/department navigation and practitioner discovery. Mobile gives quick access to phone, directions and appointment request, without covering the form or content.

## Pages and composition

Home: reassuring custom hero → key specialties/clinics → practitioner introduction → visit information → selected updates/FAQs → contact. Services are grouped by department; detail explains scope, preparation and the relevant clinician/contact. Clinician profiles include credentials, specialty, languages, locations and approved hours. Locations show real directions/accessibility information. Appointment request is a short, explicit intake flow; Contact contains hours and phone routes.

Only include urgent-care information supplied and approved by the clinic. Do not invent emergency availability or imply a website request is an emergency service.

## Capabilities and implementation gaps

Use service_catalog, team_management, booking availability/appointments, location_management, contact_management and FAQ if enabled. Current clinic preset includes private patient_records/customer/documents/payment/invoice workflows; those remain outside the public experience. Optional public contact/FAQ/news capabilities need explicit recommendation/enabling.

Extend public profile DTOs with specialties/credentials/location relations and canonical photos. Standardize service preparation content and location schedules. Booking currently supplies CMS appointment/request behavior; guaranteed real-time slots, practitioner scheduling and confirmations require validated scheduling logic or an explicit integration. Label the current submission accurately.

Admin should organize public content by Services, Clinicians and Visit Information, while private records stay in their authorized workspace. Do not collect detailed medical history through general website inquiry fields or analytics.

## Sandboxed hero

Custom JSX consumes clinic identity, approved facility/practitioner media and appointment CTA. Proposed data reads can show published specialties and visit-hours information. Any live slot summary must come from an implemented public availability contract and be revalidated at submission. No patient identity/record enters the hero.

## Sequence and acceptance

Prototype Home, Service Detail and Practitioner Profile. Implement public profile/media relations, editor forms and template bindings. Build appointment/request state handling and location UI; then integrate actual scheduling if commissioned.

Exercise no-availability, closed location, long multilingual clinician names, missing images and form errors. Verify keyboard/mobile usability, correct tenant routing, private patient isolation and honest appointment acknowledgment. Every depicted clinician/facility and claimed service should match approved clinic content.
