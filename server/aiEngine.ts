import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  type ActionCategory,
  type ClassificationRaw,
  type DifficultyTier,
  type RadioConversationLine,
  type ResponseStrategy,
  VALID_DISTRICTS,
  VALID_RESPONSE_TYPES,
  applyDeterministicGameRules,
  clampInt,
  sanitizeText,
} from './gameRules.ts';

let cachedAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface ClassifyActionInput {
  actionTitle: string;
  actionCategory: ActionCategory;
  actionDescription: string;
  district: string;
  weather: string;
  currentWantedLevel: number;
  reputation: number;
  difficulty: DifficultyTier;
  responseStrategy: ResponseStrategy;
  recentHistory: Array<{ actionTitle: string; incidentType: string; severity: number }>;
}

function buildFallbackClassification(input: ClassifyActionInput): ClassificationRaw {
  const titleLower = input.actionTitle.toLowerCase();
  const descLower = input.actionDescription.toLowerCase();
  const combined = `${titleLower} ${descLower}`;

  if (
    input.actionCategory === 'normal' &&
    (combined.includes('help') || combined.includes('report') || combined.includes('assist'))
  ) {
    return {
      incident_type: 'Civic Cooperation',
      severity: 0,
      wanted_level_change: input.currentWantedLevel > 0 ? -1 : 0,
      reason: 'Positive citizen assistance in the city simulation.',
      event_description: `In ${input.district} during ${input.weather}, the player assists city residents and earns public goodwill.`,
      recommended_response: 'Public Safety Announcement',
      game_consequence: 'City reputation improves and active alert pressure decreases.',
      reputation_change: 15,
      radio_unit: 'Dispatch Central',
      radio_officer_role: 'Community Liaison',
      radio_message: `Dispatch: Positive civic assistance logged in ${input.district}. Alert posture reduced.`,
      radio_reply_unit: 'Unit Echo-2',
      radio_reply_role: 'District Patrol',
      radio_reply_message: `Unit Echo-2: Acknowledged Dispatch. Updating ${input.district} status to cooperative.`,
      response_type: 'Public Safety Announcement',
    };
  }

  if (input.actionCategory === 'normal') {
    return {
      incident_type: 'Routine City Activity',
      severity: 0,
      wanted_level_change: 0,
      reason: 'Normal lawful movement within the fictional city.',
      event_description: `Player navigates ${input.district} calmly under ${input.weather} conditions without triggering alerts.`,
      recommended_response: 'City Patrol Notification',
      game_consequence: 'City remains calm with no escalation.',
      reputation_change: 4,
      radio_unit: 'Unit Vega-2',
      radio_officer_role: 'Sector Observer',
      radio_message: `Unit Vega-2: Routine traffic flow normal in ${input.district}. No incidents to report.`,
      radio_reply_unit: 'Dispatch Central',
      radio_reply_role: 'Grid Coordinator',
      radio_reply_message: `Dispatch: Copy Vega-2. Maintain ${input.responseStrategy} monitoring.`,
      response_type: 'City Patrol Notification',
    };
  }

  if (combined.includes('theft') || combined.includes('confront') || combined.includes('restricted')) {
    return {
      incident_type: combined.includes('theft')
        ? 'Fictional Vehicle Theft'
        : combined.includes('restricted')
          ? 'Restricted Zone Entry'
          : 'Escalating Confrontation',
      severity: 3,
      wanted_level_change: 1,
      reason: 'High-impact fictional game incident detected by city sensors.',
      event_description: `Automated grid sensors in ${input.district} flagged a serious simulated incident during ${input.weather}.`,
      recommended_response: 'Emergency-Response Scenario',
      game_consequence: 'City alert escalates and specialized patrol units respond.',
      reputation_change: -20,
      radio_unit: 'Unit Alpha-1',
      radio_officer_role: 'Tactical Coordinator',
      radio_message: `Unit Alpha-1: High-priority simulation alert in ${input.district}. Escalating city response protocol.`,
      radio_reply_unit: 'Metro Overwatch',
      radio_reply_role: 'Command Lead',
      radio_reply_message: `Metro Overwatch: Understood Alpha-1. Applying ${input.responseStrategy} perimeter protocols.`,
      response_type: 'Emergency-Response Scenario',
    };
  }

  if (combined.includes('damage') || combined.includes('peace')) {
    return {
      incident_type: combined.includes('damage') ? 'Property Damage' : 'Public Disturbance',
      severity: 2,
      wanted_level_change: 1,
      reason: 'Moderate fictional disturbance requiring patrol attention.',
      event_description: `A simulated disturbance in ${input.district} drew attention from nearby patrol monitors.`,
      recommended_response: 'Fictional Investigation Event',
      game_consequence: 'Patrol attention increases across the surrounding district.',
      reputation_change: -12,
      radio_unit: 'Unit Bravo-7',
      radio_officer_role: 'Patrol Supervisor',
      radio_message: `Unit Bravo-7: Moderate disturbance logged in ${input.district}. Dispatching fictional investigation unit.`,
      radio_reply_unit: 'Dispatch Central',
      radio_reply_role: 'Grid Coordinator',
      radio_reply_message: `Dispatch: Copy Bravo-7. Alert tier updated across ${input.district}.`,
      response_type: 'Fictional Investigation Event',
    };
  }

  return {
    incident_type: 'Traffic Violation',
    severity: 1,
    wanted_level_change: 1,
    reason: 'Minor fictional traffic infraction.',
    event_description: `A city patrol monitor in ${input.district} detected a simulated traffic violation.`,
    recommended_response: 'Traffic Warning',
    game_consequence: 'Player receives an automated fictional traffic warning.',
    reputation_change: -6,
    radio_unit: 'Unit Delta-3',
    radio_officer_role: 'Traffic Control',
    radio_message: `Unit Delta-3: Minor traffic alert recorded in ${input.district}. Issuing simulation warning.`,
    radio_reply_unit: 'Dispatch Central',
    radio_reply_role: 'Grid Coordinator',
    radio_reply_message: `Dispatch: Logged Delta-3. Keep traffic corridors monitored under ${input.responseStrategy}.`,
    response_type: 'Traffic Warning',
  };
}

