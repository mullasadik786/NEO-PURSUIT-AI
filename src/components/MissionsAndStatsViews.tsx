import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, Sparkles, Target } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/cityData';
import { useGame } from '../context/GameContext';

export function MissionCenterView() {
  const { missions, generateMission, completeMission, isGeneratingEvent } = useGame();
  const [filter, setFilter] = useState<'active' | 'completed'>('active');

  const filteredMissions = missions.filter((m) =>
    filter === 'active' ? m.status === 'active' : m.status === 'completed'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Dynamic Mission Center
          </h1>
          <p className="text-sm text-slate-400">
            Contextual AI-generated city events and missions calibrated to your wanted stars and difficulty tier.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setFilter('active')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === 'active'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setFilter('completed')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === 'completed'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Completed
            </button>
          </div>

          <button
            type="button"
            disabled={isGeneratingEvent}
            onClick={() => void generateMission()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {isGeneratingEvent ? 'Generating Event...' : 'Generate AI Mission'}
          </button>
        </div>
      </div>

      {filteredMissions.length === 0 ? (
        <div className="bg-[#0D1528] border border-slate-800 rounded-xl p-10 text-center space-y-3">
          <Target className="w-8 h-8 text-emerald-400 mx-auto" />
          <p className="text-sm text-slate-300">
            {filter === 'active'
              ? 'No active missions right now. Generate a contextual AI city event.'
              : 'Complete active missions to view your mission history here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMissions.map((mission) => (
            <div
              key={mission.id}
              className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="text-xs text-blue-400 font-medium">
                  {mission.category} · {mission.district}
                </div>
                <h2 className="font-display text-xl font-bold text-white">
                  {mission.title}
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {mission.description}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-xs font-mono-tabular">
                  <span className="text-emerald-400">+{mission.rewardScore} Pts</span>
                  <span className="text-blue-400">+{mission.rewardReputation} Rep</span>
                  <span className="text-amber-400">-{mission.wantedDecay}★ Decay</span>
                </div>

                {mission.status === 'active' ? (
                  <button
                    type="button"
                    onClick={() => void completeMission(mission.id)}
                    className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                  >
                    Complete Objective
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    Objective Completed
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GameStatisticsView() {
  const { profile, incidents, wantedHistory } = useGame();

  const categorySummary = [
    {
      name: 'Civic / Normal',
      count: incidents.filter((i) => i.severity === 0).length,
    },
    {
      name: 'Minor (Sev 1)',
      count: incidents.filter((i) => i.severity === 1).length,
    },
    {
      name: 'Moderate (Sev 2)',
      count: incidents.filter((i) => i.severity === 2).length,
    },
    {
      name: 'High (Sev 3-5)',
      count: incidents.filter((i) => i.severity >= 3).length,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          Game Statistics & Telemetry
        </h1>
        <p className="text-sm text-slate-400">
          Historical wanted-level escalation, severity distribution, and reputation trajectory.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs text-slate-400">Total Score</div>
          <div className="font-mono-tabular text-2xl font-bold text-white mt-1">
            {profile.score.toLocaleString()}
          </div>
        </div>
        <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs text-slate-400">City Reputation</div>
          <div className="font-mono-tabular text-2xl font-bold text-blue-400 mt-1">
            {profile.reputation}
          </div>
        </div>
        <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs text-slate-400">Actions Logged</div>
          <div className="font-mono-tabular text-2xl font-bold text-white mt-1">
            {profile.totalIncidentsCount}
          </div>
        </div>
        <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs text-slate-400">Peak Wanted Stars</div>
          <div className="font-mono-tabular text-2xl font-bold text-amber-400 mt-1">
            {profile.maxStarsReached} / 5
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Wanted Level & Severity Timeline
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={wantedHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="step" stroke="#94A3B8" fontSize={11} />
                <YAxis domain={[0, 5]} stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1222',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="stars"
                  name="Wanted Stars"
                  stroke="#EF4444"
                  fill="rgba(239,68,68,0.22)"
                />
                <Area
                  type="monotone"
                  dataKey="severity"
                  name="Incident Severity"
                  stroke="#3B82F6"
                  fill="rgba(59,130,246,0.18)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Incident Breakdown by Severity
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categorySummary}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1222',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Actions" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AchievementCenterView() {
  const { profile } = useGame();

  const progressFor = (id: string) => {
    switch (id) {
      case 'city_guardian':
        return { current: Math.min(150, Math.max(0, profile.reputation)), target: 150 };
      case 'smart_driver':
        return { current: Math.min(4, profile.safeActionsStreak), target: 4 };
      case 'peacekeeper':
        return {
          current: profile.unlockedAchievements.includes('peacekeeper') ? 1 : 0,
          target: 1,
        };
      case 'mission_master':
        return { current: Math.min(3, profile.completedMissionsCount), target: 3 };
      case 'five_star_survivor':
        return {
          current: profile.unlockedAchievements.includes('five_star_survivor') ? 1 : 0,
          target: 1,
        };
      default:
        return { current: 0, target: 1 };
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Achievement Center
          </h1>
          <p className="text-sm text-slate-400">
            Badges are unlocked automatically through validated gameplay milestones.
          </p>
        </div>
        <div className="font-mono-tabular text-sm font-semibold text-blue-400">
          {profile.unlockedAchievements.length} / {ACHIEVEMENTS.length} Unlocked
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = profile.unlockedAchievements.includes(ach.id);
          const prog = progressFor(ach.id);
          const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));

          return (
            <div
              key={ach.id}
              className={`p-5 rounded-xl border space-y-4 ${
                unlocked
                  ? 'bg-blue-950/30 border-blue-500/50'
                  : 'bg-[#0D1528] border-slate-800/80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">{ach.criteria}</div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {ach.title}
                  </h2>
                </div>
                <Award
                  className={`w-6 h-6 shrink-0 ${
                    unlocked ? 'text-amber-400' : 'text-slate-600'
                  }`}
                />
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{ach.description}</p>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-mono-tabular">
                  <span className={unlocked ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                    {unlocked ? 'Unlocked' : 'In Progress'}
                  </span>
                  <span className="text-slate-300">
                    {prog.current} / {prog.target}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      unlocked ? 'bg-emerald-500' : 'bg-blue-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
