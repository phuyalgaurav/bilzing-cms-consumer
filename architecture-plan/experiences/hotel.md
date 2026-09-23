# Hotel / hospitality

Experience ID: hotel. [Shared migration](../01-migration.md) · [Sandbox SDK](../03-hero-sandbox-and-sdk.md).

## Audience and visual direction

Visitors need to imagine the stay and compare practical options. Give actual rooms, views and surroundings visual prominence, with a restrained hospitality palette and a clear room/stay inquiry action. Photography is the hierarchy; text explains the experience and facts. A small mountain lodge and city hotel should have different identity/hero choices inside the same room-aware experience.

Avoid generic blue business cards, unrelated stock resorts and constant fullscreen motion. Use wide scenes, room detail galleries, quiet type and precise amenities.

## Pages and composition

Home: bespoke destination/stay hero → room selection → property story/amenities → dining/experiences if real → location → stay CTA. Rooms index compares category, occupancy, starting rate and relevant amenities. Room Detail pairs a substantial gallery with facts, beds/capacity, policy and inquiry action. About/Facilities uses actual property imagery. Gallery organizes rooms and shared spaces; Location provides directions and arrival guidance. Offers and reviews appear only when published.

Dates/guests controls may be part of a room search only after an availability model exists. Until then use a clearly labelled stay request, not a fake “Book instantly” widget.

## Capabilities and gaps

room_management/rooms and room-types already expose public content; their images remain URL-backed and need canonical media migration. gallery, locations, reviews and offers can supply supporting pages. The hotel preset includes booking/payment requests but not proof of date-range inventory, room allocation or a reservation engine.

Implement date-range availability, room-night inventory, rate/occupancy rules, taxes/fees, cancellation conditions and confirmation only if online booking is in scope. Otherwise implement a stay inquiry DTO with dates/guests/room preference, validation and private inbox. Do not reuse a service appointment as if it were a multi-night reservation.

Admin editors manage room categories, ordered photos, amenities and truthful rates/policies. Operational status of a room is not a public date availability calendar.

## Sandboxed hero

Custom JSX can compose a scenic hero with selected room/destination copy. Existing media slots and CTA stay dynamic. Proposed public reads can show featured rooms/offers. Search controls navigate to the parent room/search route; authoritative availability and payment remain server-side.

## Sequence and acceptance

Prototype Home and Room Detail with approved real property photos; migrate room/gallery media and policy fields; build editor controls and room templates; ship honest stay request; add a booking integration only behind its own acceptance gate.

Test narrow crops, room photo order, currency/occupancy wording, unavailable dates if implemented, form failure and consent. Verify visitors never receive confirmed-booking language from a pending CMS request. The same media updates must reach hero and room pages through normal publication.
