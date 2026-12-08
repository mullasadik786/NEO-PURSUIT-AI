# NEO PURSUIT AI — Firestore Security Specification

## 1. Data Invariants
1. A player profile at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. Subcollection records (`/users/{userId}/incidents/{incidentId}`, `/users/{userId}/radioLogs/{logId}`, `/users/{userId}/missions/{missionId}`) cannot exist without an existing parent `/users/{userId}` profile document (`exists()` check on create, `get()` check on list/update).
3. `ownerId`, `createdAt`, and immutable history fields cannot be forged or modified after creation.
4. `createdAt` and `updatedAt` must equal `request.time` (server timestamps).
5. Numeric game boundaries are strictly enforced (`wantedStars` 0..5, `health` 0..100, `severity` 0..5).
6. Terminal mission states (`completed`, `expired`) are locked against subsequent edits.
7. Cross-user list scraping is completely blocked (`allow list: if false` on `/users`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated profile write (`request.auth == null`).
2. Cross-user profile read (`uid != userId`).
3. Unverified email spoof (`email_verified == false`).
4. Shadow field injection on profile create/update (`{ isAdmin: true }`).
5. Owner UID spoofing (`ownerId: "victim_uid"`).
6. Out-of-bounds wanted level (`wantedStars: 99`).
7. Out-of-bounds health (`health: -500`).
8. Oversized ID poisoning (`userId` > 128 chars or containing slashes/spaces).
9. Oversized string DoW payload (`actionDescription` > 400 chars).
10. Client-forged timestamp (`createdAt: new Date("2020-01-01")`).
11. Mutating an immutable incident record (`update` on `/incidents/{id}`).
12. Re-opening a completed mission (`status: "completed"` -> `status: "active"`).
