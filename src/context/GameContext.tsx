import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { DEFAULT_PLAYER_PROFILE } from '../data/cityData';
import {
  ActionCategory,
  AiSource,
  AudioSettings,
  CityMission,
  DifficultyTier,
  IncidentRecord,
  PlayerProfile,
  RadioMessage,
  ResponseStrategy,
  ScreenId,
  WantedHistoryPoint,
  WeatherCondition,
} from '../types/game';
import {
  apiClassifyAction,
  apiGenerateEvent,
  apiRadioChatter,
  checkServerHealth,
} from '../services/aiClient';
import {
  loadCloudGameState,
  resetCloudGameState,
  saveCloudIncident,
  saveCloudMission,
  saveCloudProfile,
  saveCloudRadioLog,
  updateCloudMissionStatus,
} from '../services/firestoreSync';
import { soundEngine } from '../services/soundEngine';

const LOCAL_STORAGE_KEY = 'neo_pursuit_ai_state_v1';

interface LocalPersistedState {
  profile: PlayerProfile;
  incidents: IncidentRecord[];
  radioLogs: RadioMessage[];
  missions: CityMission[];
  wantedHistory: WantedHistoryPoint[];
  hasCompletedOnboarding: boolean;
  audioSettings: AudioSettings;
  responseStrategy: ResponseStrategy;
}

const INITIAL_MISSIONS: CityMission[] = [
  {
    id: 'mis_initial_1',
    title: 'Downtown Smart-Signal Calibration',
    description:
      'Assist metropolitan transit monitors by verifying intersection signal relays in Downtown District.',
    category: 'Traffic Disruption',
    district: 'Downtown District',
    difficulty: 'Beginner',
    status: 'active',
    rewardScore: 200,
    rewardReputation: 20,
    wantedDecay: 1,
    source: 'fallback',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'mis_initial_2',
    title: 'Horizon Park Commuter Escort',
    description:
      'Guide stranded commuters safely from Horizon City Park to the Neon Bay transit concourse.',
    category: 'Citizen Assistance',
    district: 'Horizon City Park',
    difficulty: 'Beginner',
    status: 'active',
    rewardScore: 180,
    rewardReputation: 25,
    wantedDecay: 1,
    source: 'fallback',
    createdAt: new Date().toISOString(),
  },
];

const INITIAL_RADIO: RadioMessage[] = [
  {
    id: 'rad_initial_1',
    unitName: 'Dispatch Central',
    officerRole: 'Grid Coordinator',
    message:
      'Dispatch: Metropolitan simulation grid online. All districts currently operating at peaceful baseline.',
    responseType: 'Public Safety Announcement',
    wantedLevel: 0,
    district: 'Downtown District',
    source: 'fallback',
    timestamp: new Date().toISOString(),
  },
];

const INITIAL_HISTORY: WantedHistoryPoint[] = [
  { step: 'Start', stars: 0, severity: 0, reputation: 100 },
];

function computeDifficulty(level: number, completedMissions: number, stars: number): DifficultyTier {
  const composite = level * 2 + completedMissions + stars * 2;
  if (stars >= 5 || composite >= 24) return 'Maximum Alert';
  if (composite >= 17) return 'Expert';
  if (composite >= 11) return 'Advanced';
  if (composite >= 5) return 'Normal';
  return 'Beginner';
}

function evaluateAchievements(
  profile: PlayerProfile,
  prevStars: number
): string[] {
  const unlocked = new Set(profile.unlockedAchievements);
  if (profile.reputation >= 150) unlocked.add('city_guardian');
  if (profile.safeActionsStreak >= 4) unlocked.add('smart_driver');
  if (prevStars >= 1 && profile.wantedStars === 0) unlocked.add('peacekeeper');
  if (profile.completedMissionsCount >= 3) unlocked.add('mission_master');
  if (profile.fiveStarSurvived && profile.health > 0) unlocked.add('five_star_survivor');
  return Array.from(unlocked);
}

