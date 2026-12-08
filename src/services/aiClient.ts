import {
  ActionCategory,
  AiSource,
  DifficultyTier,
  ResponseStrategy,
  WeatherCondition,
} from '../types/game';

export interface RadioConversationLine {
  unitName: string;
  officerRole: string;
  message: string;
}

export interface ClassifyActionResponse {
  data: {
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
  };
  source: AiSource;
  fallbackReason?: string;
}

export interface GenerateEventResponse {
  data: {
    title: string;
    description: string;
    category: string;
    district: string;
    rewardScore: number;
    rewardReputation: number;
    wantedDecay: number;
    radioAnnouncement: string;
  };
  source: AiSource;
  fallbackReason?: string;
}

export interface RadioChatterResponse {
  data: {
    unitName: string;
    officerRole: string;
    message: string;
    responseType: string;
    conversation: RadioConversationLine[];
  };
  source: AiSource;
  fallbackReason?: string;
}

export async function checkServerHealth(): Promise<{ ok: boolean; geminiConfigured: boolean }> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, geminiConfigured: false };
    return (await res.json()) as { ok: boolean; geminiConfigured: boolean };
  } catch {
    return { ok: false, geminiConfigured: false };
  }
}

export async function apiClassifyAction(payload: {
  actionTitle: string;
  actionCategory: ActionCategory;
  actionDescription: string;
  district: string;
  weather: WeatherCondition;
  currentWantedLevel: number;
  reputation: number;
  difficulty: DifficultyTier;
  responseStrategy: ResponseStrategy;
  recentHistory: Array<{ actionTitle: string; incidentType: string; severity: number }>;
}): Promise<ClassifyActionResponse> {
  const res = await fetch('/api/ai/classify-action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `Server responded with ${res.status}`);
  }
  return (await res.json()) as ClassifyActionResponse;
}

export async function apiGenerateEvent(payload: {
  district: string;
  weather: WeatherCondition;
  wantedLevel: number;
  reputation: number;
  difficulty: DifficultyTier;
  responseStrategy: ResponseStrategy;
  completedMissionsCount: number;
  activeEventTitles: string[];
  recentHistory: Array<{ actionTitle: string; incidentType: string; severity: number }>;
}): Promise<GenerateEventResponse> {
  const res = await fetch('/api/ai/generate-event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `Server responded with ${res.status}`);
  }
  return (await res.json()) as GenerateEventResponse;
}

export async function apiRadioChatter(payload: {
  district: string;
  wantedLevel: number;
  weather: WeatherCondition;
  difficulty: DifficultyTier;
  responseStrategy: ResponseStrategy;
  lastIncidentType: string;
}): Promise<RadioChatterResponse> {
  const res = await fetch('/api/ai/radio-chatter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `Server responded with ${res.status}`);
  }
  return (await res.json()) as RadioChatterResponse;
}
