import { useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Cpu, Send, Shield } from 'lucide-react';
import { ACTION_PRESETS } from '../data/cityData';
import { useGame } from '../context/GameContext';
import { VoiceActionButton } from './VoiceActionButton';
import { WantedStars } from './WantedStars';

export function ActionSimulatorView() {
  const {
    profile,
    incidents,
    latestIncident,
    isProcessingAction,
    performAction,
    audioSettings,
    setScreen,
  } = useGame();

  const [selectedPresetId, setSelectedPresetId] = useState(ACTION_PRESETS[0].id);
  const selectedPreset =
    ACTION_PRESETS.find((p) => p.id === selectedPresetId) ?? ACTION_PRESETS[0];
  const [description, setDescription] = useState(selectedPreset.defaultDescription);
  const [customTitle, setCustomTitle] = useState('');

  const handleSelectPreset = (id: string) => {
    setSelectedPresetId(id);
    const found = ACTION_PRESETS.find((p) => p.id === id);
    if (found) {
      setDescription(found.defaultDescription);
      setCustomTitle('');
    }
  };

  const handleConfirm = async () => {
    const title = customTitle.trim() || selectedPreset.title;
    const desc = description.trim() || selectedPreset.defaultDescription;
    await performAction(title, customTitle.trim() ? 'voice' : selectedPreset.category, desc);
  };

  const normalActions = ACTION_PRESETS.filter((p) => p.category === 'normal');
  const incidentActions = ACTION_PRESETS.filter((p) => p.category === 'incident');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Player Action Simulator
          </h1>
          <p className="text-sm text-slate-400">
            Select a simulated city activity or fictional incident, customize the scenario, and send it to Gemini for live classification.
          </p>
        </div>
        <WantedStars stars={profile.wantedStars} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Action Selection & Confirmation */}
        <div className="lg:col-span-7 bg-[#0D1528] border border-slate-800/80 rounded-xl p-6 space-y-6">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-emerald-400 inline-flex items-center gap-2">
              <Shield className="w-4 h-4" />
              A. Normal City Activities
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {normalActions.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    selectedPresetId === preset.id && !customTitle
                      ? 'bg-emerald-950/50 border-emerald-500/60 text-white'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{preset.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {preset.estimatedImpact}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <h2 className="text-sm font-semibold text-red-400 inline-flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              B. Fictional Game Incidents
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {incidentActions.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    selectedPresetId === preset.id && !customTitle
                      ? 'bg-red-950/45 border-red-500/60 text-white'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{preset.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {preset.estimatedImpact}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-300">
                Action Description ({profile.currentDistrict})
              </span>
              <VoiceActionButton
                enabled={audioSettings.voiceInputEnabled}
                onTranscript={(spoken) => {
                  setCustomTitle('Voice Command Action');
                  setDescription(spoken);
                }}
              />
            </div>

            <textarea
              rows={3}
              maxLength={360}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what your character does in this fictional district..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                Selected: {customTitle || selectedPreset.title}
              </span>
              <button
                type="button"
                disabled={isProcessingAction || !description.trim()}
                onClick={() => void handleConfirm()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold transition-colors"
              >
                <Send className="w-4 h-4" />
                {isProcessingAction ? 'Analyzing via Gemini...' : 'Confirm Action'}
              </button>
            </div>
          </div>
        </div>

        {/* Live AI Result & Event Log */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-white">
                Latest Incident Result
              </h2>
              <button
                type="button"
                onClick={() => setScreen('analysis')}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Inspect JSON
              </button>
            </div>

            {latestIncident ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-base font-semibold text-white">
                    {latestIncident.incidentType}
                  </span>
                  <span className="font-mono-tabular text-amber-400 font-semibold">
                    Severity {latestIncident.severity}/5
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {latestIncident.eventDescription}
                </p>
                <div className="grid grid-cols-2 gap-3 bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                  <div>
                    <div className="text-slate-400">Wanted Update</div>
                    <div className="font-mono-tabular text-sm font-bold text-white">
                      {latestIncident.wantedLevelBefore}★ → {latestIncident.wantedLevelAfter}★
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Reputation / Score</div>
                    <div className="font-mono-tabular text-sm font-bold text-white">
                      {latestIncident.reputationChange >= 0 ? '+' : ''}
                      {latestIncident.reputationChange} Rep · +{latestIncident.scoreChange} Pts
                    </div>
                  </div>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">Response: </span>
                  {latestIncident.recommendedResponse}
                </div>
                <div className="text-slate-400">
                  Engine: {latestIncident.source === 'gemini' ? 'Live Gemini AI' : 'Fallback Demo Mode'}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">
                Confirm an action to view AI analysis and wanted-level updates.
              </div>
            )}
          </div>

          <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-xl font-bold text-white">Event Log</h2>
            {incidents.length === 0 ? (
              <p className="text-xs text-slate-400">No simulated actions executed yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {incidents.slice(0, 10).map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{item.actionTitle}</span>
                      <span className="font-mono-tabular text-slate-400">
                        {item.wantedLevelAfter}★
                      </span>
                    </div>
                    <div className="text-slate-400">
                      {item.incidentType} · {item.district}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function IncidentAnalysisView() {
  const { incidents } = useGame();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeIncident =
    incidents.find((i) => i.id === selectedId) ?? incidents[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          AI Incident Analysis Engine
        </h1>
        <p className="text-sm text-slate-400">
          Inspect structured Gemini classifications, deterministic server validation rules, and severity scoring.
        </p>
      </div>

      {!activeIncident ? (
        <div className="bg-[#0D1528] border border-slate-800 rounded-xl p-10 text-center space-y-2">
          <Cpu className="w-8 h-8 text-blue-400 mx-auto" />
          <p className="text-sm text-slate-300">
            No incidents analyzed yet. Run an action in the Action Simulator to inspect live Gemini JSON output.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-[#0D1528] border border-slate-800/80 rounded-xl p-4 space-y-2 max-h-[520px] overflow-y-auto">
            <h2 className="text-xs font-semibold text-slate-400 px-2 pb-1">
              Classified Incidents ({incidents.length})
            </h2>
            {incidents.map((inc) => (
              <button
                key={inc.id}
                type="button"
                onClick={() => setSelectedId(inc.id)}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  activeIncident.id === inc.id
                    ? 'bg-blue-600/20 border-blue-500/50 text-white'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="truncate">{inc.incidentType}</span>
                  <span className="font-mono-tabular text-amber-400 shrink-0 ml-2">
                    Sev {inc.severity}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 truncate">
                  {inc.actionTitle} · {inc.district}
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 bg-[#0D1528] border border-slate-800/80 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs text-blue-400 font-medium">
                  {activeIncident.source === 'gemini'
                    ? 'Live Google Gemini Classification'
                    : 'Offline Fallback Classification'}
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {activeIncident.incidentType}
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                Validated by Server Rules
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="text-xs text-slate-400">Severity (0–5)</div>
                <div className="font-mono-tabular text-xl font-bold text-amber-400">
                  {activeIncident.severity} / 5
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="text-xs text-slate-400">Wanted Delta</div>
                <div className="font-mono-tabular text-xl font-bold text-white">
                  {activeIncident.wantedLevelChange >= 0 ? '+' : ''}
                  {activeIncident.wantedLevelChange}★
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="text-xs text-slate-400">Reputation</div>
                <div className="font-mono-tabular text-xl font-bold text-blue-400">
                  {activeIncident.reputationChange >= 0 ? '+' : ''}
                  {activeIncident.reputationChange}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="text-xs text-slate-400">Score Earned</div>
                <div className="font-mono-tabular text-xl font-bold text-emerald-400">
                  +{activeIncident.scoreChange}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="text-slate-400 text-xs">Validated Structured Output</div>
              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono-tabular text-slate-200 overflow-x-auto leading-relaxed">
                {JSON.stringify(
                  {
                    incident_type: activeIncident.incidentType,
                    severity: activeIncident.severity,
                    wanted_level_change: activeIncident.wantedLevelChange,
                    reason: activeIncident.reason,
                    event_description: activeIncident.eventDescription,
                    recommended_response: activeIncident.recommendedResponse,
                    game_consequence: activeIncident.gameConsequence,
                    reputation_change: activeIncident.reputationChange,
                    source: activeIncident.source,
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
