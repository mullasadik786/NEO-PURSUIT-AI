# NEO PURSUIT AI

**The City Is Watching. Every Action Has a Consequence.**

NEO PURSUIT AI is a fictional open-world five-star wanted-level and adaptive police response simulator powered by **Google Gemini** (`@google/genai`), **React + TypeScript**, **Node.js + Express**, **Leaflet**, **Recharts**, **Framer Motion**, and **Firebase Firestore + Auth**.

---

## Architecture Overview

- **Frontend (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 SPA featuring 12 interactive screens:
  1. Cinematic Welcome Screen
  2. Player Onboarding
  3. Main City Dashboard & HUD
  4. Player Action Simulator (Text + Voice Input)
  5. AI Incident Analysis Engine
  6. Five-Star Wanted-Level System & Adaptive Difficulty
  7. Police Radio Control Panel (with Web Speech TTS)
  8. Interactive Fictional City Map (Leaflet `L.CRS.Simple` with 8 districts)
  9. Dynamic Mission Center
  10. Game Statistics (Recharts)
  11. Achievement Center (5 validated gameplay badges)
  12. Settings & Player Profile
- **Backend (`server.ts`, `server/aiEngine.ts`, `server/gameRules.ts`)**:
  - Express API routes (`/api/ai/classify-action`, `/api/ai/generate-event`, `/api/ai/radio-chatter`, `/api/health`)
  - Rate limiting via `express-rate-limit` (60 req/min) and input sanitization
  - Server-side Google Gemini integration (`gemini-4-hydrogen`) using strict `responseSchema` JSON outputs
  - Deterministic rules engine validating severity (`0–5`), wanted-level updates (`0–5`), heat decay, and reputation changes
  - Explicit fallback mode when `GEMINI_API_KEY` is unavailable, clearly surfaced in the UI
- **Persistence (`src/firebase.ts`, `src/services/firestoreSync.ts`, `firestore.rules`)**:
  - Firebase Authentication (Google Sign-In) + Firestore cloud persistence for profiles, incidents, radio logs, and missions
  - Automatic `localStorage` persistence for Demo Mode

---

## Environment Setup

Copy `.env.example` to `.env` or configure environment secrets:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

---

## Local Development & Build

```bash
npm install
npm run dev        # Runs Express + Vite dev server on http://localhost:3000
npm run lint       # TypeScript typecheck
npm run build      # Production Vite bundle in dist/
```

---

## Testing Checklist

- **Action Simulation & AI Classification**: Execute both Normal Activities and Fictional Game Incidents; verify Gemini JSON schema output and deterministic wanted-level updates.
- **Five-Star System & Decay**: Escalate from Star 0 to Star 5 and confirm civic actions, mission completion, and heat decay reduce stars.
- **Police Radio & Voice**: Verify radio messages update on actions, TTS playback works, and Speech-to-Text falls back gracefully if denied/unsupported.
- **Interactive Leaflet Map**: Click districts, player, incident, and mission markers to inspect details and relocate.
- **Persistence & Reset**: Refresh browser to verify `localStorage` / Firestore persistence; test Reset Game Data modal.
- **Security Rules**: Lint `firestore.rules` with `npx eslint firestore.rules` and verify adversarial payloads in `firestore.rules.test.ts`.

---

## Deployment

### Google Cloud Run
1. Build frontend assets: `npm run build`
2. Set `GEMINI_API_KEY` and `NODE_ENV=production` in Cloud Run environment variables.
3. Start production server on port `3000` (or `PORT`): `npx tsx server.ts`

### Firebase Rules Deployment
```bash
firebase deploy --only firestore:rules
```
