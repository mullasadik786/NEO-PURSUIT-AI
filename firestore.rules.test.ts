/**
 * Adversarial Security Rule Verification Matrix for NEO PURSUIT AI
 * Maps the 12 "Dirty Dozen" attack payloads to expected PERMISSION_DENIED outcomes
 * against firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcingGate: string;
}

export const DIRTY_DOZEN_PAYLOADS: SecurityTestCase[] = [
  {
    id: 'DD-01-UNAUTH-CREATE',
    targetPath: '/users/user_a',
    operation: 'create',
    payload: { ownerId: 'user_a', nickname: 'Ghost' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'isVerifiedUser() requires request.auth != null',
  },
  {
    id: 'DD-02-CROSS-USER-READ',
    targetPath: '/users/user_b',
    operation: 'get',
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'isOwner(userId) enforces request.auth.uid == userId',
  },
  {
    id: 'DD-03-UNVERIFIED-EMAIL',
    targetPath: '/users/user_a',
    operation: 'create',
    payload: { ownerId: 'user_a', nickname: 'Spoofer' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'isVerifiedUser() enforces request.auth.token.email_verified == true',
  },
  {
    id: 'DD-04-SHADOW-FIELD',
    targetPath: '/users/user_a',
    operation: 'create',
    payload: { ownerId: 'user_a', nickname: 'Runner', isAdmin: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().keys().hasOnly([...]) rejects unknown keys',
  },
  {
    id: 'DD-05-OWNER-SPOOF',
    targetPath: '/users/user_a/incidents/inc_1',
    operation: 'create',
    payload: { ownerId: 'user_b', actionTitle: 'Walk' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().ownerId == userId && incoming().ownerId == request.auth.uid',
  },
  {
    id: 'DD-06-STAR-OVERFLOW',
    targetPath: '/users/user_a',
    operation: 'update',
    payload: { wantedStars: 99 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'data.wantedStars >= 0 && data.wantedStars <= 5',
  },
  {
    id: 'DD-07-HEALTH-UNDERFLOW',
    targetPath: '/users/user_a',
    operation: 'update',
    payload: { health: -500 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'data.health >= 0 && data.health <= 100',
  },
  {
    id: 'DD-08-ID-POISON',
    targetPath: '/users/user_a/incidents/' + 'x'.repeat(200),
    operation: 'create',
    payload: { ownerId: 'user_a' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'isValidId(incidentId) enforces size <= 128 and regex',
  },
  {
    id: 'DD-09-STRING-DOW',
    targetPath: '/users/user_a/incidents/inc_2',
    operation: 'create',
    payload: { ownerId: 'user_a', actionDescription: 'A'.repeat(1024) },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'data.actionDescription.size() <= 400',
  },
  {
    id: 'DD-10-TIMESTAMP-FORGE',
    targetPath: '/users/user_a',
    operation: 'create',
    payload: { ownerId: 'user_a', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().createdAt == request.time',
  },
  {
    id: 'DD-11-IMMUTABLE-INCIDENT',
    targetPath: '/users/user_a/incidents/inc_1',
    operation: 'update',
    payload: { severity: 0 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: 'allow update: if false on incidents subcollection',
  },
  {
    id: 'DD-12-TERMINAL-MISSION',
    targetPath: '/users/user_a/missions/mis_1',
    operation: 'update',
    payload: { status: 'active' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingGate: "existing().status == 'active' prevents re-opening completed/expired missions",
  },
];
