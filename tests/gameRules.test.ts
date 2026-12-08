import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyDeterministicGameRules,
  clampInt,
  computeAdaptiveDifficulty,
  getStarTierLabel,
  sanitizeText,
  type ClassificationRaw,
} from '../server/gameRules.ts';
import { DIRTY_DOZEN_PAYLOADS } from '../firestore.rules.test.ts';

const baseRaw: ClassificationRaw = {
  incident_type: 'Traffic Violation',
  severity: 2,
  wanted_level_change: 1,
  reason: 'Simulated red signal violation.',
  event_description: 'Patrol camera logged a violation.',
  recommended_response: 'Traffic Warning',
  game_consequence: 'Wanted level rises.',
  reputation_change: -10,
  radio_unit: 'Unit Delta-3',
  radio_officer_role: 'Traffic Control',
  radio_message: 'Minor traffic violation logged.',
  response_type: 'Traffic Warning',
};

test('sanitizeText strips HTML tags, control chars, and enforces maxLen', () => {
  const dirty = '<script>alert(1)</script>\u0007   Hello   World  ';
  const cleaned = sanitizeText(dirty, 25);
  assert.equal(cleaned.includes('<'), false);
  assert.equal(cleaned.includes('>'), false);
  assert.equal(cleaned.length <= 25, true);
});

test('clampInt enforces min, max, and finite fallback', () => {
  assert.equal(clampInt(99, 0, 5), 5);
  assert.equal(clampInt(-4, 0, 5), 0);
  assert.equal(clampInt('not-a-number', 0, 5, 2), 2);
});

test('applyDeterministicGameRules prevents normal civic actions from raising wanted level', () => {
  const outcome = applyDeterministicGameRules({
    raw: { ...baseRaw, severity: 4, wanted_level_change: 3 },
    actionTitle: 'Helping a citizen',
    actionCategory: 'normal',
    currentWantedLevel: 2,
    difficulty: 'Normal',
    responseStrategy: 'Balanced Grid',
    recentSeverities: [],
  });

  assert.equal(outcome.severity, 0);
  assert.equal(outcome.wanted_level_after, 1);
  assert.equal(outcome.reputation_change > 0, true);
  assert.equal(outcome.radio_conversation.length, 2);
});

test('Community De-Escalation decays 2 stars on civic helper actions', () => {
  const outcome = applyDeterministicGameRules({
    raw: baseRaw,
    actionTitle: 'Reporting a fictional incident',
    actionCategory: 'normal',
    currentWantedLevel: 3,
    difficulty: 'Normal',
    responseStrategy: 'Community De-Escalation',
    recentSeverities: [],
  });

  assert.equal(outcome.wanted_level_after, 1);
  assert.equal(outcome.wanted_level_change, -2);
});

test('Tactical Containment escalates faster on moderate/high incidents', () => {
  const outcome = applyDeterministicGameRules({
    raw: { ...baseRaw, severity: 3, wanted_level_change: 1 },
    actionTitle: 'Property damage',
    actionCategory: 'incident',
    currentWantedLevel: 1,
    difficulty: 'Expert',
    responseStrategy: 'Tactical Containment',
    recentSeverities: [2, 3],
  });

  assert.equal(outcome.wanted_level_after, 3);
  assert.equal(outcome.wanted_level_change, 2);
});

test('Beginner difficulty caps single-step wanted jump to +1', () => {
  const outcome = applyDeterministicGameRules({
    raw: { ...baseRaw, severity: 4, wanted_level_change: 3 },
    actionTitle: 'Fictional vehicle theft',
    actionCategory: 'incident',
    currentWantedLevel: 0,
    difficulty: 'Beginner',
    responseStrategy: 'Tactical Containment',
    recentSeverities: [3, 3],
  });

  assert.equal(outcome.wanted_level_after, 1);
});

test('computeAdaptiveDifficulty and getStarTierLabel return accurate tiers', () => {
  assert.equal(computeAdaptiveDifficulty(1, 0, 0), 'Beginner');
  assert.equal(computeAdaptiveDifficulty(4, 3, 2), 'Advanced');
  assert.equal(computeAdaptiveDifficulty(5, 3, 2), 'Expert');
  assert.equal(computeAdaptiveDifficulty(5, 5, 5), 'Maximum Alert');
  assert.equal(getStarTierLabel(5), 'STAR 5 — MAXIMUM GAME ALERT');
});

test('Dirty Dozen Firestore security test matrix covers 12 adversarial payloads', () => {
  assert.equal(DIRTY_DOZEN_PAYLOADS.length, 12);
  for (const tc of DIRTY_DOZEN_PAYLOADS) {
    assert.equal(tc.expectedOutcome, 'PERMISSION_DENIED');
    assert.ok(tc.enforcingGate.length > 0);
  }
});