interface GameContextValue {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  hasCompletedOnboarding: boolean;
  completeOnboarding: (nickname: string, startDistrict: string) => void;
  profile: PlayerProfile;
  incidents: IncidentRecord[];
  radioLogs: RadioMessage[];
  missions: CityMission[];
  wantedHistory: WantedHistoryPoint[];
  latestIncident: IncidentRecord | null;
  activeAlertBanner: string | null;
  dismissAlertBanner: () => void;
  isProcessingAction: boolean;
  isGeneratingEvent: boolean;
  isGeneratingRadio: boolean;
  errorToast: string | null;
  clearErrorToast: () => void;
  geminiConfigured: boolean;
  lastAiSource: AiSource;
  timerSeconds: number;
  audioSettings: AudioSettings;
  updateAudioSettings: (patch: Partial<AudioSettings>) => void;
  user: User | null;
  authReady: boolean;
  isSyncingCloud: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  performAction: (
    actionTitle: string,
    actionCategory: ActionCategory,
    actionDescription: string
  ) => Promise<void>;
  generateMission: () => Promise<void>;
  completeMission: (missionId: string) => Promise<void>;
  requestRadioUpdate: () => Promise<void>;
  setDistrict: (district: string) => void;
  setWeather: (weather: WeatherCondition) => void;
  responseStrategy: ResponseStrategy;
  setResponseStrategy: (strategy: ResponseStrategy) => void;
  updateNickname: (nickname: string) => void;
  resetSimulation: () => Promise<void>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [screen, setScreen] = useState<ScreenId>('welcome');
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [profile, setProfile] = useState<PlayerProfile>(DEFAULT_PLAYER_PROFILE);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [radioLogs, setRadioLogs] = useState<RadioMessage[]>(INITIAL_RADIO);
  const [missions, setMissions] = useState<CityMission[]>(INITIAL_MISSIONS);
  const [wantedHistory, setWantedHistory] = useState<WantedHistoryPoint[]>(INITIAL_HISTORY);
  const [activeAlertBanner, setActiveAlertBanner] = useState<string | null>(null);
  const [isProcessingAction, setIsProcessingAction] = useState(false);
  const [isGeneratingEvent, setIsGeneratingEvent] = useState(false);
  const [isGeneratingRadio, setIsGeneratingRadio] = useState(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [lastAiSource, setLastAiSource] = useState<AiSource>('gemini');
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [responseStrategy, setResponseStrategy] = useState<ResponseStrategy>('Balanced Grid');
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    muted: false,
    volume: 0.45,
    ambienceEnabled: false,
    ttsEnabled: true,
    voiceInputEnabled: true,
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  const hydratedRef = useRef(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalPersistedState>;
        if (parsed.profile) setProfile(parsed.profile);
        if (Array.isArray(parsed.incidents)) setIncidents(parsed.incidents);
        if (Array.isArray(parsed.radioLogs) && parsed.radioLogs.length > 0) {
          setRadioLogs(parsed.radioLogs);
        }
        if (Array.isArray(parsed.missions) && parsed.missions.length > 0) {
          setMissions(parsed.missions);
        }
        if (Array.isArray(parsed.wantedHistory) && parsed.wantedHistory.length > 0) {
          setWantedHistory(parsed.wantedHistory);
        }
        if (typeof parsed.hasCompletedOnboarding === 'boolean') {
          setHasCompletedOnboarding(parsed.hasCompletedOnboarding);
        }
        if (parsed.audioSettings) {
          setAudioSettings(parsed.audioSettings);
        }
        if (parsed.responseStrategy) {
          setResponseStrategy(parsed.responseStrategy);
        }
      }
    } catch {
      // ignore corrupted local storage
    } finally {
      hydratedRef.current = true;
    }

