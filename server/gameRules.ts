export const VALID_DISTRICTS = [
  'Downtown District',
  'Residential District',
  'Business District',
  'Industrial District',
  'Central Police Plaza',
  'Metro General Hospital',
  'Horizon City Park',
  'Neon Bay Shopping Area',
] as const;

export const VALID_DIFFICULTIES = [
  'Beginner',
  'Normal',
  'Advanced',
  'Expert',
  'Maximum Alert',
] as const;

export const VALID_WEATHERS = [
  'Clear Night',
  'Neon Rain',
  'Coastal Fog',
  'Electrical Storm',
] as const;

export const VALID_RESPONSE_STRATEGIES = [
  'Balanced Grid',
  'Community De-Escalation',
  'Tactical Containment',
] as const;

export const VALID_RESPONSE_TYPES = [
  'Traffic Warning',
  'City Patrol Notification',
  'Fictional Investigation Event',
  'Public Safety Announcement',
  'Emergency-Response Scenario',
  'High-Alert City Mission',
] as const;

export type DifficultyTier = (typeof VALID_DIFFICULTIES)[number];
export type ResponseStrategy = (typeof VALID_RESPONSE_STRATEGIES)[number];
export type ActionCategory = 'normal' | 'incident' | 'mission' | 'voice';

export interface RadioConversationLine {
  unitName: string;
  officerRole: string;
  message: string;
}

export interface ClassificationRaw {
  incident_type: string;
  severity: number;
  wanted_level_change: number;
  reason: string;
  event_description: string;
  recommended_response: string;
  game_consequence: string;
  reputation_change: number;
  radio_unit: string;
  radio_officer_role: string;
  radio_message: string;
  radio_reply_unit?: string;
  radio_reply_role?: string;
  radio_reply_message?: string;
  response_type: string;
}

export interface ValidatedActionOutcome {
  incident_type: string;
  severity: number;
  wanted_level_before: number;
  wanted_level_after: number;
  wanted_level_change: number;
  heat_delta: number;
  reason: string;
  event_description: string;
  recommended_response: string;
  game_consequence: string;
  reputation_change: number;
  score_change: number;
  health_delta: number;
  radio_unit: string;
  radio_officer_role: string;
  radio_message: string;
  radio_conversation: RadioConversationLine[];
  response_type: string;
  response_strategy: ResponseStrategy;
  star_tier_label: string;
}

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function clampInt(val: unknown, min: number, max: number, fallback = 0): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function getStarTierLabel(stars: number): string {
  switch (clampInt(stars, 0, 5, 0)) {
    case 0:
      return 'STAR 0 — PEACEFUL CITY';
    case 1:
      return 'STAR 1 — MINOR INCIDENT';
    case 2:
      return 'STAR 2 — MODERATE INCIDENT';
    case 3:
      return 'STAR 3 — SERIOUS INCIDENT';
    case 4:
      return 'STAR 4 — HIGH ALERT';
    case 5:
      return 'STAR 5 — MAXIMUM GAME ALERT';
    default:
      return 'STAR 0 — PEACEFUL CITY';
  }
}

export function computeAdaptiveDifficulty(
  level: number,
  completedMissions: number,
  wantedStars: number
): DifficultyTier {
  const composite = level * 2 + completedMissions + wantedStars * 2;
  if (wantedStars >= 5 || composite >= 24) return 'Maximum Alert';
  if (composite >= 17) return 'Expert';
  if (composite >= 11) return 'Advanced';
  if (composite >= 5) return 'Normal';
  return 'Beginner';
}

