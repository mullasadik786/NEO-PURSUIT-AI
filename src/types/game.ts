export type ScreenId =
  | 'welcome'
  | 'onboarding'
  | 'dashboard'
  | 'simulator'
  | 'analysis'
  | 'wanted'
  | 'radio'
  | 'map'
  | 'missions'
  | 'stats'
  | 'achievements'
  | 'settings';

export type DifficultyTier = 'Beginner' | 'Normal' | 'Advanced' | 'Expert' | 'Maximum Alert';
export type ResponseStrategy = 'Balanced Grid' | 'Community De-Escalation' | 'Tactical Containment';
export type WeatherCondition = 'Clear Night' | 'Neon Rain' | 'Coastal Fog' | 'Electrical Storm';
export type ActionCategory = 'normal' | 'incident' | 'mission' | 'voice';
export type AiSource = 'gemini' | 'fallback';

export interface CityLocation {
  id: string;
  name: string;
  type: 'district' | 'police' | 'hospital' | 'park' | 'shopping';
  coords: [number, number];
  bounds: [[number, number], [number, number]];
  color: string;
  description: string;
  baseStatus: string;
}

export interface ActionPreset {
  id: string;
  title: string;
  category: 'normal' | 'incident';
  defaultDescription: string;
  estimatedImpact: string;
}

export interface IncidentRecord {
  id: string;
  actionTitle: string;
  actionCategory: ActionCategory;
  actionDescription: string;
  district: string;
  incidentType: string;
  severity: number;
  wantedLevelBefore: number;
  wantedLevelAfter: number;
  wantedLevelChange: number;
  reason: string;
  eventDescription: string;
  recommendedResponse: string;
  gameConsequence: string;
  reputationChange: number;
  scoreChange: number;
  source: AiSource;
  fallbackReason?: string;
  timestamp: string;
}

export interface RadioMessage {
  id: string;
  unitName: string;
  officerRole: string;
  message: string;
  responseType: string;
  wantedLevel: number;
  district: string;
  source: AiSource;
  timestamp: string;
}

export interface CityMission {
  id: string;
  title: string;
  description: string;
  category: string;
  district: string;
  difficulty: DifficultyTier;
  status: 'active' | 'completed' | 'expired';
  rewardScore: number;
  rewardReputation: number;
  wantedDecay: number;
  source: AiSource;
  createdAt: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  criteria: string;
}

export interface WantedHistoryPoint {
  step: string;
  stars: number;
  severity: number;
  reputation: number;
}

export interface PlayerProfile {
  nickname: string;
  level: number;
  score: number;
  reputation: number;
  wantedStars: number;
  heatPoints: number;
  health: number;
  difficulty: DifficultyTier;
  currentDistrict: string;
  weather: WeatherCondition;
  completedMissionsCount: number;
  totalIncidentsCount: number;
  maxStarsReached: number;
  unlockedAchievements: string[];
  safeActionsStreak: number;
  trafficViolationsCount: number;
  fiveStarSurvived: boolean;
}

export interface AudioSettings {
  muted: boolean;
  volume: number;
  ambienceEnabled: boolean;
  ttsEnabled: boolean;
  voiceInputEnabled: boolean;
}
