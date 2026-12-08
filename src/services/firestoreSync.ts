import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CityMission,
  DifficultyTier,
  IncidentRecord,
  PlayerProfile,
  RadioMessage,
  WeatherCondition,
} from '../types/game';

function clampInt(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function sanitizeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function buildProfilePayload(uid: string, profile: PlayerProfile, isCreate: boolean) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    nickname: profile.nickname.trim().slice(0, 32) || 'Operative',
    level: clampInt(profile.level, 1, 999),
    score: clampInt(profile.score, 0, 100000000),
    reputation: clampInt(profile.reputation, -10000, 100000),
    wantedStars: clampInt(profile.wantedStars, 0, 5),
    heatPoints: clampInt(profile.heatPoints, 0, 1000),
    health: clampInt(profile.health, 0, 100),
    difficulty: profile.difficulty,
    currentDistrict: profile.currentDistrict.slice(0, 48),
    weather: profile.weather,
    completedMissionsCount: clampInt(profile.completedMissionsCount, 0, 100000),
    totalIncidentsCount: clampInt(profile.totalIncidentsCount, 0, 1000000),
    maxStarsReached: clampInt(profile.maxStarsReached, 0, 5),
    unlockedAchievements: profile.unlockedAchievements.slice(0, 12).map((a) => a.slice(0, 48)),
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export async function loadCloudGameState(uid: string): Promise<{
  profile: PlayerProfile | null;
  incidents: IncidentRecord[];
  radioLogs: RadioMessage[];
  missions: CityMission[];
}> {
  const userPath = `users/${uid}`;
  let profile: PlayerProfile | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      const d = snap.data();
      profile = {
        nickname: String(d.nickname || 'Operative'),
        level: Number(d.level ?? 1),
        score: Number(d.score ?? 250),
        reputation: Number(d.reputation ?? 100),
        wantedStars: Number(d.wantedStars ?? 0),
        heatPoints: Number(d.heatPoints ?? 0),
        health: Number(d.health ?? 100),
        difficulty: (d.difficulty as DifficultyTier) || 'Beginner',
        currentDistrict: String(d.currentDistrict || 'Downtown District'),
        weather: (d.weather as WeatherCondition) || 'Neon Rain',
        completedMissionsCount: Number(d.completedMissionsCount ?? 0),
        totalIncidentsCount: Number(d.totalIncidentsCount ?? 0),
        maxStarsReached: Number(d.maxStarsReached ?? 0),
        unlockedAchievements: Array.isArray(d.unlockedAchievements) ? d.unlockedAchievements : [],
        safeActionsStreak: 0,
        trafficViolationsCount: 0,
        fiveStarSurvived: Number(d.maxStarsReached ?? 0) >= 5 && Number(d.wantedStars ?? 0) < 5,
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!profile) {
    return { profile: null, incidents: [], radioLogs: [], missions: [] };
  }

  const incidents: IncidentRecord[] = [];
  const incidentsPath = `users/${uid}/incidents`;
  try {
    const q = query(
      collection(db, 'users', uid, 'incidents'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      incidents.push({
        id: docSnap.id,
        actionTitle: String(d.actionTitle || ''),
        actionCategory: d.actionCategory || 'normal',
        actionDescription: String(d.actionDescription || ''),
        district: String(d.district || 'Downtown District'),
        incidentType: String(d.incidentType || ''),
        severity: Number(d.severity ?? 0),
        wantedLevelBefore: Number(d.wantedLevelBefore ?? 0),
        wantedLevelAfter: Number(d.wantedLevelAfter ?? 0),
        wantedLevelChange: Number(d.wantedLevelChange ?? 0),
        reason: String(d.reason || ''),
        eventDescription: String(d.eventDescription || ''),
        recommendedResponse: String(d.recommendedResponse || ''),
        gameConsequence: String(d.gameConsequence || ''),
        reputationChange: Number(d.reputationChange ?? 0),
        scoreChange: Number(d.scoreChange ?? 0),
        source: d.source === 'gemini' ? 'gemini' : 'fallback',
        timestamp: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, incidentsPath);
  }

  const radioLogs: RadioMessage[] = [];
  const radioPath = `users/${uid}/radioLogs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'radioLogs'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      radioLogs.push({
        id: docSnap.id,
        unitName: String(d.unitName || 'Dispatch Central'),
        officerRole: String(d.officerRole || 'Coordinator'),
        message: String(d.message || ''),
        responseType: String(d.responseType || 'City Patrol Notification'),
        wantedLevel: Number(d.wantedLevel ?? 0),
        district: String(d.district || 'Downtown District'),
        source: d.source === 'gemini' ? 'gemini' : 'fallback',
        timestamp: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, radioPath);
  }

  const missions: CityMission[] = [];
  const missionsPath = `users/${uid}/missions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'missions'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      missions.push({
        id: docSnap.id,
        title: String(d.title || ''),
        description: String(d.description || ''),
        category: String(d.category || 'Public Safety'),
        district: String(d.district || 'Downtown District'),
        difficulty: (d.difficulty as DifficultyTier) || 'Normal',
        status: d.status || 'active',
        rewardScore: Number(d.rewardScore ?? 200),
        rewardReputation: Number(d.rewardReputation ?? 20),
        wantedDecay: Number(d.wantedDecay ?? 1),
        source: d.source === 'gemini' ? 'gemini' : 'fallback',
        createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, missionsPath);
  }

  return { profile, incidents, radioLogs, missions };
}

export async function saveCloudProfile(uid: string, profile: PlayerProfile, isCreate = false): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    if (isCreate) {
      await setDoc(ref, buildProfilePayload(uid, profile, true));
    } else {
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, buildProfilePayload(uid, profile, true));
      } else {
        await updateDoc(ref, buildProfilePayload(uid, profile, false));
      }
    }
  } catch (err) {
    handleFirestoreError(err, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveCloudIncident(uid: string, incident: IncidentRecord): Promise<void> {
  const docId = incident.id.replace(/[^a-zA-Z0-9_-]/g, '') || sanitizeDocId('inc');
  const path = `users/${uid}/incidents/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'incidents', docId), {
      ownerId: uid,
      actionTitle: incident.actionTitle.slice(0, 80),
      actionCategory: incident.actionCategory,
      actionDescription: incident.actionDescription.slice(0, 400),
      district: incident.district.slice(0, 48),
      incidentType: incident.incidentType.slice(0, 64),
      severity: clampInt(incident.severity, 0, 5),
      wantedLevelBefore: clampInt(incident.wantedLevelBefore, 0, 5),
      wantedLevelAfter: clampInt(incident.wantedLevelAfter, 0, 5),
      wantedLevelChange: clampInt(incident.wantedLevelChange, -5, 5),
      reason: incident.reason.slice(0, 240),
      eventDescription: incident.eventDescription.slice(0, 400),
      recommendedResponse: incident.recommendedResponse.slice(0, 120),
      gameConsequence: incident.gameConsequence.slice(0, 240),
      reputationChange: clampInt(incident.reputationChange, -500, 500),
      scoreChange: clampInt(incident.scoreChange, -10000, 50000),
      source: incident.source,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveCloudRadioLog(uid: string, log: RadioMessage): Promise<void> {
  const docId = log.id.replace(/[^a-zA-Z0-9_-]/g, '') || sanitizeDocId('rad');
  const path = `users/${uid}/radioLogs/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'radioLogs', docId), {
      ownerId: uid,
      unitName: log.unitName.slice(0, 48),
      officerRole: log.officerRole.slice(0, 48),
      message: log.message.slice(0, 360),
      responseType: log.responseType.slice(0, 64),
      wantedLevel: clampInt(log.wantedLevel, 0, 5),
      district: log.district.slice(0, 48),
      source: log.source,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveCloudMission(uid: string, mission: CityMission): Promise<void> {
  const docId = mission.id.replace(/[^a-zA-Z0-9_-]/g, '') || sanitizeDocId('mis');
  const path = `users/${uid}/missions/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'missions', docId), {
      ownerId: uid,
      title: mission.title.slice(0, 96),
      description: mission.description.slice(0, 400),
      category: mission.category.slice(0, 48),
      district: mission.district.slice(0, 48),
      difficulty: mission.difficulty,
      status: 'active',
      rewardScore: clampInt(mission.rewardScore, 0, 50000),
      rewardReputation: clampInt(mission.rewardReputation, -500, 1000),
      wantedDecay: clampInt(mission.wantedDecay, 0, 5),
      source: mission.source,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCloudMissionStatus(
  uid: string,
  missionId: string,
  status: 'completed' | 'expired'
): Promise<void> {
  const docId = missionId.replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `users/${uid}/missions/${docId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'missions', docId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function resetCloudGameState(uid: string, freshProfile: PlayerProfile): Promise<void> {
  const subcollections = ['incidents', 'radioLogs', 'missions'] as const;
  for (const sub of subcollections) {
    const path = `users/${uid}/${sub}`;
    try {
      const q = query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(50));
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
  await saveCloudProfile(uid, freshProfile, false);
}
