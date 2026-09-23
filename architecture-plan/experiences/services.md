# Appointment-based services

Experience ID: services. [Shared migration](../01-migration.md) · [Sandbox SDK](../03-hero-sandbox-and-sdk.md).

## Audience and visual direction

A visitor wants to know what is offered, who delivers it, how long it takes and how to request a time. Salons, trainers, repair appointments and consultants differ in brand personality; the common structure is service → provider → location/time → request/confirmation.

Use concrete service imagery, clear duration/price facts and people where relevant. Offer a warm studio variant and a more utilitarian appointment variant. Avoid using the same hero and three card sequence for every service business.

## Pages and composition

Home: custom business-specific hero → service categories → providers/work evidence → booking steps → location/hours. Services index compares relevant price/duration rather than burying it. Service Detail explains inclusions, preparation, practitioner options and next action. Provider profiles link to their actual services. Booking is a short staged flow whose available choices derive from data. Reviews, offers and memberships are optional. Contact/locations remain practical.

## Capabilities and gaps

Build on service_catalog, team_management, booking/availability/appointments and published reviews/offers. Services preset also includes private customers and billing; those do not create public pages. Add location/contact/FAQ or membership modules only when the business needs them.

Map provider/service/location relationships explicitly. Existing availability and appointment requests need auditing for timezone, durations, capacity, blackouts and concurrent submissions before claiming live confirmed slots. Server rechecks requested time. “From” pricing or variable-duration work needs honest wording and perhaps a quotation path rather than a false fixed checkout.

Admin should manage services, providers, opening rules and appointment status using suitable controls. A workflow transition must drive visitor-facing confirmation where implemented; an optimistic UI alone cannot confirm a booking.

## Sandboxed hero

Keep a bespoke source composition matching the business. Existing context/media/CTA methods serve identity and booking entry. Proposed data reads can show featured services and public providers/availability summaries. Route completion to parent forms with server validation; keep private appointments/customers out of the SDK.

## Sequence and acceptance

Prototype Service Detail and mobile Booking alongside Home. Audit resource relationships and media; implement the editor and isolated experience templates; then validate scheduling to the promised service level.

Exercise no providers, variable prices, no available times, timezone boundaries, double submission and cancellation/error messages. Confirm the stored request belongs to the correct service and tenant. Test two visually different service businesses to avoid simply inventing another universal skin.
