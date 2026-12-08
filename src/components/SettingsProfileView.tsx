import { useState } from 'react';
import { Cloud, LogIn, LogOut, RotateCcw, UserCheck, Volume2 } from 'lucide-react';
import { CITY_ARTWORK, CITY_LOCATIONS } from '../data/cityData';
import { useGame } from '../context/GameContext';
import { WeatherCondition } from '../types/game';

const WEATHERS: WeatherCondition[] = [
  'Clear Night',
  'Neon Rain',
  'Coastal Fog',
  'Electrical Storm',
];

export function SettingsProfileView() {
  const {
    profile,
    updateNickname,
    setDistrict,
    setWeather,
    audioSettings,
    updateAudioSettings,
    user,
    signInWithGoogle,
    signOutUser,
    resetSimulation,
    geminiConfigured,
    lastAiSource,
  } = useGame();

  const [draftName, setDraftName] = useState(profile.nickname);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          Settings & Player Profile
        </h1>
        <p className="text-sm text-slate-400">
          Customize operative identity, city atmosphere, audio/voice synthesis, cloud sync, and reset state.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-[#0D1528] border border-slate-800/80 rounded-xl overflow-hidden">
          <div className="relative h-48">
            <img
              src={CITY_ARTWORK.playerPortrait}
              alt={profile.nickname}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D1528] via-transparent to-transparent" />
            <div className="absolute bottom-3 left-4 right-4">
              <div className="text-xs text-blue-400">Level {profile.level} Operative</div>
              <div className="font-display text-2xl font-bold text-white">
                {profile.nickname}
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-300">
                Player Nickname
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={32}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => updateNickname(draftName)}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 inline-flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-blue-400" />
                  Firebase Cloud Sync
                </span>
                {user ? (
                  <span className="text-emerald-400 inline-flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" />
                    {user.email}
                  </span>
                ) : (
                  <span className="text-slate-400">Local Demo Mode</span>
                )}
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In with Google (Sync to Firestore)
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">
              City Environment & AI Engine
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs text-slate-300">Active District</span>
                <select
                  value={profile.currentDistrict}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  {CITY_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.name}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs text-slate-300">Dynamic Weather</span>
                <select
                  value={profile.weather}
                  onChange={(e) => setWeather(e.target.value as WeatherCondition)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  {WEATHERS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-400">AI Classification Engine</span>
              <span className="font-medium text-blue-300">
                {geminiConfigured && lastAiSource === 'gemini'
                  ? 'Live Google Gemini API (Server-Side)'
                  : 'Deterministic Fallback Simulation'}
              </span>
            </div>
          </div>

          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-xl font-bold text-white inline-flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-blue-400" />
              Sound & Voice Controls
            </h2>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between">
                <span className="text-slate-300">Mute All Audio</span>
                <input
                  type="checkbox"
                  checked={audioSettings.muted}
                  onChange={(e) => updateAudioSettings({ muted: e.target.checked })}
                  className="accent-blue-500 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between">
                <span className="text-slate-300">City Night Ambience</span>
                <input
                  type="checkbox"
                  checked={audioSettings.ambienceEnabled}
                  onChange={(e) =>
                    updateAudioSettings({ ambienceEnabled: e.target.checked })
                  }
                  className="accent-blue-500 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between">
                <span className="text-slate-300">Police Radio Text-to-Speech</span>
                <input
                  type="checkbox"
                  checked={audioSettings.ttsEnabled}
                  onChange={(e) => updateAudioSettings({ ttsEnabled: e.target.checked })}
                  className="accent-blue-500 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between">
                <span className="text-slate-300">Voice-Controlled Actions (Speech-to-Text)</span>
                <input
                  type="checkbox"
                  checked={audioSettings.voiceInputEnabled}
                  onChange={(e) =>
                    updateAudioSettings({ voiceInputEnabled: e.target.checked })
                  }
                  className="accent-blue-500 w-4 h-4"
                />
              </label>
            </div>
          </div>

          <div className="bg-[#0D1528] border border-red-500/25 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">Reset Simulation Data</div>
              <div className="text-xs text-slate-400">
                Clears wanted stars, score, incidents, radio logs, and missions across local and cloud storage.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Game Data
            </button>
          </div>
        </div>
      </div>

      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#0E1629] border border-slate-700 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-white">
              Confirm Simulation Reset
            </h3>
            <p className="text-sm text-slate-300">
              This will reset your wanted stars to 0, clear incident history, and restore default missions.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void resetSimulation();
                  setConfirmResetOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