export async function classifyPlayerAction(input: ClassifyActionInput) {
  const ai = getGeminiClient();
  const recentSeverities = input.recentHistory.map((h) => h.severity);

  if (!ai) {
    const raw = buildFallbackClassification(input);
    const validated = applyDeterministicGameRules({
      raw,
      actionTitle: input.actionTitle,
      actionCategory: input.actionCategory,
      currentWantedLevel: input.currentWantedLevel,
      difficulty: input.difficulty,
      responseStrategy: input.responseStrategy,
      recentSeverities,
    });
    return {
      data: validated,
      source: 'fallback' as const,
      fallbackReason: 'GEMINI_API_KEY not configured on server',
    };
  }

  const historySummary =
    input.recentHistory.length > 0
      ? input.recentHistory
          .slice(0, 5)
          .map((h, i) => `${i + 1}. ${h.actionTitle} -> ${h.incidentType} (Severity ${h.severity})`)
          .join('\n')
      : 'No prior incidents in this session.';

  const systemInstruction = `You are the AI Game Director for NEO PURSUIT AI, a strictly fictional open-world city wanted-level and police response simulation game.
Analyze the player's fictional in-game action and return structured JSON classifying the game event and a 2-turn fictional police radio exchange.
Rules:
- Keep everything strictly fictional and game-oriented. Never model real-world police tactics, real locations, or evasion instructions.
- Severity must be an integer 0 to 5 (0 = peaceful/civic, 1 = minor, 2 = moderate, 3 = serious, 4 = high alert, 5 = maximum game alert).
- wanted_level_change must be an integer -2 to +2.
- response_type must be one of: ${VALID_RESPONSE_TYPES.join(', ')}.
- Adapt tone to Response Strategy "${input.responseStrategy}".`;

  const prompt = `Game Context:
- District: ${input.district}
- Weather: ${input.weather}
- Current Wanted Stars: ${input.currentWantedLevel}/5
- City Reputation: ${input.reputation}
- Adaptive Difficulty: ${input.difficulty}
- Police Response Strategy: ${input.responseStrategy}
- Action Category: ${input.actionCategory}
- Action Title: ${input.actionTitle}
- Player Action Description: ${input.actionDescription}

Recent Incident History:
${historySummary}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                incident_type: { type: Type.STRING },
                severity: { type: Type.INTEGER },
                wanted_level_change: { type: Type.INTEGER },
                reason: { type: Type.STRING },
                event_description: { type: Type.STRING },
                recommended_response: { type: Type.STRING },
                game_consequence: { type: Type.STRING },
                reputation_change: { type: Type.INTEGER },
                radio_unit: { type: Type.STRING },
                radio_officer_role: { type: Type.STRING },
                radio_message: { type: Type.STRING },
                radio_reply_unit: { type: Type.STRING },
                radio_reply_role: { type: Type.STRING },
                radio_reply_message: { type: Type.STRING },
                response_type: { type: Type.STRING },
              },
              required: [
                'incident_type',
                'severity',
                'wanted_level_change',
                'reason',
                'event_description',
                'recommended_response',
                'game_consequence',
                'reputation_change',
                'radio_unit',
                'radio_officer_role',
                'radio_message',
                'radio_reply_unit',
                'radio_reply_role',
                'radio_reply_message',
                'response_type',
              ],
            },
          },
        }),
        12000
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as ClassificationRaw;
      const validated = applyDeterministicGameRules({
        raw: parsed,
        actionTitle: input.actionTitle,
        actionCategory: input.actionCategory,
        currentWantedLevel: input.currentWantedLevel,
        difficulty: input.difficulty,
        responseStrategy: input.responseStrategy,
        recentSeverities,
      });

      return {
        data: validated,
        source: 'gemini' as const,
      };
    } catch (err) {
      if (attempt === 1) {
        const raw = buildFallbackClassification(input);
        const validated = applyDeterministicGameRules({
          raw,
          actionTitle: input.actionTitle,
          actionCategory: input.actionCategory,
          currentWantedLevel: input.currentWantedLevel,
          difficulty: input.difficulty,
          responseStrategy: input.responseStrategy,
          recentSeverities,
        });
        return {
          data: validated,
          source: 'fallback' as const,
          fallbackReason: err instanceof Error ? err.message : 'Gemini classification unavailable',
        };
      }
    }
  }

  const raw = buildFallbackClassification(input);
  return {
    data: applyDeterministicGameRules({
      raw,
      actionTitle: input.actionTitle,
      actionCategory: input.actionCategory,
      currentWantedLevel: input.currentWantedLevel,
      difficulty: input.difficulty,
      responseStrategy: input.responseStrategy,
      recentSeverities,
    }),
    source: 'fallback' as const,
    fallbackReason: 'Fallback simulation triggered',
  };
}

export interface GenerateEventInput {
  district: string;
  weather: string;
  wantedLevel: number;
  reputation: number;
  difficulty: DifficultyTier;
  responseStrategy: ResponseStrategy;
  completedMissionsCount: number;
  activeEventTitles: string[];
  recentHistory: Array<{ actionTitle: string; incidentType: string; severity: number }>;
}

export interface GeneratedCityEvent {
  title: string;
  description: string;
  category: string;
  district: string;
  rewardScore: number;
  rewardReputation: number;
  wantedDecay: number;
  radioAnnouncement: string;
}

const FALLBACK_EVENT_TEMPLATES: GeneratedCityEvent[] = [
  {
    title: 'Horizon Avenue Traffic Reroute',
    description:
      'A smart-signal relay malfunction is backing up traffic near Business District. Assist traffic drones to restore smooth flow.',
    category: 'Traffic Disruption',
    district: 'Business District',
    rewardScore: 220,
    rewardReputation: 18,
    wantedDecay: 1,
    radioAnnouncement:
      'Dispatch: Traffic signal disruption reported in Business District. Public assistance requested.',
  },
  {
    title: 'Lost Citizen Aid Beacon',
    description:
      'An elderly visitor near Horizon City Park lost their transit pass during the rain. Guide them safely to Metro General Hospital.',
    category: 'Citizen Assistance',
    district: 'Horizon City Park',
    rewardScore: 180,
    rewardReputation: 24,
    wantedDecay: 1,
    radioAnnouncement:
      'Unit Echo-5: Citizen assistance beacon activated near Horizon City Park.',
  },
  {
    title: 'Medical Express Escort Corridor',
    description:
      'Clear autonomous lane markers along Downtown District so an emergency ambulance reaches Metro General Hospital ahead of schedule.',
    category: 'Emergency Escort',
    district: 'Downtown District',
    rewardScore: 320,
    rewardReputation: 28,
    wantedDecay: 1,
    radioAnnouncement:
      'Metro Control: Priority medical escort corridor open from Downtown to Metro General.',
  },
  {
    title: 'Harbor Night Festival Safety Check',
    description:
      'Crowd sensors at Neon Bay Shopping Area need a perimeter safety check during tonight’s light festival.',
    category: 'City Festival',
    district: 'Neon Bay Shopping Area',
    rewardScore: 240,
    rewardReputation: 20,
    wantedDecay: 1,
    radioAnnouncement:
      'Dispatch: Neon Bay Festival underway. Automated safety sensors operating normally.',
  },
  {
    title: 'Storm Grid Surge Stabilizer',
    description:
      'Coastal gusts triggered power fluctuations in Industrial District. Verify backup beacons to prevent district blackout.',
    category: 'Weather Challenge',
    district: 'Industrial District',
    rewardScore: 290,
    rewardReputation: 22,
    wantedDecay: 1,
    radioAnnouncement:
      'Unit Vega-4: Weather alert active in Industrial District. Grid monitoring elevated.',
  },
  {
    title: 'Five-Star City Stand-Down Protocol',
    description:
      'Report to Central Police Plaza civic liaison desk and complete public safety verification to lower maximum city alert.',
    category: 'Five-Star Challenge',
    district: 'Central Police Plaza',
    rewardScore: 600,
    rewardReputation: 45,
    wantedDecay: 2,
    radioAnnouncement:
      'Command Center: Maximum alert de-escalation window open at Central Police Plaza.',
  },
];

export async function generateContextualEvent(input: GenerateEventInput) {
  const ai = getGeminiClient();
  const activeSet = new Set(input.activeEventTitles.map((t) => t.toLowerCase()));

  if (!ai) {
    const candidate =
      FALLBACK_EVENT_TEMPLATES.find((e) => !activeSet.has(e.title.toLowerCase())) ??
      FALLBACK_EVENT_TEMPLATES[0];
    return {
      data: candidate,
      source: 'fallback' as const,
      fallbackReason: 'GEMINI_API_KEY not configured on server',
    };
  }

  const historyLines =
    input.recentHistory.length > 0
      ? input.recentHistory
          .slice(0, 4)
          .map((h) => `${h.actionTitle} (${h.incidentType}, Sev ${h.severity})`)
          .join('; ')
      : 'None yet';

  const prompt = `Generate ONE unique fictional city simulation mission/event for NEO PURSUIT AI based on current state AND player history.
Current Game State:
- Player District: ${input.district}
- Weather: ${input.weather}
- Wanted Stars: ${input.wantedLevel}/5
- Reputation: ${input.reputation}
- Difficulty: ${input.difficulty}
- Response Strategy: ${input.responseStrategy}
- Completed Missions: ${input.completedMissionsCount}
- Recent Player History: ${historyLines}
- Do NOT duplicate any of these active titles: ${input.activeEventTitles.join(' | ') || 'None'}
- Valid districts: ${VALID_DISTRICTS.join(', ')}
- Categories: Traffic Disruption, Citizen Assistance, Emergency Escort, Investigation Challenge, Public Safety, City Festival, Weather Challenge, Five-Star Challenge.
Reference the player's recent history naturally when relevant.`;

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the Dynamic Event Generator for NEO PURSUIT AI. Return crisp, creative, strictly fictional open-world game events in JSON.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              category: { type: Type.STRING },
              district: { type: Type.STRING },
              rewardScore: { type: Type.INTEGER },
              rewardReputation: { type: Type.INTEGER },
              wantedDecay: { type: Type.INTEGER },
              radioAnnouncement: { type: Type.STRING },
            },
            required: [
              'title',
              'description',
              'category',
              'district',
              'rewardScore',
              'rewardReputation',
              'wantedDecay',
              'radioAnnouncement',
            ],
          },
        },
      }),
      12000
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as GeneratedCityEvent;
    const validDistrict = VALID_DISTRICTS.includes(parsed.district as (typeof VALID_DISTRICTS)[number])
      ? parsed.district
      : input.district;

    const cleanEvent: GeneratedCityEvent = {
      title: sanitizeText(parsed.title, 96) || 'Metropolitan Civic Relay',
      description:
        sanitizeText(parsed.description, 400) ||
        'Respond to an emerging city simulation signal and stabilize district flow.',
      category: sanitizeText(parsed.category, 48) || 'Public Safety',
      district: validDistrict,
      rewardScore: clampInt(parsed.rewardScore, 100, 1500, 250),
      rewardReputation: clampInt(parsed.rewardReputation, 5, 60, 20),
      wantedDecay: clampInt(parsed.wantedDecay, 0, 2, input.wantedLevel > 0 ? 1 : 0),
      radioAnnouncement:
        sanitizeText(parsed.radioAnnouncement, 300) ||
        `Dispatch: New city event active in ${validDistrict}.`,
    };

    if (activeSet.has(cleanEvent.title.toLowerCase())) {
      cleanEvent.title = `${cleanEvent.title} (${Math.floor(Math.random() * 90) + 10})`;
    }

    return {
      data: cleanEvent,
      source: 'gemini' as const,
    };
  } catch (err) {
    const candidate =
      FALLBACK_EVENT_TEMPLATES.find((e) => !activeSet.has(e.title.toLowerCase())) ??
      FALLBACK_EVENT_TEMPLATES[0];
    return {
      data: candidate,
      source: 'fallback' as const,
      fallbackReason: err instanceof Error ? err.message : 'Gemini event generation unavailable',
    };
  }
}