export function applyDeterministicGameRules(params: {
  raw: ClassificationRaw;
  actionTitle: string;
  actionCategory: ActionCategory;
  currentWantedLevel: number;
  difficulty: DifficultyTier;
  responseStrategy?: ResponseStrategy;
  recentSeverities: number[];
}): ValidatedActionOutcome {
  const {
    raw,
    actionTitle,
    actionCategory,
    currentWantedLevel,
    difficulty,
    responseStrategy = 'Balanced Grid',
    recentSeverities,
  } = params;
  const before = clampInt(currentWantedLevel, 0, 5, 0);

  let severity = clampInt(raw.severity, 0, 5, actionCategory === 'incident' ? 2 : 0);
  if (actionCategory === 'incident' && severity < 1) {
    severity = 1;
  }

  const lowerTitle = actionTitle.toLowerCase();
  const isCivicHelper =
    actionCategory === 'normal' &&
    (lowerTitle.includes('help') ||
      lowerTitle.includes('report') ||
      lowerTitle.includes('assist') ||
      lowerTitle.includes('calm') ||
      lowerTitle.includes('cooperate'));

  let wantedDelta = clampInt(raw.wanted_level_change, -2, 3, 0);

  if (actionCategory === 'normal') {
    if (isCivicHelper) {
      severity = 0;
      const decayBonus = responseStrategy === 'Community De-Escalation' ? -2 : -1;
      wantedDelta = before > 0 ? decayBonus : 0;
    } else if (severity <= 1) {
      wantedDelta = Math.min(wantedDelta, 0);
    }
  } else if (actionCategory === 'mission') {
    severity = Math.min(severity, 2);
    wantedDelta = before > 0 ? -1 : 0;
  } else if (actionCategory === 'incident') {
    const recentHighCount = recentSeverities.slice(0, 3).filter((s) => s >= 2).length;
    const escalationBonus =
      (recentHighCount >= 2 && severity >= 3) ||
      (responseStrategy === 'Tactical Containment' && severity >= 2)
        ? 1
        : 0;
    const minIncrease =
      responseStrategy === 'Community De-Escalation' && severity === 1 && before >= 1
        ? 0
        : severity >= 3
          ? 1
          : before === 0
            ? 1
            : 0;
    wantedDelta = Math.max(minIncrease, Math.min(2, Math.max(0, wantedDelta) + escalationBonus));
  }

  // Difficulty fairness modifier: Beginner caps single-step jump to +1
  if (difficulty === 'Beginner' && wantedDelta > 1) {
    wantedDelta = 1;
  }

  const after = clampInt(before + wantedDelta, 0, 5, before);
  const actualChange = after - before;

  let repChange = clampInt(raw.reputation_change, -40, 40, 0);
  if (isCivicHelper || actionCategory === 'mission') {
    repChange = Math.max(8, Math.abs(repChange)) + (responseStrategy === 'Community De-Escalation' ? 5 : 0);
  } else if (actionCategory === 'incident') {
    repChange = -Math.max(5, Math.abs(repChange) || severity * 6);
  }

  const scoreChange =
    actionCategory === 'incident'
      ? 45 + severity * 35 + after * 20
      : isCivicHelper
        ? 110 + (before > 0 ? 40 : 0)
        : 35;

  const healthDelta =
    actionCategory === 'incident' && severity >= 3
      ? -Math.min(18, severity * 3 + (responseStrategy === 'Tactical Containment' ? 2 : 0))
      : isCivicHelper
        ? 6
        : 2;

  const heatDelta = actualChange > 0 ? actualChange * 25 : isCivicHelper ? -25 : -8;

  const responseType = VALID_RESPONSE_TYPES.includes(
    raw.response_type as (typeof VALID_RESPONSE_TYPES)[number]
  )
    ? raw.response_type
    : after >= 4
      ? 'High-Alert City Mission'
      : after === 3
        ? 'Emergency-Response Scenario'
        : after === 2
          ? 'Fictional Investigation Event'
          : after === 1
            ? 'Traffic Warning'
            : 'Public Safety Announcement';

  const primaryUnit = sanitizeText(raw.radio_unit, 48) || 'Dispatch Central';
  const primaryRole = sanitizeText(raw.radio_officer_role, 48) || 'Grid Coordinator';
  const primaryMsg =
    sanitizeText(raw.radio_message, 360) ||
    `Dispatch: City grid updated following ${actionTitle.toLowerCase()}.`;

  const replyUnit = sanitizeText(raw.radio_reply_unit, 48) || 'Unit Alpha-4';
  const replyRole = sanitizeText(raw.radio_reply_role, 48) || 'Sector Patrol';
  const replyMsg =
    sanitizeText(raw.radio_reply_message, 360) ||
    `${replyUnit}: Copy Dispatch. Strategy "${responseStrategy}" active at Star Level ${after}.`;

  return {
    incident_type: sanitizeText(raw.incident_type, 64) || 'City Simulation Event',
    severity,
    wanted_level_before: before,
    wanted_level_after: after,
    wanted_level_change: actualChange,
    heat_delta: heatDelta,
    reason: sanitizeText(raw.reason, 240) || 'Simulation rules evaluated the player action.',
    event_description:
      sanitizeText(raw.event_description, 400) ||
      'City sensors logged the player activity across the metropolitan grid.',
    recommended_response: sanitizeText(raw.recommended_response, 120) || responseType,
    game_consequence:
      sanitizeText(raw.game_consequence, 240) ||
      `Wanted level updated to ${after} star${after === 1 ? '' : 's'}.`,
    reputation_change: repChange,
    score_change: scoreChange,
    health_delta: healthDelta,
    radio_unit: primaryUnit,
    radio_officer_role: primaryRole,
    radio_message: primaryMsg,
    radio_conversation: [
      { unitName: primaryUnit, officerRole: primaryRole, message: primaryMsg },
      { unitName: replyUnit, officerRole: replyRole, message: replyMsg },
    ],
    response_type: responseType,
    response_strategy: responseStrategy,
    star_tier_label: getStarTierLabel(after),
  };
}
