import { Radio, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { CITY_ARTWORK, WANTED_STAR_GUIDE } from '../data/cityData';
import { useGame } from '../context/GameContext';
import { WantedStars } from './WantedStars';
import { soundEngine } from '../services/soundEngine';
import { ResponseStrategy } from '../types/game';

const STRATEGIES: Array<{ id: ResponseStrategy; label: string; summary: string }> = [
  {
    id: 'Balanced Grid',
    label: 'Balanced Grid',
    summary: 'Proportional escalation, standard patrol dispatches, and steady star decay.',
  },
  {
    id: 'Community De-Escalation',
    label: 'Community De-Escalation',
    summary: 'Prioritizes warnings, -2★ decay on civic actions, and higher goodwill rewards.',
  },
  {
    id: 'Tactical Containment',
    label: 'Tactical Containment',
    summary: 'Strict rapid escalation on moderate/high incidents with intense patrol chatter.',
  },
];

export function WantedLevelView() {
  const { profile, performAction, isProcessingAction, responseStrategy, setResponseStrategy } =
    useGame();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Five-Star Wanted System & Response Strategies
          </h1>
          <p className="text-sm text-slate-400">
            Real-time alert progression, automatic heat decay, adaptive difficulty scaling, and selectable police response strategies.
          </p>
        </div>
        <WantedStars stars={profile.wantedStars} size="lg" />
      </div>

      {/* Multiple Police Response Strategies */}
      <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-3">
        <h2 className="font-display text-xl font-bold text-white">
          Police Response Strategy
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {STRATEGIES.map((strat) => {
            const active = responseStrategy === strat.id;
            return (
              <button
                key={strat.id}
                type="button"
                onClick={() => setResponseStrategy(strat.id)}
                className={`text-left p-3.5 rounded-lg border transition-colors ${
                  active
                    ? 'bg-blue-600/20 border-blue-500/60 text-white'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="text-sm font-semibold">{strat.label}</div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">{strat.summary}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          {WANTED_STAR_GUIDE.map((tier) => {
            const isCurrent = profile.wantedStars === tier.star;
            return (
              <div
                key={tier.star}
                className={`p-4 rounded-xl border transition-colors ${
                  isCurrent
                    ? 'bg-blue-950/40 border-blue-500/60'
                    : 'bg-[#0D1528] border-slate-800/80 opacity-80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className={`font-display text-xl font-bold ${tier.color}`}>
                      STAR {tier.star} · {tier.label}
                    </span>
                  </div>
                  <span className="text-xs text-slate-300 font-medium">{tier.response}</span>
                </div>
                <p className="text-xs text-slate-400 mt-1.5">{tier.summary}</p>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">
              Heat Decay & Cooldown
            </h2>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Active Heat Gauge</span>
                <span className="font-mono-tabular font-semibold text-white">
                  {profile.heatPoints} / 200
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    profile.wantedStars >= 4 ? 'bg-red-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${Math.min(100, (profile.heatPoints / 200) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-slate-400">
                Heat decays automatically over time during peaceful navigation, or drops rapidly when helping citizens and completing city missions.
              </p>
            </div>

            <button
              type="button"
              disabled={isProcessingAction}
              onClick={() =>
                void performAction(
                  'Helping a citizen',
                  'normal',
                  `Cooperating with metropolitan safety monitors in ${profile.currentDistrict} to de-escalate city alert.`
                )
              }
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              Execute Civic De-Escalation
            </button>
          </div>

          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold">
              <ShieldAlert className="w-4 h-4" />
              Adaptive Difficulty Engine
            </div>
            <div className="font-display text-2xl font-bold text-white">
              {profile.difficulty}
            </div>
            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Active Strategy</span>
                <span className="text-blue-300 font-medium">{responseStrategy}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Player Level</span>
                <span className="font-mono-tabular">Lv. {profile.level}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Completed Missions</span>
                <span className="font-mono-tabular">{profile.completedMissionsCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Max Stars Reached</span>
                <span className="font-mono-tabular">{profile.maxStarsReached}★</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PoliceRadioView() {
  const {
    profile,
    radioLogs,
    requestRadioUpdate,
    isGeneratingRadio,
    audioSettings,
    updateAudioSettings,
    responseStrategy,
  } = useGame();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            AI Police Radio Control Panel
          </h1>
          <p className="text-sm text-slate-400">
            Fictional multi-unit dispatch conversations with optional voice synthesis and volume controls.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void requestRadioUpdate()}
          disabled={isGeneratingRadio}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white text-sm font-medium transition-colors"
        >
          <Radio className="w-4 h-4" />
          {isGeneratingRadio ? 'Receiving Dispatch...' : 'Generate Radio Conversation'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-[#0D1528] border border-slate-800/80 rounded-xl overflow-hidden">
          <div className="relative h-56">
            <img
              src={CITY_ARTWORK.commanderPortrait}
              alt="Dispatch Commander portrait"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D1528] via-transparent to-transparent" />
            <div className="absolute bottom-3 left-4 right-4">
              <div className="text-xs text-blue-300">Central Dispatch Command</div>
              <div className="font-display text-xl font-bold text-white">
                Commander S. Jenkins
              </div>
            </div>
          </div>
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Channel Frequency</span>
              <span className="font-mono-tabular text-blue-300 font-semibold">
                CH-404.8 MHz · {profile.currentDistrict}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Response Posture</span>
              <span className="text-slate-200 font-medium">{responseStrategy}</span>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-300">Radio Volume</span>
                <button
                  type="button"
                  onClick={() => updateAudioSettings({ muted: !audioSettings.muted })}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-200 hover:text-white"
                >
                  {audioSettings.muted ? (
                    <>
                      <VolumeX className="w-4 h-4 text-red-400" />
                      Muted
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-blue-400" />
                      Active
                    </>
                  )}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audioSettings.volume}
                onChange={(e) => updateAudioSettings({ volume: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 pt-1">
              <span>AI Radio Text-to-Speech</span>
              <input
                type="checkbox"
                checked={audioSettings.ttsEnabled}
                onChange={(e) => updateAudioSettings({ ttsEnabled: e.target.checked })}
                className="accent-blue-500 w-4 h-4"
              />
            </label>
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Dispatch Transmission Log ({radioLogs.length})
          </h2>
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {radioLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-blue-300">
                    {log.unitName} · {log.officerRole}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span>{log.responseType}</span>
                    <button
                      type="button"
                      onClick={() => soundEngine.speakRadio(`${log.unitName}. ${log.message}`)}
                      className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Play Voice
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">{log.message}</p>
                <div className="text-[11px] text-slate-400">
                  {log.district} · Wanted {log.wantedLevel}★ ·{' '}
                  {log.source === 'gemini' ? 'Gemini AI' : 'Fallback'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