    void checkServerHealth().then((health) => {
      setGeminiConfigured(health.geminiConfigured);
      if (!health.geminiConfigured) setLastAiSource('fallback');
    });
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const state: LocalPersistedState = {
        profile,
        incidents: incidents.slice(0, 50),
        radioLogs: radioLogs.slice(0, 50),
        missions: missions.slice(0, 30),
        wantedHistory: wantedHistory.slice(-24),
        hasCompletedOnboarding,
        audioSettings,
        responseStrategy,
      };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [profile, incidents, radioLogs, missions, wantedHistory, hasCompletedOnboarding, audioSettings, responseStrategy]);

  // Sync audio settings with soundEngine
  useEffect(() => {
    soundEngine.setConfig(audioSettings.muted, audioSettings.volume, audioSettings.ttsEnabled);
    soundEngine.toggleAmbience(audioSettings.ambienceEnabled && !audioSettings.muted);
  }, [audioSettings]);

  // Game timer & natural heat decay loop
  useEffect(() => {
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const decayInterval = setInterval(() => {
      setProfile((prev) => {
        if (prev.wantedStars === 0 && prev.heatPoints === 0) return prev;
        const nextHeat = Math.max(0, prev.heatPoints - 5);
        const nextStars =
          nextHeat === 0 && prev.wantedStars > 0
            ? prev.wantedStars - 1
            : prev.wantedStars;
        const resetHeat = nextStars < prev.wantedStars ? nextStars * 25 : nextHeat;
        const fiveStarSurvived =
          prev.fiveStarSurvived || (prev.maxStarsReached >= 5 && nextStars < 5);
        const nextProfile: PlayerProfile = {
          ...prev,
          heatPoints: resetHeat,
          wantedStars: nextStars,
          fiveStarSurvived,
          difficulty: computeDifficulty(prev.level, prev.completedMissionsCount, nextStars),
        };
        nextProfile.unlockedAchievements = evaluateAchievements(nextProfile, prev.wantedStars);
        return nextProfile;
      });
    }, 14000);
    return () => clearInterval(decayInterval);
  }, []);

  // Firebase Auth subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser && firebaseUser.emailVerified) {
        setIsSyncingCloud(true);
        try {
          const cloud = await loadCloudGameState(firebaseUser.uid);
          if (cloud.profile) {
            setProfile(cloud.profile);
            if (cloud.incidents.length > 0) setIncidents(cloud.incidents);
            if (cloud.radioLogs.length > 0) setRadioLogs(cloud.radioLogs);
            if (cloud.missions.length > 0) setMissions(cloud.missions);
            setHasCompletedOnboarding(true);
          } else {
            // Seed initial cloud profile from current state
            const initialNickname =
              firebaseUser.displayName?.split(' ')[0]?.slice(0, 24) || profile.nickname;
            const seeded = { ...profile, nickname: initialNickname };
            setProfile(seeded);
            await saveCloudProfile(firebaseUser.uid, seeded, true);
          }
        } catch (err) {
          setErrorToast(
            err instanceof Error ? err.message : 'Unable to synchronize cloud profile.'
          );
        } finally {
          setIsSyncingCloud(false);
        }
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      soundEngine.playNotification();
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateAudioSettings = useCallback((patch: Partial<AudioSettings>) => {
    setAudioSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const completeOnboarding = useCallback(
    (nickname: string, startDistrict: string) => {
      const cleanName = nickname.trim().slice(0, 32) || 'Vanguard-01';
      setProfile((prev) => {
        const next = { ...prev, nickname: cleanName, currentDistrict: startDistrict };
        if (user && user.emailVerified) {
          void saveCloudProfile(user.uid, next).catch(() => undefined);
        }
        return next;
      });
      setHasCompletedOnboarding(true);
      setScreen('dashboard');
      soundEngine.playNotification();
    },
    [user]
  );

  const performAction = useCallback(
    async (actionTitle: string, actionCategory: ActionCategory, actionDescription: string) => {
      if (isProcessingAction) return;
      setIsProcessingAction(true);
      setErrorToast(null);

      try {
        const recentHistory = incidents.slice(0, 5).map((inc) => ({
          actionTitle: inc.actionTitle,
          incidentType: inc.incidentType,
          severity: inc.severity,
        }));

        const res = await apiClassifyAction({
          actionTitle,
          actionCategory,
          actionDescription,
          district: profile.currentDistrict,
          weather: profile.weather,
          currentWantedLevel: profile.wantedStars,
          reputation: profile.reputation,
          difficulty: profile.difficulty,
          responseStrategy,
          recentHistory,
        });

        setLastAiSource(res.source);
        const outcome = res.data;
        const nowIso = new Date().toISOString();

        const newIncident: IncidentRecord = {
          id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          actionTitle,
          actionCategory,
          actionDescription,
          district: profile.currentDistrict,
          incidentType: outcome.incident_type,
          severity: outcome.severity,
          wantedLevelBefore: outcome.wanted_level_before,
          wantedLevelAfter: outcome.wanted_level_after,
          wantedLevelChange: outcome.wanted_level_change,
          reason: outcome.reason,
          eventDescription: outcome.event_description,
          recommendedResponse: outcome.recommended_response,
          gameConsequence: outcome.game_consequence,
          reputationChange: outcome.reputation_change,
          scoreChange: outcome.score_change,
          source: res.source,
          fallbackReason: res.fallbackReason,
          timestamp: nowIso,
        };

        const conversation =
          outcome.radio_conversation && outcome.radio_conversation.length > 0
            ? outcome.radio_conversation
            : [
                {
                  unitName: outcome.radio_unit,
                  officerRole: outcome.radio_officer_role,
                  message: outcome.radio_message,
                },
              ];

        const newRadioEntries: RadioMessage[] = conversation.map((line, idx) => ({
          id: `rad_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          unitName: line.unitName,
          officerRole: line.officerRole,
          message: line.message,
          responseType: outcome.response_type,
          wantedLevel: outcome.wanted_level_after,
          district: profile.currentDistrict,
          source: res.source,
          timestamp: nowIso,
        }));
        const newRadio = newRadioEntries[0];

        const prevStars = profile.wantedStars;
        const nextScore = Math.max(0, profile.score + outcome.score_change);
        const nextLevel = Math.max(1, Math.floor(nextScore / 500) + 1);
        const nextRep = profile.reputation + outcome.reputation_change;
        const nextHealth = Math.max(10, Math.min(100, profile.health + outcome.health_delta));
        const nextHeat = Math.max(
          0,
          Math.min(200, profile.heatPoints + outcome.heat_delta)
        );
        const nextMaxStars = Math.max(profile.maxStarsReached, outcome.wanted_level_after);
        const isSafeAction = outcome.severity === 0;
        const nextSafeStreak = isSafeAction ? profile.safeActionsStreak + 1 : 0;
        const fiveStarSurvived =
          profile.fiveStarSurvived || (nextMaxStars >= 5 && outcome.wanted_level_after < 5);

        const nextProfile: PlayerProfile = {
          ...profile,
          score: nextScore,
          level: nextLevel,
          reputation: nextRep,
          wantedStars: outcome.wanted_level_after,
          heatPoints: nextHeat,
          health: nextHealth,
          maxStarsReached: nextMaxStars,
          totalIncidentsCount: profile.totalIncidentsCount + 1,
          safeActionsStreak: nextSafeStreak,
          trafficViolationsCount:
            outcome.incident_type.toLowerCase().includes('traffic')
              ? profile.trafficViolationsCount + 1
              : profile.trafficViolationsCount,
          fiveStarSurvived,
          difficulty: computeDifficulty(
            nextLevel,
            profile.completedMissionsCount,
            outcome.wanted_level_after
          ),
        };
        nextProfile.unlockedAchievements = evaluateAchievements(nextProfile, prevStars);

        setProfile(nextProfile);
        setIncidents((prev) => [newIncident, ...prev].slice(0, 50));
        setRadioLogs((prev) => [...newRadioEntries.slice().reverse(), ...prev].slice(0, 50));
        setWantedHistory((prev) => [
          ...prev.slice(-19),
          {
            step: `#${profile.totalIncidentsCount + 1}`,
            stars: outcome.wanted_level_after,
            severity: outcome.severity,
            reputation: nextRep,
          },
        ]);

        if (outcome.wanted_level_after >= 4 || outcome.wanted_level_change > 0) {
          setActiveAlertBanner(
            `${outcome.star_tier_label} · ${outcome.recommended_response} in ${profile.currentDistrict}`
          );
          soundEngine.playStarAlert(outcome.wanted_level_after);
        } else {
          soundEngine.playRadioChirp();
        }

        soundEngine.speakRadio(`${outcome.radio_unit}. ${outcome.radio_message}`);

        if (user && user.emailVerified) {
          void Promise.all([
            saveCloudProfile(user.uid, nextProfile),
            saveCloudIncident(user.uid, newIncident),
            saveCloudRadioLog(user.uid, newRadio),
          ]).catch((err) => {
            setErrorToast(err instanceof Error ? err.message : 'Cloud sync warning.');
          });
        }
      } catch (err) {
        setErrorToast(err instanceof Error ? err.message : 'Failed to process player action.');
      } finally {
        setIsProcessingAction(false);
      }
    },
    [incidents, isProcessingAction, profile, responseStrategy, user]
  );

  const generateMission = useCallback(async () => {
    if (isGeneratingEvent) return;
    setIsGeneratingEvent(true);
    setErrorToast(null);
    try {
      const activeTitles = missions.filter((m) => m.status === 'active').map((m) => m.title);
      const recentHistory = incidents.slice(0, 4).map((inc) => ({
        actionTitle: inc.actionTitle,
        incidentType: inc.incidentType,
        severity: inc.severity,
      }));
      const res = await apiGenerateEvent({
        district: profile.currentDistrict,
        weather: profile.weather,
        wantedLevel: profile.wantedStars,
        reputation: profile.reputation,
        difficulty: profile.difficulty,
        responseStrategy,
        completedMissionsCount: profile.completedMissionsCount,
        activeEventTitles: activeTitles,
        recentHistory,
      });

      setLastAiSource(res.source);
      const nowIso = new Date().toISOString();
      const newMission: CityMission = {
        id: `mis_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: res.data.title,
        description: res.data.description,
        category: res.data.category,
        district: res.data.district,
        difficulty: profile.difficulty,
        status: 'active',
        rewardScore: res.data.rewardScore,
        rewardReputation: res.data.rewardReputation,
        wantedDecay: res.data.wantedDecay,
        source: res.source,
        createdAt: nowIso,
      };

      const newRadio: RadioMessage = {
        id: `rad_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        unitName: 'Dispatch Central',
        officerRole: 'City Operations',
        message: res.data.radioAnnouncement,
        responseType: 'Dynamic City Event',
        wantedLevel: profile.wantedStars,
        district: res.data.district,
        source: res.source,
        timestamp: nowIso,
      };

      setMissions((prev) => [newMission, ...prev].slice(0, 30));
      setRadioLogs((prev) => [newRadio, ...prev].slice(0, 50));
      soundEngine.playNotification();

      if (user && user.emailVerified) {
        void Promise.all([
          saveCloudMission(user.uid, newMission),
          saveCloudRadioLog(user.uid, newRadio),
        ]).catch(() => undefined);
      }
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : 'Unable to generate new city event.');
    } finally {
      setIsGeneratingEvent(false);
    }
  }, [incidents, isGeneratingEvent, missions, profile, responseStrategy, user]);

  const completeMission = useCallback(
    async (missionId: string) => {
      const target = missions.find((m) => m.id === missionId && m.status === 'active');
      if (!target) return;

      const prevStars = profile.wantedStars;
      const nextStars = Math.max(0, profile.wantedStars - target.wantedDecay);
      const nextScore = profile.score + target.rewardScore;
      const nextLevel = Math.max(1, Math.floor(nextScore / 500) + 1);
      const nextCompleted = profile.completedMissionsCount + 1;
      const fiveStarSurvived =
        profile.fiveStarSurvived || (profile.maxStarsReached >= 5 && nextStars < 5);

      const nextProfile: PlayerProfile = {
        ...profile,
        score: nextScore,
        level: nextLevel,
        reputation: profile.reputation + target.rewardReputation,
        wantedStars: nextStars,
        heatPoints: Math.max(0, profile.heatPoints - target.wantedDecay * 25),
        health: Math.min(100, profile.health + 10),
        completedMissionsCount: nextCompleted,
        safeActionsStreak: profile.safeActionsStreak + 1,
        fiveStarSurvived,
        difficulty: computeDifficulty(nextLevel, nextCompleted, nextStars),
      };
      nextProfile.unlockedAchievements = evaluateAchievements(nextProfile, prevStars);

      setMissions((prev) =>
        prev.map((m) => (m.id === missionId ? { ...m, status: 'completed' } : m))
      );
      setProfile(nextProfile);
      setWantedHistory((prev) => [
        ...prev.slice(-19),
        {
          step: `M${nextCompleted}`,
          stars: nextStars,
          severity: 0,
          reputation: nextProfile.reputation,
        },
      ]);
      setActiveAlertBanner(
        `Mission Completed: ${target.title} (+${target.rewardScore} pts, +${target.rewardReputation} rep)`
      );
      soundEngine.playMissionComplete();

      if (user && user.emailVerified) {
        void Promise.all([
          updateCloudMissionStatus(user.uid, missionId, 'completed'),
          saveCloudProfile(user.uid, nextProfile),
        ]).catch(() => undefined);
      }
    },
    [missions, profile, user]
  );

  const requestRadioUpdate = useCallback(async () => {
    if (isGeneratingRadio) return;
    setIsGeneratingRadio(true);
    try {
      const lastIncidentType = incidents[0]?.incidentType || 'City Monitoring';
      const res = await apiRadioChatter({
        district: profile.currentDistrict,
        wantedLevel: profile.wantedStars,
        weather: profile.weather,
        difficulty: profile.difficulty,
        responseStrategy,
        lastIncidentType,
      });
      setLastAiSource(res.source);
      const nowIso = new Date().toISOString();
      const lines =
        res.data.conversation && res.data.conversation.length > 0
          ? res.data.conversation
          : [
              {
                unitName: res.data.unitName,
                officerRole: res.data.officerRole,
                message: res.data.message,
              },
            ];
      const newMsgs: RadioMessage[] = lines.map((line, idx) => ({
        id: `rad_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        unitName: line.unitName,
        officerRole: line.officerRole,
        message: line.message,
        responseType: res.data.responseType,
        wantedLevel: profile.wantedStars,
        district: profile.currentDistrict,
        source: res.source,
        timestamp: nowIso,
      }));
      setRadioLogs((prev) => [...newMsgs.slice().reverse(), ...prev].slice(0, 50));
      soundEngine.playRadioChirp();
      soundEngine.speakRadio(lines.map((l) => `${l.unitName}. ${l.message}`).join(' '));

      if (user && user.emailVerified) {
        void saveCloudRadioLog(user.uid, newMsgs[0]).catch(() => undefined);
      }
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : 'Unable to fetch police radio update.');
    } finally {
      setIsGeneratingRadio(false);
    }
  }, [incidents, isGeneratingRadio, profile, responseStrategy, user]);

  const setDistrict = useCallback(
    (district: string) => {
      setProfile((prev) => {
        const next = { ...prev, currentDistrict: district };
        if (user && user.emailVerified) {
          void saveCloudProfile(user.uid, next).catch(() => undefined);
        }
        return next;
      });
    },
    [user]
  );

  const setWeather = useCallback(
    (weather: WeatherCondition) => {
      setProfile((prev) => {
        const next = { ...prev, weather };
        if (user && user.emailVerified) {
          void saveCloudProfile(user.uid, next).catch(() => undefined);
        }
        return next;
      });
    },
    [user]
  );

  const updateNickname = useCallback(
    (nickname: string) => {
      const clean = nickname.trim().slice(0, 32) || 'Vanguard-01';
      setProfile((prev) => {
        const next = { ...prev, nickname: clean };
        if (user && user.emailVerified) {
          void saveCloudProfile(user.uid, next).catch(() => undefined);
        }
        return next;
      });
    },
    [user]
  );

  const resetSimulation = useCallback(async () => {
    const fresh: PlayerProfile = {
      ...DEFAULT_PLAYER_PROFILE,
      nickname: profile.nickname,
    };
    setProfile(fresh);
    setIncidents([]);
    setRadioLogs(INITIAL_RADIO);
    setMissions(INITIAL_MISSIONS);
    setWantedHistory(INITIAL_HISTORY);
    setTimerSeconds(0);
    setActiveAlertBanner(null);

    if (user && user.emailVerified) {
      try {
        await resetCloudGameState(user.uid, fresh);
      } catch (err) {
        setErrorToast(err instanceof Error ? err.message : 'Failed to reset cloud data.');
      }
    }
    soundEngine.playNotification();
  }, [profile.nickname, user]);

  const latestIncident = incidents[0] ?? null;

  const value = useMemo<GameContextValue>(
    () => ({
      screen,
      setScreen,
      hasCompletedOnboarding,
      completeOnboarding,
      profile,
      incidents,
      radioLogs,
      missions,
      wantedHistory,
      latestIncident,
      activeAlertBanner,
      dismissAlertBanner: () => setActiveAlertBanner(null),
      isProcessingAction,
      isGeneratingEvent,
      isGeneratingRadio,
      errorToast,
      clearErrorToast: () => setErrorToast(null),
      geminiConfigured,
      lastAiSource,
      timerSeconds,
      audioSettings,
      updateAudioSettings,
      user,
      authReady,
      isSyncingCloud,
      signInWithGoogle,
      signOutUser,
      performAction,
      generateMission,
      completeMission,
      requestRadioUpdate,
      setDistrict,
      setWeather,
      responseStrategy,
      setResponseStrategy,
      updateNickname,
      resetSimulation,
    }),
    [
      screen,
      hasCompletedOnboarding,
      completeOnboarding,
      profile,
      incidents,
      radioLogs,
      missions,
      wantedHistory,
      latestIncident,
      activeAlertBanner,
      isProcessingAction,
      isGeneratingEvent,
      isGeneratingRadio,
      errorToast,
      geminiConfigured,
      lastAiSource,
      timerSeconds,
      audioSettings,
      updateAudioSettings,
      user,
      authReady,
      isSyncingCloud,
      signInWithGoogle,
      signOutUser,
      performAction,
      generateMission,
      completeMission,
      requestRadioUpdate,
      setDistrict,
      setWeather,
      responseStrategy,
      updateNickname,
      resetSimulation,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