export async function generateRadioChatter(input: {
  district: string;
  wantedLevel: number;
  weather: string;
  difficulty: DifficultyTier;
  responseStrategy: ResponseStrategy;
  lastIncidentType: string;
}): Promise<{
  data: {
    unitName: string;
    officerRole: string;
    message: string;
    responseType: string;
    conversation: RadioConversationLine[];
  };
  source: 'gemini' | 'fallback';
  fallbackReason?: string;
}> {
  const ai = getGeminiClient();
  const fallbackConv: RadioConversationLine[] = [
    {
      unitName: input.wantedLevel >= 3 ? 'Metro Command' : 'Unit Alpha-2',
      officerRole: input.wantedLevel >= 3 ? 'Senior Dispatcher' : 'Patrol Observer',
      message:
        input.wantedLevel === 0
          ? `Dispatch: ${input.district} reporting calm conditions under ${input.weather}.`
          : `Metro Command: Alert level ${input.wantedLevel} active in ${input.district} under ${input.responseStrategy}. Monitoring ${input.lastIncidentType}.`,
    },
    {
      unitName: 'Unit Bravo-5',
      officerRole: 'Sector Liaison',
      message: `Unit Bravo-5: Copy Command. Patrol monitors in ${input.district} maintaining ${input.responseStrategy} posture.`,
    },
  ];

  if (!ai) {
    return {
      data: {
        unitName: fallbackConv[0].unitName,
        officerRole: fallbackConv[0].officerRole,
        message: fallbackConv[0].message,
        responseType: input.wantedLevel >= 4 ? 'High-Alert City Mission' : 'City Patrol Notification',
        conversation: fallbackConv,
      },
      source: 'fallback',
      fallbackReason: 'GEMINI_API_KEY not configured on server',
    };
  }

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a 2-line fictional police dispatch radio conversation between two units for district "${input.district}", wanted stars ${input.wantedLevel}/5, weather "${input.weather}", difficulty "${input.difficulty}", response strategy "${input.responseStrategy}", recent incident "${input.lastIncidentType}". Strictly fictional and game-oriented.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              unitName: { type: Type.STRING },
              officerRole: { type: Type.STRING },
              message: { type: Type.STRING },
              replyUnitName: { type: Type.STRING },
              replyOfficerRole: { type: Type.STRING },
              replyMessage: { type: Type.STRING },
              responseType: { type: Type.STRING },
            },
            required: [
              'unitName',
              'officerRole',
              'message',
              'replyUnitName',
              'replyOfficerRole',
              'replyMessage',
              'responseType',
            ],
          },
        },
      }),
      10000
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      unitName: string;
      officerRole: string;
      message: string;
      replyUnitName: string;
      replyOfficerRole: string;
      replyMessage: string;
      responseType: string;
    };

    const u1 = sanitizeText(parsed.unitName, 48) || 'Dispatch Central';
    const r1 = sanitizeText(parsed.officerRole, 48) || 'Grid Coordinator';
    const m1 =
      sanitizeText(parsed.message, 320) ||
      `Dispatch: Sector update logged for ${input.district}.`;

    const u2 = sanitizeText(parsed.replyUnitName, 48) || 'Unit Alpha-4';
    const r2 = sanitizeText(parsed.replyOfficerRole, 48) || 'Sector Patrol';
    const m2 =
      sanitizeText(parsed.replyMessage, 320) ||
      `${u2}: Copy Dispatch. Holding ${input.responseStrategy} posture in ${input.district}.`;

    return {
      data: {
        unitName: u1,
        officerRole: r1,
        message: m1,
        responseType: sanitizeText(parsed.responseType, 64) || 'City Patrol Notification',
        conversation: [
          { unitName: u1, officerRole: r1, message: m1 },
          { unitName: u2, officerRole: r2, message: m2 },
        ],
      },
      source: 'gemini',
    };
  } catch (err) {
    return {
      data: {
        unitName: fallbackConv[0].unitName,
        officerRole: fallbackConv[0].officerRole,
        message: fallbackConv[0].message,
        responseType: 'City Patrol Notification',
        conversation: fallbackConv,
      },
      source: 'fallback',
      fallbackReason: err instanceof Error ? err.message : 'Gemini radio unavailable',
    };
  }
}
