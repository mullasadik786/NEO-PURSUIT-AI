import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CloudRain,
  Compass,
  Radio,
  Shield,
  Sparkles,
  Target,
  Volume2,
  X,
} from 'lucide-react';
import { CITY_ARTWORK, WANTED_STAR_GUIDE } from '../data/cityData';
import { useGame } from '../context/GameContext';
import { WantedStars } from './WantedStars';

export function DashboardView() {
  const {
    profile,
    incidents,
    radioLogs,
    missions,
    latestIncident,
    activeAlertBanner,
    dismissAlertBanner,
    isProcessingAction,
    isGeneratingEvent,
    performAction,
    generateMission,
    completeMission,
    setScreen,
    lastAiSource,
    geminiConfigured,
    responseStrategy,
  } = useGame();

  const activeMissions = missions.filter((m) => m.status === 'active');
  const currentTier = WANTED_STAR_GUIDE[profile.wantedStars] ?? WANTED_STAR_GUIDE[0];

  const backdropImage =
    profile.currentDistrict === 'Central Police Plaza'
      ? CITY_ARTWORK.policeHq
      : profile.wantedStars >= 3
        ? CITY_ARTWORK.heroCity
        : CITY_ARTWORK.downtownSkyline;

  return (
    <div className="space-y-6">
      {activeAlertBanner && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center justify-between gap-4 px-4 py-3 rounded-xl border ${
            profile.wantedStars >= 4
              ? 'bg-red-950/60 border-red-500/40 text-red-100'
              : 'bg-blue-950/60 border-blue-500/40 text-blue-100'
          }`}
        >
          <div className="flex items-center gap-3 text-sm font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{activeAlertBanner}</span>
          </div>
          <button
            type="button"
            onClick={dismissAlertBanner}
            aria-label="Dismiss city alert"
            className="p-1 rounded-md hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* Main 12-col Dashboard Grid: Cinematic City + Tactical Side Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Cinematic City Viewport & Status */}
        <div className="xl:col-span-8 space-y-6">
          <section className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1222]">
            <div className="relative h-[340px] sm:h-[400px]">
              <img
                src={backdropImage}
                alt={`${profile.currentDistrict} night environment`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {(profile.weather === 'Neon Rain' || profile.weather === 'Electrical Storm') && (
                <div className="absolute inset-0 weather-rain-overlay pointer-events-none" />
              )}
              {profile.wantedStars >= 4 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle at 20% 20%, rgba(239,68,68,0.22), transparent 50%), radial-gradient(circle at 80% 25%, rgba(59,130,246,0.22), transparent 50%)',
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#070B14]/45 to-transparent" />

              {/* Top Overlay Telemetry (Zero-Pill Clean Text) */}
              <div className="absolute top-4 left-5 right-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
                <div className="flex items-center gap-2 bg-slate-950/70 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/60">
                  <Compass className="w-3.5 h-3.5 text-blue-400" />
                  <span className="font-medium">{profile.currentDistrict}</span>
                  <span aria-hidden="true">·</span>
                  <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                  <span>{profile.weather}</span>
                </div>

                <div className="flex items-center gap-2 bg-slate-950/70 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/60">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  <span>
                    {geminiConfigured && lastAiSource === 'gemini'
                      ? 'Live Gemini AI'
                      : 'Fallback Simulation Mode'}
                  </span>
                </div>
              </div>

              {/* Bottom Hero City HUD */}
              <div className="absolute bottom-5 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2">
                  <WantedStars stars={profile.wantedStars} size="lg" />
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-wide">
                    {currentTier.label}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                    {currentTier.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setScreen('simulator')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Simulate Action
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('map')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    City Map
                  </button>
                </div>
              </div>
            </div>

            {/* 4-Column Status Strip Below City Viewport */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800/80 border-t border-slate-800/80 bg-[#0B1222]">
              <div className="p-4 space-y-1">
                <div className="text-xs text-slate-400">Police Response Status</div>
                <div className="text-sm font-semibold text-white truncate">
                  {latestIncident?.recommendedResponse || currentTier.response}
                </div>
              </div>
              <div className="p-4 space-y-1">
                <div className="text-xs text-slate-400">Difficulty · Strategy</div>
                <div className="text-sm font-semibold text-blue-400 truncate">
                  {profile.difficulty} · {responseStrategy}
                </div>
              </div>
              <div className="p-4 space-y-1">
                <div className="text-xs text-slate-400">Active Fictional Incidents</div>
                <div className="font-mono-tabular text-sm font-semibold text-white">
                  {incidents.filter((i) => i.severity >= 1).length} Logged
                </div>
              </div>
              <div className="p-4 space-y-1">
                <div className="text-xs text-slate-400">Mission Progress</div>
                <div className="font-mono-tabular text-sm font-semibold text-emerald-400">
                  {profile.completedMissionsCount} Completed · {activeMissions.length} Active
                </div>
              </div>
            </div>
          </section>

          {/* Dynamic Event Feed & Police Response Unit Showcase */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            <div className="md:col-span-7 bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-bold text-white">
                  Dynamic Event Feed
                </h2>
                <button
                  type="button"
                  onClick={() => void generateMission()}
                  disabled={isGeneratingEvent}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-blue-300 transition-colors whitespace-nowrap"
                >
                  {isGeneratingEvent ? 'Generating...' : 'Generate AI Event'}
                </button>
              </div>

              {incidents.length === 0 ? (
                <div className="py-8 text-center space-y-2 border border-dashed border-slate-800 rounded-lg">
                  <p className="text-sm text-slate-300">
                    No city events recorded yet. Perform an action to trigger AI analysis.
                  </p>
                  <button
                    type="button"
                    onClick={() => setScreen('simulator')}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors"
                  >
                    Open Action Simulator
                  </button>
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {incidents.slice(0, 6).map((inc) => (
                    <div
                      key={inc.id}
                      className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {inc.incidentType}
                        </span>
                        <span className="font-mono-tabular text-xs text-slate-400">
                          Sev {inc.severity}/5 · {inc.wantedLevelAfter}★
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {inc.eventDescription}
                      </p>
                      <div className="text-[11px] text-slate-400">
                        {inc.district} · {inc.recommendedResponse} ·{' '}
                        {inc.source === 'gemini' ? 'Gemini AI' : 'Fallback'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="md:col-span-5 bg-[#0D1528] border border-slate-800/80 rounded-xl overflow-hidden flex flex-col justify-between">
              <div className="relative h-40">
                <img
                  src={CITY_ARTWORK.interceptor}
                  alt="Fictional metropolitan patrol unit"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1528] via-[#0D1528]/30 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4">
                  <div className="text-xs text-blue-300 font-medium">
                    Active Dispatch Unit
                  </div>
                  <div className="font-display text-xl font-bold text-white">
                    {radioLogs[0]?.unitName || 'Dispatch Central'}
                  </div>
                </div>
              </div>
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                <p className="text-xs text-slate-300 leading-relaxed">
                  {radioLogs[0]?.message ||
                    'Metropolitan patrol grid monitoring city districts.'}
                </p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <span className="text-[11px] text-slate-400">
                    {radioLogs[0]?.officerRole || 'Grid Coordinator'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setScreen('radio')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Radio Panel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 Columns: Side Panel (Quick Actions, AI Analysis, Radio, Missions) */}
        <aside className="xl:col-span-4 space-y-6">
          {/* Quick Player Actions */}
          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                Quick Player Actions
              </h2>
              <button
                type="button"
                onClick={() => setScreen('simulator')}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                All Actions
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={isProcessingAction}
                onClick={() =>
                  void performAction(
                    'Helping a citizen',
                    'normal',
                    `Assisting a stranded commuter safely across an intersection in ${profile.currentDistrict}.`
                  )
                }
                className="w-full text-left px-3.5 py-2.5 rounded-lg bg-emerald-950/40 hover:bg-emerald-900/40 border border-emerald-500/30 text-xs font-medium text-emerald-200 transition-colors flex items-center justify-between"
              >
                <span>Help Citizen (+Rep / -Star)</span>
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
              </button>
              <button
                type="button"
                disabled={isProcessingAction}
                onClick={() =>
                  void performAction(
                    'Traffic violation',
                    'incident',
                    `Running a smart intersection signal at high speed in ${profile.currentDistrict}.`
                  )
                }
                className="w-full text-left px-3.5 py-2.5 rounded-lg bg-amber-950/35 hover:bg-amber-900/40 border border-amber-500/30 text-xs font-medium text-amber-200 transition-colors flex items-center justify-between"
              >
                <span>Trigger Traffic Violation (+1★)</span>
                <Activity className="w-3.5 h-3.5 text-amber-400" />
              </button>
              <button
                type="button"
                disabled={isProcessingAction}
                onClick={() =>
                  void performAction(
                    'Fictional vehicle theft',
                    'incident',
                    `Taking an unattended prototype coupe from a downtown valet deck in ${profile.currentDistrict}.`
                  )
                }
                className="w-full text-left px-3.5 py-2.5 rounded-lg bg-red-950/35 hover:bg-red-900/40 border border-red-500/30 text-xs font-medium text-red-200 transition-colors flex items-center justify-between"
              >
                <span>Fictional Vehicle Theft (+2★)</span>
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              </button>
            </div>
            {isProcessingAction && (
              <p className="text-xs text-blue-300">
                Gemini AI is analyzing incident classification...
              </p>
            )}
          </div>

          {/* Latest AI Incident Analysis */}
          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                AI Incident Analysis
              </h2>
              <button
                type="button"
                onClick={() => setScreen('analysis')}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Full JSON
              </button>
            </div>
            {latestIncident ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">
                    {latestIncident.incidentType}
                  </span>
                  <span className="font-mono-tabular text-amber-400">
                    Severity {latestIncident.severity}/5
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">{latestIncident.reason}</p>
                <div className="pt-2 border-t border-slate-800/80 text-slate-400">
                  Consequence: {latestIncident.gameConsequence}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Perform any action to view Gemini structured incident classification.
              </p>
            )}
          </div>

          {/* Police Radio Snippet */}
          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white inline-flex items-center gap-2">
                <Radio className="w-4 h-4 text-blue-400" />
                Police Radio
              </h2>
              <button
                type="button"
                onClick={() => setScreen('radio')}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Open Comms
              </button>
            </div>
            <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1">
              {radioLogs.slice(0, 3).map((msg) => (
                <div key={msg.id} className="text-xs border-b border-slate-800/70 pb-2 last:border-0">
                  <div className="font-semibold text-blue-300">{msg.unitName}</div>
                  <p className="text-slate-300 mt-0.5">{msg.message}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Mission Center Preview */}
          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white inline-flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-400" />
                Mission Center
              </h2>
              <button
                type="button"
                onClick={() => setScreen('missions')}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Manage All
              </button>
            </div>
            {activeMissions.length === 0 ? (
              <p className="text-xs text-slate-400">
                All active missions completed. Generate a new AI city event.
              </p>
            ) : (
              <div className="space-y-2.5">
                {activeMissions.slice(0, 2).map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 space-y-2"
                  >
                    <div className="text-xs font-semibold text-white">{m.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {m.district} · +{m.rewardScore} pts · -{m.wantedDecay}★
                    </div>
                    <button
                      type="button"
                      onClick={() => void completeMission(m.id)}
                      className="w-full py-1.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-medium transition-colors"
                    >
                      Complete Mission
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
