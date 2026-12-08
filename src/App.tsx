import { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Cpu,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Radio,
  Settings,
  ShieldAlert,
  Star,
  Target,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameProvider, useGame } from './context/GameContext';
import { WelcomeScreen, OnboardingScreen } from './components/WelcomeAndOnboarding';
import { DashboardView } from './components/DashboardView';
import { ActionSimulatorView, IncidentAnalysisView } from './components/ActionSimulatorView';
import { WantedLevelView, PoliceRadioView } from './components/WantedAndRadioViews';
import { CityMapLeaflet } from './components/CityMapLeaflet';
import {
  AchievementCenterView,
  GameStatisticsView,
  MissionCenterView,
} from './components/MissionsAndStatsViews';
import { SettingsProfileView } from './components/SettingsProfileView';
import { ScreenId } from './types/game';

const NAV_ITEMS: Array<{ id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'City Dashboard', icon: LayoutDashboard },
  { id: 'simulator', label: 'Action Simulator', icon: Activity },
  { id: 'analysis', label: 'AI Analysis', icon: Cpu },
  { id: 'wanted', label: 'Wanted System', icon: Star },
  { id: 'radio', label: 'Police Radio', icon: Radio },
  { id: 'map', label: 'City Map', icon: MapIcon },
  { id: 'missions', label: 'Mission Center', icon: Target },
  { id: 'stats', label: 'Game Stats', icon: BarChart3 },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'settings', label: 'Profile & Settings', icon: Settings },
];

function formatTimer(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function GameShell() {
  const {
    screen,
    setScreen,
    profile,
    missions,
    timerSeconds,
    audioSettings,
    updateAudioSettings,
    errorToast,
    clearErrorToast,
  } = useGame();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (screen === 'welcome') {
    return <WelcomeScreen />;
  }

  if (screen === 'onboarding') {
    return <OnboardingScreen />;
  }

  const activeChallenge = missions.find((m) => m.status === 'active');

  const navigateTo = (id: ScreenId) => {
    setScreen(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      {/* Top Navigation Bar (Strict 3-zone contract) */}
      <header className="h-16 border-b border-slate-800/80 bg-[#0A101E]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-8 sticky top-0 z-30">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="font-display text-2xl font-bold tracking-wider text-white whitespace-nowrap shrink-0 text-left"
        >
          NEO PURSUIT AI
        </button>

        {/* Zone 2: Concise Primary Nav Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              screen === 'dashboard' ? 'text-blue-400' : ''
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigateTo('simulator')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              screen === 'simulator' ? 'text-blue-400' : ''
            }`}
          >
            Actions
          </button>
          <button
            type="button"
            onClick={() => navigateTo('map')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              screen === 'map' ? 'text-blue-400' : ''
            }`}
          >
            City Map
          </button>
          <button
            type="button"
            onClick={() => navigateTo('missions')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              screen === 'missions' ? 'text-blue-400' : ''
            }`}
          >
            Missions
          </button>
          <button
            type="button"
            onClick={() => navigateTo('radio')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              screen === 'radio' ? 'text-blue-400' : ''
            }`}
          >
            Radio
          </button>
        </nav>

        {/* Zone 3: Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => updateAudioSettings({ muted: !audioSettings.muted })}
            aria-label={audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors"
          >
            {audioSettings.muted ? (
              <VolumeX className="w-4 h-4 text-red-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-blue-400" />
            )}
          </button>
          <button
            type="button"
            onClick={() => navigateTo('settings')}
            className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {profile.nickname} · Lv.{profile.level}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-slate-800 bg-[#0B1222] px-4 py-3 grid grid-cols-2 gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium text-left transition-colors ${
                  screen === item.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Workspace Body */}
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#090F1D] p-4">
          <div className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-blue-600/20 border border-blue-500/40 text-white'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/70 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-400' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-800/80 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Reputation</span>
              <span className="font-mono-tabular font-semibold text-blue-400">
                {profile.reputation}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Wanted</span>
              <span className="font-mono-tabular font-semibold text-amber-400">
                {profile.wantedStars} / 5★
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('welcome')}
              className="w-full mt-2 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 transition-colors"
            >
              Title Screen
            </button>
          </div>
        </aside>

        {/* Main Screen Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
          {errorToast && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-100">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                <span>{errorToast}</span>
              </div>
              <button
                type="button"
                onClick={clearErrorToast}
                className="text-red-300 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}

          {screen === 'dashboard' && <DashboardView />}
          {screen === 'simulator' && <ActionSimulatorView />}
          {screen === 'analysis' && <IncidentAnalysisView />}
          {screen === 'wanted' && <WantedLevelView />}
          {screen === 'radio' && <PoliceRadioView />}
          {screen === 'map' && <CityMapLeaflet />}
          {screen === 'missions' && <MissionCenterView />}
          {screen === 'stats' && <GameStatisticsView />}
          {screen === 'achievements' && <AchievementCenterView />}
          {screen === 'settings' && <SettingsProfileView />}
        </main>
      </div>

      {/* Bottom HUD */}
      <footer className="border-t border-slate-800/80 bg-[#0A101E] px-4 sm:px-6 py-3">
        <div className="max-w-[1600px] mx-auto grid grid-cols-2 sm:grid-cols-5 gap-3 items-center text-xs">
          <div>
            <span className="text-slate-400">Game Score: </span>
            <span className="font-mono-tabular font-bold text-white">
              {profile.score.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 shrink-0">Health:</span>
            <div className="w-20 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full ${
                  profile.health > 40 ? 'bg-emerald-500' : 'bg-red-500'
                }`}
                style={{ width: `${profile.health}%` }}
              />
            </div>
            <span className="font-mono-tabular font-semibold text-slate-200">
              {profile.health}%
            </span>
          </div>
          <div>
            <span className="text-slate-400">Timer: </span>
            <span className="font-mono-tabular font-semibold text-slate-200">
              {formatTimer(timerSeconds)}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Reputation: </span>
            <span className="font-mono-tabular font-semibold text-blue-400">
              {profile.reputation} pts
            </span>
          </div>
          <div className="col-span-2 sm:col-span-1 truncate">
            <span className="text-slate-400">Active Challenge: </span>
            <span className="text-emerald-400 font-medium">
              {activeChallenge ? activeChallenge.title : 'Generate New Mission'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GameProvider>
        <GameShell />
      </GameProvider>
    </ErrorBoundary>
  );
}
