import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, MapPin, Shield, Star, UserCheck } from 'lucide-react';
import { CITY_ARTWORK, CITY_LOCATIONS } from '../data/cityData';
import { useGame } from '../context/GameContext';

export function WelcomeScreen() {
  const { setScreen, hasCompletedOnboarding, user, signInWithGoogle } = useGame();

  return (
    <div className="min-h-screen relative flex flex-col justify-between bg-[#070B14] overflow-hidden">
      <div className="absolute inset-0">
        <img
          src={CITY_ARTWORK.heroCity}
          alt="Neo Pursuit AI metropolitan skyline at night"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070B14] via-[#070B14]/85 to-[#070B14]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B14] via-transparent to-[#070B14]/70" />
      </div>

      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-6 flex items-center justify-between gap-8">
        <span className="font-display text-2xl font-bold tracking-wider text-white whitespace-nowrap shrink-0">
          NEO PURSUIT AI
        </span>
        <div className="flex items-center gap-4 shrink-0">
          {user ? (
            <span className="text-xs text-slate-300">
              Signed in as {user.displayName || user.email}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Sign In with Google
            </button>
          )}
          <button
            type="button"
            onClick={() => setScreen(hasCompletedOnboarding ? 'dashboard' : 'onboarding')}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {hasCompletedOnboarding ? 'Resume Simulation' : 'Start Simulation'}
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl w-full mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="lg:col-span-7 space-y-6"
        >
          <p className="text-xs font-medium tracking-wider text-blue-400">
            Hack City Official Challenge · Fictional Open-World Simulation
          </p>
          <h1
            className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[0.98]"
            style={{ textWrap: 'balance' }}
          >
            The City Is Watching. Every Action Has a Consequence.
          </h1>
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
            Experience an intelligent five-star wanted-level and adaptive police response simulation powered by Google Gemini. Trigger city actions, monitor live dispatch radio, navigate 8 metropolitan districts, and manage escalating alerts.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => setScreen(hasCompletedOnboarding ? 'dashboard' : 'onboarding')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {hasCompletedOnboarding ? 'Enter City Dashboard' : 'Configure Player & Start'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setScreen('map')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 text-blue-400" />
              Inspect City Map
            </button>
          </div>
        </motion.div>

        <div className="lg:col-span-5 grid grid-cols-1 gap-4">
          <div className="bg-[#0D1528]/90 backdrop-blur-md border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={CITY_ARTWORK.interceptor}
                alt="Metropolitan police interceptor unit"
                referrerPolicy="no-referrer"
                className="w-20 h-16 rounded-lg object-cover border border-slate-700/70 shrink-0"
              />
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Five-Star Wanted Engine
                </h2>
                <p className="text-xs text-slate-400">
                  Gemini classifies incidents in structured JSON while deterministic server rules govern severity, decay, and response tiers.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-800/80 text-xs">
              <div>
                <div className="text-slate-400">Districts</div>
                <div className="font-mono-tabular text-base font-bold text-white">8 Zones</div>
              </div>
              <div>
                <div className="text-slate-400">Wanted Scale</div>
                <div className="font-mono-tabular text-base font-bold text-amber-400">0–5 Stars</div>
              </div>
              <div>
                <div className="text-slate-400">Persistence</div>
                <div className="font-mono-tabular text-base font-bold text-blue-400">Cloud + Local</div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
        <span>NEO PURSUIT AI · Strictly Fictional Simulation Environment</span>
        <span>AI Incident Classification · Dynamic Radio · Interactive Leaflet Grid</span>
      </footer>
    </div>
  );
}

export function OnboardingScreen() {
  const { profile, completeOnboarding, user, signInWithGoogle, setScreen } = useGame();
  const [nickname, setNickname] = useState(profile.nickname);
  const [district, setDistrict] = useState(profile.currentDistrict);

  return (
    <div className="min-h-screen bg-[#070B14] flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-[#0D1528] border border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 relative min-h-[260px]">
          <img
            src={CITY_ARTWORK.playerPortrait}
            alt="Operative portrait"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1528] via-transparent to-transparent" />
          <div className="absolute bottom-5 left-5 right-5">
            <div className="text-xs text-blue-400 font-medium">Player Profile Setup</div>
            <div className="font-display text-2xl font-bold text-white">
              {nickname.trim() || 'Vanguard-01'}
            </div>
            <div className="text-xs text-slate-300">{district}</div>
          </div>
        </div>

        <div className="md:col-span-7 p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-bold text-white">
              Player Onboarding
            </h1>
            <p className="text-sm text-slate-400">
              Choose your callsign, starting metropolitan sector, and optional cloud save account.
            </p>
          </div>

          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Player Nickname</span>
              <input
                type="text"
                value={nickname}
                maxLength={28}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Enter operative callsign"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Starting District</span>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                {CITY_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.name}>
                    {loc.name} — {loc.baseStatus}
                  </option>
                ))}
              </select>
            </label>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                  <Shield className="w-4 h-4 text-blue-400" />
                  Cloud Save (Firebase Auth + Firestore)
                </div>
                {user ? (
                  <span className="text-xs text-emerald-400 inline-flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" />
                    Connected
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white transition-colors whitespace-nowrap"
                  >
                    Connect Google
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Optional: Sign in with Google to sync history, missions, and badges to Firestore, or continue immediately in Demo Mode.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setScreen('welcome')}
              className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white transition-colors"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => completeOnboarding(nickname, district)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              <Star className="w-4 h-4" />
              Launch Simulation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
