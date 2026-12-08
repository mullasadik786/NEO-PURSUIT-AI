import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  type ActionCategory,
  type DifficultyTier,
  type ResponseStrategy,
  VALID_DIFFICULTIES,
  VALID_DISTRICTS,
  VALID_RESPONSE_STRATEGIES,
  VALID_WEATHERS,
  clampInt,
  sanitizeText,
} from './server/gameRules.ts';
import {
  classifyPlayerAction,
  generateContextualEvent,
  generateRadioChatter,
} from './server/aiEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers middleware
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'microphone=(self), geolocation=()');
    if (isProduction) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Rate limit reached. Please wait a few seconds before sending another action.' },
  });

  app.use('/api', apiLimiter);

  // Enforce JSON Content-Type on API mutations
  app.use('/api', (req, res, next) => {
    if (req.method === 'POST' && !req.is('application/json')) {
      res.status(415).json({ error: 'Content-Type must be application/json.' });
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    res.json({
      ok: true,
      geminiConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/ai/classify-action', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const actionTitle = sanitizeText(body.actionTitle, 80);
      const actionDescription = sanitizeText(body.actionDescription, 400);

      if (!actionTitle || !actionDescription) {
        res.status(400).json({ error: 'actionTitle and actionDescription are required.' });
        return;
      }

      const rawCategory = sanitizeText(body.actionCategory, 24);
      const actionCategory: ActionCategory =
        rawCategory === 'normal' ||
        rawCategory === 'incident' ||
        rawCategory === 'mission' ||
        rawCategory === 'voice'
          ? rawCategory
          : 'normal';

      const rawDistrict = sanitizeText(body.district, 48);
      const district = VALID_DISTRICTS.includes(rawDistrict as (typeof VALID_DISTRICTS)[number])
        ? rawDistrict
        : 'Downtown District';

      const rawWeather = sanitizeText(body.weather, 32);
      const weather = VALID_WEATHERS.includes(rawWeather as (typeof VALID_WEATHERS)[number])
        ? rawWeather
        : 'Neon Rain';

      const rawDifficulty = sanitizeText(body.difficulty, 24);
      const difficulty: DifficultyTier = VALID_DIFFICULTIES.includes(
        rawDifficulty as DifficultyTier
      )
        ? (rawDifficulty as DifficultyTier)
        : 'Normal';

      const rawStrategy = sanitizeText(body.responseStrategy, 32);
      const responseStrategy: ResponseStrategy = VALID_RESPONSE_STRATEGIES.includes(
        rawStrategy as ResponseStrategy
      )
        ? (rawStrategy as ResponseStrategy)
        : 'Balanced Grid';

      const currentWantedLevel = clampInt(body.currentWantedLevel, 0, 5, 0);
      const reputation = clampInt(body.reputation, -10000, 100000, 100);

      const recentHistoryRaw = Array.isArray(body.recentHistory) ? body.recentHistory : [];
      const recentHistory = recentHistoryRaw.slice(0, 6).map((item) => {
        const rec = (item ?? {}) as Record<string, unknown>;
        return {
          actionTitle: sanitizeText(rec.actionTitle, 80) || 'Action',
          incidentType: sanitizeText(rec.incidentType, 64) || 'Simulation Event',
          severity: clampInt(rec.severity, 0, 5, 0),
        };
      });

      const result = await classifyPlayerAction({
        actionTitle,
        actionCategory,
        actionDescription,
        district,
        weather,
        currentWantedLevel,
        reputation,
        difficulty,
        responseStrategy,
        recentHistory,
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to classify action.',
      });
    }
  });

  app.post('/api/ai/generate-event', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawDistrict = sanitizeText(body.district, 48);
      const district = VALID_DISTRICTS.includes(rawDistrict as (typeof VALID_DISTRICTS)[number])
        ? rawDistrict
        : 'Downtown District';

      const rawWeather = sanitizeText(body.weather, 32);
      const weather = VALID_WEATHERS.includes(rawWeather as (typeof VALID_WEATHERS)[number])
        ? rawWeather
        : 'Neon Rain';

      const rawDifficulty = sanitizeText(body.difficulty, 24);
      const difficulty: DifficultyTier = VALID_DIFFICULTIES.includes(
        rawDifficulty as DifficultyTier
      )
        ? (rawDifficulty as DifficultyTier)
        : 'Normal';

      const rawStrategy = sanitizeText(body.responseStrategy, 32);
      const responseStrategy: ResponseStrategy = VALID_RESPONSE_STRATEGIES.includes(
        rawStrategy as ResponseStrategy
      )
        ? (rawStrategy as ResponseStrategy)
        : 'Balanced Grid';

      const wantedLevel = clampInt(body.wantedLevel, 0, 5, 0);
      const reputation = clampInt(body.reputation, -10000, 100000, 100);
      const completedMissionsCount = clampInt(body.completedMissionsCount, 0, 10000, 0);

      const activeEventTitles = Array.isArray(body.activeEventTitles)
        ? body.activeEventTitles
            .slice(0, 10)
            .map((t) => sanitizeText(t, 96))
            .filter(Boolean)
        : [];

      const recentHistoryRaw = Array.isArray(body.recentHistory) ? body.recentHistory : [];
      const recentHistory = recentHistoryRaw.slice(0, 5).map((item) => {
        const rec = (item ?? {}) as Record<string, unknown>;
        return {
          actionTitle: sanitizeText(rec.actionTitle, 80) || 'Action',
          incidentType: sanitizeText(rec.incidentType, 64) || 'Simulation Event',
          severity: clampInt(rec.severity, 0, 5, 0),
        };
      });

      const result = await generateContextualEvent({
        district,
        weather,
        wantedLevel,
        reputation,
        difficulty,
        responseStrategy,
        completedMissionsCount,
        activeEventTitles,
        recentHistory,
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to generate city event.',
      });
    }
  });

  app.post('/api/ai/radio-chatter', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawDistrict = sanitizeText(body.district, 48);
      const district = VALID_DISTRICTS.includes(rawDistrict as (typeof VALID_DISTRICTS)[number])
        ? rawDistrict
        : 'Downtown District';

      const rawWeather = sanitizeText(body.weather, 32);
      const weather = VALID_WEATHERS.includes(rawWeather as (typeof VALID_WEATHERS)[number])
        ? rawWeather
        : 'Neon Rain';

      const rawDifficulty = sanitizeText(body.difficulty, 24);
      const difficulty: DifficultyTier = VALID_DIFFICULTIES.includes(
        rawDifficulty as DifficultyTier
      )
        ? (rawDifficulty as DifficultyTier)
        : 'Normal';

      const rawStrategy = sanitizeText(body.responseStrategy, 32);
      const responseStrategy: ResponseStrategy = VALID_RESPONSE_STRATEGIES.includes(
        rawStrategy as ResponseStrategy
      )
        ? (rawStrategy as ResponseStrategy)
        : 'Balanced Grid';

      const wantedLevel = clampInt(body.wantedLevel, 0, 5, 0);
      const lastIncidentType = sanitizeText(body.lastIncidentType, 64) || 'City Monitoring';

      const result = await generateRadioChatter({
        district,
        wantedLevel,
        weather,
        difficulty,
        responseStrategy,
        lastIncidentType,
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to generate radio chatter.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEO PURSUIT AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
