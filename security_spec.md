# Multi-Tenant Digital Menu Security Spec

## 1. Data Invariants
1. Every restaurant document lives at `/restaurants/{slug}` where `slug` matches `^[a-z0-9][a-z0-9\-]{1,62}$` and equals `data.slug`.
2. Only authenticated, email-verified owners (`request.auth.uid == ownerId`) or the verified bootstrapped admin (`et13099770@gmail.com`) may create, update, delete, or list draft restaurants.
3. Unpublished restaurants (`isPublished == false`) and their subcollections are unreadable to the public and non-owners.
4. Every menu category and menu item under `/restaurants/{slug}` is gated by the parent restaurant document (`get()` Master Gate) so revoking or deleting the parent immediately revokes access.
5. `ownerId`, `slug`, and `createdAt` are immutable after creation.
6. All timestamps (`createdAt`, `updatedAt`) must equal `request.time` (server timestamp).
7. Customer feedback can be created anonymously on an existing published restaurant (strictly bounded rating `1..5`, comment `<= 500` chars), cannot be updated, and can only be read/listed/deleted by the restaurant owner or admin.
8. `/admins/{uid}` is never client-writable.

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoof (Create Restaurant)**: Creating `/restaurants/evil-cafe` with `ownerId: "victim-uid"`. -> DENIED.
2. **Unverified Admin Spoof**: Calling write with email `et13099770@gmail.com` and `email_verified: false`. -> DENIED.
3. **Shadow Field Injection**: Updating `/restaurants/rio-coffee` with extra field `isAdmin: true`. -> DENIED (`affectedKeys().hasOnly(...)` + `keys().hasOnly(...)`).
4. **Slug Mismatch / ID Poisoning**: Creating `/restaurants/AAA___INVALID___` or doc ID != `data.slug`. -> DENIED.
5. **Cross-Tenant Item Write**: User A creating `/restaurants/user-b-cafe/items/hacked`. -> DENIED (Master Gate checks parent `ownerId`).
6. **Price Poisoning**: Updating an item price to `-500` or `"free"` or `99999999`. -> DENIED (`isValidItem`).
7. **Timestamp Forgery**: Creating a restaurant or feedback with `createdAt` set to a past client date. -> DENIED (`== request.time`).
8. **Immutable Field Tampering**: Updating a restaurant's `ownerId` or `slug` or `createdAt`. -> DENIED.
9. **Feedback Scraping**: Unauthenticated or non-owner calling `list` on `/restaurants/rio-coffee/feedback`. -> DENIED.
10. **Feedback Bomb / Huge Comment**: Submitting feedback with `rating: 99` or `comment` > 500 characters. -> DENIED.
11. **Draft Tenant Enumeration**: Unauthenticated user calling `list` on `/restaurants`. -> DENIED (`allow list` checks `ownerId == request.auth.uid || isAdmin()`).
12. **Admin Self-Escalation**: Signed-in user calling `setDoc('/admins/{myUid}', { active: true })`. -> DENIED.
